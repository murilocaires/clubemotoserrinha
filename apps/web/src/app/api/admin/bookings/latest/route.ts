import { forwardToApi } from "@/lib/forward";

/** Só leitura: o navegador não manda `Origin`, e outro site não consegue ler a resposta. */
export const GET = (request: Request) =>
  forwardToApi(request, "/admin/bookings/latest", { withSession: true });
