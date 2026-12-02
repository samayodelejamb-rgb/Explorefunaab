import { BusinessShell } from "@/components/business/business-shell";
import { ComingSoonPage } from "@/components/coming-soon";

export default function BusinessPromotionsPage() {
  return (
    <ComingSoonPage
      shell={BusinessShell}
      title="Promotions"
      message="Campaign discounts and featured vendor placements are coming soon."
      backHref="/business"
      backLabel="Back to Business Dashboard"
    />
  );
}
