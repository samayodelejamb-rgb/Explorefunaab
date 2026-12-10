import Image from "next/image";

// The FUNAAB seal replaces the old leaf "EF" tile everywhere the brand
// mark appears. The seal ships as a transparent PNG (public/funaab-seal.png),
// so it sits directly on the surface color — no backing tile needed.
//
// Sizes map to the spots it's used in: 36px header tiles, 40px loaders,
// 44px brand panels, etc.
const SIZE_CLASSES = {
  sm: "h-8 w-8",
  md: "h-9 w-9",
  lg: "h-11 w-11",
  xl: "h-12 w-12",
};

export function BrandMark({ size = "md", className = "" }) {
  return (
    <span
      className={`relative inline-block shrink-0 ${SIZE_CLASSES[size] ?? SIZE_CLASSES.md} ${className}`}
    >
      <Image
        src="/funaab-seal.png"
        alt="FUNAAB seal"
        fill
        sizes="(max-width: 768px) 36px, 44px"
        className="object-contain"
        loading="eager"
      />
    </span>
  );
}
