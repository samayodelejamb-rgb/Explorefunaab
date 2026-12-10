"use client";

import { apiRequest } from "./api.js";

const STORAGE_PREFIX = "funaab_ai_threads_v1:";
const MAX_LOCAL_THREADS = 20;
const MAX_STORED_MESSAGES = 60;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function createThreadId() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export function isValidThreadId(id) {
  return typeof id === "string" && UUID_RE.test(id);
}

export function deriveThreadTitle(messages, fallback = "New chat") {
  for (const msg of messages || []) {
    if (msg?.role !== "user") continue;
    let text = "";
    if (Array.isArray(msg.parts)) {
      text = msg.parts
        .filter((p) => p?.type === "text" && typeof p.text === "string")
        .map((p) => p.text)
        .join(" ")
        .trim();
    } else if (typeof msg?.content === "string") {
      text = msg.content.trim();
    }
    if (text) {
      const compact = text.replace(/\s+/g, " ");
      return compact.length > 56 ? `${compact.slice(0, 53)}...` : compact;
    }
  }
  return fallback;
}

/**
 * Strip transient streaming states so rehydrated history renders clean completed
 * text and tool cards cleanly without stuck spinners.
 */
export function sanitizeMessagesForStorage(messages) {
  if (!Array.isArray(messages)) return [];
  const trimmed = messages.slice(-MAX_STORED_MESSAGES);
  const out = [];

  for (const msg of trimmed) {
    if (!msg || !["user", "assistant", "system"].includes(msg.role)) continue;
    const rawParts = Array.isArray(msg.parts) ? msg.parts : [];
    const safeParts = [];

    for (const part of rawParts) {
      if (!part || typeof part !== "object") continue;
      if (part.type === "text" && typeof part.text === "string" && part.text.trim()) {
        safeParts.push({ type: "text", text: part.text });
      } else if (
        typeof part.type === "string" &&
        part.type.startsWith("tool-") &&
        part.state === "output-available" &&
        part.output != null
      ) {
        safeParts.push({
          type: part.type,
          toolCallId: part.toolCallId || `call_${Math.random().toString(36).slice(2, 9)}`,
          state: "output-available",
          input: part.input ?? {},
          output: part.output,
        });
      }
    }

    if (!safeParts.length && typeof msg.content === "string" && msg.content.trim()) {
      safeParts.push({ type: "text", text: msg.content.trim() });
    }
    if (!safeParts.length) continue;

    out.push({
      id: msg.id || `msg_${Math.random().toString(36).slice(2, 10)}`,
      role: msg.role,
      parts: safeParts,
    });
  }

  return out;
}

function getStorageKey(userId) {
  return `${STORAGE_PREFIX}${String(userId || "anon")}`;
}

export function readLocalThreadStore(userId) {
  if (typeof window === "undefined" || !userId) {
    return { activeThreadId: null, threads: [] };
  }
  try {
    const raw = window.localStorage.getItem(getStorageKey(userId));
    if (!raw) return { activeThreadId: null, threads: [] };
    const parsed = JSON.parse(raw);
    const threads = Array.isArray(parsed?.threads)
      ? parsed.threads.filter((t) => t && isValidThreadId(t.id))
      : [];
    const activeThreadId = isValidThreadId(parsed?.activeThreadId) ? parsed.activeThreadId : null;
    return { activeThreadId, threads };
  } catch {
    return { activeThreadId: null, threads: [] };
  }
}

export function writeLocalThreadStore(userId, store) {
  if (typeof window === "undefined" || !userId) return;
  const normalized = {
    activeThreadId: store?.activeThreadId || null,
    threads: (store?.threads || []).slice(0, MAX_LOCAL_THREADS),
  };
  try {
    window.localStorage.setItem(getStorageKey(userId), JSON.stringify(normalized));
  } catch {
    // Drop cached messages on older threads before giving up cleanly on tight quotas.
    try {
      const compact = {
        activeThreadId: normalized.activeThreadId,
        threads: normalized.threads.slice(0, 8).map((t, idx) =>
          idx === 0 ? t : { ...t, messages: undefined }
        ),
      };
      window.localStorage.setItem(getStorageKey(userId), JSON.stringify(compact));
    } catch {
      // Ignore storage failures so chat never breaks.
    }
  }
}

