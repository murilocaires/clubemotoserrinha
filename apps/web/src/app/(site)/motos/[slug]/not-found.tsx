import { NotFoundMessage } from "@/components/not-found";
import { bike } from "@/content/bike";

export default function NotFound() {
  return <NotFoundMessage text={bike.notFound} />;
}
