import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { AlertTriangle, ArrowLeft, CalendarClock, ExternalLink, FileText, GraduationCap, Mail, MapPin, Send, Wallet, Briefcase } from "lucide-react";
import { prisma } from "@/lib/db";
import type { MatchResult } from "@/lib/ai";
import { STATUS_LABEL } from "@/lib/status";
import { Card, Chip, CompanyAvatar, ScoreBadge, SourceTag, StatusBadge, fmtDate, isInternship, timeAgo } from "@/components/ui";
import { StatusSelect } from "@/components/JobActions";
import { AiWriter, DeleteJobButton, JobEditor, RescoreButton } from "@/components/JobClient";

export const dynamic = "force-dynamic";

const iso = (d: Date | null) => (d ? d.toISOString().slice(0, 10) : null);

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const job = await prisma.job.findUnique({ where: { id }, select: { title: true, company: true } });
  return { title: job ? `${job.title} · ${job.company}` : "Job" };
}

function Detail({ icon: Icon, label, children }: { icon: typeof MapPin; label: string; children: React.ReactNode }) {
  return (
    <div className="flex gap-3 py-2.5">
      <Icon className="mt-0.5 size-4 shrink-0 text-slate-400" />
      <div className="min-w-0">
        <dt className="text-xs text-slate-500">{label}</dt>
        <dd className="text-sm break-words text-slate-900">{children}</dd>
      </div>
    </div>
  );
}

