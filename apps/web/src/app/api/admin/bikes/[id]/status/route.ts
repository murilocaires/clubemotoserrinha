import { forwardWithSession } from "@/lib/forward";

export async function PUT(
  request: Request,
  { params }: RouteContext<"/api/admin/bikes/[id]/status">,
) {
  const { id } = await params;
  return forwardWithSession(request, `/admin/bikes/${encodeURIComponent(id)}/status`);
}
