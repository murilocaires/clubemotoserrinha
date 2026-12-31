import { forwardWithSession } from "@/lib/forward";

export async function POST(
  request: Request,
  { params }: RouteContext<"/api/admin/bike-models/[id]/bikes">,
) {
  const { id } = await params;
  return forwardWithSession(request, `/admin/bike-models/${encodeURIComponent(id)}/bikes`);
}
