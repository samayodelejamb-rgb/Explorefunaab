const PACKAGE_NAME = "com.explorefunaab.app";

export async function GET() {
  const raw = process.env.ANDROID_SHA256_FINGERPRINTS || "";
  const fingerprints = raw
    .split(",")
    .map((fp) => fp.trim().toUpperCase())
    .filter(Boolean);

  const payload =
    fingerprints.length > 0
      ? [
          {
            relation: ["delegate_permission/common.handle_all_urls"],
            target: {
              namespace: "android_app",
              package_name: PACKAGE_NAME,
              sha256_cert_fingerprints: fingerprints,
            },
          },
        ]
      : [];

  return Response.json(payload, {
    headers: {
      "Cache-Control": "public, max-age=300, s-maxage=600, stale-while-revalidate=3600",
    },
  });
}
