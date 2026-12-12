import Link from "next/link";
import type { Metadata } from "next";
import { Briefcase, ChevronLeft, ChevronRight, Plus, SearchX } from "lucide-react";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { highlightTerms, searchJobs } from "@/lib/search";
import { PAGE_SIZE, VIEWS, activeFilterCount, filterWhere, orderBy, statusWhere, viewKey, type JobParams, type ViewKey } from "@/lib/jobQuery";
import { Empty, PageHeader } from "@/components/ui";
import { JobFilters } from "@/components/JobFilters";
import { JobsTable, type JobRow } from "@/components/JobsTable";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Jobs" };

export default async function JobsPage({ searchParams }: { searchParams: Promise<JobParams> }) {
  const sp = await searchParams;
  const view = viewKey(sp.view);
  const page = Math.max(1, Number(sp.page) || 1);
  const q = sp.q?.trim() ?? "";
  const relevance = q ? await searchJobs(q) : null;
  const filters: Prisma.JobWhereInput = { AND: [filterWhere(sp), relevance ? { id: { in: [...relevance.keys()] } } : {}] };
  const where: Prisma.JobWhereInput = { AND: [filters, statusWhere(view)] };
  const select = {
    id: true, title: true, company: true, location: true, experience: true, salary: true, payMin: true, payMax: true, url: true, source: true, sourceName: true,
    sourceRef: true, matchScore: true, matchSummary: true, status: true, deadline: true, postedAt: true, createdAt: true,
  } as const;

  // With a search and the default sort, rank by relevance (then fit score, then newest).
  const rankByRelevance = relevance && (!sp.sort || sp.sort === "best");
  const pageJobs = async () => {
    if (!rankByRelevance) return prisma.job.findMany({ where, orderBy: orderBy(sp.sort), skip: (page - 1) * PAGE_SIZE, take: PAGE_SIZE, select });
    const all = await prisma.job.findMany({ where, select: { id: true, matchScore: true, createdAt: true } });
    all.sort(
      (a, b) =>
        (relevance.get(b.id) ?? 0) - (relevance.get(a.id) ?? 0) ||
        (b.matchScore ?? -1) - (a.matchScore ?? -1) ||
        b.createdAt.getTime() - a.createdAt.getTime(),
    );
    const ids = all.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE).map((j) => j.id);
    const rows = await prisma.job.findMany({ where: { id: { in: ids } }, select });
    return ids.map((id) => rows.find((r) => r.id === id)!).filter(Boolean);
  };

  const [jobs, total, statusCounts, groups] = await Promise.all([
    pageJobs(),
    prisma.job.count({ where }),
    prisma.job.groupBy({ by: ["status"], where: filters, _count: true }),
    prisma.job.groupBy({ by: ["sourceName"], where: { sourceName: { not: null } }, _count: true, orderBy: { _count: { sourceName: "desc" } } }),
  ]);

  const countFor = (v: ViewKey) => {
    const s = VIEWS[v].statuses;
    return statusCounts.filter((c) => (s ? s.includes(c.status) : c.status !== "DISMISSED")).reduce((a, c) => a + c._count, 0);
  };
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const href = (patch: Record<string, string | undefined>) => {
    const p = new URLSearchParams(Object.entries({ ...sp, ...patch }).filter(([, v]) => v) as [string, string][]);
    return `/jobs${p.size ? `?${p}` : ""}`;
  };
  const rows: JobRow[] = jobs.map((j) => ({
    ...j,
    deadline: j.deadline?.toISOString() ?? null,
    postedAt: j.postedAt?.toISOString() ?? null,
    createdAt: j.createdAt.toISOString(),
  }));
  const filtered = activeFilterCount(sp) > 0;

  return (
    <div>
      <PageHeader
        title="Jobs"
        description="Every job found from your Telegram groups, the extension and manual imports."
        actions={
          <Link href="/import" className="btn-primary">
            <Plus className="size-4" /> Add jobs
          </Link>
        }
      />

      {/* View tabs */}
      <div className="-mx-4 mb-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
        <nav className="flex min-w-max gap-1 border-b border-zinc-200">
          {(Object.keys(VIEWS) as ViewKey[]).map((v) => {
            const on = v === view;
            return (
              <Link
                key={v}
                href={href({ view: v === "all" ? undefined : v, page: undefined })}
                className={`-mb-px flex items-center gap-2 border-b-2 px-3 py-2.5 text-sm font-medium whitespace-nowrap transition-colors ${
                  on ? "border-brand-600 text-brand-700" : "border-transparent text-zinc-500 hover:border-zinc-300 hover:text-zinc-800"
                }`}
              >
                {VIEWS[v].label}
                <span className={`rounded-full px-1.5 py-px text-[11px] tabular-nums ${on ? "bg-brand-100 text-brand-700" : "bg-zinc-100 text-zinc-500"}`}>{countFor(v)}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="mb-4">
        <JobFilters groups={groups.map((g) => ({ name: g.sourceName!, count: g._count }))} total={total} />
      </div>

      {rows.length ? (
        <>
          <JobsTable rows={rows} highlight={q ? highlightTerms(q) : []} />
          {pages > 1 && (
            <div className="mt-4 flex items-center justify-between text-sm text-zinc-500">
              <span>
                Showing <span className="font-medium text-zinc-900">{(page - 1) * PAGE_SIZE + 1}</span>–
                <span className="font-medium text-zinc-900">{Math.min(page * PAGE_SIZE, total)}</span> of {total}
              </span>
              <div className="flex gap-1.5">
                {page > 1 ? (
                  <Link href={href({ page: String(page - 1) })} className="btn-secondary btn-sm">
                    <ChevronLeft className="size-4" /> Previous
                  </Link>
                ) : null}
                <span className="flex items-center px-2 tabular-nums">
                  {page} / {pages}
                </span>
                {page < pages ? (
                  <Link href={href({ page: String(page + 1) })} className="btn-secondary btn-sm">
                    Next <ChevronRight className="size-4" />
                  </Link>
                ) : null}
              </div>
            </div>
          )}
        </>
      ) : (
        <div className="card">
          {filtered ? (
            <Empty icon={SearchX} title="No jobs match these filters" action={<Link href={href({ q: undefined, type: undefined, remote: undefined, loc: undefined, source: undefined, group: undefined, min: undefined, posted: undefined, deadline: undefined, page: undefined })} className="btn-secondary">Clear filters</Link>}>
              Try removing a filter or searching for something broader.
            </Empty>
          ) : (
            <Empty icon={Briefcase} title={view === "all" ? "No jobs yet" : `Nothing in “${VIEWS[view].label}”`}>
              {view === "all" ? "Jobs appear here as your Telegram groups are synced, or when you save one with the extension." : "Jobs you move to this stage will show up here."}
            </Empty>
          )}
        </div>
      )}
    </div>
  );
}
