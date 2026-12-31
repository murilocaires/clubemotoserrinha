import {
  changePasswordSchema,
  errorSchema,
  loginSchema,
  sessionUserSchema,
} from "@clube/contracts";
import type { Database } from "@clube/db";
import type { FastifyPluginAsyncZod } from "fastify-type-provider-zod";
import { z } from "zod";
import { currentUser } from "../../access.ts";
import { changePassword, login } from "./service.ts";
import { deleteSession, readToken, sessionCookie } from "./session.ts";

interface Dependencies {
  db: Database;
  now: () => Date;
  hashSecret: string;
  secureCookies: boolean;
}

export const authRoutes: FastifyPluginAsyncZod<Dependencies> = async (
  app,
  { db, now, hashSecret, secureCookies },
) => {
  app.post(
    "/auth/login",
    {
      config: { access: "public" },
      schema: {
        body: loginSchema,
        response: { 200: sessionUserSchema, 400: errorSchema, 401: errorSchema, 429: errorSchema },
      },
    },
    async (request, reply) => {
      const context = { now: now(), ip: request.ip, hashSecret };
      const { user, token } = await login(db, request.body, context);
      reply.header("set-cookie", sessionCookie(token, secureCookies));
      return user;
    },
  );

  // Pública para sair funcionar também com a sessão já vencida.
  app.post(
    "/auth/logout",
    { config: { access: "public" }, schema: { response: { 204: z.null() } } },
    async (request, reply) => {
      const token = readToken(request.headers.cookie, secureCookies);
      if (token) await deleteSession(db, token);
      return reply.header("set-cookie", sessionCookie(null, secureCookies)).status(204).send(null);
    },
  );

  app.get(
    "/auth/me",
    {
      config: { access: "authenticated" },
      schema: { response: { 200: sessionUserSchema, 401: errorSchema } },
    },
    async (request) => currentUser(request),
  );

  app.post(
    "/auth/password",
    {
      config: { access: "authenticated" },
      schema: {
        body: changePasswordSchema,
        response: { 204: z.null(), 400: errorSchema, 401: errorSchema, 429: errorSchema },
      },
    },
    async (request, reply) => {
      const token = readToken(request.headers.cookie, secureCookies) ?? "";
      const context = { now: now(), ip: request.ip, hashSecret, token };
      await changePassword(db, currentUser(request), request.body, context);
      return reply.status(204).send(null);
    },
  );
};
