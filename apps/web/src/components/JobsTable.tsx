"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import type { JobStatus } from "@prisma/client";
import { Bookmark, Check, CircleSlash, ExternalLink, Loader2, RotateCcw, X } from "lucide-react";
import { bulkSetStatus } from "@/app/actions";
import { Chip, CompanyAvatar, PayTag, ScoreBadge, SourceTag, StatusBadge, fmtDate, isInternship, timeAgo } from "./ui";

export type JobRow = {
  id: string;
  title: string;
  company: string;
  location: string | null;
  experience: string | null;
  salary: string | null;
  payMin: number | null;
  payMax: number | null;
  url: string | null;
  source: string;
  sourceName: string | null;
  sourceRef: string | null;
  matchScore: number | null;
  matchSummary: string | null;
  status: JobStatus;
  deadline: string | null;
  postedAt: string | null;
  createdAt: string;
};

/** Highlights whole-word matches of the search terms (mirrors lib/search.ts matching). */
function Mark({ text, re }: { text: string; re: RegExp | null }) {
  if (!re) return <>{text}</>;
  const parts = text.split(re);
  return (
    <>
      {parts.map((p, i) =>
        i % 2 === 1 ? (
          <mark key={i} className="rounded-sm bg-amber-100 px-0.5 text-inherit">
            {p}
          </mark>
        ) : (
          p
        ),
      )}
    </>
  );
}

function highlightRegex(terms: string[]) {
  if (!terms.length) return null;
  const alts = terms.map((t) => {
    const body = t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\\?[ \-]+/g, "[\\s\\-_/]*");
    return t.replace(/[^a-z0-9]/gi, "").length <= 4 ? `${body}(?![a-z0-9])` : body;
  });
  return new RegExp(`(?<![a-z0-9])(${alts.join("|")})`, "gi");
}

