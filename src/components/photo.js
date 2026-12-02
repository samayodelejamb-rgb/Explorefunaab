import Image from "next/image";

// <Photo> is the one way to show a picture in the app.
//
//  - If a real photo exists for `src` (dropped into public/images/, see the
//    shot list in public/images/README.md), it is shown, cropped to fit.
//  - If not, a designed fallback is drawn instead: a tinted gradient with a
//    fine dot texture and the slot's icon. No broken images, ever.
//
// `src` is a path WITHOUT needing the extension (".jpg", ".png", ".webp" all
// work). The lookup of which files exist is built by next.config.mjs, so
// restart `npm run dev` after adding photos.

const PHOTOS = JSON.parse(process.env.NEXT_PUBLIC_PHOTOS || "{}");

function resolvePhoto(src) {
  if (!src) return null;
  if (src.startsWith("https://") || src.startsWith("http://")) return src;
  return PHOTOS[src.replace(/\.(jpe?g|png|webp|avif)$/i, "")] ?? null;
}

const TONES = {
  brand: { bg: "linear-gradient(135deg,#E6F1E8 0%,#BCDAC3 100%)", ink: "#1F5D3C" },
  amber: { bg: "linear-gradient(135deg,#FBF0DB 0%,#EFCE98 100%)", ink: "#8A5A1E" },
  violet: { bg: "linear-gradient(135deg,#EEE8FB 0%,#CFC2F1 100%)", ink: "#5B45B0" },
  rose: { bg: "linear-gradient(135deg,#FCE6EE 0%,#EFB9CF 100%)", ink: "#A63F70" },
  forest: { bg: "linear-gradient(135deg,#1F5D3C 0%,#0F3521 100%)", ink: "#CFE6D5" },
};

// A stable number from a string, so the same slot always draws the same art
// but neighbouring cards differ (a grid of identical placeholders looks unfinished).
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
// where the large faint icon sits, and how it is tilted
const GHOSTS = [
  "-bottom-4 -right-4 rotate-0",
  "-top-5 -left-5 -rotate-12",
  "-bottom-5 -left-3 rotate-6",
  "-top-4 -right-6 rotate-12",
];

export function FallbackArt({ icon: Icon, tone = "brand", compact = false, seed = "" }) {
  const t = TONES[tone] ?? TONES.brand;
  const h = hash(seed);
  const pattern = PATTERNS[h % PATTERNS.length];
  const ghost = GHOSTS[(h >> 3) % GHOSTS.length];
  const angle = 115 + (h % 5) * 18;
  const background = t.bg.replace("135deg", `${angle}deg`);

  return (
    <div aria-hidden="true" className="absolute inset-0 overflow-hidden" style={{ background, color: t.ink }}>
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
  sizes = "(min-width: 1024px) 33vw, 100vw",
  className = "",
  imgClassName = "",
  scrim = "",
}) {
  const file = resolvePhoto(src);
  const isRemote = typeof file === "string" && (file.startsWith("https://") || file.startsWith("http://"));

  return (
    <div className={`${/\babsolute\b/.test(className) ? "" : "relative"} overflow-hidden ${className}`}>
      {file ? (
        isRemote ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={file}
            alt={alt}
            loading={priority ? "eager" : "lazy"}
            className={`absolute inset-0 h-full w-full object-cover ${imgClassName}`}
          />
        ) : (
          <Image
            src={file}
            alt={alt}
            fill
            sizes={sizes}
            priority={priority}
            className={`object-cover ${imgClassName}`}
          />
        )
      ) : (
        <FallbackArt icon={icon} tone={tone} compact={compact} seed={src || alt} />
      )}
      {/* a darkening gradient for text over a REAL photo (not drawn on the fallback) */}
      {file && scrim && <div className={`absolute inset-0 ${scrim}`} />}
    </div>
  );
}
