import Link from "next/link";
import { Hourglass } from "lucide-react";
import { PageHeader } from "@/components/page-header";

// The card shown where a switched-off feature used to be.
export function ComingSoonCard({ title, message, backHref = "/", backLabel = "Back to home" }) {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-3 px-4 py-16 text-center">
      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-50 text-brand-600">
        <Hourglass className="h-6 w-6" />
      </span>
      <h2 className="font-display text-lg font-semibold text-ink">{title}</h2>
      <p className="text-sm text-ink-soft">{message}</p>
      <Link
        href={backHref}
        className="mt-2 rounded-full bg-brand-600 px-5 py-2 text-sm font-semibold text-white hover:bg-brand-700"
      >
        {backLabel}
      </Link>
    </div>
  );
}

// A whole page (inside whichever shell the area uses) for a switched-off route.
export function ComingSoonPage({ shell: Shell, title, message, backHref, backLabel }) {
  return (
    <Shell>
      <PageHeader eyebrow="Coming soon" title={title} />
      <ComingSoonCard title="Not open just yet" message={message} backHref={backHref} backLabel={backLabel} />
    </Shell>
  );
}
