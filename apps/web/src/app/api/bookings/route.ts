import { forwardWithSession } from "@/lib/forward";

/** Leva a sessão, se houver, para o pedido entrar na conta de quem pediu. */
export const POST = (request: Request) => forwardWithSession(request, "/bookings");
