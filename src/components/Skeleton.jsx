export function SkeletonLine({ width = "100%" }) {
  return (
    <div
      className="h-3 animate-pulse rounded bg-slate-200"
      style={{ width }}
    />
  );
}

export function SkeletonBlock({ lines = 3, className = "" }) {
  return (
    <div className={`space-y-2 ${className}`}>
      {Array.from({ length: lines }).map((_, i) => (
        <SkeletonLine key={i} width={i === lines - 1 ? "60%" : "100%"} />
      ))}
    </div>
  );
}

export function SkeletonCard({ labelWidth = "40%", lines = 2 }) {
  return (
    <div className="rounded-md border border-slate-200 bg-white p-4">
      <div className="mb-2 h-2.5 animate-pulse rounded bg-slate-200" style={{ width: labelWidth }} />
      <SkeletonBlock lines={lines} />
    </div>
  );
}
