"use client";

import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Store, Check, X, Ban, RotateCcw, ScrollText } from "lucide-react";
import { AdminShell } from "@/components/admin/admin-shell";
import { useAdminStore } from "@/lib/admin-store";

const STATUS_STYLES = {
  pending: "bg-tagyellow-bg text-tagyellow-text",
  approved: "bg-taggreen-bg text-taggreen-text",
  suspended: "bg-tagred-bg text-tagred-text",
};

export default function AdminBusinessDetailPage() {
  const { id } = useParams();
  const router = useRouter();
  const { businesses, setBusinessStatus, auditLog } = useAdminStore();

  const business = businesses.find((b) => b.id === id);
  const history = business
    ? auditLog.filter((entry) => entry.target === `Business: ${business.name}`)
    : [];

  if (!business) {
    return (
      <AdminShell>
        <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3 px-6 text-center">
          <p className="text-sm font-medium text-ink">Business not found.</p>
          <Link href="/admin/businesses" className="text-sm font-medium text-brand-600 hover:text-brand-700">
            Back to Businesses
          </Link>
        </div>
      </AdminShell>
    );
  }

  return (
    <AdminShell>
      <div className="border-b border-line bg-surface px-4 py-6 lg:px-6">
        <button
          onClick={() => router.push("/admin/businesses")}
          className="mb-4 flex items-center gap-1.5 text-sm font-medium text-ink-soft hover:text-brand-700"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Businesses
        </button>

        <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
              <Store className="h-6 w-6" />
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-display text-xl font-semibold text-ink">{business.name}</h1>
                <span className={`rounded-md px-2 py-0.5 text-[11px] font-medium capitalize ${STATUS_STYLES[business.status]}`}>
                  {business.status}
                </span>
              </div>
              <p className="text-sm text-ink-soft">{business.category}</p>
            </div>
          </div>

          <div className="flex shrink-0 gap-2">
            {business.status === "pending" && (
              <>
                <button
                  onClick={() => setBusinessStatus(business.id, "approved", "Approved")}
                  className="flex items-center gap-1 rounded-full bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700"
                >
                  <Check className="h-4 w-4" /> Approve
                </button>
                <button
                  onClick={() => setBusinessStatus(business.id, "suspended", "Rejected")}
                  className="flex items-center gap-1 rounded-full border border-line px-4 py-2 text-sm font-medium text-ink-soft hover:border-red-300 hover:text-red-600"
                >
                  <X className="h-4 w-4" /> Reject
                </button>
              </>
            )}
            {business.status === "approved" && (
              <button
                onClick={() => setBusinessStatus(business.id, "suspended", "Suspended")}
                className="flex items-center gap-1 rounded-full border border-line px-4 py-2 text-sm font-medium text-ink-soft hover:border-red-300 hover:text-red-600"
              >
                <Ban className="h-4 w-4" /> Suspend
              </button>
            )}
            {business.status === "suspended" && (
              <button
                onClick={() => setBusinessStatus(business.id, "approved", "Reinstated")}
                className="flex items-center gap-1 rounded-full bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700"
              >
                <RotateCcw className="h-4 w-4" /> Reinstate
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="grid gap-6 p-4 lg:grid-cols-[1fr_320px] lg:gap-6 lg:p-6">
        <div className="flex flex-col gap-6">
          <section className="rounded-2xl border border-line bg-surface p-5">
            <h2 className="font-display mb-4 text-base font-semibold text-ink">Business Details</h2>
            <dl className="flex flex-col divide-y divide-line text-sm">
              <div className="flex items-center justify-between py-2.5 first:pt-0">
                <dt className="text-ink-faint">Phone</dt>
                <dd className="font-medium text-ink">{business.phone}</dd>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-ink-faint">Location</dt>
                <dd className="font-medium text-ink">{business.location}</dd>
              </div>
              <div className="flex items-center justify-between py-2.5 last:pb-0">
                <dt className="text-ink-faint">Submitted</dt>
                <dd className="font-medium text-ink">{business.submittedAt}</dd>
              </div>
            </dl>
          </section>

          <section className="rounded-2xl border border-line bg-surface p-5">
            <h2 className="font-display mb-4 text-base font-semibold text-ink">Action History</h2>
            <div className="flex flex-col divide-y divide-line">
              {history.map((entry) => (
                <div key={entry.id} className="flex items-start gap-3 py-3 first:pt-0 last:pb-0">
                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
                    <ScrollText className="h-3.5 w-3.5" />
                  </span>
                  <div>
                    <p className="text-sm text-ink">
                      <span className="font-semibold">{entry.actor}</span> {entry.action.toLowerCase()} this business
                    </p>
                    <p className="text-xs text-ink-faint">{entry.at}</p>
                  </div>
                </div>
              ))}
              {history.length === 0 && (
                <p className="py-4 text-center text-sm text-ink-faint">No actions recorded yet.</p>
              )}
            </div>
          </section>
        </div>

        <div className="flex flex-col gap-6">
          <section className="rounded-2xl border border-line bg-surface p-5">
            <h2 className="font-display mb-4 text-base font-semibold text-ink">Marketplace Listing</h2>
            {business.status === "approved" ? (
              <div className="flex flex-col gap-2 text-sm">
                <p className={business.isOpen ? "text-brand-600" : "text-ink-faint"}>
                  {business.isOpen ? "Open" : "Closed"}
                  {business.hours ? ` · ${business.hours}` : ""}
                </p>
                <p className="text-ink-soft">
                  {business.productsCount} product{business.productsCount === 1 ? "" : "s"} listed
                </p>
                <p className="text-ink-faint">{business.verified ? "Verified on Marketplace" : "Not yet verified"}</p>
                {business.description && <p className="pt-1 text-xs text-ink-soft">{business.description}</p>}
              </div>
            ) : (
              <p className="text-sm text-ink-faint">Not published on Marketplace while {business.status}.</p>
            )}
          </section>
        </div>
      </div>
    </AdminShell>
  );
}
