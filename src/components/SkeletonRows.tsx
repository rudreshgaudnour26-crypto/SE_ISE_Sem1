export function SkeletonRows({ count = 4 }: { count?: number }) {
  return (
    <div className="divide-y divide-slate-200 border border-slate-200 bg-white rounded-lg" aria-busy="true">
      {Array.from({ length: count }).map((_, index) => (
        <div key={index} className="flex items-center justify-between gap-4 px-5 py-4">
          <div className="space-y-2 flex-1">
            <div className="h-4 w-48 bg-slate-200 rounded animate-pulse" />
            <div className="h-3 w-72 bg-slate-100 rounded animate-pulse" />
          </div>
          <div className="h-4 w-24 bg-slate-100 rounded animate-pulse" />
        </div>
      ))}
    </div>
  );
}
