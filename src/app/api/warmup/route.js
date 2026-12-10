const API_BASE = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1").replace(/\/+$/, "");

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET() {
  const startedAt = Date.now();
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 45000);

  try {
    const res = await fetch(`${API_BASE}/health/`, {
      method: "GET",
      headers: { Accept: "application/json" },
      cache: "no-store",
      signal: controller.signal,
    });

    return Response.json(
      {
        ok: res.ok,
        status: res.status,
        latencyMs: Date.now() - startedAt,
      },
      {
        status: res.ok ? 200 : 503,
        headers: { "Cache-Control": "no-store" },
      }
    );
  } catch {
    return Response.json(
      {
        ok: false,
        status: 504,
        latencyMs: Date.now() - startedAt,
      },
      {
        status: 504,
        headers: { "Cache-Control": "no-store" },
      }
    );
  } finally {
    clearTimeout(timeoutId);
  }
}
