import {
  availabilitySchema,
  bikeModelParamsSchema,
  bikeModelSchema,
  errorSchema,
  listBikeModelsQuerySchema,
  listBikeModelsSchema,
  rentalPeriodSchema,
} from "@clube/contracts";
import type { Database } from "@clube/db";
import type { FastifyPluginAsyncZod } from "fastify-type-provider-zod";
import { assertValidPeriod, getBikeModel, isAvailable, listBikeModels } from "./service.ts";

interface Dependencies {
  db: Database;
  now: () => Date;
}

export const catalogRoutes: FastifyPluginAsyncZod<Dependencies> = async (app, { db, now }) => {
  app.get(
    "/bike-models",
    {
      config: { access: "public" },
      schema: {
        querystring: listBikeModelsQuerySchema,
        response: { 200: listBikeModelsSchema, 400: errorSchema },
      },
    },
    (request) => listBikeModels(db, request.query, now()),
  );

  app.get(
    "/bike-models/:slug",
    {
      config: { access: "public" },
      schema: {
        params: bikeModelParamsSchema,
        response: { 200: bikeModelSchema, 400: errorSchema, 404: errorSchema },
      },
    },
    (request) => getBikeModel(db, request.params.slug),
  );

  app.get(
    "/bike-models/:slug/availability",
    {
      config: { access: "public" },
      schema: {
        params: bikeModelParamsSchema,
        querystring: rentalPeriodSchema,
        response: { 200: availabilitySchema, 400: errorSchema, 404: errorSchema },
      },
    },
    async (request) => {
      assertValidPeriod(request.query, now());
      const { id } = await getBikeModel(db, request.params.slug);
      return { available: await isAvailable(db, id, request.query, now()) };
    },
  );
};
