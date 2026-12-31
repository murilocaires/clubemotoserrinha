import { forwardWithSession } from "@/lib/forward";

export async function POST(
  request: Request,
  { params }: RouteContext<"/api/account/bookings/[id]/cancel">,
) {
  const { id } = await params;
  return forwardWithSession(request, `/account/bookings/${encodeURIComponent(id)}/cancel`);
}
