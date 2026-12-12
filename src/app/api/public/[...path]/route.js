const API_BASE = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1").replace(/\/+$/, "");

export const maxDuration = 30;

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function getCachePolicy(cleanPath) {
  if (cleanPath === "academics/colleges" || cleanPath === "places") {
    return { maxAge: 300, sMaxage: 3600, swr: 86400 };
  }
  if (cleanPath === "academics/timetables") {
    return { maxAge: 15, sMaxage: 60, swr: 600 };
  }
  if (cleanPath === "academics/class-updates") {
    return { maxAge: 15, sMaxage: 30, swr: 60 };
  }
  if (cleanPath === "academics/cohort-rep") {
    return { maxAge: 30, sMaxage: 60, swr: 300 };
  }
  if (
    cleanPath === "features" ||
    cleanPath === "events" ||
    cleanPath === "announcements" ||
    cleanPath === "academics/timetable" ||
    cleanPath === "academics/timtec" ||
    cleanPath === "academics/materials" ||
    cleanPath === "marketplace/businesses" ||
    cleanPath === "marketplace/products" ||
    cleanPath === "marketplace/listings"
  ) {
    return { maxAge: 60, sMaxage: 180, swr: 1800 };
  }
  const parts = cleanPath.split("/");
  if (parts.length === 3 && parts[0] === "marketplace" && parts[1] === "businesses" && UUID_RE.test(parts[2])) {
    return { maxAge: 60, sMaxage: 180, swr: 1800 };
  }
  return null;
}

export async function GET(request, context) {
  const resolvedParams = await context.params;
  const segments = Array.isArray(resolvedParams?.path) ? resolvedParams.path : [];
  if (segments.length === 0 || segments.some((s) => !s || s === "." || s === ".." || s.includes("\\"))) {
    return Response.json({ error: "Not found" }, { status: 404 });
  }

  const cleanPath = segments.join("/").replace(/\/+$/, "");
  const policy = getCachePolicy(cleanPath);
  if (!policy) {
    return Response.json({ error: "Endpoint not available on public proxy" }, { status: 404 });
  }

  const incomingUrl = new URL(request.url);
  const upstreamUrl = `${API_BASE}/${cleanPath}/${incomingUrl.search}`;

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 25000);

  try {
    const upstreamRes = await fetch(upstreamUrl, {
      method: "GET",
      headers: { Accept: "application/json" },
      next: { revalidate: policy.sMaxage },
      signal: controller.signal,
    });
    const bodyText = await upstreamRes.text();
    const contentType = upstreamRes.headers.get("content-type") || "application/json; charset=utf-8";

    if (!upstreamRes.ok) {
      return new Response(bodyText, {
        status: upstreamRes.status,
        headers: {
          "Content-Type": contentType,
          "Cache-Control": "no-store",
        },
      });
    }

    return new Response(bodyText, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Cache-Control": `public, max-age=${policy.maxAge}, s-maxage=${policy.sMaxage}, stale-while-revalidate=${policy.swr}`,
        "CDN-Cache-Control": `public, s-maxage=${policy.sMaxage}, stale-while-revalidate=${policy.swr}`,
        "Vercel-CDN-Cache-Control": `public, s-maxage=${policy.sMaxage}, stale-while-revalidate=${policy.swr}`,
      },
    });
  } catch {
    return Response.json(
      { error: "Upstream API temporarily unreachable." },
      { status: 504, headers: { "Cache-Control": "no-store" } }
    );
  } finally {
    clearTimeout(timeoutId);
  }
}
