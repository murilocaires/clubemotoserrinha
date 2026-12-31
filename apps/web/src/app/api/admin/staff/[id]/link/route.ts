import { forwardWithSession } from "@/lib/forward";

export async function POST(
  request: Request,
  { params }: RouteContext<"/api/admin/staff/[id]/link">,
) {
  const { id } = await params;
  return forwardWithSession(request, `/admin/staff/${encodeURIComponent(id)}/link`);
}
