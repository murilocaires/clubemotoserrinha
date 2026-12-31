import { LoadingMessage } from "@/components/loading-message";
import { PageSection } from "@/components/page-section";
import { home } from "@/content/home";

export default function Loading() {
  return (
    <PageSection>
      <LoadingMessage text={home.loading} />
    </PageSection>
  );
}
