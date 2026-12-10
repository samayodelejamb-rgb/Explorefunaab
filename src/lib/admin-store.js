"use client";

import { createContext, useContext, useEffect, useState, useCallback, useRef } from "react";
import {
  apiRequest,
  fetchWithSWR,
  invalidateCachedApi,
  unwrapList,
  uploadToPresignedPost,
} from "@/lib/api";
import { useAuth } from "@/lib/auth-context";

const AdminStoreContext = createContext(null);

function fmtDate(iso) {
  if (!iso) return "Just now";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso);
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

function normalizeTimetable(u) {
  return {
    id: u.id,
    college: u.college_id ?? u.college,
    semesterLabel: u.semester_label ?? u.semesterLabel,
    note: u.note ?? "",
    author: u.author_name ?? u.author ?? "",
    authorRole: u.author_role ?? u.authorRole ?? "",
    publishedAt: u.published_at ? fmtDate(u.published_at) : u.publishedAt ?? "Just now",
    courses: u.courses ?? [],
    timetable: u.timetable ?? [],
  };
}

function normalizeMaterial(m) {
  return {
    id: m.id,
    college: m.college_id ?? m.college ?? "",
    department: m.department ?? "",
    level: m.level ?? "",
    courseCode: m.course_code ?? m.courseCode,
    courseTitle: m.course_title ?? m.courseTitle,
    title: m.title,
    kind: m.kind,
    session: m.session,
    fileKey: m.file_key ?? m.fileKey ?? "",
    format: m.format,
    size: m.size_label || m.size || "1.2 MB",
    uploadedBy: m.uploaded_by ?? m.uploadedBy ?? "Admin",
    uploaderRole: m.uploader_role ?? m.uploaderRole ?? "Admin",
    verified: m.verified ?? true,
    addedAt: m.added_at ? fmtDate(m.added_at) : m.addedAt ?? "Just now",
  };
}

function normalizeBusiness(b) {
  return {
    id: b.id,
    name: b.name,
    category: b.category,
    description: b.description ?? "",
    phone: b.phone ?? "",
    location: b.location ?? "",
    website: b.website ?? "",
    hours: b.hours ?? "",
    isOpen: b.is_open ?? true,
    productsCount: b.products_count ?? 0,
    status: b.status,
    verified: b.verified,
    submittedAt: b.submitted_at ? fmtDate(b.submitted_at) : b.submittedAt ?? "Recently",
  };
}

function normalizeUser(u) {
  return {
    id: u.id,
    name: u.full_name ?? u.name,
    email: u.email,
    role: u.role,
    status: u.status,
    college: u.college_id ?? u.college,
    position: u.position,
    joinedAt: u.created_at ? fmtDate(u.created_at) : u.joinedAt ?? "",
  };
}

function normalizeModeration(m) {
  return {
    id: m.id,
    type: m.item_type ?? m.type,
    title: m.title,
    reason: m.reason,
    reportedBy: m.reported_by ?? m.reportedBy,
    reportedAt: m.created_at ? fmtDate(m.created_at) : m.reportedAt ?? "",
  };
}

function normalizeAudit(a) {
  return {
    id: a.id,
    actor: a.actor_name ?? a.actor,
    action: a.action,
    target: a.target,
    at: a.created_at ? fmtDate(a.created_at) : a.at ?? "Just now",
  };
}

