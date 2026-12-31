import { forwardWithSession } from "@/lib/forward";

export async function DELETE(request: Request, { params }: RouteContext<"/api/admin/bikes/[id]">) {
  const { id } = await params;
  return forwardWithSession(request, `/admin/bikes/${encodeURIComponent(id)}`);
}
