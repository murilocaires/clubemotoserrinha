import "server-only";
import { accountSchema, listMyBookingsSchema, myBookingSchema } from "@clube/contracts";
import { redirect } from "next/navigation";
import { cache } from "react";
import { z } from "zod";
import { getSessionUser, read } from "./session-api";

/** Quem está na área do cliente; sem sessão de cliente, volta para "Entrar". */
export const requireCustomer = cache(async () => {
  const user = await getSessionUser();
  if (user?.role !== "CUSTOMER") redirect("/entrar");
  return user;
});

export const getAccount = cache(async () =>
  accountSchema.parse(await (await read("/account")).json()),
);

/** Para adiantar o preenchimento do pedido. Sem conta, ou em falha, a pessoa preenche. */
export async function findAccount() {
  try {
    const user = await getSessionUser();
    return user?.role === "CUSTOMER" ? await getAccount() : null;
  } catch {
    return null;
  }
}

export const listMyBookings = async (page: number) =>
  listMyBookingsSchema.parse(await (await read(`/account/bookings?page=${page}`)).json());

/** `null` quando não existe ou é de outra pessoa. */
export const getMyBooking = cache(async (id: string) => {
  if (!z.uuid().safeParse(id).success) return null;
  const response = await read(`/account/bookings/${id}`);
  if (response.status === 404) return null;
  return myBookingSchema.parse(await response.json());
});
