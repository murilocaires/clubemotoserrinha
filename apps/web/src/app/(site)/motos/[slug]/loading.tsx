import { LoadingMessage } from "@/components/loading-message";
import { PageSection } from "@/components/page-section";
import { bike } from "@/content/bike";

export default function Loading() {
  return (
    <PageSection>
      <LoadingMessage text={bike.loading} />
    </PageSection>
  );
}
