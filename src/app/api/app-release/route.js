const GITHUB_RELEASE_API = "https://api.github.com/repos/samayodelejamb-rgb/Explorefunaab/releases/latest";

export const maxDuration = 15;

export async function GET() {
  try {
    const res = await fetch(GITHUB_RELEASE_API, {
      headers: {
        Accept: "application/vnd.github+json",
        "User-Agent": "explore-funaab-app",
      },
      next: { revalidate: 900 },
    });

    if (!res.ok) {
      return Response.json(
        { available: false },
        { headers: { "Cache-Control": "public, max-age=120, s-maxage=300, stale-while-revalidate=900" } }
      );
    }

    const release = await res.json();
    const assets = Array.isArray(release?.assets) ? release.assets : [];
    const apk = assets.find(
      (a) => typeof a?.name === "string" && a.name.toLowerCase().endsWith(".apk")
    );

    if (!apk?.browser_download_url) {
      return Response.json(
        { available: false },
        { headers: { "Cache-Control": "public, max-age=120, s-maxage=300, stale-while-revalidate=900" } }
      );
    }

    return Response.json(
      {
        available: true,
        version: release.tag_name || release.name || "latest",
        fileName: apk.name,
        downloadUrl: apk.browser_download_url,
        sizeBytes: apk.size || 0,
      },
      { headers: { "Cache-Control": "public, max-age=300, s-maxage=900, stale-while-revalidate=3600" } }
    );
  } catch {
    return Response.json(
      { available: false },
      { headers: { "Cache-Control": "no-store" } }
    );
  }
}
