"use client";

import Link from "next/link";
import { Store, Flag, ScrollText, ArrowRight } from "lucide-react";
import { AdminShell } from "@/components/admin/admin-shell";
import { PageHeader } from "@/components/page-header";
import { SectionHeader } from "@/components/home/section-header";
import { useReports } from "@/lib/reports-context";
import { useAdminStore } from "@/lib/admin-store";
import { FEATURES } from "@/lib/features";

export default function AdminDashboardPage() {
  const { reports } = useReports();
  const { businesses, users, courseMaterials, auditLog } = useAdminStore();
  const pending = businesses.filter((b) => b.status === "pending");
  const verifiedCount = businesses.filter((b) => b.verified || b.status === "approved").length;
  const openReports = reports.filter((r) => r.status === "open");
  const recentActivity = auditLog.slice(0, 5);

  const liveStats = [
    { label: "Total Users", value: users.length },
    { label: "Verified Businesses", value: verifiedCount },
    { label: "Course Materials", value: courseMaterials.length },
    { label: "Open Reports", value: openReports.length },
  ];

  return (
    <AdminShell>
      <PageHeader title="Admin Dashboard" subtitle="Platform-wide overview" />

      <div className="flex flex-col gap-6 p-4 lg:p-6">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {liveStats.map((s) => (
            <div key={s.label} className="rounded-2xl border border-line bg-surface p-4">
              <p className="text-xs text-ink-faint">{s.label}</p>
              <p className="mt-1 text-xl font-semibold text-ink">{s.value}</p>
            </div>
          ))}
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <section className="rounded-2xl border border-line bg-surface p-5">
            <SectionHeader icon={Store} title="Pending Business Approvals" viewAllHref="/admin/businesses" />
            <div className="flex flex-col divide-y divide-line">
              {pending.map((b) => (
                <Link
                  key={b.id}
                  href={`/admin/businesses/${b.id}`}
                  className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0 hover:bg-bg"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-ink">{b.name}</p>
                    <p className="text-xs text-ink-faint">
                      {b.category} · Submitted {b.submittedAt}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-md bg-tagyellow-bg px-2 py-0.5 text-[11px] font-medium text-tagyellow-text">
                    Pending
                  </span>
                </Link>
              ))}
              {pending.length === 0 && (
                <p className="py-4 text-center text-sm text-ink-faint">No pending approvals.</p>
              )}
            </div>
            <Link
              href="/admin/businesses"
              className="mt-4 flex items-center justify-center gap-1.5 rounded-lg border border-line py-2 text-sm font-medium text-ink-soft hover:border-brand-300 hover:text-brand-700"
            >
              Review Businesses <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </section>

          <section className="rounded-2xl border border-line bg-surface p-5">
            <SectionHeader icon={Flag} title="Open Reports" viewAllHref="/admin/reports" />
            <div className="flex flex-col divide-y divide-line">
              {openReports.map((r) => (
                <div key={r.id} className="flex flex-col gap-0.5 py-3 first:pt-0 last:pb-0">
                  <p className="truncate text-sm font-medium text-ink">{r.target}</p>
                  <p className="truncate text-xs text-ink-faint">{r.reason}</p>
                </div>
              ))}
              {openReports.length === 0 && (
                <p className="py-4 text-center text-sm text-ink-faint">No open reports.</p>
              )}
            </div>
            <Link
              href="/admin/reports"
              className="mt-4 flex items-center justify-center gap-1.5 rounded-lg border border-line py-2 text-sm font-medium text-ink-soft hover:border-brand-300 hover:text-brand-700"
            >
              Review Reports <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </section>
        </div>

        <section className="rounded-2xl border border-line bg-surface p-5">
          <SectionHeader icon={ScrollText} title="Recent Activity" viewAllHref={FEATURES.adminAnalytics ? "/admin/audit-log" : undefined} />
          <div className="flex flex-col divide-y divide-line">
            {recentActivity.map((entry) => (
              <div key={entry.id} className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0">
                <p className="truncate text-sm text-ink">
                  <span className="font-semibold">{entry.actor}</span> {entry.action.toLowerCase()}{" "}
                  <span className="font-medium">{entry.target}</span>
                </p>
                <span className="shrink-0 text-xs text-ink-faint">{entry.at}</span>
              </div>
            ))}
            {recentActivity.length === 0 && (
              <p className="py-4 text-center text-sm text-ink-faint">No admin actions taken yet this session.</p>
            )}
          </div>
        </section>
      </div>
    </AdminShell>
  );
}
