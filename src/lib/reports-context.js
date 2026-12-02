"use client";

import { createContext, useContext, useEffect, useState, useCallback } from "react";
import { apiRequest, unwrapList } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";

const ReportsContext = createContext(null);

function normalizeReport(r) {
  return {
    id: r.id,
    target: r.target,
    reason: r.reason,
    reportedBy: r.reported_by ?? r.reportedBy ?? "Anonymous",
    reportedAt: r.created_at
      ? new Date(r.created_at).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })
      : r.reportedAt ?? "Just now",
    status: r.status,
  };
}

export function ReportsProvider({ children }) {
  const { session } = useAuth();
  const [reports, setReports] = useState([]);

  const loadReports = useCallback(async () => {
    if (session?.role !== "admin") {
      setReports([]);
      return;
    }
    const res = await apiRequest("/admin/reports/?page_size=50");
    if (res.ok) {
      setReports(unwrapList(res.data).map(normalizeReport));
    }
  }, [session?.role]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadReports();
  }, [loadReports]);

  async function fileReport({ target, reason }) {
    const res = await apiRequest("/reports/", {
      method: "POST",
      body: { target, reason },
    });
    if (res.ok && res.data) {
      const created = normalizeReport(res.data);
      setReports((prev) => [created, ...prev]);
      return { ok: true, data: created };
    }
    return { ok: false, error: res.error || "Could not submit report." };
  }

  async function resolveReport(id) {
    const res = await apiRequest(`/admin/reports/${id}/resolve/`, { method: "PATCH" });
    if (res.ok) {
      setReports((prev) => prev.map((r) => (r.id === id ? { ...r, status: "resolved" } : r)));
    }
  }

  return (
    <ReportsContext.Provider value={{ reports, fileReport, resolveReport }}>
      {children}
    </ReportsContext.Provider>
  );
}

export function useReports() {
  const ctx = useContext(ReportsContext);
  if (!ctx) throw new Error("useReports must be used within ReportsProvider");
  return ctx;
}
