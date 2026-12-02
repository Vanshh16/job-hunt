"use client";

import { useState, useTransition } from "react";
import { RefreshCw } from "lucide-react";
import { syncTelegramNow } from "@/app/actions";

export function SyncNow() {
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState("");
  return (
    <div className="flex flex-wrap items-center gap-3">
      <button
        className="btn-secondary btn-sm"
        disabled={pending}
        onClick={() =>
          start(async () => {
            setMsg("");
            try {
              const r = await syncTelegramNow();
              setMsg(
                r.skipped
                  ? `Skipped: ${r.skipped}`
                  : `Read ${r.messages} new post${r.messages === 1 ? "" : "s"} from ${r.groups} groups · ${r.jobsCreated} new job${r.jobsCreated === 1 ? "" : "s"}${r.stoppedEarly ? " · more left, continuing next run" : ""}`,
              );
            } catch (e) {
              setMsg(e instanceof Error ? e.message : "Sync failed");
            }
          })
        }
      >
        <RefreshCw className={`size-3.5 ${pending ? "animate-spin" : ""}`} />
        {pending ? "Syncing…" : "Sync now"}
      </button>
      {msg && <span className="text-sm text-zinc-600">{msg}</span>}
    </div>
  );
}
