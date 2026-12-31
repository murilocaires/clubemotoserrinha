import {
  adminBikeModelSchema,
  type BikeStatus,
  type ChangeBooking,
  type ChangePassword,
  type CreateCounterBooking,
  type CreatePasswordLink,
  type CreateStaff,
  createdBookingSchema,
  errorSchema,
  type LatestBooking,
  type Login,
  latestBookingSchema,
  type Register,
  type RentalPeriod,
  type ResetPassword,
  type saveBikeModelSchema,
  type UpdateAccount,
  type UpdateContact,
  type UpdateStaff,
} from "@clube/contracts";
import type { z } from "zod";
import { panel } from "@/content/panel";
import { request } from "./request";

export type WriteResult =
  | { kind: "done"; body: unknown }
  /** A sessão acabou. Ao entrar, quer dizer e-mail ou senha errados. */
  | { kind: "unauthenticated"; message: string }
  | { kind: "refused"; message: string; fields: Record<string, string> }
  /** Sem resposta confiável: a mudança pode ter sido feita. */
  | { kind: "failed" };

type Method = "POST" | "PUT" | "DELETE";

async function send(method: Method, url: string, payload?: unknown): Promise<WriteResult> {
  const isFile = payload instanceof Blob;
  const init: RequestInit = { method };
  if (payload !== undefined) {
    init.headers = { "Content-Type": isFile ? payload.type : "application/json" };
    init.body = isFile ? payload : JSON.stringify(payload);
  }
  try {
    const options = isFile ? { timeoutMs: 60_000 } : {};
    const { response, body } = await request(url, init, options);
    if (response.ok) return { kind: "done", body };
    if (response.status >= 500) return { kind: "failed" };
    const { message = panel.errors.refused, fields = {} } = errorSchema.safeParse(body).data ?? {};
    if (response.status === 401) return { kind: "unauthenticated", message };
    return { kind: "refused", message, fields };
  } catch {
    return { kind: "failed" };
  }
}

export const signIn = (credentials: Login) => send("POST", "/api/auth/login", credentials);
export const register = (data: Register) => send("POST", "/api/auth/register", data);
export const resetPassword = (data: ResetPassword) =>
  send("POST", "/api/auth/reset-password", data);
export const updateAccount = (data: UpdateAccount) => send("PUT", "/api/account", data);
export const deleteAccount = (password: string) =>
  send("POST", "/api/account/delete", { password });
export const claimBooking = (idempotencyKey: string) =>
  send("POST", "/api/account/bookings/claim", { idempotencyKey });
export const cancelMyBooking = (id: string) => send("POST", `/api/account/bookings/${id}/cancel`);
export const createPasswordLink = (target: CreatePasswordLink) =>
  send("POST", "/api/admin/password-link", target);
export const updateContact = (bookingId: string, contact: UpdateContact) =>
  send("PUT", `/api/admin/bookings/${bookingId}/contact`, contact);
export const eraseContact = (bookingId: string) =>
  send("DELETE", `/api/admin/bookings/${bookingId}/contact`);
export const signOut = () => send("POST", "/api/auth/logout");
export const changePassword = (passwords: ChangePassword) =>
  send("POST", "/api/auth/password", passwords);
export const searchCustomers = (search: string, page: number) =>
  send("POST", "/api/admin/customers/search", { search, page });
export const changeBooking = (id: string, change: ChangeBooking) =>
  send("POST", `/api/admin/bookings/${id}/status`, change);

export const changeDates = (id: string, period: RentalPeriod) =>
  send("PUT", `/api/admin/bookings/${id}/dates`, period);
export const createCounterBooking = (input: CreateCounterBooking) =>
  send("POST", "/api/admin/bookings", input);
export const createdBookingId = (body: unknown): string | undefined =>
  createdBookingSchema.safeParse(body).data?.id;

/** `null` quando não deu para saber agora; `"signedOut"` quando a sessão acabou. */
export async function getLatestBooking(): Promise<LatestBooking | "signedOut" | null> {
  try {
    const { response, body } = await request("/api/admin/bookings/latest", {});
    if (response.status === 401 || response.status === 403) return "signedOut";
    return latestBookingSchema.safeParse(body).data ?? null;
  } catch {
    return null;
  }
}

const staff = "/api/admin/staff";
export const createStaff = (input: CreateStaff) => send("POST", staff, input);
export const updateStaff = (id: string, input: UpdateStaff) => send("PUT", `${staff}/${id}`, input);
export const createStaffLink = (id: string, password: string) =>
  send("POST", `${staff}/${id}/link`, { password });

const models = "/api/admin/bike-models";
type ModelInput = z.input<typeof saveBikeModelSchema>;

export const createModel = (input: ModelInput) => send("POST", models, input);
export const updateModel = (id: string, input: ModelInput) => send("PUT", `${models}/${id}`, input);
export const deleteModel = (id: string) => send("DELETE", `${models}/${id}`);
export const setVisibility = (id: string, isActive: boolean) =>
  send("PUT", `${models}/${id}/visibility`, { isActive });
export const sendPhoto = (id: string, file: File) => send("POST", `${models}/${id}/photo`, file);
export const addBike = (modelId: string, plate: string) =>
  send("POST", `${models}/${modelId}/bikes`, { plate });
export const setBikeStatus = (id: string, status: BikeStatus) =>
  send("PUT", `/api/admin/bikes/${id}/status`, { status });
export const deleteBike = (id: string) => send("DELETE", `/api/admin/bikes/${id}`);

/** Id do modelo devolvido pelo cadastro. */
export const createdId = (body: unknown): string | undefined =>
  adminBikeModelSchema.safeParse(body).data?.id;
