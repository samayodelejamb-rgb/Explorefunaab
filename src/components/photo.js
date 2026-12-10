"use client";

import { useState } from "react";
import Image from "next/image";

// <Photo> is the shared picture component across Explore FUNAAB:
//  - Renders a tinted gradient + subtle pulse behind the frame at 0ms so cards
//    never flash blank boxes on slow campus cellular connections.
//  - Uses Next.js AVIF/WebP optimization for both bundled local photos and
//    uploaded Neon Object Storage photos (configured in next.config.mjs).
//  - Automatically keeps the designed fallback art if an image fails to load.

const PHOTOS = JSON.parse(process.env.NEXT_PUBLIC_PHOTOS || "{}");

function resolvePhoto(src) {
  if (!src) return null;
  if (src.startsWith("https://") || src.startsWith("http://")) return src;
  return PHOTOS[src.replace(/\.(jpe?g|png|webp|avif)$/i, "")] ?? null;
}

function isNextOptimizable(file) {
  if (!file) return false;
  if (file.startsWith("/")) return true;
  try {
    const parsed = new URL(file);
    return parsed.protocol === "https:" && parsed.hostname.endsWith(".neon.tech");
  } catch {
    return false;
  }
}

const TONES = {
  brand: { bg: "linear-gradient(135deg,#E6F1E8 0%,#BCDAC3 100%)", ink: "#1F5D3C" },
  amber: { bg: "linear-gradient(135deg,#FBF0DB 0%,#EFCE98 100%)", ink: "#8A5A1E" },
  violet: { bg: "linear-gradient(135deg,#EEE8FB 0%,#CFC2F1 100%)", ink: "#5B45B0" },
  rose: { bg: "linear-gradient(135deg,#FCE6EE 0%,#EFB9CF 100%)", ink: "#A63F70" },
  forest: { bg: "linear-gradient(135deg,#1F5D3C 0%,#0F3521 100%)", ink: "#CFE6D5" },
};

function hash(str = "") {
  let h = 0;
  for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) >>> 0;
  return h;
}

const PATTERNS = [
  { image: "radial-gradient(currentColor 1px, transparent 1.6px)", size: "16px 16px" },
  { image: "repeating-linear-gradient(45deg, currentColor 0 1px, transparent 1px 14px)", size: "auto" },
  {
    image: "linear-gradient(currentColor 1px, transparent 1px), linear-gradient(90deg, currentColor 1px, transparent 1px)",
    size: "22px 22px",
  },
  { image: "repeating-radial-gradient(circle at 85% 15%, currentColor 0 1px, transparent 1px 20px)", size: "auto" },
];

const GHOSTS = [
  "-bottom-4 -right-4 rotate-0",
  "-top-5 -left-5 -rotate-12",
  "-bottom-5 -left-3 rotate-6",
  "-top-4 -right-6 rotate-12",
];

export function FallbackArt({ icon: Icon, tone = "brand", compact = false, seed = "", loading = false }) {
  const t = TONES[tone] ?? TONES.brand;
  const h = hash(seed);
  const pattern = PATTERNS[h % PATTERNS.length];
  const ghost = GHOSTS[(h >> 3) % GHOSTS.length];
  const angle = 115 + (h % 5) * 18;
  const background = t.bg.replace("135deg", `${angle}deg`);

  return (
    <div
      aria-hidden="true"
      className={`absolute inset-0 overflow-hidden ${loading ? "animate-pulse" : ""}`}
      style={{ background, color: t.ink }}
    >
      <div
        className="absolute inset-0 opacity-[0.15]"
        style={{ backgroundImage: pattern.image, backgroundSize: pattern.size }}
      />
      {Icon && !compact && (
        <Icon className={`absolute h-[85%] w-auto opacity-[0.15] ${ghost}`} strokeWidth={1.1} />
      )}
      {Icon && (
        <div className="absolute inset-0 flex items-center justify-center">
          {compact ? (
            <Icon className="h-5 w-5 opacity-80" strokeWidth={1.75} />
          ) : (
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-white/60 shadow-sm ring-1 ring-white/70 backdrop-blur-sm">
              <Icon className="h-5 w-5" strokeWidth={1.75} />
            </span>
          )}
        </div>
      )}
    </div>
  );
}

export function Photo({
  src,
  alt = "",
  icon,
  tone = "brand",
  compact = false,
  priority = false,
  sizes = "(min-width: 1280px) 340px, (min-width: 640px) 300px, 360px",
  quality = 65,
  className = "",
  imgClassName = "",
  scrim = "",
}) {
  const file = resolvePhoto(src);
  const [loadedFile, setLoadedFile] = useState(null);
  const [erroredFile, setErroredFile] = useState(null);

  const isLoaded = Boolean(file) && loadedFile === file;
  const isErrored = Boolean(file) && erroredFile === file;
  const showImage = Boolean(file) && !isErrored;
  const useNextImage = showImage && isNextOptimizable(file);

  return (
    <div className={`${/\babsolute\b/.test(className) ? "" : "relative"} overflow-hidden ${className}`}>
      {(!showImage || !isLoaded) && (
        <FallbackArt
          icon={icon}
          tone={tone}
          compact={compact}
          seed={src || alt}
          loading={showImage && !isLoaded}
        />
      )}

      {showImage &&
        (useNextImage ? (
          <Image
            src={file}
            alt={alt}
            fill
            sizes={sizes}
            quality={quality}
            loading={priority ? "eager" : "lazy"}
            fetchPriority={priority ? "high" : "auto"}
            decoding="async"
            onLoad={() => setLoadedFile(file)}
            onError={() => setErroredFile(file)}
            className={`object-cover ${imgClassName}`}
          />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={file}
            alt={alt}
            loading={priority ? "eager" : "lazy"}
            fetchPriority={priority ? "high" : "auto"}
            decoding="async"
            onLoad={() => setLoadedFile(file)}
            onError={() => setErroredFile(file)}
            className={`absolute inset-0 h-full w-full object-cover ${imgClassName}`}
          />
        ))}

      {showImage && scrim && <div className={`pointer-events-none absolute inset-0 ${scrim}`} />}
    </div>
  );
}
