import { agendaQuerySchema, agendaSchema, errorSchema } from "@clube/contracts";
import type { Database } from "@clube/db";
import type { FastifyPluginAsyncZod } from "fastify-type-provider-zod";
import { getAgenda } from "./service.ts";

interface Dependencies {
  db: Database;
  now: () => Date;
}

export const agendaRoutes: FastifyPluginAsyncZod<Dependencies> = async (app, { db, now }) => {
  app.get(
    "/admin/agenda",
    {
      config: { access: "admin" },
      schema: {
        querystring: agendaQuerySchema,
        response: { 200: agendaSchema, 400: errorSchema, 401: errorSchema, 403: errorSchema },
      },
    },
    (request) => getAgenda(db, request.query, now()),
  );
};
