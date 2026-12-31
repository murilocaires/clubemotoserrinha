import { errorSchema, listCustomersSchema, searchCustomersSchema } from "@clube/contracts";
import type { Database } from "@clube/db";
import type { FastifyPluginAsyncZod } from "fastify-type-provider-zod";
import { searchCustomers } from "./service.ts";

export const customerRoutes: FastifyPluginAsyncZod<{ db: Database }> = async (app, { db }) => {
  app.post(
    "/admin/customers/search",
    {
      config: { access: "admin" },
      schema: {
        body: searchCustomersSchema,
        response: {
          200: listCustomersSchema,
          400: errorSchema,
          401: errorSchema,
          403: errorSchema,
        },
      },
    },
    (request) => searchCustomers(db, request.body),
  );
};
