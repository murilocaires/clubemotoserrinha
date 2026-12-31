import {
  adminBookingDetailSchema,
  adminOverviewSchema,
  changeBookingSchema,
  errorSchema,
  idParamsSchema,
  listAdminBookingsQuerySchema,
  listAdminBookingsSchema,
  updateContactSchema,
} from "@clube/contracts";
import type { Database } from "@clube/db";
import type { FastifyPluginAsyncZod } from "fastify-type-provider-zod";
import { currentUser } from "../../access.ts";
import { changeBooking, changeContact, getBooking, getOverview, listBookings } from "./service.ts";

interface Dependencies {
  db: Database;
  now: () => Date;
}

const errors = { 400: errorSchema, 401: errorSchema, 403: errorSchema, 404: errorSchema };

export const adminBookingRoutes: FastifyPluginAsyncZod<Dependencies> = async (app, { db, now }) => {
  app.get(
    "/admin/overview",
    {
      config: { access: "admin" },
      schema: { response: { 200: adminOverviewSchema, ...errors } },
    },
    () => getOverview(db, now()),
  );

  app.get(
    "/admin/bookings",
    {
      config: { access: "admin" },
      schema: {
        querystring: listAdminBookingsQuerySchema,
        response: { 200: listAdminBookingsSchema, ...errors },
      },
    },
    (request) => listBookings(db, request.query, now()),
  );

  app.get(
    "/admin/bookings/:id",
    {
      config: { access: "admin" },
      schema: { params: idParamsSchema, response: { 200: adminBookingDetailSchema, ...errors } },
    },
    (request) => getBooking(db, request.params.id, now()),
  );

  app.post(
    "/admin/bookings/:id/status",
    {
      config: { access: "admin" },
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
      config: { access: "admin" },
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
      config: { access: "admin" },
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