export function upsertThreadInList(threads, nextThread) {
  const without = (threads || []).filter((t) => t.id !== nextThread.id);
  return [nextThread, ...without].slice(0, MAX_LOCAL_THREADS);
}

export function mergeRemoteAndLocalThreads({ localStore, remoteList = [], remoteActive = null }) {
  const byId = new Map();

  for (const t of localStore?.threads || []) {
    byId.set(t.id, { ...t });
  }

  for (const r of remoteList || []) {
    if (!r || !isValidThreadId(r.id)) continue;
    const existing = byId.get(r.id);
    const rTime = Date.parse(r.updated_at || "") || 0;
    const lTime = Date.parse(existing?.updatedAt || "") || 0;
    const rCount = Number(r.message_count ?? 0);
    const lCount = Array.isArray(existing?.messages) ? existing.messages.length : Number(existing?.messageCount ?? 0);

    if (!existing || rTime >= lTime || rCount > lCount) {
      byId.set(r.id, {
        id: r.id,
        title: r.title || existing?.title || "New chat",
        updatedAt: r.updated_at || existing?.updatedAt || new Date().toISOString(),
        messageCount: rCount || lCount,
        messages: existing?.messages,
      });
    }
  }

  if (remoteActive && isValidThreadId(remoteActive.id)) {
    const existing = byId.get(remoteActive.id);
    const rMsgs = sanitizeMessagesForStorage(remoteActive.messages);
    const lMsgs = Array.isArray(existing?.messages) ? existing.messages : [];
    const rTime = Date.parse(remoteActive.updated_at || "") || 0;
    const lTime = Date.parse(existing?.updatedAt || "") || 0;
    const useRemoteMsgs = !lMsgs.length || (rMsgs.length >= lMsgs.length && rTime >= lTime);

    byId.set(remoteActive.id, {
      id: remoteActive.id,
      title: remoteActive.title || existing?.title || deriveThreadTitle(rMsgs),
      updatedAt: remoteActive.updated_at || existing?.updatedAt || new Date().toISOString(),
      messageCount: useRemoteMsgs ? rMsgs.length : lMsgs.length,
      messages: useRemoteMsgs ? rMsgs : lMsgs,
    });
  }

  return Array.from(byId.values()).sort(
    (a, b) => (Date.parse(b.updatedAt || "") || 0) - (Date.parse(a.updatedAt || "") || 0)
  );
}

export async function fetchRemoteThreads() {
  const res = await apiRequest("/academics/assistant-threads/?include_latest=1");
  return res.ok ? res.data : null;
}

export async function fetchRemoteThread(threadId) {
  if (!isValidThreadId(threadId)) return null;
  const res = await apiRequest(`/academics/assistant-threads/${threadId}/`);
  return res.ok ? res.data : null;
}

export async function saveRemoteThread({ id, title, messages }) {
  if (!isValidThreadId(id)) return null;
  const safeMessages = sanitizeMessagesForStorage(messages);
  if (!safeMessages.length) return null;
  const resolvedTitle = title || deriveThreadTitle(safeMessages);
  const res = await apiRequest(`/academics/assistant-threads/${id}/`, {
    method: "PUT",
    body: { title: resolvedTitle, messages: safeMessages },
  });
  return res.ok ? res.data : null;
}

export async function deleteRemoteThread(threadId) {
  if (!isValidThreadId(threadId)) return false;
  const res = await apiRequest(`/academics/assistant-threads/${threadId}/`, {
    method: "DELETE",
  });
  return res.ok;
}

export function formatThreadTime(iso) {
  if (!iso) return "";
  const ts = Date.parse(iso);
  if (!ts) return "";
  const diffMin = Math.floor((Date.now() - ts) / 60000);
  if (diffMin < 1) return "Just now";
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  return new Date(ts).toLocaleDateString("en-NG", { month: "short", day: "numeric" });
}
