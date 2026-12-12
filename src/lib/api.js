"use client";

const API_BASE = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1").replace(/\/+$/, "");

const CACHE_PREFIX = "ef_api_v1:";
const MAX_LOCAL_CACHE_BYTES = 220_000;
const MAX_LOCAL_ENTRIES = 50;
const DEFAULT_REQUEST_TIMEOUT_MS = 22_000;

let cachedToken = null;
let cachedTokenExp = 0;
let inFlightTokenRequest = null;
let tokenEpoch = 0;

const memoryApiCache = new Map();
const inFlightGets = new Map();

const PUBLIC_PROXY_EXACT = new Set([
  "features",
  "places",
  "events",
  "announcements",
  "academics/colleges",
  "academics/timetable",
  "academics/timetables",
  "academics/timtec",
  "academics/materials",
  "academics/class-updates",
  "academics/cohort-rep",
  "marketplace/businesses",
  "marketplace/products",
  "marketplace/listings",
]);
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function normalizePath(path) {
  return path.startsWith("/") ? path : `/${path}`;
}

function isPublicProxyPath(normalizedPath) {
  const pathOnly = normalizedPath.split("?")[0].replace(/^\/+|\/+$/g, "");
  if (PUBLIC_PROXY_EXACT.has(pathOnly)) return true;
  const parts = pathOnly.split("/");
  return parts.length === 3 && parts[0] === "marketplace" && parts[1] === "businesses" && UUID_RE.test(parts[2]);
}

function resolveRequestUrl(normalizedPath, { method, auth, bypassProxy }) {
  if (
    typeof window !== "undefined" &&
    method === "GET" &&
    auth === false &&
    !bypassProxy &&
    isPublicProxyPath(normalizedPath)
  ) {
    return `/api/public${normalizedPath}`;
  }
  return `${API_BASE}${normalizedPath}`;
}

function pruneLocalApiCache() {
  if (typeof window === "undefined") return;
  try {
    const entries = [];
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const key = window.localStorage.key(i);
      if (!key || !key.startsWith(CACHE_PREFIX)) continue;
      let savedAt = 0;
      try {
        savedAt = JSON.parse(window.localStorage.getItem(key) || "{}").savedAt || 0;
      } catch {
        savedAt = 0;
      }
      entries.push({ key, savedAt });
    }
    if (entries.length <= MAX_LOCAL_ENTRIES) return;
    entries.sort((a, b) => a.savedAt - b.savedAt);
    for (const old of entries.slice(0, entries.length - MAX_LOCAL_ENTRIES)) {
      window.localStorage.removeItem(old.key);
    }
  } catch {
    // Ignore storage access errors in restricted modes.
  }
}

