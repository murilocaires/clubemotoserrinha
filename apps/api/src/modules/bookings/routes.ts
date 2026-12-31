import {
  bookingReceiptSchema,
  createBookingConflictSchema,
  createBookingSchema,
  errorSchema,
} from "@clube/contracts";
import type { Database } from "@clube/db";
import type { FastifyPluginAsyncZod } from "fastify-type-provider-zod";
import { hashIp } from "./ip.ts";
import { createBooking } from "./service.ts";

interface Dependencies {
  db: Database;
  now: () => Date;
  ipHashSecret: string;
}

export const bookingRoutes: FastifyPluginAsyncZod<Dependencies> = async (
  app,
  { db, now, ipHashSecret },
) => {
  app.post(
    "/bookings",
    {
      config: { access: "optional" },
      schema: {
        body: createBookingSchema,
        response: {
          201: bookingReceiptSchema,
          400: errorSchema,
          404: errorSchema,
          409: createBookingConflictSchema,
          429: errorSchema,
        },
      },
    },
    async (request, reply) => {
      const ipHash = hashIp(request.ip, ipHashSecret);
      const customerId = request.user?.role === "CUSTOMER" ? request.user.id : null;
      const receipt = await createBooking(db, request.body, { now, ipHash, customerId });
      return reply.status(201).send(receipt);
    },
  );
};
