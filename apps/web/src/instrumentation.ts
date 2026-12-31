import { apiUrl } from "./lib/api-url";

/** Falha na partida, e não na primeira visita, se faltar configuração. */
export function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  apiUrl();
}
