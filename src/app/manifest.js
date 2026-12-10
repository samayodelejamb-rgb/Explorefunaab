export default function manifest() {
  return {
    name: "Explore FUNAAB",
    short_name: "Explore FUNAAB",
    description:
      "University super-app for Federal University of Agriculture, Abeokuta (FUNAAB) schedules, places, marketplace, and campus AI.",
    start_url: "/",
    display: "standalone",
    background_color: "#F5F7F3",
    theme_color: "#1F5D3C",
    icons: [
      {
        src: "/icon.png",
        sizes: "128x128",
        type: "image/png",
      },
      {
        src: "/apple-icon.png",
        sizes: "180x180",
        type: "image/png",
      },
    ],
  };
}
