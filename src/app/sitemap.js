const BASE_URL = "https://explorefunaab.vercel.app";

// Only list genuinely public 200 OK routes (avoiding login-gated URLs that redirect crawlers).
const PUBLIC_ROUTES = [
  { path: "/", changeFrequency: "daily", priority: 1.0 },
  { path: "/timetable-guide", changeFrequency: "weekly", priority: 0.9 },
  { path: "/campus-guide", changeFrequency: "weekly", priority: 0.9 },
  { path: "/campus-market", changeFrequency: "daily", priority: 0.9 },
  { path: "/business/apply", changeFrequency: "monthly", priority: 0.7 },
  { path: "/college-president/apply", changeFrequency: "monthly", priority: 0.7 },
  { path: "/privacy", changeFrequency: "monthly", priority: 0.5 },
  { path: "/terms", changeFrequency: "monthly", priority: 0.5 },
  { path: "/contact", changeFrequency: "monthly", priority: 0.5 },
];

export default function sitemap() {
  const lastModified = new Date();
  return PUBLIC_ROUTES.map((route) => ({
    url: `${BASE_URL}${route.path === "/" ? "" : route.path}`,
    lastModified,
    changeFrequency: route.changeFrequency,
    priority: route.priority,
  }));
}
