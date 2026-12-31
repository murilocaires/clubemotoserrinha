import { PanelNotFound } from "@/components/admin/not-found";
import { panel } from "@/content/panel";

export default function NotFound() {
  return <PanelNotFound text={panel.booking.notFound} href="/admin/pedidos" />;
}
