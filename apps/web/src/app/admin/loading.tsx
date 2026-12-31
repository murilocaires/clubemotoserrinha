import { LoadingMessage } from "@/components/loading-message";
import { panel } from "@/content/panel";

export default function Loading() {
  return <LoadingMessage text={panel.loading} />;
}
