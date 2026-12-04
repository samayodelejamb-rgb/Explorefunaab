"use client";

const API_BASE = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1").replace(/\/+$/, "");

let cachedToken = null;
let cachedTokenExp = 0;
let inFlightTokenRequest = null;
let tokenEpoch = 0;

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
  try {
    res = await fetch(url, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal,
    });
    const contentType = res.headers.get("content-type") || "";
    if (contentType.includes("application/json") && res.status !== 204) {
      data = await res.json();
    }
    return { res, data, networkError: false };
  } catch {
    return { res: null, data: null, networkError: true };
  }
}

export async function apiRequest(path, { method = "GET", body, auth = true, signal } = {}) {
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

  const url = `${API_BASE}${path.startsWith("/") ? path : `/${path}`}`;
  let { res, data, networkError } = await fetchJson(url, { method, headers, body, signal });
  if (networkError || !res) {
    return {
      ok: false,
      status: 0,
      error: "Couldn't reach the Explore FUNAAB API server. Make sure the DRF backend is running.",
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
          error: "Couldn't reach the Explore FUNAAB API server. Make sure the DRF backend is running.",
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
}

export async function uploadToPresignedPost(upload, file) {
  const formData = new FormData();
  for (const [k, v] of Object.entries(upload.fields || {})) {
    formData.append(k, v);
  }
  const signedType = upload?.fields?.["Content-Type"];
  const uploadFile =
    signedType && file && file.type !== signedType
      ? new File([file], file.name, { type: signedType })
      : file;
  formData.append("file", uploadFile);

  const res = await fetch(upload.url, {
    method: "POST",
    body: formData,
  });
  if (!res.ok) {
    let detail = "";
    try {
      const text = await res.text();
      const codeMatch = text.match(/<Code>([^<]+)<\/Code>/i);
      const msgMatch = text.match(/<Message>([^<]+)<\/Message>/i);
      detail = [codeMatch?.[1], msgMatch?.[1]].filter(Boolean).join(": ");
    } catch {
      // ignore body parse errors
    }
    throw new Error(
      detail
        ? `Direct upload to Neon Object Storage failed (${res.status} ${detail}).`
        : `Direct upload to Neon Object Storage failed (${res.status}).`
    );
  }
}
