import { LoadingMessage } from "@/components/loading-message";
import { PageSection } from "@/components/page-section";
import { catalog } from "@/content/catalog";

export default function Loading() {
  return (
    <PageSection>
      <LoadingMessage text={catalog.loading} />
    </PageSection>
  );
}
