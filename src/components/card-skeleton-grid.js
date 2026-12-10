export function CardSkeletonGrid({ count = 6, columns = "sm:grid-cols-2 lg:grid-cols-3", imageHeight = "h-36" }) {
  return (
    <div className={`grid grid-cols-1 gap-4 lg:gap-5 ${columns}`} aria-busy="true" aria-label="Loading cards">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="card overflow-hidden">
          <div className={`animate-pulse bg-brand-100/70 ${imageHeight}`} />
          <div className="flex flex-col gap-2.5 p-4">
            <div className="h-4 w-2/3 animate-pulse rounded-lg bg-brand-100/70" />
            <div className="h-3 w-1/2 animate-pulse rounded-lg bg-line/70" />
            <div className="mt-1 h-16 animate-pulse rounded-xl bg-bg" />
            <div className="h-9 animate-pulse rounded-xl bg-brand-100/60" />
          </div>
        </div>
      ))}
    </div>
  );
}
