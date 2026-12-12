"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ArrowUpDown, Loader2, Search, SlidersHorizontal, X } from "lucide-react";
import { SORTS, type SortKey } from "@/lib/jobQuery";
import { signalNavStart } from "./NavProgress";

type Group = { name: string; count: number };

const POSTED = [
  ["", "Any time"],
  ["1", "Last 24 hours"],
  ["3", "Last 3 days"],
  ["7", "Last 7 days"],
  ["30", "Last 30 days"],
] as const;
const SCORE = [
  ["", "Any score"],
  ["80", "80+ (strong)"],
  ["65", "65+"],
  ["50", "50+"],
  ["unscored", "Not scored"],
] as const;
const DEADLINE = [
  ["", "Any deadline"],
  ["soon", "Closing in 7 days"],
  ["open", "Still open"],
  ["none", "No deadline"],
] as const;
const SOURCE = [
  ["", "All sources"],
  ["telegram", "Telegram"],
  ["extension", "Web / extension"],
  ["manual", "Manual"],
] as const;
const SORT = (Object.entries(SORTS) as [SortKey, string][]).map(([k, l]) => [k === "best" ? "" : k, l] as const);
const PAY = [
  ["", "Any pay"],
  ["listed", "Pay listed"],
  ["10000", "₹10k+/month"],
  ["20000", "₹20k+/month"],
  ["30000", "₹30k+/month"],
  ["50000", "₹50k+/mo · 6 LPA+"],
  ["83000", "₹83k+/mo · 10 LPA+"],
  ["125000", "₹1.25L+/mo · 15 LPA+"],
  ["unpaid", "Unpaid"],
] as const;

const LABELS: Record<string, (v: string, groups: Group[]) => string> = {
  q: (v) => `“${v}”`,
  type: (v) => (v === "intern" ? "Internships" : "Full-time"),
  remote: () => "Remote",
  loc: (v) => `Location: ${v}`,
  source: (v) => SOURCE.find(([k]) => k === v)?.[1] ?? v,
  group: (v) => `Group: ${v}`,
  min: (v) => SCORE.find(([k]) => k === v)?.[1] ?? v,
  pay: (v) => PAY.find(([k]) => k === v)?.[1] ?? `₹${Math.round(Number(v) / 1000)}k+/month`,
  posted: (v) => POSTED.find(([k]) => k === v)?.[1] ?? v,
  deadline: (v) => DEADLINE.find(([k]) => k === v)?.[1] ?? v,
};

export function JobFilters({ groups, total }: { groups: Group[]; total: number }) {
  const router = useRouter();
  const pathname = usePathname();
  const sp = useSearchParams();
  const [pending, start] = useTransition();
  const [q, setQ] = useState(sp.get("q") ?? "");
  const [loc, setLoc] = useState(sp.get("loc") ?? "");
  const [more, setMore] = useState(Boolean(sp.get("loc") || sp.get("deadline") || sp.get("source")));
  const first = useRef(true);

  const push = (patch: Record<string, string | null>) => {
    const next = new URLSearchParams(sp.toString());
    for (const [k, v] of Object.entries(patch)) {
      if (v) next.set(k, v);
      else next.delete(k);
    }
    next.delete("page");
    signalNavStart();
    start(() => router.replace(`${pathname}?${next.toString()}`, { scroll: false }));
  };

  // Debounced text inputs
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const t = setTimeout(() => {
      if ((sp.get("q") ?? "") !== q.trim() || (sp.get("loc") ?? "") !== loc.trim()) push({ q: q.trim() || null, loc: loc.trim() || null });
    }, 350);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, loc]);

  const val = (k: string) => sp.get(k) ?? "";
  const active = Object.keys(LABELS).filter((k) => sp.get(k));

  const select = (k: string, options: readonly (readonly [string, string])[], className = "") => (
    <select key={k} value={val(k)} onChange={(e) => push({ [k]: e.target.value || null })} className={`select ${val(k) ? "border-brand-200 bg-brand-50/50 text-brand-700" : ""} ${className}`}>
      {options.map(([v, l]) => (
        <option key={v} value={v}>
          {l}
        </option>
      ))}
    </select>
  );

  const toggle = (k: string, v: string, children: React.ReactNode) => {
    const on = val(k) === v;
    return (
      <button
        type="button"
        onClick={() => push({ [k]: on ? null : v })}
        className={`btn h-9 border ${on ? "border-brand-200 bg-brand-50 text-brand-700" : "border-zinc-200 bg-white text-zinc-600 shadow-xs hover:bg-zinc-50"}`}
      >
        {children}
      </button>
    );
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-2 lg:flex-row lg:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-zinc-400" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search roles, companies, skills…"
            className="input pl-9"
            aria-label="Search jobs"
          />
          {pending && <Loader2 className="absolute top-1/2 right-3 size-4 -translate-y-1/2 animate-spin text-zinc-400" />}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {toggle("type", "intern", "Internships")}
          {toggle("type", "fulltime", "Full-time")}
          {toggle("remote", "1", "Remote")}
          {select("posted", POSTED)}
          {select("pay", PAY)}
          {select("min", SCORE)}
          <button type="button" onClick={() => setMore((m) => !m)} className={`btn-secondary ${more ? "bg-zinc-50" : ""}`}>
            <SlidersHorizontal className="size-4" />
            More
          </button>
        </div>
      </div>

      {more && (
        <div className="grid gap-2 rounded-xl border border-zinc-200 bg-zinc-50/60 p-3 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="label">Telegram group / site</label>
            <select value={val("group")} onChange={(e) => push({ group: e.target.value || null })} className="select w-full">
              <option value="">All groups & sites</option>
              {groups.map((g) => (
                <option key={g.name} value={g.name}>
                  {g.name} ({g.count})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">Source</label>
            {select("source", SOURCE, "w-full")}
          </div>
          <div>
            <label className="label">Location contains</label>
            <input value={loc} onChange={(e) => setLoc(e.target.value)} placeholder="e.g. Bangalore" className="input" />
          </div>
          <div>
            <label className="label">Deadline</label>
            {select("deadline", DEADLINE, "w-full")}
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-sm text-zinc-500">
            <span className="font-semibold text-zinc-900 tabular-nums">{total.toLocaleString("en-IN")}</span> {total === 1 ? "job" : "jobs"}
          </span>
          {active.map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => {
                if (k === "q") setQ("");
                if (k === "loc") setLoc("");
                push({ [k]: null });
              }}
              className="inline-flex items-center gap-1 rounded-full bg-brand-50 py-0.5 pr-1.5 pl-2.5 text-xs font-medium text-brand-700 ring-1 ring-brand-200 ring-inset hover:bg-brand-100"
            >
              {LABELS[k](sp.get(k)!, groups)}
              <X className="size-3" />
            </button>
          ))}
          {active.length > 1 && (
            <button
              type="button"
              onClick={() => {
                setQ("");
                setLoc("");
                push(Object.fromEntries(active.map((k) => [k, null])));
              }}
              className="text-xs font-medium text-zinc-500 hover:text-zinc-900"
            >
              Clear all
            </button>
          )}
        </div>
        <label className="flex items-center gap-2 text-sm text-zinc-500">
          <ArrowUpDown className="size-4 text-zinc-400" />
          <span className="hidden sm:inline">Sort by</span>
          {select("sort", SORT)}
        </label>
      </div>
    </div>
  );
}
