import { type NextRequest, NextResponse } from "next/server";
import { contentSecurityPolicy } from "@/lib/security";

/** Um código novo por resposta: só os scripts que o Next pôs na página rodam. */
export function proxy(request: NextRequest) {
  const nonce = btoa(crypto.randomUUID());
  const policy = contentSecurityPolicy(nonce, process.env.NODE_ENV === "development");
  const headers = new Headers(request.headers);
  // O Next lê o código daqui para marcar os próprios scripts.
  headers.set("Content-Security-Policy", policy);
  const response = NextResponse.next({ request: { headers } });
  response.headers.set("Content-Security-Policy", policy);
  return response;
}

export const config = {
  matcher: ["/((?!api/|_next/|images/|fotos/|icon.svg).*)"],
};
