import { randomInt } from "node:crypto";
import {
  BOOKING_CODE_ALPHABET,
  BOOKING_CODE_LENGTH,
  type BookingReceipt,
  type CreateBooking,
  countDays,
  quoteRental,
} from "@clube/contracts";
import {
  type Database,
  type DatabaseClient,
  isMissingReference,
  isUniqueViolation,
} from "@clube/db";
import { fromDatabaseDate, toDatabaseDate } from "../../dates.ts";
import { HttpError } from "../../errors.ts";
import { lockActiveUser } from "../auth/session.ts";
import { assertValidPeriod, getBikeModel, isAvailable, modelNotFound } from "../catalog/service.ts";
import { MAX_BOOKINGS_PER_IP, MAX_BOOKINGS_PER_PHONE, retryAfter } from "./limits.ts";

interface Context {
  now: () => Date;
  ipHash: string;
  /** Conta de quem pediu, se entrou com uma (RP-23). */
  customerId: string | null;
}

export async function createBooking(
  db: Database,
  input: CreateBooking,
  context: Context,
): Promise<BookingReceipt> {
  const attempt = () => db.$transaction((tx) => createInTransaction(tx, input, context));
  try {
    return await attempt();
  } catch (error) {
    if (isMissingReference(error)) throw modelNotFound();
    if (!isUniqueViolation(error)) throw error;
    // Outro telefone usou a mesma chave ao mesmo tempo, ou o código sorteado já existia.
    // Na segunda vez a chave já gravada aparece na consulta, ou outro código é sorteado.
    return attempt();
  }
}

async function createInTransaction(
  tx: DatabaseClient,
  input: CreateBooking,
  context: Context,
): Promise<BookingReceipt> {
  // Fila por telefone: sem ela, envios simultâneos passariam juntos pelo limite e pelo reenvio.
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(1, hashtext(${input.phone}))`;

  const previous = await findPrevious(tx, input, context.customerId);
  if (previous) return previous;

  const { now, ipHash } = context;
  const createdAt = now();
  assertValidPeriod(input, createdAt);

  await enforceLimit(tx, { customerPhone: input.phone }, MAX_BOOKINGS_PER_PHONE, createdAt);
  // Sempre depois do telefone, para dois envios nunca esperarem um pelo outro.
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(2, hashtext(${ipHash}))`;
  await enforceLimit(tx, { ipHash }, MAX_BOOKINGS_PER_IP, createdAt);

  const model = await getBikeModel(tx, input.bikeModelSlug);
  const { id: modelId, slug, name, dailyCents, weeklyCents, monthlyCents } = model;
  const rates = { dailyCents, weeklyCents, monthlyCents };
  if (!(await isAvailable(tx, modelId, input, createdAt))) {
    throw new HttpError(409, "BIKE_UNAVAILABLE", "Esta moto não está disponível nesse período.");
  }
  const { months, weeks, dailies, totalCents } = quoteRental(rates, countDays(input));
  if (totalCents !== input.expectedTotalCents) {
    throw new HttpError(409, "PRICE_CHANGED", "O preço mudou. Confira o novo valor.", { rates });
  }

  // Conta excluída neste instante: o pedido segue como o de quem não tem conta.
  const isActive = context.customerId && (await lockActiveUser(tx, context.customerId));
  const customerId = isActive ? context.customerId : null;
  const { code } = await tx.booking.create({
    select: { code: true },
    data: {
      code: drawCode(),
      idempotencyKey: input.idempotencyKey,
      modelId,
      startDate: toDatabaseDate(input.startDate),
      endDate: toDatabaseDate(input.endDate),
      customerId,
      customerName: input.name,
      customerPhone: input.phone,
      ...rates,
      months,
      weeks,
      dailies,
      totalCents,
      ipHash,
      createdAt,
    },
  });
  const { startDate, endDate } = input;
  return {
    code,
    bikeModel: { slug, name },
    startDate,
    endDate,
    totalCents,
    inAccount: customerId !== null,
  };
}

/** O reenvio idêntico recebe o mesmo recibo, mesmo que a moto já não esteja livre (CA-11). */
async function findPrevious(
  tx: DatabaseClient,
  input: CreateBooking,
  customerId: string | null,
): Promise<BookingReceipt | null> {
  const booking = await tx.booking.findUnique({
    where: { idempotencyKey: input.idempotencyKey },
    select: {
      code: true,
      startDate: true,
      endDate: true,
      totalCents: true,
      customerId: true,
      customerName: true,
      customerPhone: true,
      model: { select: { slug: true, name: true } },
    },
  });
  if (!booking) return null;

  const receipt = {
    code: booking.code,
    bikeModel: booking.model,
    startDate: fromDatabaseDate(booking.startDate),
    endDate: fromDatabaseDate(booking.endDate),
    totalCents: booking.totalCents,
    inAccount: customerId !== null && booking.customerId === customerId,
  };
  const isSame =
    receipt.bikeModel.slug === input.bikeModelSlug &&
    receipt.startDate === input.startDate &&
    receipt.endDate === input.endDate &&
    receipt.totalCents === input.expectedTotalCents &&
    booking.customerName === input.name &&
    booking.customerPhone === input.phone;
  if (isSame) return receipt;
  throw new HttpError(
    409,
    "IDEMPOTENCY_KEY_REUSED",
    "Os dados mudaram desde o último envio. Envie o pedido de novo.",
  );
}

async function enforceLimit(
  tx: DatabaseClient,
  where: { customerPhone: string } | { ipHash: string },
  max: number,
  now: Date,
): Promise<void> {
  const limitReached = await tx.booking.findFirst({
    where,
    select: { createdAt: true },
    orderBy: { createdAt: "desc" },
    skip: max - 1,
  });
  const retry = limitReached && retryAfter(limitReached.createdAt, now);
  if (!retry) return;
  throw new HttpError(
    429,
    "RATE_LIMITED",
    `Você chegou ao limite de pedidos. Tente de novo em ${retry.label}.`,
    { retryAfterSeconds: retry.seconds },
  );
}

const drawCode = () =>
  Array.from({ length: BOOKING_CODE_LENGTH }, () =>
    BOOKING_CODE_ALPHABET.charAt(randomInt(BOOKING_CODE_ALPHABET.length)),
  ).join("");
