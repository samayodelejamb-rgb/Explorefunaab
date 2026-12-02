"use client";

import { useState } from "react";
import Link from "next/link";
import { Store, Check, X, Ban, RotateCcw, ChevronRight } from "lucide-react";
import { AdminShell } from "@/components/admin/admin-shell";
import { PageHeader } from "@/components/page-header";
import { useAdminStore } from "@/lib/admin-store";

const FILTERS = ["All", "Pending", "Approved", "Suspended"];

const STATUS_STYLES = {
  pending: "bg-tagyellow-bg text-tagyellow-text",
  approved: "bg-taggreen-bg text-taggreen-text",
  suspended: "bg-tagred-bg text-tagred-text",
};

export default function AdminBusinessesPage() {
  const { businesses, setBusinessStatus } = useAdminStore();
  const [filter, setFilter] = useState("All");

  const visible =
    filter === "All" ? businesses : businesses.filter((b) => b.status === filter.toLowerCase());

  return (
    <AdminShell>
      <PageHeader title="Businesses" subtitle="Approve, verify, and manage vendor accounts" />

      <div className="p-4 lg:p-6">
        <div className="scroll-row mb-5 flex gap-2 overflow-x-auto pb-1">
          {FILTERS.map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`shrink-0 rounded-full border px-3 py-1.5 text-xs font-medium transition ${
                filter === f
                  ? "border-brand-800 bg-brand-800 text-white"
                  : "border-line bg-surface text-ink-soft hover:border-brand-300"
              }`}
            >
              {f}
            </button>
          ))}
        </div>

        <div className="flex flex-col divide-y divide-line rounded-2xl border border-line bg-surface">
          {visible.map((b) => (
            <div key={b.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
              <Link href={`/admin/businesses/${b.id}`} className="flex flex-1 items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
                  <Store className="h-4 w-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-ink hover:text-brand-700">{b.name}</p>
                  <p className="text-xs text-ink-faint">
                    {b.category} · {b.location}
                  </p>
                  <p className="text-xs text-ink-faint">
                    {b.phone} · Submitted {b.submittedAt}
                  </p>
                </div>
                <ChevronRight className="h-4 w-4 shrink-0 text-ink-faint" />
              </Link>

              <div className="flex items-center gap-2">
                <span className={`rounded-md px-2 py-0.5 text-[11px] font-medium capitalize ${STATUS_STYLES[b.status]}`}>
                  {b.status}
                </span>

                {b.status === "pending" && (
                  <>
                    <button
                      onClick={() => setBusinessStatus(b.id, "approved", "Approved")}
                      className="flex items-center gap-1 rounded-full bg-brand-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-700"
                    >
                      <Check className="h-3.5 w-3.5" /> Approve
                    </button>
                    <button
                      onClick={() => setBusinessStatus(b.id, "suspended", "Rejected")}
                      className="flex items-center gap-1 rounded-full border border-line px-3 py-1.5 text-xs font-medium text-ink-soft hover:border-red-300 hover:text-red-600"
                    >
                      <X className="h-3.5 w-3.5" /> Reject
                    </button>
                  </>
                )}

                {b.status === "approved" && (
                  <button
                    onClick={() => setBusinessStatus(b.id, "suspended", "Suspended")}
                    className="flex items-center gap-1 rounded-full border border-line px-3 py-1.5 text-xs font-medium text-ink-soft hover:border-red-300 hover:text-red-600"
                  >
                    <Ban className="h-3.5 w-3.5" /> Suspend
                  </button>
                )}

                {b.status === "suspended" && (
                  <button
                    onClick={() => setBusinessStatus(b.id, "approved", "Reinstated")}
                    className="flex items-center gap-1 rounded-full bg-brand-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-700"
                  >
                    <RotateCcw className="h-3.5 w-3.5" /> Reinstate
                  </button>
                )}
              </div>
            </div>
          ))}

          {visible.length === 0 && (
            <p className="py-10 text-center text-sm text-ink-faint">No {filter.toLowerCase()} businesses.</p>
          )}
        </div>
      </div>
    </AdminShell>
  );
}
