import { NotFoundMessage } from "@/components/not-found";
import { home } from "@/content/home";

export default function NotFound() {
  return <NotFoundMessage text={home.notFound} />;
}
