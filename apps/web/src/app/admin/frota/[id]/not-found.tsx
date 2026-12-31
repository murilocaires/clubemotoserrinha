import { PanelNotFound } from "@/components/common/not-found";
import { panel } from "@/content/panel";

export default function NotFound() {
  return <PanelNotFound text={panel.fleet.notFound} href="/admin/frota" />;
}
