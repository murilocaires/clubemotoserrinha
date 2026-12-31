import { type Customer, type ListCustomers, PAGE_SIZE } from "@clube/contracts";
import type { Database } from "@clube/db";
import { fromDatabaseDate } from "../../dates.ts";

/** Marcas de acento separadas da letra pelo NFD. A mesma regra vale aqui e no banco. */
const ACCENTS = "[\\u0300-\\u036f]";

/** Texto que o LIKE deve procurar ao pé da letra, sem acento nem maiúscula. */
const toPattern = (search: string): string => {
  const plain = search
    .normalize("NFD")
    .replace(new RegExp(ACCENTS, "g"), "")
    .toLowerCase()
    .replace(/[\\%_]/g, "\\$&");
  return `%${plain}%`;
};

type Row = Omit<Customer, "lastStartDate"> & { lastStartDate: Date; total: number };

/** Cliente é o WhatsApp dos pedidos. Contato apagado (RP-14) não aparece. */
export async function searchCustomers(
  db: Database,
  { search, page }: { search: string; page: number },
): Promise<ListCustomers> {
  const digits = search.replace(/\D/g, "");
  // "João 2" busca pelo nome; só conta como telefone o que não tem letras.
  const phonePattern = digits && !/\p{L}/u.test(search) ? `%${digits}%` : null;
  const rows = await db.$queryRaw<Row[]>`
    WITH customer AS (
      SELECT "customerPhone" AS phone,
             (array_agg("customerName" ORDER BY "createdAt" DESC, id DESC))[1] AS name,
             (array_agg(id ORDER BY "createdAt" DESC, id DESC))[1] AS "lastBookingId",
             (array_agg("startDate" ORDER BY "createdAt" DESC, id DESC))[1] AS "lastStartDate",
             max("createdAt") AS "lastCreatedAt",
             count(*)::int AS bookings,
             count(*) FILTER (WHERE status IN ('ACTIVE', 'COMPLETED'))::int AS rentals
      FROM "Booking"
      WHERE "customerPhone" IS NOT NULL
      GROUP BY "customerPhone"
    )
    SELECT phone, name, "lastBookingId", "lastStartDate", bookings, rentals,
           count(*) OVER ()::int AS total
    FROM customer
    WHERE lower(regexp_replace(normalize(coalesce(name, ''), NFD), ${ACCENTS}, '', 'g')) LIKE ${toPattern(search)}
       OR phone LIKE ${phonePattern}
    ORDER BY "lastCreatedAt" DESC, phone
    LIMIT ${PAGE_SIZE} OFFSET ${(page - 1) * PAGE_SIZE}`;
  return {
    items: rows.map(({ total: _, lastStartDate, ...customer }) => ({
      ...customer,
      lastStartDate: fromDatabaseDate(lastStartDate),
    })),
    total: rows[0]?.total ?? 0,
  };
}
