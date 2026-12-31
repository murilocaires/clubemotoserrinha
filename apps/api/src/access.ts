import fp from "fastify-plugin";
import { HttpError } from "./errors.ts";

export type Access = "public" | "customer" | "admin";

declare module "fastify" {
  interface FastifyContextConfig {
    access?: Access;
  }
}

/**
 * Toda rota declara quem pode usá-la; sem isso a api não sobe.
 * O login chega na F2. Até lá, rota não pública recusa todo mundo.
 */
export const accessPlugin = fp(async (app) => {
  app.addHook("onRoute", (route) => {
    if (!route.config?.access) {
      throw new Error(`Rota ${route.method} ${route.url} sem política de acesso (config.access).`);
    }
  });
  app.addHook("onRequest", async (request) => {
    if (request.is404 || request.routeOptions.config.access === "public") return;
    throw new HttpError(401, "UNAUTHENTICATED", "Entre na sua conta para continuar.");
  });
});
