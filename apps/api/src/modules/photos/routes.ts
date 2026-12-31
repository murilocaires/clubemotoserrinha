import { errorSchema, idParamsSchema } from "@clube/contracts";
import type { Database } from "@clube/db";
import type { FastifyPluginAsyncZod } from "fastify-type-provider-zod";
import { z } from "zod";
import { HttpError } from "../../errors.ts";

export const photoRoutes: FastifyPluginAsyncZod<{ db: Database }> = async (app, { db }) => {
  app.get(
    "/photos/:id",
    {
      config: { access: "public" },
      schema: {
        params: idParamsSchema,
        response: { 200: z.instanceof(Buffer), 400: errorSchema, 404: errorSchema },
      },
    },
    async (request, reply) => {
      const photo = await db.photo.findUnique({
        where: { id: request.params.id },
        select: { data: true },
      });
      if (!photo) throw new HttpError(404, "NOT_FOUND", "Foto não encontrada.");
      return reply
        .type("image/webp")
        .header("cache-control", "public, max-age=31536000, immutable")
        .send(Buffer.from(photo.data));
    },
  );
};
