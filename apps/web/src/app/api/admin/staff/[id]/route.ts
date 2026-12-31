import { forwardWithSession } from "@/lib/forward";

export async function PUT(request: Request, { params }: RouteContext<"/api/admin/staff/[id]">) {
  const { id } = await params;
  return forwardWithSession(request, `/admin/staff/${encodeURIComponent(id)}`);
}
