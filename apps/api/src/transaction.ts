import { type Database, type DatabaseClient, isDeadlock } from "@clube/db";

/**
 * Transação que mexe em pedido e moto. Se duas esperarem uma pela outra, o banco desfaz uma
 * delas por inteiro; repetir faz com que ela veja o resultado da outra.
 */
export async function transact<T>(
  db: Database,
  work: (tx: DatabaseClient) => Promise<T>,
  retries = 2,
): Promise<T> {
  try {
    return await db.$transaction(work);
  } catch (error) {
    if (retries === 0 || !isDeadlock(error)) throw error;
    return transact(db, work, retries - 1);
  }
}
