// Loading placeholders shown instantly while a page's data loads.

export function Bone({ className = "" }: { className?: string }) {
  return <div className={`animate-pulse rounded-md bg-zinc-200/70 ${className}`} />;
}

export function HeaderSkeleton({ action = true }: { action?: boolean }) {
  return (
    <div className="mb-6 flex items-end justify-between gap-4">
      <div className="space-y-2.5">
        <Bone className="h-7 w-48" />
        <Bone className="h-4 w-80 max-w-[70vw]" />
      </div>
      {action && <Bone className="hidden h-9 w-28 sm:block" />}
    </div>
  );
}

export function TableSkeleton({ rows = 8 }: { rows?: number }) {
  return (
    <div className="card overflow-hidden">
      <div className="flex gap-4 border-b border-zinc-200 bg-zinc-50/70 px-4 py-3">
        <Bone className="h-3 w-8" />
        <Bone className="h-3 w-24" />
        <Bone className="ml-auto h-3 w-16" />
      </div>
      <div className="divide-y divide-zinc-100">
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="flex items-center gap-4 px-4 py-4">
            <Bone className="h-6 w-8" />
            <Bone className="size-9 rounded-lg" />
            <div className="flex-1 space-y-2">
              <Bone className="h-4 w-2/5" />
              <Bone className="h-3 w-3/5" />
            </div>
            <Bone className="hidden h-3 w-24 lg:block" />
            <Bone className="hidden h-5 w-16 rounded-full sm:block" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function CardSkeleton({ lines = 4, className = "" }: { lines?: number; className?: string }) {
  return (
    <div className={`card-pad space-y-3 ${className}`}>
      <Bone className="h-4 w-32" />
      {Array.from({ length: lines }).map((_, i) => (
        <Bone key={i} className={`h-3 ${i % 3 === 2 ? "w-2/3" : "w-full"}`} />
      ))}
    </div>
  );
}

/** Generic page: header + two-column cards. */
export function PageSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading">
      <HeaderSkeleton />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="card-pad space-y-3">
            <Bone className="h-3 w-24" />
            <Bone className="h-7 w-16" />
          </div>
        ))}
      </div>
      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <CardSkeleton lines={8} className="xl:col-span-2" />
        <CardSkeleton lines={5} />
      </div>
    </div>
  );
}
