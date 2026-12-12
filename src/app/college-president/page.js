"use client";

import { useCallback, useEffect, useState } from "react";
import { Users, CheckCircle2, XCircle, Trash2, AlertTriangle, FileText, ShieldCheck } from "lucide-react";
import { CPShell } from "@/components/college-president/cp-shell";
import { PageHeader } from "@/components/page-header";
import { SectionHeader } from "@/components/home/section-header";
import { useAuth } from "@/lib/auth-context";
import { useAdminStore } from "@/lib/admin-store";
import { apiRequest, invalidateCachedApi } from "@/lib/api";
import { colleges } from "@/lib/mock-data";

export default function CollegePresidentDashboard() {
  const { session } = useAuth();
  const { courseMaterials, ensureMaterialsLoaded, deleteCourseMaterial } = useAdminStore();

  const [courseReps, setCourseReps] = useState([]);
  const [liveUpdates, setLiveUpdates] = useState([]);
  const [loadingReps, setLoadingReps] = useState(true);
  const [busyId, setBusyId] = useState(null);

  const collegeId = session?.college ?? "";
  const collegeName = colleges.find((c) => c.id === collegeId)?.name ?? collegeId;

  const loadGovernance = useCallback(async () => {
    if (!collegeId) return;
    const [repsRes, updatesRes] = await Promise.all([
      apiRequest("/college-president/course-reps/"),
      apiRequest(`/academics/class-updates/?college=${encodeURIComponent(collegeId)}`),
    ]);
    if (repsRes.ok) {
      const list = Array.isArray(repsRes.data) ? repsRes.data : repsRes.data?.results ?? [];
      setCourseReps(list);
    }
    if (updatesRes.ok && Array.isArray(updatesRes.data)) {
      setLiveUpdates(updatesRes.data);
    }
    setLoadingReps(false);
  }, [collegeId]);

  useEffect(() => {
    ensureMaterialsLoaded({ bypassProxy: true });
    let active = true;
    if (!collegeId) return undefined;
    Promise.all([
      apiRequest("/college-president/course-reps/"),
      apiRequest(`/academics/class-updates/?college=${encodeURIComponent(collegeId)}`),
    ]).then(([repsRes, updatesRes]) => {
      if (!active) return;
      if (repsRes.ok) {
        const list = Array.isArray(repsRes.data) ? repsRes.data : repsRes.data?.results ?? [];
        setCourseReps(list);
      }
      if (updatesRes.ok && Array.isArray(updatesRes.data)) {
        setLiveUpdates(updatesRes.data);
      }
      setLoadingReps(false);
    });
    return () => {
      active = false;
    };
  }, [collegeId, ensureMaterialsLoaded]);

  async function handleRepDecision(id, action) {
    setBusyId(id);
    const res = await apiRequest(`/college-president/course-reps/${id}/`, {
      method: "PATCH",
      body: { action },
    });
    setBusyId(null);
    if (res.ok) {
      invalidateCachedApi("/academics/cohort-rep");
      await loadGovernance();
    }
  }

  async function handleKillUpdate(id) {
    setBusyId(id);
    const res = await apiRequest(`/academics/class-updates/${id}/`, { method: "DELETE" });
    setBusyId(null);
    if (res.ok) {
      invalidateCachedApi("/academics/class-updates");
      setLiveUpdates((prev) => prev.filter((u) => u.id !== id));
    }
  }

  const pendingReps = courseReps.filter((r) => r.status === "pending");
  const approvedReps = courseReps.filter((r) => r.status === "approved");
  const collegeMaterials = courseMaterials.filter((m) => m.college === collegeId);

  return (
    <CPShell>
      <PageHeader
        eyebrow="College President"
        title={`Welcome, ${session?.name?.split(" ")[0] ?? "President"}`}
        subtitle={`${collegeName} · Manage your Course Reps & moderate class updates`}
      />

      <div className="flex flex-col gap-6 p-4 lg:p-6">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-2xl border border-line bg-surface p-4">
            <p className="text-xs text-ink-faint">Pending rep requests</p>
            <p className="mt-1 text-xl font-semibold text-ink">{pendingReps.length}</p>
          </div>
          <div className="rounded-2xl border border-line bg-surface p-4">
            <p className="text-xs text-ink-faint">Active Course Reps</p>
            <p className="mt-1 text-xl font-semibold text-ink">{approvedReps.length}</p>
          </div>
          <div className="rounded-2xl border border-line bg-surface p-4">
            <p className="text-xs text-ink-faint">Live class alerts</p>
            <p className="mt-1 text-xl font-semibold text-ink">{liveUpdates.length}</p>
          </div>
          <div className="rounded-2xl border border-line bg-surface p-4">
            <p className="text-xs text-ink-faint">College materials</p>
            <p className="mt-1 text-xl font-semibold text-ink">{collegeMaterials.length}</p>
          </div>
        </div>

        {/* Pending Course Rep Requests */}
        <section className="card p-5">
          <SectionHeader icon={Users} title="Course Rep Applications" />
          {loadingReps ? (
            <p className="py-4 text-sm text-ink-faint">Loading applications...</p>
          ) : pendingReps.length === 0 ? (
            <p className="py-4 text-sm text-ink-faint">
              No pending Course Rep requests in {collegeId}. Share{" "}
              <code className="rounded bg-bg px-1.5 py-0.5 text-xs">/course-rep/apply</code> with your reps to claim their level seat.
            </p>
          ) : (
            <ul className="mt-3 divide-y divide-line">
              {pendingReps.map((rep) => {
                const existing = approvedReps.find(
                  (a) =>
                    a.department?.toLowerCase() === rep.department?.toLowerCase() &&
                    a.level?.toUpperCase() === rep.level?.toUpperCase()
                );
                return (
                  <li key={rep.id} className="flex flex-col gap-2.5 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-ink">{rep.full_name}</p>
                      <p className="break-words text-xs text-ink-soft">
                        {rep.level} · {rep.department} · {rep.email}
                      </p>
                      {existing && (
                        <p className="mt-0.5 text-[11px] font-medium text-amber-700">
                          Approving will replace current rep: {existing.full_name}
                        </p>
                      )}
                    </div>
                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={busyId === rep.id}
                        onClick={() => handleRepDecision(rep.id, "approve")}
                        className="inline-flex items-center gap-1 rounded-full bg-brand-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-brand-800 disabled:opacity-50"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        {existing ? "Approve & Replace" : "Approve"}
                      </button>
                      <button
                        type="button"
                        disabled={busyId === rep.id}
                        onClick={() => handleRepDecision(rep.id, "reject")}
                        className="inline-flex items-center gap-1 rounded-full border border-line bg-surface px-3 py-1.5 text-xs font-medium text-ink-soft hover:border-tagred-text hover:text-tagred-text disabled:opacity-50"
                      >
                        <XCircle className="h-3.5 w-3.5" /> Decline
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <div className="grid gap-6 lg:grid-cols-2">
          {/* Active Main Course Reps */}
          <section className="card p-5">
            <SectionHeader icon={ShieldCheck} title={`Approved Main Course Reps (${approvedReps.length})`} />
            {approvedReps.length === 0 ? (
              <p className="py-4 text-sm text-ink-faint">No active Course Reps approved yet.</p>
            ) : (
              <ul className="mt-3 divide-y divide-line">
                {approvedReps.map((rep) => (
                  <li key={rep.id} className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-ink">{rep.full_name}</p>
                      <p className="text-xs text-ink-faint">
                        {rep.level} · {rep.department}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={busyId === rep.id}
                      onClick={() => handleRepDecision(rep.id, "revoke")}
                      className="rounded-full border border-line px-3 py-1 text-xs font-medium text-ink-soft hover:border-tagred-text hover:text-tagred-text"
                    >
                      Revoke
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* 1-Tap Kill-Switch Moderation */}
          <section className="card p-5">
            <SectionHeader icon={AlertTriangle} title="Kill-Switch Moderation (Live Alerts & Materials)" />
            <div className="mt-3 flex flex-col gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-ink-faint">
                  Active Class Alerts ({liveUpdates.length})
                </p>
                {liveUpdates.length === 0 ? (
                  <p className="mt-1.5 text-xs text-ink-faint">No active class updates in {collegeId}.</p>
                ) : (
                  <ul className="mt-2 divide-y divide-line">
                    {liveUpdates.slice(0, 8).map((u) => (
                      <li key={u.id} className="flex items-start justify-between gap-2 py-2">
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-ink">
                            {u.course_code || "Class"} · {u.level} {u.department}
                          </p>
                          <p className="truncate text-xs text-ink-soft">
                            {u.note} — <span className="text-ink-faint">{u.posted_by_name}</span>
                          </p>
                        </div>
                        <button
                          type="button"
                          disabled={busyId === u.id}
                          onClick={() => handleKillUpdate(u.id)}
                          aria-label="Delete update"
                          className="rounded-lg p-1.5 text-ink-faint hover:bg-tagred-bg hover:text-tagred-text"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="border-t border-line pt-3">
                <p className="text-xs font-semibold uppercase tracking-wider text-ink-faint">
                  Recent Uploaded Materials ({collegeMaterials.length})
                </p>
                {collegeMaterials.length === 0 ? (
                  <p className="mt-1.5 text-xs text-ink-faint">No materials uploaded in {collegeId} yet.</p>
                ) : (
                  <ul className="mt-2 divide-y divide-line">
                    {collegeMaterials.slice(0, 6).map((m) => (
                      <li key={m.id} className="flex items-center justify-between gap-2 py-2">
                        <div className="min-w-0">
                          <p className="truncate text-xs font-medium text-ink">
                            <FileText className="mr-1 inline h-3.5 w-3.5 text-brand-700" />
                            {m.courseCode} — {m.title}
                          </p>
                          <p className="text-[11px] text-ink-faint">
                            {m.level} {m.department} · by {m.uploadedBy}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => deleteCourseMaterial(m.id)}
                          aria-label="Delete material"
                          className="rounded-lg p-1.5 text-ink-faint hover:bg-tagred-bg hover:text-tagred-text"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </section>
        </div>
      </div>
    </CPShell>
  );
}
