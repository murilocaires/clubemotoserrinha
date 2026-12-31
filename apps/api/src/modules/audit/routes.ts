import { errorSchema, listAuditQuerySchema, listAuditSchema } from "@clube/contracts";
import type { Database } from "@clube/db";
import type { FastifyPluginAsyncZod } from "fastify-type-provider-zod";
import { listAudit } from "./service.ts";

export const auditRoutes: FastifyPluginAsyncZod<{ db: Database }> = async (app, { db }) => {
  app.get(
    "/admin/audit",
    {
      config: { access: "admin" },
      schema: {
        querystring: listAuditQuerySchema,
        response: { 200: listAuditSchema, 400: errorSchema, 401: errorSchema, 403: errorSchema },
      },
    },
    (request) => listAudit(db, request.query.page),
  );
};
