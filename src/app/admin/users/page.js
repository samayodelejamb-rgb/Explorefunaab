"use client";

import { useState } from "react";
import { UserRound, Ban, RotateCcw } from "lucide-react";
import { AdminShell } from "@/components/admin/admin-shell";
import { PageHeader } from "@/components/page-header";
import { useAdminStore } from "@/lib/admin-store";

const ROLE_FILTERS = ["All", "Student", "Course Rep", "Business", "College President", "Admin"];

const ROLE_STYLES = {
  student: "bg-tagblue-bg text-tagblue-text",
  course_rep: "bg-brand-50 text-brand-700",
  business: "bg-taggreen-bg text-taggreen-text",
  college_president: "bg-amber-50 text-amber-600",
  admin: "bg-violet-50 text-violet-600",
};

export default function AdminUsersPage() {
  const { users, setUserStatus } = useAdminStore();
  const [filter, setFilter] = useState("All");

  const visible =
    filter === "All"
      ? users
      : users.filter((u) => u.role === filter.toLowerCase().replace(/\s+/g, "_"));

  function toggleStatus(u) {
    const next = u.status === "active" ? "suspended" : "active";
    setUserStatus(u.id, next, next === "active" ? "Reactivated" : "Suspended");
  }

  return (
    <AdminShell>
      <PageHeader title="Users" subtitle="Manage student, business, and admin accounts" />

      <div className="p-4 lg:p-6">
        <div className="scroll-row mb-5 flex gap-2 overflow-x-auto pb-1">
          {ROLE_FILTERS.map((f) => (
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
          {visible.map((u) => (
            <div key={u.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-100 text-brand-700">
                  <UserRound className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-sm font-semibold text-ink">{u.name}</p>
                  <p className="text-xs text-ink-faint">{u.email}</p>
                  <p className="text-xs text-ink-faint">Joined {u.joinedAt}</p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <span className={`rounded-md px-2 py-0.5 text-[11px] font-medium capitalize ${ROLE_STYLES[u.role]}`}>
                  {u.role}
                </span>
                <span
                  className={`rounded-md px-2 py-0.5 text-[11px] font-medium capitalize ${
                    u.status === "active" ? "bg-taggreen-bg text-taggreen-text" : "bg-tagred-bg text-tagred-text"
                  }`}
                >
                  {u.status}
                </span>

                {u.role !== "admin" && (
                  <button
                    onClick={() => toggleStatus(u)}
                    className={`flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-medium transition ${
                      u.status === "active"
                        ? "border border-line text-ink-soft hover:border-red-300 hover:text-red-600"
                        : "bg-brand-600 text-white hover:bg-brand-700"
                    }`}
                  >
                    {u.status === "active" ? (
                      <>
                        <Ban className="h-3.5 w-3.5" /> Suspend
                      </>
                    ) : (
                      <>
                        <RotateCcw className="h-3.5 w-3.5" /> Reactivate
                      </>
                    )}
                  </button>
                )}
              </div>
            </div>
          ))}

          {visible.length === 0 && (
            <p className="py-10 text-center text-sm text-ink-faint">No {filter.toLowerCase()} users.</p>
          )}
        </div>
      </div>
    </AdminShell>
  );
}