export default async function JobPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const job = await prisma.job.findUnique({ where: { id }, include: { activities: { orderBy: { createdAt: "desc" } } } });
  if (!job) notFound();
  const resumes = await prisma.resume.findMany({ select: { id: true, label: true } });
  const rname = (rid: string | null) => resumes.find((r) => r.id === rid)?.label ?? "—";
  const raw = job.analysis as MatchResult | null;
  // Older analyses sometimes quote internal resume ids — show the resume's name instead.
  const withNames = (s: string) => resumes.reduce((t, r) => t.split(r.id).join(`“${r.label}”`), s);
  const a = raw
    ? { ...raw, summary: withNames(raw.summary ?? ""), resumeAdvice: withNames(raw.resumeAdvice ?? ""), resumeFit: (raw.resumeFit ?? []).map((f) => ({ ...f, reason: withNames(f.reason) })) }
    : null;
  const telegramLink = job.source === "telegram" && job.sourceRef && /^https?:\/\//.test(job.sourceRef) ? job.sourceRef : null;

  return (
    <div className="space-y-6">
      <Link href="/jobs" className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-900">
        <ArrowLeft className="size-4" /> All jobs
      </Link>

      {/* Header */}
      <div className="card-pad">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
          <div className="flex min-w-0 gap-4">
            <CompanyAvatar name={job.company} size="lg" />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge status={job.status} />
                {isInternship(job.title) && <Chip tone="brand">Internship</Chip>}
              </div>
              <h1 className="mt-1.5 text-xl font-semibold tracking-tight text-slate-900 sm:text-2xl">{job.title}</h1>
              <div className="mt-0.5 text-[15px] text-slate-600">{job.company}</div>
              <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-sm text-slate-500">
                <SourceTag source={job.source} sourceName={job.sourceName} sourceRef={job.sourceRef} />
                <span className="text-slate-300">•</span>
                <span title={(job.postedAt ?? job.createdAt).toLocaleString("en-IN")}>
                  {job.postedAt ? `Posted ${timeAgo(job.postedAt)}` : `Found ${timeAgo(job.createdAt)}`}
                </span>
                {job.appliedAt && (
                  <>
                    <span className="text-slate-300">•</span>
                    <span>Applied {fmtDate(job.appliedAt)}</span>
                  </>
                )}
              </div>
            </div>
          </div>
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <StatusSelect id={job.id} status={job.status} />
            {telegramLink && (
              <a href={telegramLink} target="_blank" rel="noreferrer" className="btn-secondary">
                <Send className="size-4" /> View post
              </a>
            )}
            {job.url && (
              <a href={job.url} target="_blank" rel="noreferrer" className="btn-primary">
                Apply <ExternalLink className="size-4" />
              </a>
            )}
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card title={<span className="flex items-center gap-2">Fit analysis <ScoreBadge score={job.matchScore} /></span>} actions={<RescoreButton id={job.id} />}>
            {a ? (
              <div className="space-y-4">
                <p className="text-sm leading-relaxed text-slate-700">{a.summary}</p>
                <div className="flex gap-3 rounded-lg border border-brand-100 bg-brand-50/60 p-3.5">
                  <FileText className="mt-0.5 size-4 shrink-0 text-brand-600" />
                  <div className="text-sm">
                    <div className="font-medium text-brand-800">Use resume: {rname(a.bestResumeId)}</div>
                    {a.resumeAdvice && <div className="mt-0.5 text-slate-700">{a.resumeAdvice}</div>}
                  </div>
                </div>
                {a.resumeFit?.length > 1 && (
                  <div className="space-y-2">
                    {a.resumeFit.map((r) => (
                      <div key={r.resumeId} className="flex items-start gap-2.5 text-sm">
                        <ScoreBadge score={r.score} />
                        <div>
                          <span className="font-medium text-slate-900">{rname(r.resumeId)}</span> <span className="text-slate-500">— {r.reason}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <div className="eyebrow mb-2">Matched skills</div>
                    <div className="flex flex-wrap gap-1.5">{a.matchedSkills?.length ? a.matchedSkills.map((s) => <Chip key={s} tone="emerald">{s}</Chip>) : <span className="muted">—</span>}</div>
                  </div>
                  <div>
                    <div className="eyebrow mb-2">Missing or weak</div>
                    <div className="flex flex-wrap gap-1.5">{a.missingSkills?.length ? a.missingSkills.map((s) => <Chip key={s} tone="rose">{s}</Chip>) : <span className="muted">—</span>}</div>
                  </div>
                </div>
                {a.redFlags?.length > 0 && (
                  <div className="flex gap-2 rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
                    <AlertTriangle className="mt-0.5 size-4 shrink-0" />
                    {a.redFlags.join(" · ")}
                  </div>
                )}
              </div>
            ) : (
              <p className="muted">Not analyzed yet. Upload your resumes, then click Re-analyze.</p>
            )}
          </Card>

          <Card title="Job description">
            <div className="prose-pre">{job.description || "No description captured."}</div>
            {job.rawText && (
              <details className="group mt-5 rounded-lg border border-slate-200">
                <summary className="flex cursor-pointer items-center justify-between px-4 py-2.5 text-sm font-medium text-slate-700 select-none">
                  <span className="flex items-center gap-2">
                    <Send className="size-3.5 text-slate-400" />
                    Original post{job.sourceName ? ` in ${job.sourceName}` : ""}
                  </span>
                  <span className="text-xs text-slate-400 group-open:hidden">Show</span>
                  <span className="hidden text-xs text-slate-400 group-open:inline">Hide</span>
                </summary>
                <div className="prose-pre max-h-96 overflow-auto border-t border-slate-200 bg-slate-50 px-4 py-3 text-[13px]!">{job.rawText}</div>
              </details>
            )}
          </Card>

          <AiWriter jobId={job.id} initialCover={job.coverLetter} />
        </div>

        <div className="space-y-6">
          <Card title="Details" bodyClassName="px-5 py-1.5">
            <dl className="divide-y divide-slate-100">
              <Detail icon={MapPin} label="Location">{job.location || "—"}</Detail>
              <Detail icon={Briefcase} label="Experience">{job.experience || "—"}</Detail>
              {job.salary && <Detail icon={Wallet} label="Salary / stipend">{job.salary}</Detail>}
              {job.eligibility && <Detail icon={GraduationCap} label="Eligibility">{job.eligibility}</Detail>}
              <Detail icon={CalendarClock} label="Deadline">
                <span className={job.deadline && job.deadline.getTime() - Date.now() < 3 * 86400000 ? "font-medium text-rose-600" : ""}>{fmtDate(job.deadline)}</span>
              </Detail>
              <Detail icon={Send} label="Source">
                {job.sourceName || job.source}
                {telegramLink && (
                  <a href={telegramLink} target="_blank" rel="noreferrer" className="ml-2 text-brand-700 hover:underline">
                    Open post
                  </a>
                )}
              </Detail>
              {job.applyEmail && (
                <Detail icon={Mail} label="Apply by email">
                  <a className="text-brand-700 hover:underline" href={`mailto:${job.applyEmail}`}>{job.applyEmail}</a>
                </Detail>
              )}
            </dl>
          </Card>

          <JobEditor id={job.id} notes={job.notes} followUpAt={iso(job.followUpAt)} deadline={iso(job.deadline)} url={job.url} />

          <Card title="Activity" bodyClassName="px-5 py-4">
            <ol className="relative space-y-4 border-l border-slate-200 pl-4">
              {job.activities.map((x) => (
                <li key={x.id} className="relative">
                  <span className="absolute top-1.5 -left-[21px] size-2 rounded-full bg-slate-300 ring-4 ring-white" />
                  <div className="text-sm text-slate-700">{x.message.replace(/Status → (\w+)/, (_, s: string) => `Moved to ${STATUS_LABEL[s as keyof typeof STATUS_LABEL] ?? s}`)}</div>
                  <div className="text-xs text-slate-400">{timeAgo(x.createdAt)}</div>
                </li>
              ))}
            </ol>
          </Card>

          <div className="flex justify-end">
            <DeleteJobButton id={job.id} />
          </div>
        </div>
      </div>
    </div>
  );
}
