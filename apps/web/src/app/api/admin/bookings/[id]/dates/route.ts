import { forwardWithSession } from "@/lib/forward";

export async function PUT(
  request: Request,
  { params }: RouteContext<"/api/admin/bookings/[id]/dates">,
) {
  const { id } = await params;
  return forwardWithSession(request, `/admin/bookings/${encodeURIComponent(id)}/dates`);
}
