import { BusinessShell } from "@/components/business/business-shell";
import { ComingSoonPage } from "@/components/coming-soon";

export default function BusinessOrdersPage() {
  return (
    <ComingSoonPage
      shell={BusinessShell}
      title="Orders & Bookings"
      message="Direct in-app student orders and bookings will launch here once marketplace checkout goes live."
      backHref="/business"
      backLabel="Back to Business Dashboard"
    />
  );
}
