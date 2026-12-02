import { BusinessShell } from "@/components/business/business-shell";
import { ComingSoonPage } from "@/components/coming-soon";

export default function BusinessAnalyticsPage() {
  return (
    <ComingSoonPage
      shell={BusinessShell}
      title="Store Analytics"
      message="Traffic and order insights will unlock here once storefront activity begins."
      backHref="/business"
      backLabel="Back to Business Dashboard"
    />
  );
}
