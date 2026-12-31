import {
  createStaffLinkSchema,
  createStaffSchema,
  errorSchema,
  idParamsSchema,
  listStaffSchema,
  staffLinkSchema,
  updateStaffSchema,
} from "@clube/contracts";
import type { Database } from "@clube/db";
import type { FastifyRequest } from "fastify";
import type { FastifyPluginAsyncZod } from "fastify-type-provider-zod";
import { z } from "zod";
import { currentUser } from "../../access.ts";
import { confirmPassword } from "./service.ts";
import { createStaff, createStaffLink, listStaff, updateStaff } from "./staff.ts";

interface Dependencies {
  db: Database;
  now: () => Date;
  hashSecret: string;
}

const config = { access: "admin" } as const;
const errors = { 400: errorSchema, 401: errorSchema, 403: errorSchema };
const writeErrors = { ...errors, 404: errorSchema, 409: errorSchema, 429: errorSchema };

/** Quem trabalha na loja e o que cada um acessa (RP-32). */
export const staffRoutes: FastifyPluginAsyncZod<Dependencies> = async (
  app,
  { db, now, hashSecret },
) => {
  /** Sessão esquecida aberta não basta para dar acesso a outra pessoa. */
  async function confirm(request: FastifyRequest, password: string) {
    const user = currentUser(request);
    const context = { userId: user.id, now: now() };
    await confirmPassword(db, user, password, { now: context.now, ip: request.ip, hashSecret });
    return context;
  }

  app.get(
    "/admin/staff",
    { config, schema: { response: { 200: listStaffSchema, ...errors } } },
    (request) => listStaff(db, currentUser(request).id),
  );

  app.post(
    "/admin/staff",
    {
      config,
      schema: { body: createStaffSchema, response: { 201: staffLinkSchema, ...writeErrors } },
    },
    async (request, reply) => {
      const { password, ...data } = request.body;
      const context = await confirm(request, password);
      return reply.status(201).send(await createStaff(db, data, context));
    },
  );

  app.put(
    "/admin/staff/:id",
    {
      config,
      schema: {
        params: idParamsSchema,
        body: updateStaffSchema,
        response: { 204: z.null(), ...writeErrors },
      },
    },
    async (request, reply) => {
      const { password, ...data } = request.body;
      const context = await confirm(request, password);
      await updateStaff(db, request.params.id, data, context);
      return reply.status(204).send(null);
    },
  );

  app.post(
    "/admin/staff/:id/link",
    {
      config,
      schema: {
        params: idParamsSchema,
        body: createStaffLinkSchema,
        response: { 200: staffLinkSchema, ...writeErrors },
      },
    },
    async (request) => {
      const context = await confirm(request, request.body.password);
      return createStaffLink(db, request.params.id, context);
    },
  );
};
