import { addDays, todayInBahia } from "@clube/contracts";
import type { Database } from "@clube/db";
import type { FastifyBaseLogger } from "fastify";
import { toDatabaseDate } from "../../dates.ts";
import { LIMIT_WINDOW_MS } from "./limits.ts";

const CONTACT_RETENTION_DAYS = 90;
/** Locação concluída: prazo para reclamar de dano (RP-26). */
const RENTAL_RETENTION_YEARS = 5;
const INTERVAL_MS = 5 * 60_000;

const hasContact = {
  OR: [{ customerName: { not: null } }, { customerPhone: { not: null } }],
};

/** Apaga sessões e links de senha vencidos, tentativas de entrar e o IP depois de 24 h e o contato de quem não alugou 90 dias após a retirada (RP-14) e o de quem alugou depois de 5 anos (RP-26). */
export async function deleteExpiredPersonalData(db: Database, now: Date): Promise<void> {
  await db.booking.updateMany({
    where: { ipHash: { not: null }, createdAt: { lt: new Date(now.getTime() - LIMIT_WINDOW_MS) } },
    data: { ipHash: null },
  });
  const dayAgo = new Date(now.getTime() - LIMIT_WINDOW_MS);
  await db.loginAttempt.deleteMany({ where: { createdAt: { lt: dayAgo } } });
  await db.session.deleteMany({ where: { expiresAt: { lt: now } } });
  await db.passwordReset.deleteMany({ where: { expiresAt: { lt: now } } });
  const rentalLimit = toDatabaseDate(todayInBahia(now));
  rentalLimit.setUTCFullYear(rentalLimit.getUTCFullYear() - RENTAL_RETENTION_YEARS);
  await db.booking.updateMany({
    where: { status: "COMPLETED", endDate: { lt: rentalLimit }, ...hasContact },
    data: { customerName: null, customerPhone: null },
  });
  await db.booking.updateMany({
    where: {
      status: { in: ["PENDING", "DECLINED", "CANCELLED"] },
      startDate: { lt: toDatabaseDate(addDays(todayInBahia(now), -CONTACT_RETENTION_DAYS)) },
      ...hasContact,
    },
    data: { customerName: null, customerPhone: null },
  });
}

/** Repetir é inofensivo, então mais de um processo pode rodar isto. Devolve como parar. */
export function startPersonalDataCleanup(db: Database, log: FastifyBaseLogger): () => void {
  const run = () =>
    deleteExpiredPersonalData(db, new Date()).catch((err) =>
      log.error({ err }, "falha ao apagar dados pessoais vencidos"),
    );
  void run();
  const timer = setInterval(run, INTERVAL_MS);
  return () => clearInterval(timer);
}