export function readCachedApi(path, { maxStaleMs = 24 * 60 * 60 * 1000 } = {}) {
  const key = normalizePath(path);
  const now = Date.now();
  const mem = memoryApiCache.get(key);
  if (mem) {
    const ageMs = now - mem.savedAt;
    if (ageMs <= maxStaleMs) return { data: mem.data, savedAt: mem.savedAt, ageMs };
    memoryApiCache.delete(key);
  }
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(`${CACHE_PREFIX}${key}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed.savedAt !== "number" || !("data" in parsed)) return null;
    const ageMs = now - parsed.savedAt;
    if (ageMs > maxStaleMs) {
      window.localStorage.removeItem(`${CACHE_PREFIX}${key}`);
      return null;
    }
    memoryApiCache.set(key, { data: parsed.data, savedAt: parsed.savedAt });
    return { data: parsed.data, savedAt: parsed.savedAt, ageMs };
  } catch {
    return null;
  }
}

export function readLatestCachedApiMatch(pathPrefix, { maxStaleMs = 7 * 24 * 60 * 60 * 1000 } = {}) {
  if (typeof window === "undefined") return null;
  const cleanPrefix = normalizePath(pathPrefix);
  const now = Date.now();
  let newest = null;
  try {
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const storageKey = window.localStorage.key(i);
      if (!storageKey || !storageKey.startsWith(CACHE_PREFIX)) continue;
      const apiPath = storageKey.slice(CACHE_PREFIX.length);
      if (!apiPath.startsWith(cleanPrefix)) continue;
      const parsed = JSON.parse(window.localStorage.getItem(storageKey) || "null");
      if (!parsed || typeof parsed.savedAt !== "number" || now - parsed.savedAt > maxStaleMs) continue;
      if (!newest || parsed.savedAt > newest.savedAt) {
        newest = { data: parsed.data, savedAt: parsed.savedAt, path: apiPath };
      }
    }
  } catch {
    return null;
  }
  return newest;
}

export function writeCachedApi(path, data) {
  const key = normalizePath(path);
  const entry = { data, savedAt: Date.now() };
  memoryApiCache.set(key, entry);
  if (typeof window === "undefined") return;
  try {
    const encoded = JSON.stringify(entry);
    if (encoded.length > MAX_LOCAL_CACHE_BYTES) return;
    window.localStorage.setItem(`${CACHE_PREFIX}${key}`, encoded);
    pruneLocalApiCache();
  } catch {
    // Ignore storage quota errors cleanly.
  }
}

export function invalidateCachedApi(prefix = "") {
  const cleanPrefix = prefix ? normalizePath(prefix) : "";
  for (const key of Array.from(memoryApiCache.keys())) {
    if (!cleanPrefix || key.startsWith(cleanPrefix)) {
      memoryApiCache.delete(key);
    }
  }
  if (typeof window === "undefined") return;
  try {
    for (let i = window.localStorage.length - 1; i >= 0; i -= 1) {
      const storageKey = window.localStorage.key(i);
      if (!storageKey || !storageKey.startsWith(CACHE_PREFIX)) continue;
      const apiKey = storageKey.slice(CACHE_PREFIX.length);
      if (!cleanPrefix || apiKey.startsWith(cleanPrefix)) {
        window.localStorage.removeItem(storageKey);
      }
    }
  } catch {
    // Ignore storage errors.
  }
}

export function clearAllApiCaches() {
  memoryApiCache.clear();
  inFlightGets.clear();
  invalidateCachedApi("");
}

function parseJwtExp(token) {
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return 0;
    const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), "=");
    const payload = JSON.parse(atob(padded));
    return typeof payload?.exp === "number" ? payload.exp : 0;
  } catch {
    return 0;
  }
}

export function clearAuthTokenCache() {
  tokenEpoch += 1;
  cachedToken = null;
  cachedTokenExp = 0;
  inFlightTokenRequest = null;
}

export function unwrapList(data) {
  if (Array.isArray(data)) return data;
  return Array.isArray(data?.results) ? data.results : [];
}

/**
 * Fetch the short-lived EdDSA JWT directly from /api/auth/token.
 * Calling /api/auth/token directly avoids @neon/auth 0.8.x's client cache hook
 * that maps /token to cached getSession() payloads lacking a JWT.
 */
export async function getAuthToken({ forceRefresh = false } = {}) {
  const nowSeconds = Math.floor(Date.now() / 1000);
  if (!forceRefresh && cachedToken && (!cachedTokenExp || cachedTokenExp - 30 > nowSeconds)) {
    return cachedToken;
  }

  if (forceRefresh) {
    cachedToken = null;
    cachedTokenExp = 0;
    inFlightTokenRequest = null;
  }

  if (!inFlightTokenRequest) {
    const requestEpoch = tokenEpoch;
    const promise = (async () => {
      try {
        const res = await fetch("/api/auth/token", {
          method: "GET",
          credentials: "include",
          cache: "no-store",
        });
        if (!res.ok) {
          if (requestEpoch === tokenEpoch) {
            cachedToken = null;
            cachedTokenExp = 0;
          }
          return null;
        }
        const data = await res.json();
        const token = typeof data?.token === "string" && data.token ? data.token : null;
        if (requestEpoch === tokenEpoch) {
          cachedToken = token;
          cachedTokenExp = token ? parseJwtExp(token) : 0;
        }
        return token;
      } catch {
        return null;
      } finally {
        if (inFlightTokenRequest === promise) {
          inFlightTokenRequest = null;
        }
      }
    })();
    inFlightTokenRequest = promise;
  }

  return await inFlightTokenRequest;
}

async function fetchJson(url, { method, headers, body, signal }) {
  let res;
  let data = null;
  const controller = signal ? null : new AbortController();
  const timeoutId = controller ? setTimeout(() => controller.abort(), DEFAULT_REQUEST_TIMEOUT_MS) : null;
  try {
    res = await fetch(url, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: signal || controller?.signal,
    });
    const contentType = res.headers.get("content-type") || "";
    if (contentType.includes("application/json") && res.status !== 204) {
      data = await res.json();
    }
    return { res, data, networkError: false };
  } catch {
    return { res: null, data: null, networkError: true };
  } finally {
    if (timeoutId) clearTimeout(timeoutId);
  }
}

export async function apiRequest(
  path,
  { method = "GET", body, auth = true, signal, bypassProxy = false } = {}
) {
  const normalizedPath = normalizePath(path);
  const url = resolveRequestUrl(normalizedPath, { method, auth, bypassProxy });
  const canDedup = method === "GET" && body === undefined && !signal;
  const dedupKey = canDedup ? `${auth ? "auth" : "pub"}:${url}` : null;

  if (dedupKey && inFlightGets.has(dedupKey)) {
    return await inFlightGets.get(dedupKey);
  }

  const execute = async () => {
    const headers = {};
    if (body !== undefined) {
      headers["Content-Type"] = "application/json";
    }

    let usedToken = null;
    if (auth) {
      usedToken = await getAuthToken();
      if (usedToken) {
        headers.Authorization = `Bearer ${usedToken}`;
      }
    }

    let { res, data, networkError } = await fetchJson(url, { method, headers, body, signal });
    if (networkError || !res) {
      return {
        ok: false,
        status: 0,
        error: "Couldn't connect right now. Check your network and try again.",
      };
    }

    // If the JWT expired or failed verification, force one fresh token retry
    if (auth && res.status === 401) {
      const freshToken = await getAuthToken({ forceRefresh: true });
      if (freshToken && freshToken !== usedToken) {
        const retryHeaders = { ...headers, Authorization: `Bearer ${freshToken}` };
        const retry = await fetchJson(url, { method, headers: retryHeaders, body, signal });
        if (retry.networkError || !retry.res) {
          return {
            ok: false,
            status: 0,
            error: "Couldn't connect right now. Check your network and try again.",
          };
        }
        res = retry.res;
        data = retry.data;
      } else if (!freshToken) {
        clearAuthTokenCache();
      }
    }

    if (!res.ok) {
      const message =
        data?.error?.message ||
        data?.detail ||
        (typeof data?.error === "string" ? data.error : null) ||
        "Request failed.";
      return { ok: false, status: res.status, error: message, data };
    }

    return { ok: true, status: res.status, data };
  };

  if (!dedupKey) {
    return await execute();
  }

  const promise = execute().finally(() => {
    if (inFlightGets.get(dedupKey) === promise) {
      inFlightGets.delete(dedupKey);
    }
  });
  inFlightGets.set(dedupKey, promise);
  return await promise;
}

/**
 * Stale-while-revalidate GET helper for high-latency / congested mobile networks:
 * serves cached data immediately when available, then refreshes quietly in the background.
 */
export async function fetchWithSWR(
  path,
  {
    ttlMs = 120_000,
    maxStaleMs = 24 * 60 * 60 * 1000,
    auth = false,
    bypassProxy = false,
    force = false,
    onData,
  } = {}
) {
  const cached = readCachedApi(path, { maxStaleMs });
  if (cached) {
    onData?.(cached.data, { fromCache: true, ageMs: cached.ageMs });
    if (!force && cached.ageMs < ttlMs) {
      return { ok: true, status: 200, data: cached.data, fromCache: true };
    }
  }

  const res = await apiRequest(path, { method: "GET", auth, bypassProxy });
  if (res.ok && res.data !== undefined) {
    writeCachedApi(path, res.data);
    onData?.(res.data, { fromCache: false, ageMs: 0 });
  }
  return res;
}

async function compressUploadImage(file, targetMime) {
  if (
    typeof window === "undefined" ||
    !(file instanceof File) ||
    !/^image\/(jpeg|webp|png)$/i.test(targetMime || file.type || "") ||
    file.size < 180_000
  ) {
    return file;
  }

  return new Promise((resolve) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new window.Image();
    img.onload = () => {
      try {
        const maxDim = 960;
        const scale = Math.min(1, maxDim / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
        const width = Math.max(1, Math.round((img.naturalWidth || maxDim) * scale));
        const height = Math.max(1, Math.round((img.naturalHeight || maxDim) * scale));

        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(file);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const mime = /^image\/(jpeg|webp|png)$/i.test(targetMime) ? targetMime : file.type;
        canvas.toBlob(
          (blob) => {
            if (!blob || blob.size >= file.size) {
              resolve(file);
              return;
            }
            resolve(new File([blob], file.name, { type: mime, lastModified: Date.now() }));
          },
          mime,
          0.78
        );
      } catch {
        resolve(file);
      } finally {
        URL.revokeObjectURL(objectUrl);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(file);
    };
    img.src = objectUrl;
  });
}

export async function uploadToPresignedPost(presigned, file) {
  const targetMime = presigned.fields?.["Content-Type"] || file?.type || "";
  const preparedFile = await compressUploadImage(file, targetMime);

  const formData = new FormData();
  Object.entries(presigned.fields || {}).forEach(([k, v]) => formData.append(k, v));
  formData.append("file", preparedFile);

  const res = await fetch(presigned.url, { method: "POST", body: formData });
  if (!res.ok) {
    throw new Error(`Upload failed (${res.status}).`);
  }
  return true;
}
