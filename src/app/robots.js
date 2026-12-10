export default function robots() {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/admin/", "/api/", "/business/", "/college-president/"],
      },
    ],
    sitemap: "https://explorefunaab.vercel.app/sitemap.xml",
    host: "https://explorefunaab.vercel.app",
  };
}
