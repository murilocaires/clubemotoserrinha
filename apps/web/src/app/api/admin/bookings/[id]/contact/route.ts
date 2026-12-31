import { forwardWithSession } from "@/lib/forward";

export async function PUT(
  request: Request,
  { params }: RouteContext<"/api/admin/bookings/[id]/contact">,
) {
  const { id } = await params;
  return forwardWithSession(request, `/admin/bookings/${encodeURIComponent(id)}/contact`);
}

export { PUT as DELETE };