export function AdminStoreProvider({ children }) {
  const { session } = useAuth();
  const [businesses, setBusinesses] = useState([]);
  const [users, setUsers] = useState([]);
  const [moderation, setModeration] = useState([]);
  const [auditLog, setAuditLog] = useState([]);
  const [timetableUpdates, setTimetableUpdates] = useState([]);
  const [courseMaterials, setCourseMaterials] = useState([]);
  const [loadingAcademics, setLoadingAcademics] = useState(false);
  const [loadingMaterials, setLoadingMaterials] = useState(false);
  const [loadingAdmin, setLoadingAdmin] = useState(false);
  const [timetableRevision, setTimetableRevision] = useState(0);

  const loadedTimetablesScopeRef = useRef(null);
  const loadedMaterialsRef = useRef(false);

  const timetableScopeKey =
    session === undefined
      ? undefined
      : session?.role === "admin"
        ? "__admin__"
        : session?.college || "";

  const ensureTimetablesLoaded = useCallback(
    async ({ force = false, bypassProxy = false } = {}) => {
      if (timetableScopeKey === undefined || !timetableScopeKey) return;
      if (!force && loadedTimetablesScopeRef.current === timetableScopeKey) return;

      loadedTimetablesScopeRef.current = timetableScopeKey;
      setLoadingAcademics(true);

      const path =
        timetableScopeKey === "__admin__"
          ? "/academics/timetables/?page_size=50"
          : `/academics/timetables/?college=${encodeURIComponent(timetableScopeKey)}&page_size=25`;

      const res = await fetchWithSWR(path, {
        ttlMs: 120_000,
        maxStaleMs: 7 * 24 * 60 * 60 * 1000,
        force,
        bypassProxy,
        onData: (data) => {
          setTimetableUpdates(unwrapList(data).map(normalizeTimetable));
        },
      });
      if (!res.ok) {
        loadedTimetablesScopeRef.current = null;
      }
      setLoadingAcademics(false);
    },
    [timetableScopeKey]
  );

  const ensureMaterialsLoaded = useCallback(
    async ({ force = false, bypassProxy = false } = {}) => {
      if (!force && loadedMaterialsRef.current) return;
      loadedMaterialsRef.current = true;
      setLoadingMaterials(true);

      const res = await fetchWithSWR("/academics/materials/?page_size=50", {
        ttlMs: 120_000,
        maxStaleMs: 7 * 24 * 60 * 60 * 1000,
        force,
        bypassProxy,
        onData: (data) => {
          setCourseMaterials(unwrapList(data).map(normalizeMaterial));
        },
      });
      if (!res.ok) {
        loadedMaterialsRef.current = false;
      }
      setLoadingMaterials(false);
    },
    []
  );

  const loadAdminData = useCallback(async () => {
    if (session?.role !== "admin") {
      setBusinesses([]);
      setUsers([]);
      setModeration([]);
      setAuditLog([]);
      setLoadingAdmin(false);
      return;
    }

    setLoadingAdmin(true);
    const [bizRes, usrRes, modRes, logRes] = await Promise.all([
      apiRequest("/admin/businesses/?page_size=50"),
      apiRequest("/admin/users/?page_size=50"),
      apiRequest("/admin/moderation/?page_size=50"),
      apiRequest("/admin/audit-logs/?page_size=50"),
      ensureMaterialsLoaded(),
    ]);

    if (bizRes.ok) setBusinesses(unwrapList(bizRes.data).map(normalizeBusiness));
    if (usrRes.ok) setUsers(unwrapList(usrRes.data).map(normalizeUser));
    if (modRes.ok) setModeration(unwrapList(modRes.data).map(normalizeModeration));
    if (logRes.ok) setAuditLog(unwrapList(logRes.data).map(normalizeAudit));
    setLoadingAdmin(false);
  }, [session?.role, ensureMaterialsLoaded]);

  useEffect(() => {
    loadedTimetablesScopeRef.current = null;
  }, [timetableScopeKey]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadAdminData();
  }, [loadAdminData]);

  async function refreshAuditLogs() {
    if (session?.role !== "admin") return;
    const logRes = await apiRequest("/admin/audit-logs/?page_size=50");
    if (logRes.ok) setAuditLog(unwrapList(logRes.data).map(normalizeAudit));
  }

  async function setBusinessStatus(id, status) {
    const res = await apiRequest(`/admin/businesses/${id}/`, {
      method: "PATCH",
      body: { status },
    });
    if (!res.ok) return { ok: false, error: res.error };
    const updated = normalizeBusiness(res.data);
    setBusinesses((prev) => prev.map((b) => (b.id === id ? updated : b)));
    invalidateCachedApi("/marketplace/businesses");
    refreshAuditLogs();
    return { ok: true, data: updated };
  }

  async function setUserStatus(id, status) {
    const res = await apiRequest(`/admin/users/${id}/`, {
      method: "PATCH",
      body: { status },
    });
    if (!res.ok) return { ok: false, error: res.error };
    const updated = normalizeUser(res.data);
    setUsers((prev) => prev.map((u) => (u.id === id ? updated : u)));
    refreshAuditLogs();
    return { ok: true, data: updated };
  }

  async function resolveModerationItem(id, actionLabel) {
    const res = await apiRequest(`/admin/moderation/${id}/resolve/`, {
      method: "POST",
      body: { action: actionLabel },
    });
    if (!res.ok) return { ok: false, error: res.error };
    setModeration((prev) => prev.filter((m) => m.id !== id));
    refreshAuditLogs();
    return { ok: true };
  }

  async function publishTimetableUpdate(data) {
    const payload = {
      college_id: data.college,
      semester_label: data.semesterLabel,
      note: data.note,
      courses: (data.courses ?? []).map((c) => ({
        code: c.code,
        title: c.title,
        units: Number(c.units) || 2,
        lecturer: c.lecturer || "",
        department: c.department,
        level: c.level || "",
      })),
      timetable: (data.timetable ?? []).map((t) => ({
        day: t.day,
        time: t.time,
        course: t.course,
        venue: t.venue,
        department: t.department,
        level: t.level || "",
      })),
    };

    const res = await apiRequest("/academics/timetables/", {
      method: "POST",
      body: payload,
    });
    if (!res.ok) {
      throw new Error(res.error || "Could not publish timetable update.");
    }
    const created = normalizeTimetable(res.data);
    setTimetableUpdates((prev) => [created, ...prev]);
    invalidateCachedApi("/academics/timetable");
    setTimetableRevision((r) => r + 1);
    refreshAuditLogs();
    return created;
  }

  async function deleteTimetableUpdate(id) {
    const res = await apiRequest(`/academics/timetables/${id}/`, { method: "DELETE" });
    if (!res.ok) return { ok: false, error: res.error };
    setTimetableUpdates((prev) => prev.filter((u) => u.id !== id));
    invalidateCachedApi("/academics/timetable");
    setTimetableRevision((r) => r + 1);
    refreshAuditLogs();
    return { ok: true };
  }

  async function publishCourseMaterial(data) {
    let fileKey = "";
    let mimeType = "application/pdf";
    let fileSizeBytes = 0;

    if (data.file) {
      mimeType = data.file.type || "application/pdf";
      fileSizeBytes = data.file.size || 0;

      const urlRes = await apiRequest("/academics/materials/upload-url/", {
        method: "POST",
        body: {
          filename: data.file.name,
          content_type: mimeType,
          course_code: data.courseCode,
          college_id: data.college,
        },
      });
      if (!urlRes.ok) {
        throw new Error(urlRes.error || "Could not prepare upload URL.");
      }

      await uploadToPresignedPost(urlRes.data.upload, data.file);
      fileKey = urlRes.data.key;
    }

    const res = await apiRequest("/academics/materials/", {
      method: "POST",
      body: {
        college_id: data.college || "",
        department: data.department || "",
        level: data.level || "",
        course_code: data.courseCode,
        course_title: data.courseTitle,
        title: data.title,
        kind: data.kind,
        session: data.session,
        file_key: fileKey,
        format: data.format || "PDF",
        file_size_bytes: fileSizeBytes,
        size_label: data.size || "1.2 MB",
        mime_type: mimeType,
      },
    });

    if (!res.ok) {
      throw new Error(res.error || "Could not save course material.");
    }

    const created = normalizeMaterial(res.data);
    setCourseMaterials((prev) => [created, ...prev]);
    invalidateCachedApi("/academics/materials");
    refreshAuditLogs();
    return created;
  }

  async function deleteCourseMaterial(id) {
    const res = await apiRequest(`/academics/materials/${id}/`, { method: "DELETE" });
    if (!res.ok) return { ok: false, error: res.error };
    setCourseMaterials((prev) => prev.filter((m) => m.id !== id));
    invalidateCachedApi("/academics/materials");
    refreshAuditLogs();
    return { ok: true };
  }

  function recordAction() {
    refreshAuditLogs();
  }

  return (
    <AdminStoreContext.Provider
      value={{
        businesses,
        users,
        moderation,
        auditLog,
        timetableUpdates: session ? timetableUpdates : [],
        courseMaterials,
        loadingAcademics,
        loadingMaterials,
        loadingAdmin,
        timetableRevision,
        ensureTimetablesLoaded,
        ensureMaterialsLoaded,
        recordAction,
        setBusinessStatus,
        setUserStatus,
        resolveModerationItem,
        publishTimetableUpdate,
        deleteTimetableUpdate,
        publishCourseMaterial,
        deleteCourseMaterial,
        reloadStore: () => {
          ensureTimetablesLoaded({ force: true, bypassProxy: true });
          ensureMaterialsLoaded({ force: true, bypassProxy: true });
          loadAdminData();
        },
      }}
    >
      {children}
    </AdminStoreContext.Provider>
  );
}

export function useAdminStore() {
  const ctx = useContext(AdminStoreContext);
  if (!ctx) throw new Error("useAdminStore must be used within AdminStoreProvider");
  return ctx;
}