export function JobsTable({ rows, highlight = [] }: { rows: JobRow[]; highlight?: string[] }) {
  const re = highlightRegex(highlight);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [pending, start] = useTransition();
  const [busyRow, setBusyRow] = useState<string | null>(null);
  const allOn = rows.length > 0 && rows.every((r) => selected.has(r.id));

  const apply = (ids: string[], status: JobStatus) =>
    start(async () => {
      await bulkSetStatus(ids, status);
      setSelected(new Set());
      setBusyRow(null);
    });

  const toggle = (id: string) =>
    setSelected((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });

  const now = Date.now();

  return (
    <div className="card overflow-hidden">
      {/* Bulk action bar */}
      {selected.size > 0 && (
        <div className="flex flex-wrap items-center gap-2 border-b border-brand-100 bg-brand-50/60 px-4 py-2.5">
          <span className="text-sm font-medium text-brand-700">{selected.size} selected</span>
          <div className="ml-auto flex flex-wrap gap-1.5">
            <button className="btn-secondary btn-sm" disabled={pending} onClick={() => apply([...selected], "SAVED")}>
              <Bookmark className="size-3.5" /> Save
            </button>
            <button className="btn-secondary btn-sm" disabled={pending} onClick={() => apply([...selected], "APPLIED")}>
              <Check className="size-3.5" /> Mark applied
            </button>
            <button className="btn-secondary btn-sm" disabled={pending} onClick={() => apply([...selected], "DISMISSED")}>
              <CircleSlash className="size-3.5" /> Dismiss
            </button>
            <button className="btn-ghost btn-sm" onClick={() => setSelected(new Set())}>
              <X className="size-3.5" /> Clear
            </button>
            {pending && <Loader2 className="size-4 animate-spin self-center text-brand-600" />}
          </div>
        </div>
      )}

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-zinc-200 bg-zinc-50/70 text-left">
              <th className="w-10 py-2.5 pl-4">
                <input
                  type="checkbox"
                  aria-label="Select all"
                  className="size-4 rounded accent-brand-600"
                  checked={allOn}
                  onChange={() => setSelected(allOn ? new Set() : new Set(rows.map((r) => r.id)))}
                />
              </th>
              <th className="w-14 py-2.5 pr-2 text-xs font-medium text-zinc-500">Fit</th>
              <th className="min-w-72 py-2.5 pr-4 text-xs font-medium text-zinc-500">Role</th>
              <th className="hidden w-40 py-2.5 pr-4 text-xs font-medium text-zinc-500 md:table-cell">Pay</th>
              <th className="hidden py-2.5 pr-4 text-xs font-medium text-zinc-500 lg:table-cell">Source</th>
              <th className="hidden py-2.5 pr-4 text-xs font-medium text-zinc-500 md:table-cell">Posted</th>
              <th className="hidden py-2.5 pr-4 text-xs font-medium text-zinc-500 xl:table-cell">Deadline</th>
              <th className="hidden py-2.5 pr-4 text-xs font-medium text-zinc-500 sm:table-cell">Status</th>
              <th className="w-px py-2.5 pr-4" />
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100">
            {rows.map((j) => {
              const posted = j.postedAt ?? j.createdAt;
              const due = j.deadline ? new Date(j.deadline).getTime() : null;
              const dueSoon = due != null && due >= now && due - now < 3 * 86400000;
              const isSel = selected.has(j.id);
              return (
                <tr key={j.id} className={`group align-top transition-colors ${isSel ? "bg-brand-50/40" : "hover:bg-zinc-50/70"} ${busyRow === j.id && pending ? "opacity-50" : ""}`}>
                  <td className="py-3.5 pl-4">
                    <input type="checkbox" aria-label={`Select ${j.title}`} className="mt-1 size-4 rounded accent-brand-600" checked={isSel} onChange={() => toggle(j.id)} />
                  </td>
                  <td className="py-3.5 pr-2">
                    <ScoreBadge score={j.matchScore} />
                  </td>
                  <td className="py-3.5 pr-4">
                    <div className="flex min-w-0 gap-3">
                      <CompanyAvatar name={j.company} />
                      <div className="min-w-0">
                        <Link href={`/jobs/${j.id}`} className="line-clamp-1 font-medium text-zinc-900 hover:text-brand-700">
                          <Mark text={j.title} re={re} />
                        </Link>
                        <div className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-[13px] text-zinc-500">
                          <span className="font-medium text-zinc-600"><Mark text={j.company} re={re} /></span>
                          {j.location && (
                            <>
                              <span className="text-zinc-300">·</span>
                              <span className="line-clamp-1"><Mark text={j.location} re={re} /></span>
                            </>
                          )}
                          {isInternship(j.title) && <Chip tone="brand">Internship</Chip>}
                          {j.experience && !(isInternship(j.title) && /^\s*(intern(ship)?s?|internship role)\s*$/i.test(j.experience)) && <Chip>{j.experience.length > 22 ? j.experience.slice(0, 22) + "…" : j.experience}</Chip>}
                          {j.salary && (
                            <span className="md:hidden">
                              <PayTag pay={j.payMax != null ? { min: j.payMin ?? j.payMax, max: j.payMax } : null} salary={j.salary} />
                            </span>
                          )}
                        </div>
                        {j.matchSummary && <p className="mt-1 line-clamp-1 max-w-xl text-xs text-zinc-500">{j.matchSummary}</p>}
                        <div className="mt-1.5 lg:hidden">
                          <SourceTag source={j.source} sourceName={j.sourceName} sourceRef={j.sourceRef} compact />
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="hidden py-3.5 pr-4 md:table-cell">
                    {j.salary ? <PayTag pay={j.payMax != null ? { min: j.payMin ?? j.payMax, max: j.payMax } : null} salary={j.salary} max={22} /> : <span className="text-[13px] text-zinc-400">—</span>}
                  </td>
                  <td className="hidden py-3.5 pr-4 lg:table-cell">
                    <SourceTag source={j.source} sourceName={j.sourceName} sourceRef={j.sourceRef} compact />
                  </td>
                  <td className="hidden py-3.5 pr-4 text-[13px] whitespace-nowrap text-zinc-500 md:table-cell" title={new Date(posted).toLocaleString("en-IN")}>
                    {timeAgo(posted)}
                  </td>
                  <td className={`hidden py-3.5 pr-4 text-[13px] whitespace-nowrap xl:table-cell ${dueSoon ? "font-medium text-rose-600" : "text-zinc-500"}`}>
                    {j.deadline ? fmtDate(j.deadline) : "—"}
                  </td>
                  <td className="hidden py-3.5 pr-4 sm:table-cell">
                    <StatusBadge status={j.status} />
                  </td>
                  <td className="py-3 pr-4">
                    <div className="flex items-center justify-end gap-1">
                      {j.url && (
                        <a href={j.url} target="_blank" rel="noreferrer" className="btn-secondary btn-sm" title="Open apply link">
                          Apply <ExternalLink className="size-3.5" />
                        </a>
                      )}
                      <div className="flex items-center gap-0.5 opacity-100 transition-opacity md:opacity-0 md:group-hover:opacity-100">
                        {(j.status === "NEW" || j.status === "DISMISSED") && (
                          <button
                            className="btn-ghost btn-sm px-2!"
                            title={j.status === "DISMISSED" ? "Restore" : "Save for later"}
                            onClick={() => {
                              setBusyRow(j.id);
                              apply([j.id], j.status === "DISMISSED" ? "NEW" : "SAVED");
                            }}
                          >
                            {j.status === "DISMISSED" ? <RotateCcw className="size-4" /> : <Bookmark className="size-4" />}
                          </button>
                        )}
                        {(j.status === "NEW" || j.status === "SAVED") && (
                          <>
                            <button
                              className="btn-ghost btn-sm px-2!"
                              title="Mark applied"
                              onClick={() => {
                                setBusyRow(j.id);
                                apply([j.id], "APPLIED");
                              }}
                            >
                              <Check className="size-4" />
                            </button>
                            <button
                              className="btn-ghost btn-sm px-2!"
                              title="Not interested"
                              onClick={() => {
                                setBusyRow(j.id);
                                apply([j.id], "DISMISSED");
                              }}
                            >
                              <CircleSlash className="size-4" />
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
