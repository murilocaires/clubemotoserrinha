import type { Database } from "@clube/db";
import helmet from "@fastify/helmet";
import Fastify from "fastify";
import {
  serializerCompiler,
  validatorCompiler,
  type ZodTypeProvider,
} from "fastify-type-provider-zod";
import { accessPlugin } from "./access.ts";
import { handleError, handleNotFound } from "./errors.ts";
import { loggerOptions } from "./logger.ts";
import { catalogRoutes } from "./modules/catalog/routes.ts";
import { healthRoutes } from "./modules/health/routes.ts";

export interface AppDependencies {
  db: Database;
  /** Sem isto a api não registra nada (testes). */
  log?: Parameters<typeof loggerOptions>[0];
}

export async function buildApp({ db, log }: AppDependencies) {
  const app = Fastify({
    logger: log ? loggerOptions(log) : false,
    bodyLimit: 64 * 1024,
    frameworkErrors: handleError,
  }).withTypeProvider<ZodTypeProvider>();
  app.setValidatorCompiler(validatorCompiler);
  app.setSerializerCompiler(serializerCompiler);
  app.setErrorHandler(handleError);
  app.setNotFoundHandler(handleNotFound);

  await app.register(helmet);
  await app.register(accessPlugin);
  await app.register(healthRoutes, { db });
  await app.register(catalogRoutes, { db });
  return app;
}
