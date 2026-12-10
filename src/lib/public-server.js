const API_BASE = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1").replace(/\/+$/, "");

/**
 * Fetches public backend endpoints for static/ISR campus SEO pages,
 * always falling back cleanly if the upstream API is unreachable or cold.
 */
export async function fetchPublicJson(path, { revalidate = 3600, timeoutMs = 4500 } = {}) {
  const clean = path.startsWith("/") ? path : `/${path}`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(`${API_BASE}${clean}`, {
      method: "GET",
      headers: { Accept: "application/json" },
      next: { revalidate },
      signal: controller.signal,
    });
    if (!res.ok) return null;
    const data = await res.json();
    return Array.isArray(data) ? data : Array.isArray(data?.results) ? data.results : data;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}
