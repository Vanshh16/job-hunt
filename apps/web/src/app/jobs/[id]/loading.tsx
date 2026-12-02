import { Bone, CardSkeleton } from "@/components/Skeleton";

export default function Loading() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading job">
      <Bone className="h-4 w-20" />
      <div className="card-pad flex gap-4">
        <Bone className="size-12 rounded-xl" />
        <div className="flex-1 space-y-2.5">
          <Bone className="h-4 w-20 rounded-full" />
          <Bone className="h-7 w-2/3" />
          <Bone className="h-4 w-40" />
        </div>
      </div>
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <CardSkeleton lines={6} />
          <CardSkeleton lines={8} />
        </div>
        <CardSkeleton lines={7} />
      </div>
    </div>
  );
}
