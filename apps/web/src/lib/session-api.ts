import "server-only";
import { type SessionUser, sessionUserSchema } from "@clube/contracts";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { apiUrl } from "./api-url";

async function requestWithSession(path: string): Promise<Response> {
  return fetch(new URL(path, apiUrl()), {
    headers: { Cookie: (await cookies()).toString() },
    cache: "no-store",
    signal: AbortSignal.timeout(8_000),
  });
}

/** Leva a "Entrar" quem não pode ver. É conveniência: quem protege o dado é a api. */
export async function read(path: string): Promise<Response> {
  const response = await requestWithSession(path);
  if (response.status === 401 || response.status === 403) redirect("/entrar");
  if (!response.ok && response.status !== 404) {
    throw new Error(`A api respondeu ${response.status}`);
  }
  return response;
}

/** `null` sem sessão válida. */
export const getSessionUser = cache(async (): Promise<SessionUser | null> => {
  const response = await requestWithSession("/auth/me");
  if (response.status === 401) return null;
  if (!response.ok) throw new Error(`A api respondeu ${response.status}`);
  return sessionUserSchema.parse(await response.json());
});
