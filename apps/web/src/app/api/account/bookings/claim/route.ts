import { forwardWithSession } from "@/lib/forward";

export const POST = (request: Request) => forwardWithSession(request, "/account/bookings/claim");
