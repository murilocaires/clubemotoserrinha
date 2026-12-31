import type { ApiError, ErrorCode, RateCard } from "@clube/contracts";
import type { FastifyError, FastifyReply, FastifyRequest } from "fastify";
import { hasZodFastifySchemaValidationErrors } from "fastify-type-provider-zod";

const CODE_BY_STATUS: Partial<Record<number, ErrorCode>> = {
  401: "UNAUTHENTICATED",
  403: "FORBIDDEN",
  404: "NOT_FOUND",
  409: "CONFLICT",
  429: "RATE_LIMITED",
};

const MESSAGE_BY_STATUS: Partial<Record<number, string>> = {
  413: "O arquivo é grande demais.",
  415: "Este tipo de arquivo não é aceito.",
  429: "Muitas tentativas. Espere um pouco e tente de novo.",
};

interface ErrorDetails {
  fields?: Record<string, string>;
  rates?: RateCard;
  retryAfterSeconds?: number;
}

export class HttpError extends Error {
  readonly statusCode: number;
  readonly code: ErrorCode;
  readonly details: ErrorDetails;

  constructor(statusCode: number, code: ErrorCode, message: string, details: ErrorDetails = {}) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}

export const unauthenticated = () =>
  new HttpError(401, "UNAUTHENTICATED", "Entre na sua conta para continuar.");

export function handleError(
  error: FastifyError | HttpError,
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const send = (status: number, body: Omit<ApiError, "requestId"> & Pick<ErrorDetails, "rates">) =>
    reply.status(status).send({ ...body, requestId: request.id } satisfies ApiError);

  if (error instanceof HttpError) {
    const { retryAfterSeconds, ...details } = error.details;
    if (retryAfterSeconds !== undefined) reply.header("retry-after", retryAfterSeconds);
    return send(error.statusCode, { code: error.code, message: error.message, ...details });
  }
  if (hasZodFastifySchemaValidationErrors(error)) {
    const fields = Object.fromEntries(
      error.validation.map((issue) => [
        issue.instancePath.replace(/^\//, "").replaceAll("/", "."),
        issue.message ?? "Valor inválido.",
      ]),
    );
    return send(400, { code: "INVALID_INPUT", message: "Confira os dados enviados.", fields });
  }
  if (error.statusCode && error.statusCode >= 400 && error.statusCode < 500) {
    return send(error.statusCode, {
      code: CODE_BY_STATUS[error.statusCode] ?? "INVALID_INPUT",
      message: MESSAGE_BY_STATUS[error.statusCode] ?? "Não foi possível atender ao pedido.",
    });
  }
  request.log.error({ err: error }, "erro inesperado");
  return send(500, { code: "INTERNAL", message: "Algo deu errado do nosso lado. Tente de novo." });
}

export function handleNotFound(request: FastifyRequest, reply: FastifyReply) {
  return reply.status(404).send({
    code: "NOT_FOUND",
    message: "Não encontramos o que você procura.",
    requestId: request.id,
  } satisfies ApiError);
}
