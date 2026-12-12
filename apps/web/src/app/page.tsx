import Link from "next/link";
import { ArrowRight, BellRing, Briefcase, CalendarClock, CheckCircle2, Inbox, MessagesSquare, Send, Sparkles, Trophy } from "lucide-react";
import { prisma } from "@/lib/db";
import { getProfile } from "@/lib/profile";
import { STATUS_LABEL, STATUS_STYLE } from "@/lib/status";
import { Card, CompanyAvatar, Empty, PageHeader, PayTag, ScoreBadge, SourceTag, Stat, StatusBadge, fmtDate, timeAgo } from "@/components/ui";

export const dynamic = "force-dynamic";

const FUNNEL = ["APPLIED", "OA", "INTERVIEW", "OFFER", "REJECTED", "GHOSTED"] as const;

export default async function Overview() {
  const now = new Date();
  const weekAgo = new Date(now.getTime() - 7 * 86400000);
  const dayAgo = new Date(now.getTime() - 86400000);
  const [byStatus, appliedWeek, newToday, recent, followUps, deadlines, groups, resumeCount, { fields }] = await Promise.all([
    prisma.job.groupBy({ by: ["status"], _count: true }),
    prisma.job.count({ where: { appliedAt: { gte: weekAgo } } }),
    prisma.job.count({ where: { createdAt: { gte: dayAgo } } }),
    prisma.job.findMany({
      where: { status: { not: "DISMISSED" } },
      orderBy: { createdAt: "desc" },
      take: 8,
      select: { id: true, title: true, company: true, location: true, salary: true, matchScore: true, status: true, source: true, sourceName: true, sourceRef: true, createdAt: true, postedAt: true },
    }),
    prisma.job.findMany({ where: { followUpAt: { lte: now }, status: { in: ["APPLIED", "OA", "INTERVIEW"] } }, orderBy: { followUpAt: "asc" }, take: 5 }),
    prisma.job.findMany({ where: { deadline: { gte: dayAgo }, status: { in: ["NEW", "SAVED"] } }, orderBy: { deadline: "asc" }, take: 5 }),
    prisma.job.groupBy({ by: ["sourceName"], where: { createdAt: { gte: weekAgo }, sourceName: { not: null } }, _count: true, orderBy: { _count: { sourceName: "desc" } }, take: 6 }),
    prisma.resume.count(),
    getProfile(),
  ]);

  const count = (s: string) => byStatus.find((b) => b.status === s)?._count ?? 0;
  const applied = FUNNEL.reduce((a, s) => a + count(s), 0);
  const responded = ["OA", "INTERVIEW", "OFFER", "REJECTED"].reduce((a, s) => a + count(s), 0);
  const firstName = fields.firstName || fields.fullName?.split(" ")[0] || "";
  const hour = Number(now.toLocaleString("en-IN", { hour: "numeric", hour12: false, timeZone: "Asia/Kolkata" }));
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const setupMissing = Object.keys(fields).length < 3 || resumeCount === 0;
  const maxGroup = Math.max(1, ...groups.map((g) => g._count));

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={<span className="eyebrow">{now.toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", timeZone: "Asia/Kolkata" })}</span>}
        title={`${greeting}${firstName ? `, ${firstName}` : ""}`}
        description={count("NEW") ? `You have ${count("NEW")} new ${count("NEW") === 1 ? "job" : "jobs"} to review.` : "You're all caught up on new jobs."}
        actions={
          <Link href="/jobs?view=new" className="btn-primary">
            Review new jobs <ArrowRight className="size-4" />
          </Link>
        }
      />

      {setupMissing && (
        <div className="flex flex-col gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 sm:flex-row sm:items-center">
          <Sparkles className="size-5 shrink-0 text-amber-600" />
          <div className="flex-1 text-sm text-amber-900">
            <span className="font-medium">Finish setup to unlock autofill and matching.</span>{" "}
            {Object.keys(fields).length < 3 && "Fill in your profile. "}
            {resumeCount === 0 && "Upload your resumes."}
          </div>
          <Link href={resumeCount === 0 ? "/resumes" : "/profile"} className="btn-secondary btn-sm">Continue setup</Link>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <Stat label="New to review" value={count("NEW")} hint={`${newToday} found in the last 24h`} icon={Inbox} />
        <Stat label="Applied this week" value={appliedWeek} hint="Aim for 5+ a day" icon={Send} />
        <Stat label="Total applied" value={applied} hint={`${count("SAVED")} saved for later`} icon={CheckCircle2} />
        <Stat label="Response rate" value={applied ? `${Math.round((responded / applied) * 100)}%` : "—"} hint="Assessments, interviews, offers, rejections" icon={MessagesSquare} />
        <Stat label="Interviews" value={count("INTERVIEW") + count("OA")} hint={`${count("OFFER")} offer${count("OFFER") === 1 ? "" : "s"}`} icon={Trophy} />
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <Card
          className="xl:col-span-2"
          title="Latest jobs"
          description="Most recently found, across all sources"
          bodyClassName=""
          actions={
            <Link href="/jobs?sort=newest" className="btn-ghost btn-sm text-brand-700!">
              View all <ArrowRight className="size-3.5" />
            </Link>
          }
        >
          {recent.length ? (
            <ul className="divide-y divide-zinc-100">
              {recent.map((j) => (
                <li key={j.id} className="flex items-center gap-3 px-5 py-3 hover:bg-zinc-50/70">
                  <CompanyAvatar name={j.company} size="sm" />
                  <div className="min-w-0 flex-1">
                    <Link href={`/jobs/${j.id}`} className="line-clamp-1 text-sm font-medium text-zinc-900 hover:text-brand-700">
                      {j.title}
                    </Link>
                    <div className="flex min-w-0 items-center gap-2 text-xs text-zinc-500">
                      <span className="truncate">{j.company}{j.location ? ` · ${j.location}` : ""}</span>
                      {j.salary && <span className="hidden shrink-0 sm:inline-flex"><PayTag salary={j.salary} max={22} /></span>}
                      <span className="hidden sm:inline-flex"><SourceTag source={j.source} sourceName={j.sourceName} sourceRef={j.sourceRef} compact /></span>
                    </div>
                  </div>
                  <span className="hidden text-xs whitespace-nowrap text-zinc-400 sm:block">{timeAgo(j.postedAt ?? j.createdAt)}</span>
                  <span className="hidden md:block"><StatusBadge status={j.status} /></span>
                  <ScoreBadge score={j.matchScore} />
                </li>
              ))}
            </ul>
          ) : (
            <Empty icon={Briefcase} title="No jobs yet">Jobs appear here as your Telegram groups sync.</Empty>
          )}
        </Card>

        <div className="space-y-6">
          <Card title="Pipeline" description="Where your applications stand">
            {applied ? (
              <>
                <div className="flex h-2.5 overflow-hidden rounded-full bg-zinc-100">
                  {FUNNEL.map((s) => (count(s) ? <div key={s} className={STATUS_STYLE[s][1]} style={{ width: `${(count(s) / applied) * 100}%` }} title={`${STATUS_LABEL[s]}: ${count(s)}`} /> : null))}
                </div>
                <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2">
                  {FUNNEL.map((s) => (
                    <div key={s} className="flex items-center justify-between text-sm">
                      <dt className="flex items-center gap-2 text-zinc-600">
                        <span className={`size-2 rounded-full ${STATUS_STYLE[s][1]}`} />
                        {STATUS_LABEL[s]}
                      </dt>
                      <dd className="font-medium text-zinc-900 tabular-nums">{count(s)}</dd>
                    </div>
                  ))}
                </dl>
              </>
            ) : (
              <p className="muted">No applications yet. Mark jobs as applied to track them here.</p>
            )}
          </Card>

          <Card title="Deadlines" actions={<CalendarClock className="size-4 text-zinc-400" />} bodyClassName="">
            {deadlines.length ? (
              <ul className="divide-y divide-zinc-100">
                {deadlines.map((j) => (
                  <li key={j.id} className="flex items-center justify-between gap-3 px-5 py-2.5">
                    <Link href={`/jobs/${j.id}`} className="min-w-0 truncate text-sm text-zinc-700 hover:text-brand-700">
                      {j.title} <span className="text-zinc-400">· {j.company}</span>
                    </Link>
                    <span className="shrink-0 text-xs font-medium text-rose-600">{fmtDate(j.deadline)}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="muted px-5 py-4">No upcoming deadlines.</p>
            )}
          </Card>

          <Card title="Follow-ups due" actions={<BellRing className="size-4 text-zinc-400" />} bodyClassName="">
            {followUps.length ? (
              <ul className="divide-y divide-zinc-100">
                {followUps.map((j) => (
                  <li key={j.id} className="flex items-center justify-between gap-3 px-5 py-2.5">
                    <Link href={`/jobs/${j.id}`} className="min-w-0 truncate text-sm text-zinc-700 hover:text-brand-700">
                      {j.title} <span className="text-zinc-400">· {j.company}</span>
                    </Link>
                    <StatusBadge status={j.status} />
                  </li>
                ))}
              </ul>
            ) : (
              <p className="muted px-5 py-4">Nothing to follow up on.</p>
            )}
          </Card>

          {groups.length > 0 && (
            <Card title="Top sources this week" bodyClassName="px-5 py-4 space-y-3">
              {groups.map((g) => (
                <Link key={g.sourceName} href={`/jobs?group=${encodeURIComponent(g.sourceName!)}`} className="block group">
                  <div className="mb-1 flex justify-between text-sm">
                    <span className="truncate text-zinc-700 group-hover:text-brand-700">{g.sourceName}</span>
                    <span className="text-zinc-500 tabular-nums">{g._count}</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-zinc-100">
                    <div className="h-1.5 rounded-full bg-brand-500" style={{ width: `${(g._count / maxGroup) * 100}%` }} />
                  </div>
                </Link>
              ))}
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
