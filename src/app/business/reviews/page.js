import { BusinessShell } from "@/components/business/business-shell";
import { ComingSoonPage } from "@/components/coming-soon";

export default function BusinessReviewsPage() {
  return (
    <ComingSoonPage
      shell={BusinessShell}
      title="Customer Reviews"
      message="Verified student reviews will appear here once ratings are turned on."
      backHref="/business"
      backLabel="Back to Business Dashboard"
    />
  );
}
