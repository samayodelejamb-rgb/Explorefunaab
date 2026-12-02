import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Photos the team drops into public/images/ are picked up automatically: this
// builds a lookup of { "/images/events/techfest-2026": "/images/events/techfest-2026.jpg" }
// at dev/build time, so a <Photo> shows the real picture when the file exists
// and a designed fallback when it doesn't (no broken images, no 404 noise).
// Restart `npm run dev` after adding photos.
function listPhotos(dir, base = "/images") {
  const found = {};
  if (!fs.existsSync(dir)) return found;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const abs = path.join(dir, entry.name);
    const web = `${base}/${entry.name}`;
    if (entry.isDirectory()) Object.assign(found, listPhotos(abs, web));
    else if (/\.(jpe?g|png|webp|avif)$/i.test(entry.name)) found[web.replace(/\.[^.]+$/, "")] = web;
  }
  return found;
}

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Turbopack was complaining that package-lock.json sat "outside the
  // current Git repository" — pinning the root to this folder fixes the
  // workspace detection (matters when the repo is nested, e.g. C:\Users\HP\Explorefunaab).
  turbopack: {
    root: __dirname,
  },
  env: {
    NEXT_PUBLIC_PHOTOS: JSON.stringify(listPhotos(path.join(__dirname, "public", "images"))),
  },
};

export default nextConfig;
