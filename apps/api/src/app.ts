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
import { accountRoutes } from "./modules/account/routes.ts";
import { adminBookingRoutes } from "./modules/admin-bookings/routes.ts";
import { agendaRoutes } from "./modules/agenda/routes.ts";
import { auditRoutes } from "./modules/audit/routes.ts";
import { authRoutes } from "./modules/auth/routes.ts";
import { staffRoutes } from "./modules/auth/staff-routes.ts";
import { bookingRoutes } from "./modules/bookings/routes.ts";
import { catalogRoutes } from "./modules/catalog/routes.ts";
import { customerRoutes } from "./modules/customers/routes.ts";
import { fleetRoutes } from "./modules/fleet/routes.ts";
import { healthRoutes } from "./modules/health/routes.ts";
import { photoRoutes } from "./modules/photos/routes.ts";

export interface AppDependencies {
  db: Database;
  /** Chave do HMAC que embaralha IP e e-mail antes de gravar tentativas. */
  ipHashSecret: string;
  /** Redes de onde se aceita `X-Forwarded-For`, no formato de `trustProxy` do Fastify. */
  trustedProxies: string;
  /** Cookie de sessão só por HTTPS. Desligado apenas em desenvolvimento e teste. */
  secureCookies: boolean;
  /** Relógio, para o teste escolher que dia é hoje. */
  now?: () => Date;
  /** Sem isto a api não registra nada (testes). */
  log?: Parameters<typeof loggerOptions>[0];
}

export async function buildApp({
  db,
  ipHashSecret,
  trustedProxies,
  secureCookies,
  now = () => new Date(),
  log,
}: AppDependencies) {
  const app = Fastify({
    logger: log ? loggerOptions(log) : false,
    bodyLimit: 64 * 1024,
    trustProxy: trustedProxies,
    frameworkErrors: handleError,
  }).withTypeProvider<ZodTypeProvider>();
  app.setValidatorCompiler(validatorCompiler);
  app.setSerializerCompiler(serializerCompiler);
  app.setErrorHandler(handleError);
  app.setNotFoundHandler(handleNotFound);

  await app.register(helmet);
  await app.register(accessPlugin, { db, now, secureCookies });
  await app.register(healthRoutes, { db });
  await app.register(catalogRoutes, { db, now });
  await app.register(bookingRoutes, { db, now, ipHashSecret });
  await app.register(authRoutes, { db, now, hashSecret: ipHashSecret, secureCookies });
  await app.register(staffRoutes, { db, now, hashSecret: ipHashSecret });
  await app.register(accountRoutes, { db, now, hashSecret: ipHashSecret, secureCookies });
  await app.register(adminBookingRoutes, { db, now });
  await app.register(fleetRoutes, { db, now });
  await app.register(photoRoutes, { db });
  await app.register(agendaRoutes, { db, now });
  await app.register(customerRoutes, { db });
  await app.register(auditRoutes, { db });
  return app;
}
