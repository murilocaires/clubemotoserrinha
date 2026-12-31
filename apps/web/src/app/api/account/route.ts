import { forwardWithSession } from "@/lib/forward";

export const PUT = (request: Request) => forwardWithSession(request, "/account");
