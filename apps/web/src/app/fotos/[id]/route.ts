import { apiUrl } from "@/lib/api-url";

/** Foto enviada pelo painel. Foto trocada ganha outro endereço, por isso o cache é permanente. */
export async function GET(_request: Request, { params }: RouteContext<"/fotos/[id]">) {
  const { id } = await params;
  const response = await fetch(new URL(`/photos/${encodeURIComponent(id)}`, apiUrl()), {
    cache: "no-store",
    signal: AbortSignal.timeout(8_000),
  }).catch(() => null);
  if (!response?.ok) return new Response(null, { status: response?.status ?? 502 });
  return new Response(response.body, {
    headers: {
      "Content-Type": "image/webp",
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
}
