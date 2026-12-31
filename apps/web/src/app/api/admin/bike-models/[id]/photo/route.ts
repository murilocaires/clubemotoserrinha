import { forwardWithSession } from "@/lib/forward";

/** Foto grande em internet de celular demora; menor que os 60 s do navegador. */
const PHOTO_TIMEOUT_MS = 55_000;

export async function POST(
  request: Request,
  { params }: RouteContext<"/api/admin/bike-models/[id]/photo">,
) {
  const { id } = await params;
  return forwardWithSession(
    request,
    `/admin/bike-models/${encodeURIComponent(id)}/photo`,
    PHOTO_TIMEOUT_MS,
  );
}
