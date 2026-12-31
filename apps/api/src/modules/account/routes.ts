import {
  accountSchema,
  claimBookingSchema,
  deleteAccountSchema,
  errorSchema,
  idParamsSchema,
  listMyBookingsQuerySchema,
  listMyBookingsSchema,
  myBookingSchema,
  updateAccountSchema,
} from "@clube/contracts";
import type { Database } from "@clube/db";
import type { FastifyPluginAsyncZod } from "fastify-type-provider-zod";
import { z } from "zod";
import { currentUser } from "../../access.ts";
import { confirmPassword } from "../auth/service.ts";
import { sessionCookie } from "../auth/session.ts";
import {
  cancelMyBooking,
  claimBooking,
  deleteAccount,
  getAccount,
  getMyBooking,
  listMyBookings,
  updateAccount,
} from "./service.ts";

interface Dependencies {
  db: Database;
  now: () => Date;
  hashSecret: string;
  secureCookies: boolean;
}

const errors = { 400: errorSchema, 401: errorSchema, 403: errorSchema };
const config = { access: "customer" } as const;

export const accountRoutes: FastifyPluginAsyncZod<Dependencies> = async (
  app,
  { db, now, hashSecret, secureCookies },
) => {
  app.get(
    "/account",
    { config, schema: { response: { 200: accountSchema, ...errors } } },
    (request) => getAccount(db, currentUser(request).id),
  );

  app.put(
    "/account",
    {
      config,
      schema: {
        body: updateAccountSchema,
        response: { 200: accountSchema, ...errors, 429: errorSchema },
      },
    },
    (request) => {
      const context = { now: now(), ip: request.ip, hashSecret };
      return updateAccount(db, currentUser(request), request.body, context);
    },
  );

  app.get(
    "/account/bookings",
    {
      config,
      schema: {
        querystring: listMyBookingsQuerySchema,
        response: { 200: listMyBookingsSchema, ...errors },
      },
    },
    (request) => listMyBookings(db, currentUser(request).id, request.query.page, now()),
  );

  app.get(
    "/account/bookings/:id",
    {
      config,
      schema: {
        params: idParamsSchema,
        response: { 200: myBookingSchema, ...errors, 404: errorSchema },
      },
    },
    (request) => getMyBooking(db, currentUser(request).id, request.params.id, now()),
  );

  app.post(
    "/account/bookings/:id/cancel",
    {
      config,
      schema: {
        params: idParamsSchema,
        response: { 200: myBookingSchema, ...errors, 404: errorSchema, 409: errorSchema },
      },
    },
    (request) => cancelMyBooking(db, currentUser(request).id, request.params.id, now()),
  );

  app.post(
    "/account/bookings/claim",
    {
      config,
      schema: {
        body: claimBookingSchema,
        response: { 204: z.null(), ...errors, 404: errorSchema },
      },
    },
    async (request, reply) => {
      const { idempotencyKey } = request.body;
      await claimBooking(db, currentUser(request).id, idempotencyKey, now());
      return reply.status(204).send(null);
    },
  );

  app.post(
    "/account/delete",
    {
      config,
      schema: {
        body: deleteAccountSchema,
        response: { 204: z.null(), ...errors, 409: errorSchema, 429: errorSchema },
      },
    },
    async (request, reply) => {
      const user = currentUser(request);
      const context = { now: now(), ip: request.ip, hashSecret };
      await confirmPassword(db, user, request.body.password, context);
      await deleteAccount(db, user.id, context.now);
      return reply.header("set-cookie", sessionCookie(null, secureCookies)).status(204).send(null);
    },
  );
};
