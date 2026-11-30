"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import type { JobStatus } from "@prisma/client";
import { Bookmark, Check, CircleSlash, ExternalLink, Loader2, RotateCcw, X } from "lucide-react";
import { bulkSetStatus } from "@/app/actions";
import { Chip, CompanyAvatar, ScoreBadge, SourceTag, StatusBadge, fmtDate, isInternship, timeAgo } from "./ui";

export type JobRow = {
  id: string;
  title: string;
  company: string;
  location: string | null;
  experience: string | null;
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

export function JobsTable({ rows }: { rows: JobRow[] }) {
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
            <tr className="border-b border-slate-200 bg-slate-50/70 text-left">
              <th className="w-10 py-2.5 pl-4">
                <input
                  type="checkbox"
                  aria-label="Select all"
                  className="size-4 rounded accent-brand-600"
                  checked={allOn}
                  onChange={() => setSelected(allOn ? new Set() : new Set(rows.map((r) => r.id)))}
                />
              </th>
              <th className="w-14 py-2.5 pr-2 text-xs font-medium text-slate-500">Fit</th>
              <th className="py-2.5 pr-4 text-xs font-medium text-slate-500">Role</th>
              <th className="hidden py-2.5 pr-4 text-xs font-medium text-slate-500 lg:table-cell">Source</th>
              <th className="hidden py-2.5 pr-4 text-xs font-medium text-slate-500 md:table-cell">Posted</th>
              <th className="hidden py-2.5 pr-4 text-xs font-medium text-slate-500 xl:table-cell">Deadline</th>
              <th className="hidden py-2.5 pr-4 text-xs font-medium text-slate-500 sm:table-cell">Status</th>
              <th className="w-px py-2.5 pr-4" />
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((j) => {
              const posted = j.postedAt ?? j.createdAt;
              const due = j.deadline ? new Date(j.deadline).getTime() : null;
              const dueSoon = due != null && due >= now && due - now < 3 * 86400000;
              const isSel = selected.has(j.id);
              return (
                <tr key={j.id} className={`group align-top transition-colors ${isSel ? "bg-brand-50/40" : "hover:bg-slate-50/70"} ${busyRow === j.id && pending ? "opacity-50" : ""}`}>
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
                        <Link href={`/jobs/${j.id}`} className="line-clamp-1 font-medium text-slate-900 hover:text-brand-700">
                          {j.title}
                        </Link>
                        <div className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-[13px] text-slate-500">
                          <span className="font-medium text-slate-600">{j.company}</span>
                          {j.location && (
                            <>
                              <span className="text-slate-300">·</span>
                              <span className="line-clamp-1">{j.location}</span>
                            </>
                          )}
                          {isInternship(j.title) && <Chip tone="brand">Internship</Chip>}
                          {j.experience && <Chip>{j.experience.length > 22 ? j.experience.slice(0, 22) + "…" : j.experience}</Chip>}
                        </div>
                        {j.matchSummary && <p className="mt-1 line-clamp-1 max-w-xl text-xs text-slate-500">{j.matchSummary}</p>}
                        <div className="mt-1.5 lg:hidden">
                          <SourceTag source={j.source} sourceName={j.sourceName} sourceRef={j.sourceRef} compact />
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="hidden py-3.5 pr-4 lg:table-cell">
                    <SourceTag source={j.source} sourceName={j.sourceName} sourceRef={j.sourceRef} compact />
                  </td>
                  <td className="hidden py-3.5 pr-4 text-[13px] whitespace-nowrap text-slate-500 md:table-cell" title={new Date(posted).toLocaleString("en-IN")}>
                    {timeAgo(posted)}
                  </td>
                  <td className={`hidden py-3.5 pr-4 text-[13px] whitespace-nowrap xl:table-cell ${dueSoon ? "font-medium text-rose-600" : "text-slate-500"}`}>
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
