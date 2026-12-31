import { type ChangeBooking, errorSchema, type Login } from "@clube/contracts";
import { panel } from "@/content/panel";
import { request } from "./request";

export type WriteResult =
  | { kind: "done" }
  /** A sessão acabou. Ao entrar, quer dizer e-mail ou senha errados. */
  | { kind: "unauthenticated"; message: string }
  | { kind: "refused"; message: string; fields: Record<string, string> }
  /** Sem resposta confiável: a mudança pode ter sido feita. */
  | { kind: "failed" };

async function send(url: string, payload?: unknown): Promise<WriteResult> {
  try {
    const { response, body } = await request(url, {
      method: "POST",
      ...(payload !== undefined && {
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      }),
    });
    if (response.ok) return { kind: "done" };
    if (response.status >= 500) return { kind: "failed" };
    const { message = panel.errors.refused, fields = {} } = errorSchema.safeParse(body).data ?? {};
    if (response.status === 401) return { kind: "unauthenticated", message };
    return { kind: "refused", message, fields };
  } catch {
    return { kind: "failed" };
  }
}

export const signIn = (credentials: Login) => send("/api/auth/login", credentials);

export const signOut = () => send("/api/auth/logout");

export const changeBooking = (id: string, change: ChangeBooking) =>
  send(`/api/admin/bookings/${id}/status`, change);
