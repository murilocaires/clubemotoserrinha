import "server-only";
import {
  adminBikeModelSchema,
  adminBookingDetailSchema,
  adminOverviewSchema,
  agendaSchema,
  type BookingStatus,
  listAdminBikeModelsSchema,
  listAdminBookingsSchema,
  listAuditSchema,
  type SessionUser,
} from "@clube/contracts";
import { redirect } from "next/navigation";
import { cache } from "react";
import { z } from "zod";
import { getSessionUser, read } from "./session-api";

/** Quem está no painel; sem sessão de administrador, volta para "Entrar". */
export const requireAdmin = cache(async (): Promise<SessionUser> => {
  const user = await getSessionUser();
  if (user?.role !== "ADMIN") redirect("/entrar");
  return user;
});

/** Menu e página inicial dividem a mesma busca. */
export const getOverview = cache(async () =>
  adminOverviewSchema.parse(await (await read("/admin/overview")).json()),
);

export async function listBookings({ status, page }: { status?: BookingStatus; page: number }) {
  const query = new URLSearchParams({ page: String(page), ...(status && { status }) });
  return listAdminBookingsSchema.parse(await (await read(`/admin/bookings?${query}`)).json());
}

/** `null` quando não existe. Metadados e página dividem a mesma busca. */
const findById = <T>(resource: string, schema: z.ZodType<T>) =>
  cache(async (id: string): Promise<T | null> => {
    if (!z.uuid().safeParse(id).success) return null;
    const response = await read(`/admin/${resource}/${id}`);
    if (response.status === 404) return null;
    return schema.parse(await response.json());
  });

export const getBooking = findById("bookings", adminBookingDetailSchema);
export const getFleetModel = findById("bike-models", adminBikeModelSchema);

export const listFleet = async (page: number) =>
  listAdminBikeModelsSchema.parse(await (await read(`/admin/bike-models?page=${page}`)).json());

export async function getAgenda(startDate: string, page: number) {
  const query = new URLSearchParams({ startDate, page: String(page) });
  return agendaSchema.parse(await (await read(`/admin/agenda?${query}`)).json());
}

export const listAudit = async (page: number) =>
  listAuditSchema.parse(await (await read(`/admin/audit?page=${page}`)).json());
