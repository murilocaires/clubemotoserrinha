import type { UserRole } from "@clube/contracts";
import type { Database } from "@clube/db";
import type { FastifyRequest } from "fastify";
import fp from "fastify-plugin";
import { HttpError, unauthenticated } from "./errors.ts";
import { type CurrentUser, findSessionUser, readToken } from "./modules/auth/session.ts";

/** `optional`: qualquer pessoa, mas a rota quer saber se há sessão. */
export type Access = "public" | "optional" | "authenticated" | "customer" | "staff" | "admin";

declare module "fastify" {
  interface FastifyContextConfig {
    access?: Access;
  }
  interface FastifyRequest {
    user: CurrentUser | null;
  }
}

/** Quem está usando uma rota não pública. */
export function currentUser(request: FastifyRequest): CurrentUser {
  if (!request.user) throw unauthenticated();
  return request.user;
}

/** `staff` é o atendimento do dia; `admin`, também frota, preços, equipe e histórico (RP-32). */
const ROLES_BY_ACCESS = {
  admin: ["ADMIN"],
  staff: ["ADMIN", "ATTENDANT"],
  customer: ["CUSTOMER"],
} as const satisfies Partial<Record<Access, readonly UserRole[]>>;

/** Toda rota declara quem pode usá-la; sem isso a api não sobe. */
export const accessPlugin = fp<{ db: Database; now: () => Date; secureCookies: boolean }>(
  async (app, { db, now, secureCookies }) => {
    app.decorateRequest("user", null);
    app.addHook("onRoute", (route) => {
      if (!route.config?.access) {
        throw new Error(
          `Rota ${route.method} ${route.url} sem política de acesso (config.access).`,
        );
      }
    });
    app.addHook("onRequest", async (request, reply) => {
      const { access } = request.routeOptions.config;
      if (request.is404 || access === "public") return;

      reply.header("cache-control", "no-store");
      const token = readToken(request.headers.cookie, secureCookies);
      request.user = token ? await findSessionUser(db, token, now()) : null;
      if (access === "optional") return;
      const { role } = currentUser(request);
      if (access === "admin" || access === "staff" || access === "customer") {
        const roles: readonly UserRole[] = ROLES_BY_ACCESS[access];
        if (roles.includes(role)) return;
        throw new HttpError(403, "FORBIDDEN", "Sua conta não tem acesso a esta área.");
      }
    });
  },
);
