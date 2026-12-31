import type { Database } from "@clube/db";
import type { FastifyRequest } from "fastify";
import fp from "fastify-plugin";
import { HttpError } from "./errors.ts";
import { type CurrentUser, findSessionUser, readToken } from "./modules/auth/session.ts";

/** `optional`: qualquer pessoa, mas a rota quer saber se há sessão. */
export type Access = "public" | "optional" | "authenticated" | "customer" | "admin";

declare module "fastify" {
  interface FastifyContextConfig {
    access?: Access;
  }
  interface FastifyRequest {
    user: CurrentUser | null;
  }
}

export const unauthenticated = () =>
  new HttpError(401, "UNAUTHENTICATED", "Entre na sua conta para continuar.");

/** Quem está usando uma rota não pública. */
export function currentUser(request: FastifyRequest): CurrentUser {
  if (!request.user) throw unauthenticated();
  return request.user;
}

const ROLE_BY_ACCESS = { admin: "ADMIN", customer: "CUSTOMER" } as const;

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
      if (access === "admin" || access === "customer") {
        if (role === ROLE_BY_ACCESS[access]) return;
        throw new HttpError(403, "FORBIDDEN", "Sua conta não tem acesso a esta área.");
      }
    });
  },
);
