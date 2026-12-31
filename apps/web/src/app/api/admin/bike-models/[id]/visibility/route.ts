import { forwardWithSession } from "@/lib/forward";

export async function PUT(
  request: Request,
  { params }: RouteContext<"/api/admin/bike-models/[id]/visibility">,
) {
  const { id } = await params;
  return forwardWithSession(request, `/admin/bike-models/${encodeURIComponent(id)}/visibility`);
}
