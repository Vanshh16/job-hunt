import { Bone, HeaderSkeleton } from "@/components/Skeleton";

export default function Loading() {
  return (
    <div aria-busy="true" aria-label="Loading pipeline">
      <HeaderSkeleton action={false} />
      <div className="flex gap-4 overflow-hidden">
        {Array.from({ length: 5 }).map((_, c) => (
          <div key={c} className="w-72 shrink-0 space-y-2 rounded-xl bg-zinc-100/70 p-2">
            <Bone className="m-1.5 h-4 w-24" />
            {Array.from({ length: 3 - (c % 2) }).map((_, i) => (
              <div key={i} className="space-y-2 rounded-lg border border-zinc-200 bg-white p-3">
                <Bone className="h-4 w-4/5" />
                <Bone className="h-3 w-1/2" />
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
