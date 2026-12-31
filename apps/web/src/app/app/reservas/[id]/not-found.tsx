import { PanelNotFound } from "@/components/common/not-found";
import { account } from "@/content/account";

export default function NotFound() {
  return <PanelNotFound text={account.booking.notFound} href="/app" />;
}
