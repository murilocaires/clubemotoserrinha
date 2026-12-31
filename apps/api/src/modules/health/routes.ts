import { healthSchema } from "@clube/contracts";
import type { Database } from "@clube/db";
import type { FastifyPluginAsyncZod } from "fastify-type-provider-zod";

export const healthRoutes: FastifyPluginAsyncZod<{ db: Database }> = async (app, { db }) => {
  app.get(
    "/health",
    {
      config: { access: "public" },
      schema: { response: { 200: healthSchema, 503: healthSchema } },
    },
    async (request, reply) => {
      try {
        await db.$queryRaw`SELECT 1`;
        return { status: "ok" as const };
      } catch (err) {
        request.log.error({ err }, "banco indisponível");
        return reply.status(503).send({ status: "unavailable" });
      }
    },
  );
};
