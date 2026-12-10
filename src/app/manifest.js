export default function manifest() {
  return {
    id: "/",
    name: "Explore FUNAAB",
    short_name: "Explore FUNAAB",
    description:
      "Class timetables, lecture hall directions, course materials, campus vendors, and events for FUNAAB students.",
    start_url: "/?source=pwa",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#F5F7F3",
    theme_color: "#1F5D3C",
    categories: ["education", "navigation", "lifestyle"],
    icons: [
      {
        src: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
    shortcuts: [
      {
        name: "My Schedule",
        short_name: "Timetable",
        description: "Check today's classes and lecture halls",
        url: "/academics",
        icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }],
      },
      {
        name: "Explore Campus",
        short_name: "Explore",
        description: "Find lecture halls, CBT centres, and campus spots",
        url: "/explore",
        icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }],
      },
      {
        name: "FUNAAB AI",
        short_name: "AI Guide",
        description: "Ask for hall directions, classes, or campus info",
        url: "/assistant",
        icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }],
      },
      {
        name: "Marketplace",
        short_name: "Market",
        description: "Browse campus vendors and student listings",
        url: "/marketplace",
        icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }],
      },
    ],
  };
}
