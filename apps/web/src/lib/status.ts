// Client-safe status constants (no database imports).
import type { JobStatus } from "@prisma/client";

export const STATUSES: JobStatus[] = ["NEW", "SAVED", "APPLIED", "OA", "INTERVIEW", "OFFER", "REJECTED", "GHOSTED", "DISMISSED"];
export const PIPELINE: JobStatus[] = ["SAVED", "APPLIED", "OA", "INTERVIEW", "OFFER", "REJECTED", "GHOSTED"];

export const STATUS_LABEL: Record<JobStatus, string> = {
  NEW: "New",
  SAVED: "Saved",
  APPLIED: "Applied",
  OA: "Assessment",
  INTERVIEW: "Interview",
  OFFER: "Offer",
  REJECTED: "Rejected",
  GHOSTED: "Ghosted",
  DISMISSED: "Dismissed",
};

/** Tailwind classes: [badge, dot] per status. */
export const STATUS_STYLE: Record<JobStatus, [string, string]> = {
  NEW: ["bg-sky-50 text-sky-700 ring-sky-600/15", "bg-sky-500"],
  SAVED: ["bg-indigo-50 text-indigo-700 ring-indigo-600/15", "bg-indigo-500"],
  APPLIED: ["bg-blue-50 text-blue-700 ring-blue-600/15", "bg-blue-500"],
  OA: ["bg-amber-50 text-amber-800 ring-amber-600/20", "bg-amber-500"],
  INTERVIEW: ["bg-violet-50 text-violet-700 ring-violet-600/15", "bg-violet-500"],
  OFFER: ["bg-emerald-50 text-emerald-700 ring-emerald-600/15", "bg-emerald-500"],
  REJECTED: ["bg-rose-50 text-rose-700 ring-rose-600/15", "bg-rose-500"],
  GHOSTED: ["bg-slate-100 text-slate-600 ring-slate-500/15", "bg-slate-400"],
  DISMISSED: ["bg-slate-50 text-slate-500 ring-slate-500/10", "bg-slate-300"],
};
