"use client";

import { useEffect, useState, useCallback } from "react";
import { Crown, Check, X, RotateCcw, ShieldOff, Inbox } from "lucide-react";
import { AdminShell } from "@/components/admin/admin-shell";
import { PageHeader } from "@/components/page-header";
import { apiRequest, unwrapList } from "@/lib/api";
import { useAdminStore } from "@/lib/admin-store";
import { colleges } from "@/lib/mock-data";

const TABS = [
  { id: "pending", label: "Waiting" },
  { id: "approved", label: "Approved" },
  { id: "rejected", label: "Declined" },
];

const fmt = (iso) =>
  iso ? new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "";

function Row({ account, onChange }) {
  const { recordAction } = useAdminStore();
  const [declining, setDeclining] = useState(false);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const name = account.full_name ?? account.name ?? "Applicant";
  const collegeId = account.college_id ?? account.college ?? "";
  const reviewNote = account.review_note ?? account.reviewNote ?? "";
  const createdAt = account.created_at ?? account.createdAt;
  const college = colleges.find((c) => c.id === collegeId);
  const initials = name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();

  async function setStatus(status, note) {
    setBusy(true);
    setError(null);
    const res = await apiRequest(`/admin/college-presidents/${account.id}/`, {
      method: "PATCH",
      body: { status, review_note: note ?? "" },
    });
    setBusy(false);

    if (!res.ok) {
      setError(res.error);
      return;
    }

    recordAction();
    window.dispatchEvent(new Event("explore-funaab-accounts-changed"));
    setDeclining(false);
    setReason("");
    onChange();
  }

  return (
    <article className="card p-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 items-start gap-3.5">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-brand-500 to-brand-700 text-sm font-bold text-white">
            {initials}
          </span>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-ink">{name}</p>
            <p className="truncate text-xs text-ink-faint">{account.email}</p>
            <p className="mt-1.5 text-sm text-ink-soft">
              <span className="font-medium text-ink">{account.position}</span>
            </p>
            <p className="text-xs text-ink-faint">
              {college?.name ?? collegeId}. Applied {fmt(createdAt)}.
            </p>
            {account.status === "rejected" && reviewNote && (
              <p className="mt-2 rounded-lg bg-tagred-bg px-3 py-1.5 text-xs text-tagred-text">
                Reason: {reviewNote}
              </p>
            )}
            {error && <p className="mt-2 text-xs text-red-600">{error}</p>}
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {account.status === "pending" && (
            <>
              <button
                disabled={busy}
                onClick={() => setStatus("approved", "")}
                className="flex items-center gap-1.5 rounded-full bg-brand-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-brand-700 disabled:opacity-60"
              >
                <Check className="h-3.5 w-3.5" /> Approve
              </button>
              <button
                disabled={busy}
                onClick={() => setDeclining((v) => !v)}
                className="flex items-center gap-1.5 rounded-full border border-line px-4 py-2 text-xs font-semibold text-ink-soft transition hover:border-red-300 hover:text-red-600 disabled:opacity-60"
              >
                <X className="h-3.5 w-3.5" /> Decline
              </button>
            </>
          )}
          {account.status === "approved" && (
            <button
              disabled={busy}
              onClick={() => setStatus("rejected", "An admin removed this access.")}
              className="flex items-center gap-1.5 rounded-full border border-line px-4 py-2 text-xs font-semibold text-ink-soft transition hover:border-red-300 hover:text-red-600 disabled:opacity-60"
            >
              <ShieldOff className="h-3.5 w-3.5" /> Revoke access
            </button>
          )}
          {account.status === "rejected" && (
            <button
              disabled={busy}
              onClick={() => setStatus("approved", "")}
              className="flex items-center gap-1.5 rounded-full border border-line px-4 py-2 text-xs font-semibold text-ink-soft transition hover:border-brand-300 hover:text-brand-700 disabled:opacity-60"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Reinstate
            </button>
          )}
        </div>
      </div>

      {declining && (
        <form
          className="mt-4 flex flex-col gap-2 border-t border-line pt-4"
          onSubmit={(e) => {
            e.preventDefault();
            setStatus("rejected", reason.trim());
          }}
        >
          <label htmlFor={`why-${account.email}`} className="text-xs font-medium text-ink-soft">
            Why? The applicant will see this note.
          </label>
          <textarea
            id={`why-${account.email}`}
            required
            rows={2}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="e.g. Please apply with your official student association email or include your exact executive role."
            className="resize-none rounded-lg border border-line bg-bg px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
          />
          <div className="flex gap-2">
            <button
              type="submit"
              disabled={busy}
              className="rounded-full bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-60"
            >
              Confirm decline
            </button>
            <button
              type="button"
              onClick={() => setDeclining(false)}
              className="rounded-full border border-line px-4 py-2 text-xs font-medium text-ink-soft hover:bg-bg"
            >
              Cancel
            </button>
          </div>
        </form>
      )}
    </article>
  );
}

export default function AdminCollegePresidentsPage() {
  const [accounts, setAccounts] = useState([]);
  const [tab, setTab] = useState("pending");

  const load = useCallback(async () => {
    const res = await apiRequest("/admin/college-presidents/?page_size=50");
    if (res.ok) setAccounts(unwrapList(res.data));
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
    window.addEventListener("explore-funaab-accounts-changed", load);
    return () => window.removeEventListener("explore-funaab-accounts-changed", load);
  }, [load]);

  const counts = {
    pending: accounts.filter((a) => a.status === "pending").length,
    approved: accounts.filter((a) => a.status === "approved").length,
    rejected: accounts.filter((a) => a.status === "rejected").length,
  };
  const visible = accounts.filter((a) => a.status === tab);

  return (
    <AdminShell>
      <PageHeader
        title="College Presidents"
        subtitle="Approve student college leaders to publish timetables and course materials for their college"
      />

      <div className="p-4 lg:p-6">
        <div role="tablist" className="mb-6 flex w-fit gap-1 rounded-full border border-line bg-surface p-1">
          {TABS.map((t) => (
            <button
              key={t.id}
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => setTab(t.id)}
              className={`flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition ${
                tab === t.id ? "bg-brand-600 text-white shadow-sm" : "text-ink-soft hover:text-ink"
              }`}
            >
              {t.label}
              <span
                className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                  tab === t.id ? "bg-white/20 text-white" : "bg-bg text-ink-faint"
                }`}
              >
                {counts[t.id]}
              </span>
            </button>
          ))}
        </div>

        <div className="flex flex-col gap-4">
          {visible.map((a) => (
            <Row key={a.id || a.email} account={a} onChange={load} />
          ))}

          {visible.length === 0 && (
            <div className="card flex flex-col items-center gap-2 py-12 text-center">
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-bg text-ink-faint">
                {tab === "pending" ? <Inbox className="h-5 w-5" /> : <Crown className="h-5 w-5" />}
              </span>
              <p className="text-sm font-medium text-ink">
                {tab === "pending" ? "No applications waiting" : `No ${tab === "approved" ? "approved" : "declined"} presidents`}
              </p>
              <p className="max-w-xs text-xs text-ink-faint">
                {tab === "pending"
                  ? "New College President applications from /college-president/apply will appear here."
                  : "Approved and declined accounts are tracked here."}
              </p>
            </div>
          )}
        </div>
      </div>
    </AdminShell>
  );
}
