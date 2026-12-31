import { LoadingMessage } from "@/components/loading-message";
import { account } from "@/content/account";

export default function Loading() {
  return <LoadingMessage text={account.loading} />;
}
