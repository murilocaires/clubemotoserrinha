import {
  adminBookingDetailSchema,
  adminOverviewSchema,
  changeBookingSchema,
  changeDatesSchema,
  createCounterBookingSchema,
  createdBookingSchema,
  errorSchema,
  freeBikesQuerySchema,
  freeBikesSchema,
  idParamsSchema,
  latestBookingSchema,
  listAdminBookingsQuerySchema,
  listAdminBookingsSchema,
  updateContactSchema,
} from "@clube/contracts";
import type { Database } from "@clube/db";
import type { FastifyPluginAsyncZod } from "fastify-type-provider-zod";
import { currentUser } from "../../access.ts";
import { createCounterBooking, listFreeBikes } from "./counter.ts";
import { changeDates } from "./dates.ts";
import {
  changeBooking,
  changeContact,
  getBooking,
  getLatest,
  getOverview,
  listBookings,
} from "./service.ts";

interface Dependencies {
  db: Database;
  now: () => Date;
}

const errors = { 400: errorSchema, 401: errorSchema, 403: errorSchema, 404: errorSchema };

export const adminBookingRoutes: FastifyPluginAsyncZod<Dependencies> = async (app, { db, now }) => {
  app.get(
    "/admin/overview",
    {
      config: { access: "staff" },
      schema: { response: { 200: adminOverviewSchema, ...errors } },
    },
    () => getOverview(db, now()),
  );

  app.get(
    "/admin/bookings",
    {
      config: { access: "staff" },
      schema: {
        querystring: listAdminBookingsQuerySchema,
        response: { 200: listAdminBookingsSchema, ...errors },
      },
    },
    (request) => listBookings(db, request.query, now()),
  );

  app.get(
    "/admin/bookings/latest",
    {
      config: { access: "staff" },
      schema: { response: { 200: latestBookingSchema, ...errors } },
    },
    () => getLatest(db, now()),
  );

  app.get(
    "/admin/free-bikes",
    {
      config: { access: "staff" },
      schema: {
        querystring: freeBikesQuerySchema,
        response: { 200: freeBikesSchema, ...errors },
      },
    },
    (request) => listFreeBikes(db, request.query, now()),
  );

  app.post(
    "/admin/bookings",
    {
      config: { access: "staff" },
      schema: {
        body: createCounterBookingSchema,
        response: { 201: createdBookingSchema, ...errors, 409: errorSchema },
      },
    },
    async (request, reply) => {
      const context = { userId: currentUser(request).id, now: now() };
      return reply.status(201).send(await createCounterBooking(db, request.body, context));
    },
  );

  app.put(
    "/admin/bookings/:id/dates",
    {
      config: { access: "staff" },
      schema: {
        params: idParamsSchema,
        body: changeDatesSchema,
        response: { 200: adminBookingDetailSchema, ...errors, 409: errorSchema },
      },
    },
    (request) => {
      const context = { userId: currentUser(request).id, now: now() };
      return changeDates(db, request.params.id, request.body, context);
    },
  );

  app.get(
    "/admin/bookings/:id",
    {
      config: { access: "staff" },
      schema: { params: idParamsSchema, response: { 200: adminBookingDetailSchema, ...errors } },
    },
    (request) => getBooking(db, request.params.id, now()),
  );

  app.post(
    "/admin/bookings/:id/status",
    {
      config: { access: "staff" },
      schema: {
        params: idParamsSchema,
        body: changeBookingSchema,
        response: { 200: adminBookingDetailSchema, ...errors, 409: errorSchema },
      },
    },
    (request) =>
      changeBooking(db, request.params.id, request.body, {
        userId: currentUser(request).id,
        now: now(),
      }),
  );

  app.put(
    "/admin/bookings/:id/contact",
    {
      config: { access: "staff" },
      schema: {
        params: idParamsSchema,
        body: updateContactSchema,
        response: { 200: adminBookingDetailSchema, ...errors, 409: errorSchema },
      },
    },
    (request) => {
      const context = { userId: currentUser(request).id, now: now() };
      return changeContact(db, request.params.id, request.body, context);
    },
  );

  app.delete(
    "/admin/bookings/:id/contact",
    {
      config: { access: "staff" },
      schema: {
        params: idParamsSchema,
        response: { 200: adminBookingDetailSchema, ...errors, 409: errorSchema },
      },
    },
    (request) => {
      const context = { userId: currentUser(request).id, now: now() };
      return changeContact(db, request.params.id, null, context);
    },
  );
};
