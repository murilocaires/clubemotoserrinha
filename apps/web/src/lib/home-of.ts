import type { UserRole } from "@clube/contracts";

/** Onde cada conta começa. */
export const homeOf = (role: UserRole): string => (role === "ADMIN" ? "/admin" : "/app");
