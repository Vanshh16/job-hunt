import { Bone, HeaderSkeleton, TableSkeleton } from "@/components/Skeleton";

export default function Loading() {
  return (
    <div aria-busy="true" aria-label="Loading jobs">
      <HeaderSkeleton />
      <div className="mb-4 flex gap-4 border-b border-zinc-200 pb-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <Bone key={i} className="h-4 w-16" />
        ))}
      </div>
      <div className="mb-4 flex flex-wrap gap-2">
        <Bone className="h-9 min-w-60 flex-1" />
        <Bone className="h-9 w-24" />
        <Bone className="h-9 w-24" />
        <Bone className="h-9 w-28" />
      </div>
      <TableSkeleton rows={10} />
    </div>
  );
}
