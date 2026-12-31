import { forwardToApi } from "@/lib/forward";

export const POST = (request: Request) => forwardToApi(request, "/bookings");
