import { forwardWithSession } from "@/lib/forward";

export async function PUT(
  request: Request,
  { params }: RouteContext<"/api/admin/bike-models/[id]">,
) {
  const { id } = await params;
  return forwardWithSession(request, `/admin/bike-models/${encodeURIComponent(id)}`);
}

export async function DELETE(
  request: Request,
  { params }: RouteContext<"/api/admin/bike-models/[id]">,
) {
  const { id } = await params;
  return forwardWithSession(request, `/admin/bike-models/${encodeURIComponent(id)}`);
}
