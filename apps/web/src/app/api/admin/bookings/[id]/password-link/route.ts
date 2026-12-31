import { forwardWithSession } from "@/lib/forward";

export async function POST(
  request: Request,
  { params }: RouteContext<"/api/admin/bookings/[id]/password-link">,
) {
  const { id } = await params;
  return forwardWithSession(request, `/admin/bookings/${encodeURIComponent(id)}/password-link`);
}
