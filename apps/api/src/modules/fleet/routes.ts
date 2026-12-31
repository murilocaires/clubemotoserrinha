import {
  addBikeSchema,
  adminBikeModelSchema,
  errorSchema,
  idParamsSchema,
  listAdminBikeModelsQuerySchema,
  listAdminBikeModelsSchema,
  MAX_PHOTO_BYTES,
  PHOTO_TYPES,
  saveBikeModelSchema,
  setBikeStatusSchema,
  setVisibilitySchema,
} from "@clube/contracts";
import type { Database } from "@clube/db";
import type { FastifyRequest } from "fastify";
import type { FastifyPluginAsyncZod } from "fastify-type-provider-zod";
import { z } from "zod";
import { currentUser } from "../../access.ts";
import {
  addBike,
  createModel,
  deleteBike,
  deleteModel,
  getModel,
  listModels,
  savePhoto,
  setBikeStatus,
  updateModel,
} from "./service.ts";

interface Dependencies {
  db: Database;
  now: () => Date;
}

const config = { access: "admin" } as const;
const errors = {
  400: errorSchema,
  401: errorSchema,
  403: errorSchema,
  404: errorSchema,
  409: errorSchema,
};
const modelResponse = { 200: adminBikeModelSchema, ...errors };

export const fleetRoutes: FastifyPluginAsyncZod<Dependencies> = async (app, { db, now }) => {
  const author = (request: FastifyRequest) => ({ userId: currentUser(request).id, now: now() });

  app.addContentTypeParser([...PHOTO_TYPES], { parseAs: "buffer" }, (_request, body, done) =>
    done(null, body),
  );

  app.get(
    "/admin/bike-models",
    {
      config,
      schema: {
        querystring: listAdminBikeModelsQuerySchema,
        response: { 200: listAdminBikeModelsSchema, ...errors },
      },
    },
    (request) => listModels(db, request.query.page),
  );

  app.get(
    "/admin/bike-models/:id",
    { config, schema: { params: idParamsSchema, response: modelResponse } },
    (request) => getModel(db, request.params.id),
  );

  app.post(
    "/admin/bike-models",
    {
      config,
      schema: { body: saveBikeModelSchema, response: { 201: adminBikeModelSchema, ...errors } },
    },
    async (request, reply) =>
      reply.status(201).send(await createModel(db, request.body, author(request))),
  );

  app.put(
    "/admin/bike-models/:id",
    {
      config,
      schema: { params: idParamsSchema, body: saveBikeModelSchema, response: modelResponse },
    },
    (request) => updateModel(db, request.params.id, request.body, author(request)),
  );

  app.put(
    "/admin/bike-models/:id/visibility",
    {
      config,
      schema: { params: idParamsSchema, body: setVisibilitySchema, response: modelResponse },
    },
    (request) => updateModel(db, request.params.id, request.body, author(request)),
  );

  app.delete(
    "/admin/bike-models/:id",
    { config, schema: { params: idParamsSchema, response: { 204: z.null(), ...errors } } },
    async (request, reply) => {
      await deleteModel(db, request.params.id, author(request));
      return reply.status(204).send(null);
    },
  );

  app.post(
    "/admin/bike-models/:id/photo",
    {
      config,
      bodyLimit: MAX_PHOTO_BYTES,
      schema: {
        params: idParamsSchema,
        body: z.instanceof(Buffer, { message: "Envie a foto em JPG, PNG ou WebP." }),
        response: { ...modelResponse, 413: errorSchema, 415: errorSchema },
      },
    },
    (request) => savePhoto(db, request.params.id, request.body, author(request)),
  );

  app.post(
    "/admin/bike-models/:id/bikes",
    {
      config,
      schema: {
        params: idParamsSchema,
        body: addBikeSchema,
        response: { 201: adminBikeModelSchema, ...errors },
      },
    },
    async (request, reply) =>
      reply.status(201).send(await addBike(db, request.params.id, request.body, author(request))),
  );

  app.put(
    "/admin/bikes/:id/status",
    {
      config,
      schema: { params: idParamsSchema, body: setBikeStatusSchema, response: modelResponse },
    },
    (request) => setBikeStatus(db, request.params.id, request.body.status, author(request)),
  );

  app.delete(
    "/admin/bikes/:id",
    { config, schema: { params: idParamsSchema, response: modelResponse } },
    (request) => deleteBike(db, request.params.id, author(request)),
  );
};
