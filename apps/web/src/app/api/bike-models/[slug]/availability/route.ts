import { slugSchema } from "@clube/contracts";
import type { NextRequest } from "next/server";
import { bike } from "@/content/bike";
import { errorResponse, forwardToApi } from "@/lib/forward";

export async function GET(
  request: NextRequest,
  { params }: RouteContext<"/api/bike-models/[slug]/availability">,
) {
  // Sem esta checagem, um slug como ".." alcançaria outra rota da api.
  const slug = slugSchema.safeParse((await params).slug);
  if (!slug.success) return errorResponse(404, "NOT_FOUND", bike.notFound.title);
  return forwardToApi(request, `/bike-models/${slug.data}/availability${request.nextUrl.search}`);
}
