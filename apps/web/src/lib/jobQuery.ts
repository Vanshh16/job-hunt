import type { JobStatus, Prisma } from "@prisma/client";

/** Saved views shown as tabs on the Jobs page. */
export const VIEWS = {
  all: { label: "All jobs", statuses: null as JobStatus[] | null },
  new: { label: "New", statuses: ["NEW"] as JobStatus[] },
  saved: { label: "Saved", statuses: ["SAVED"] as JobStatus[] },
  applied: { label: "Applied", statuses: ["APPLIED"] as JobStatus[] },
  progress: { label: "In progress", statuses: ["OA", "INTERVIEW"] as JobStatus[] },
  offers: { label: "Offers", statuses: ["OFFER"] as JobStatus[] },
  closed: { label: "Closed", statuses: ["REJECTED", "GHOSTED"] as JobStatus[] },
  dismissed: { label: "Dismissed", statuses: ["DISMISSED"] as JobStatus[] },
} as const;
export type ViewKey = keyof typeof VIEWS;

export type JobParams = {
  view?: string;
  q?: string;
  type?: string; // intern | fulltime
  remote?: string; // "1"
  loc?: string;
  source?: string; // telegram | extension | manual
  group?: string; // sourceName
  min?: string; // score >= n, or "unscored"
  posted?: string; // days
  deadline?: string; // soon | open | none
  pay?: string; // "listed" | "unpaid" | minimum monthly INR (e.g. "30000")
  sort?: string; // see SORTS
  page?: string;
};

export const PAGE_SIZE = 50;

const ci = (v: string) => ({ contains: v, mode: "insensitive" as const });
const INTERN_WORDS = ["intern", "trainee", "apprentice"];

export function viewKey(v?: string): ViewKey {
  return v && v in VIEWS ? (v as ViewKey) : "all";
}

/** Everything except the view/status — used for the per-tab counts too. */
export function filterWhere(p: JobParams): Prisma.JobWhereInput {
  const and: Prisma.JobWhereInput[] = [];

  // Text search (`q`) is handled separately by lib/search.ts (word matching + relevance ranking).

  if (p.type === "intern") and.push({ OR: INTERN_WORDS.map((w) => ({ title: ci(w) })) });
  if (p.type === "fulltime") and.push(...INTERN_WORDS.map((w) => ({ NOT: { title: ci(w) } })));

  if (p.remote === "1") and.push({ OR: [{ location: ci("remote") }, { location: ci("work from home") }, { location: ci("wfh") }, { title: ci("remote") }] });
  if (p.loc?.trim()) and.push({ location: ci(p.loc.trim()) });

  if (p.source) and.push({ source: p.source });
  if (p.group) and.push({ sourceName: p.group });

  if (p.min === "unscored") and.push({ matchScore: null });
  else if (Number(p.min) > 0) and.push({ matchScore: { gte: Number(p.min) } });

  const days = Number(p.posted);
  if (days > 0) {
    const since = new Date(Date.now() - days * 86400000);
    and.push({ postedAt: { gte: since } });
  }

  // Pay compares against the top of each monthly range, so a ₹25k–35k role counts for "₹30k+".
  if (p.pay === "listed") and.push({ payMax: { not: null } });
  else if (p.pay === "unpaid") and.push({ payMax: 0 });
  else if (Number(p.pay) > 0) and.push({ payMax: { gte: Number(p.pay) } });

  const now = new Date();
  if (p.deadline === "soon") and.push({ deadline: { gte: now, lte: new Date(now.getTime() + 7 * 86400000) } });
  if (p.deadline === "open") and.push({ OR: [{ deadline: null }, { deadline: { gte: now } }] });
  if (p.deadline === "none") and.push({ deadline: null });

  return and.length ? { AND: and } : {};
}

export function statusWhere(view: ViewKey): Prisma.JobWhereInput {
  const s = VIEWS[view].statuses;
  return s ? { status: { in: s } } : { status: { not: "DISMISSED" } };
}

/** Sort options. "best" = search relevance when searching, otherwise fit score. */
export const SORTS = {
  best: "Best match",
  fit: "Highest fit score",
  pay_desc: "Highest pay",
  pay_asc: "Lowest pay",
  newest: "Newest posted",
  oldest: "Oldest posted",
  deadline: "Deadline soonest",
  company: "Company A–Z",
} as const;
export type SortKey = keyof typeof SORTS;

export function orderBy(sort?: string): Prisma.JobOrderByWithRelationInput[] {
  const fit = { matchScore: { sort: "desc" as const, nulls: "last" as const } };
  switch (sort) {
    case "pay_desc":
      return [{ payMax: { sort: "desc", nulls: "last" } }, { payMin: { sort: "desc", nulls: "last" } }, fit];
    case "pay_asc":
      return [{ payMin: { sort: "asc", nulls: "last" } }, { payMax: { sort: "asc", nulls: "last" } }, fit];
    case "newest":
      return [{ postedAt: { sort: "desc", nulls: "last" } }, { createdAt: "desc" }];
    case "oldest":
      return [{ postedAt: { sort: "asc", nulls: "last" } }, { createdAt: "asc" }];
    case "deadline":
      return [{ deadline: { sort: "asc", nulls: "last" } }, fit];
    case "company":
      return [{ company: "asc" }, { title: "asc" }];
    default: // best / fit
      return [fit, { postedAt: { sort: "desc", nulls: "last" } }];
  }
}

/** Number of active (non-default) filters, for the "Clear all" UI. */
export function activeFilterCount(p: JobParams) {
  return ["q", "type", "remote", "loc", "source", "group", "min", "pay", "posted", "deadline"].filter((k) => (p as Record<string, string | undefined>)[k]).length;
}
