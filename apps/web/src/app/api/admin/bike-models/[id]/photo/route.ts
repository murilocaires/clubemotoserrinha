import { MAX_PHOTO_BYTES } from "@clube/contracts";
import { panel } from "@/content/panel";
import { errorResponse, forwardWithSession } from "@/lib/forward";

/** Foto grande em internet de celular demora; menor que os 60 s do navegador. */
const PHOTO_TIMEOUT_MS = 55_000;

export async function POST(
  request: Request,
  { params }: RouteContext<"/api/admin/bike-models/[id]/photo">,
) {
  // Acima disso a api corta o envio no meio e a pessoa veria "sem conexão".
  if (Number(request.headers.get("content-length")) > MAX_PHOTO_BYTES) {
    return errorResponse(413, "INVALID_INPUT", panel.model.photoInvalid);
  }
  const { id } = await params;
  return forwardWithSession(
    request,
    `/admin/bike-models/${encodeURIComponent(id)}/photo`,
    PHOTO_TIMEOUT_MS,
  );
}
