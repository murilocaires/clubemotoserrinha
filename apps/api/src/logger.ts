import type { FastifyRequest } from "fastify";

const PERSONAL_FIELDS = [
  "name",
  "customerName",
  "phone",
  "customerPhone",
  "ip",
  "ipHash",
  "email",
  "document",
  "cpf",
  "cnh",
  "address",
  "password",
  "token",
  "cookie",
  "authorization",
];

/**
 * A regra é não registrar corpo nem entidade, só ids. Isto é a rede de proteção:
 * mensagem de erro do Prisma traz os valores do registro em texto livre, e a
 * query string pode trazer dado pessoal ou link com token.
 */
export function loggerOptions(options: { level: string; stream?: { write(line: string): void } }) {
  return {
    ...options,
    redact: PERSONAL_FIELDS.flatMap((field) => [field, `*.${field}`, `*.*.${field}`]),
    serializers: {
      err: serializeError,
      req: (request: FastifyRequest) => ({
        method: request.method,
        path: request.url.split("?")[0],
      }),
    },
  };
}

interface DatabaseError extends Error {
  code?: string;
  meta?: { modelName?: string; driverAdapterError?: { cause?: Record<string, unknown> } };
}

export function serializeError(error: DatabaseError) {
  const frames = error.stack?.split("\n").filter((line) => /^\s+at /.test(line));
  const base = { type: error.name, code: error.code, stack: frames?.join("\n") ?? "" };
  if (!/^(Prisma|DriverAdapter)/.test(error.name)) return { ...base, message: error.message };

  const cause = error.meta?.driverAdapterError?.cause;
  return {
    ...base,
    message: "Erro do banco (valores omitidos)",
    model: error.meta?.modelName,
    databaseCode: cause?.originalCode,
  };
}
