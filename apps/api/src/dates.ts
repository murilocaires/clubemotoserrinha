/** O Prisma representa `@db.Date` como meia-noite UTC; o resto do código usa AAAA-MM-DD. */
export const toDatabaseDate = (date: string): Date => new Date(`${date}T00:00:00Z`);

export const fromDatabaseDate = (date: Date): string => date.toISOString().slice(0, 10);
