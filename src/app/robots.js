export default function robots() {
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/business/apply", "/college-president/apply"],
        disallow: [
          "/admin/",
          "/api/",
          "/profile",
          "/tickets",
          "/business/analytics",
          "/business/orders",
          "/business/products",
          "/business/profile",
          "/business/promotions",
          "/business/reviews",
          "/college-president/materials",
          "/college-president/timetables",
        ],
      },
    ],
    sitemap: "https://explorefunaab.vercel.app/sitemap.xml",
    host: "https://explorefunaab.vercel.app",
  };
}
