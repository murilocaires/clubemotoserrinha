import { errorSchema, listBikeModelsQuerySchema, listBikeModelsSchema } from "@clube/contracts";
import type { Database } from "@clube/db";
import type { FastifyPluginAsyncZod } from "fastify-type-provider-zod";
import { listBikeModels } from "./service.ts";

export const catalogRoutes: FastifyPluginAsyncZod<{ db: Database }> = async (app, { db }) => {
  app.get(
    "/bike-models",
    {
      config: { access: "public" },
      schema: {
        querystring: listBikeModelsQuerySchema,
        response: { 200: listBikeModelsSchema, 400: errorSchema },
      },
    },
    (request) => listBikeModels(db, request.query),
  );
};
