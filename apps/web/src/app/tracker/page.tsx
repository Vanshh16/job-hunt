import Link from "next/link";
import type { Metadata } from "next";
import { BellRing } from "lucide-react";
import { prisma } from "@/lib/db";
import { PIPELINE, STATUS_LABEL, STATUS_STYLE } from "@/lib/status";
import { CompanyAvatar, PageHeader, PayTag, ScoreBadge, fmtDate } from "@/components/ui";
import { StatusSelect } from "@/components/JobActions";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Pipeline" };

export default async function TrackerPage() {
  const jobs = await prisma.job.findMany({ where: { status: { in: PIPELINE } }, orderBy: { updatedAt: "desc" }, take: 500 });
  const now = Date.now();
  return (
    <div>
      <PageHeader title="Pipeline" description="Applications by stage. Change a card's stage from its menu; anything with no reply for 30 days moves to Ghosted automatically." />
      <div className="-mx-4 flex gap-4 overflow-x-auto px-4 pb-4 sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
        {PIPELINE.map((s) => {
          const col = jobs.filter((j) => j.status === s);
          return (
            <div key={s} className="flex w-72 shrink-0 flex-col rounded-xl bg-zinc-100/70 p-2">
              <div className="flex items-center justify-between px-2 py-1.5">
                <span className="flex items-center gap-2 text-sm font-semibold text-zinc-700">
                  <span className={`size-2 rounded-full ${STATUS_STYLE[s][1]}`} />
                  {STATUS_LABEL[s]}
                </span>
                <span className="rounded-full bg-white px-2 py-0.5 text-xs font-medium text-zinc-500 tabular-nums ring-1 ring-zinc-200">{col.length}</span>
              </div>
              <div className="mt-1 space-y-2">
                {col.map((j) => {
                  const due = j.followUpAt && j.followUpAt.getTime() <= now;
                  return (
                    <div key={j.id} className="rounded-lg border border-zinc-200 bg-white p-3 shadow-xs transition-shadow hover:shadow-sm">
                      <div className="flex items-start gap-2.5">
                        <CompanyAvatar name={j.company} size="sm" />
                        <div className="min-w-0 flex-1">
                          <Link href={`/jobs/${j.id}`} className="line-clamp-2 text-sm leading-snug font-medium text-zinc-900 hover:text-brand-700">
                            {j.title}
                          </Link>
                          <div className="mt-0.5 truncate text-xs text-zinc-500">{j.company}</div>
                          {j.salary && <div className="mt-1.5"><PayTag salary={j.salary} max={30} /></div>}
                        </div>
                        <ScoreBadge score={j.matchScore} />
                      </div>
                      <div className="mt-3 flex items-center justify-between gap-2">
                        <span className="text-xs text-zinc-500">
                          {j.appliedAt ? `Applied ${fmtDate(j.appliedAt)}` : j.deadline ? `Due ${fmtDate(j.deadline)}` : ""}
                        </span>
                        {due && (
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-700">
                            <BellRing className="size-3" /> Follow up
                          </span>
                        )}
                      </div>
                      <div className="mt-2">
                        <StatusSelect id={j.id} status={j.status} size="sm" />
                      </div>
                    </div>
                  );
                })}
                {!col.length && <div className="rounded-lg border border-dashed border-zinc-300 px-3 py-6 text-center text-xs text-zinc-400">Nothing here</div>}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
