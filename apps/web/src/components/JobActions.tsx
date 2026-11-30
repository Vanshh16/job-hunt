"use client";

import { useTransition } from "react";
import type { JobStatus } from "@prisma/client";
import { Loader2 } from "lucide-react";
import { updateJobStatus } from "@/app/actions";
import { STATUSES, STATUS_LABEL } from "@/lib/status";

export function StatusSelect({ id, status, size = "md" }: { id: string; status: JobStatus; size?: "sm" | "md" }) {
  const [pending, start] = useTransition();
  return (
    <div className="relative inline-flex items-center">
      <select
        value={status}
        disabled={pending}
        onChange={(e) => start(() => updateJobStatus(id, e.target.value as JobStatus))}
        className={`select ${size === "sm" ? "h-8 text-[13px]" : ""}`}
        aria-label="Status"
      >
        {STATUSES.map((s) => (
          <option key={s} value={s}>
            {STATUS_LABEL[s]}
          </option>
        ))}
      </select>
      {pending && <Loader2 className="absolute -right-6 size-4 animate-spin text-slate-400" />}
    </div>
  );
}
