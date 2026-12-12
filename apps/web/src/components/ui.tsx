// Shared, client-safe UI primitives.
import type { JobStatus } from "@prisma/client";
import { Globe, PenLine, Send, type LucideIcon } from "lucide-react";
import { STATUS_LABEL, STATUS_STYLE } from "@/lib/status";
import { formatMonthly, type Pay } from "@/lib/pay";

export function PageHeader({
  title,
  description,
  actions,
  eyebrow,
}: {
  title: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  eyebrow?: React.ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {eyebrow && <div className="mb-1.5">{eyebrow}</div>}
        <h1 className="h1">{title}</h1>
        {description && <p className="muted mt-1 max-w-2xl">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Card({
  title,
  description,
  actions,
  children,
  className = "",
  bodyClassName = "p-5",
}: {
  title?: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  bodyClassName?: string;
}) {
  return (
    <section className={`card ${className}`}>
      {(title || actions) && (
        <header className="flex items-start justify-between gap-3 border-b border-zinc-100 px-5 py-3.5">
          <div className="min-w-0">
            {title && <h2 className="h2">{title}</h2>}
            {description && <p className="mt-0.5 text-xs text-zinc-500">{description}</p>}
          </div>
          {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
        </header>
      )}
      <div className={bodyClassName}>{children}</div>
    </section>
  );
}

export function StatusBadge({ status }: { status: JobStatus }) {
  const [cls, dot] = STATUS_STYLE[status];
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap ring-1 ring-inset ${cls}`}>
      <span className={`size-1.5 rounded-full ${dot}`} />
      {STATUS_LABEL[status]}
    </span>
  );
}

export function scoreTone(score: number) {
  return score >= 75
    ? "bg-emerald-50 text-emerald-700 ring-emerald-600/20"
    : score >= 55
      ? "bg-amber-50 text-amber-700 ring-amber-600/20"
      : "bg-zinc-100 text-zinc-600 ring-zinc-500/15";
}

export function ScoreBadge({ score, size = "md" }: { score: number | null | undefined; size?: "md" | "lg" }) {
  const dims = size === "lg" ? "h-10 min-w-10 text-base rounded-lg" : "h-6 min-w-8 text-xs rounded-md";
  if (score == null) {
    return (
      <span className={`inline-flex items-center justify-center bg-zinc-50 font-semibold text-zinc-400 ring-1 ring-zinc-200 ring-inset ${dims}`} title="Not scored yet">
        –
      </span>
    );
  }
  return (
    <span className={`inline-flex items-center justify-center px-1.5 font-semibold tabular-nums ring-1 ring-inset ${scoreTone(score)} ${dims}`} title={`Fit score ${score}/100`}>
      {score}
    </span>
  );
}

const AVATAR_TONES = [
  "bg-indigo-50 text-indigo-700",
  "bg-sky-50 text-sky-700",
  "bg-emerald-50 text-emerald-700",
  "bg-amber-50 text-amber-700",
  "bg-rose-50 text-rose-700",
  "bg-violet-50 text-violet-700",
  "bg-teal-50 text-teal-700",
  "bg-orange-50 text-orange-700",
];

export function CompanyAvatar({ name, size = "md" }: { name: string; size?: "sm" | "md" | "lg" }) {
  const clean = name.replace(/[^\p{L}\p{N}\s]/gu, " ").trim();
  const words = clean.split(/\s+/).filter(Boolean);
  const initials = (words.length > 1 ? words[0][0] + words[1][0] : clean.slice(0, 2)).toUpperCase() || "?";
  let h = 0;
  for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const dims = size === "lg" ? "size-12 text-base rounded-xl" : size === "sm" ? "size-7 text-[11px] rounded-md" : "size-9 text-xs rounded-lg";
  return (
    <span className={`inline-flex shrink-0 items-center justify-center font-semibold ring-1 ring-black/5 ${AVATAR_TONES[h % AVATAR_TONES.length]} ${dims}`}>
      {initials}
    </span>
  );
}

const SOURCE: Record<string, { icon: LucideIcon; label: string }> = {
  telegram: { icon: Send, label: "Telegram" },
  extension: { icon: Globe, label: "Web" },
  manual: { icon: PenLine, label: "Manual" },
};

/** Where a job came from — group name for Telegram, linked back to the original post when possible. */
export function SourceTag({ source, sourceName, sourceRef, compact = false }: { source: string; sourceName?: string | null; sourceRef?: string | null; compact?: boolean }) {
  const s = SOURCE[source] ?? SOURCE.manual;
  const label = sourceName || s.label;
  const href = sourceRef && /^https?:\/\//.test(sourceRef) ? sourceRef : null;
  const inner = (
    <>
      <s.icon className="size-3 shrink-0 text-zinc-400" />
      <span className={`truncate ${compact ? "max-w-40" : ""}`}>{label}</span>
    </>
  );
  const cls = "inline-flex min-w-0 items-center gap-1.5 text-xs text-zinc-600";
  return href ? (
    <a href={href} target="_blank" rel="noreferrer" className={`${cls} hover:text-brand-700 hover:underline`} title={source === "telegram" ? `Open the original post in ${label}` : label}>
      {inner}
    </a>
  ) : (
    <span className={cls} title={label}>
      {inner}
    </span>
  );
}

export function Stat({ label, value, hint, icon: Icon }: { label: string; value: React.ReactNode; hint?: React.ReactNode; icon?: LucideIcon }) {
  return (
    <div className="card-pad">
      <div className="flex items-center justify-between">
        <span className="text-[13px] font-medium text-zinc-500">{label}</span>
        {Icon && <Icon className="size-4 text-zinc-400" />}
      </div>
      <div className="mt-2 text-2xl font-semibold tracking-tight text-zinc-900 tabular-nums">{value}</div>
      {hint && <div className="mt-1 text-xs text-zinc-500">{hint}</div>}
    </div>
  );
}

export function Empty({ icon: Icon, title, children, action }: { icon?: LucideIcon; title: string; children?: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
      {Icon && (
        <span className="mb-3 flex size-10 items-center justify-center rounded-full bg-zinc-100">
          <Icon className="size-5 text-zinc-400" />
        </span>
      )}
      <div className="text-sm font-medium text-zinc-900">{title}</div>
      {children && <div className="mt-1 max-w-sm text-sm text-zinc-500">{children}</div>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function Chip({ children, tone = "slate" }: { children: React.ReactNode; tone?: "slate" | "brand" | "rose" | "emerald" | "amber" }) {
  const tones = {
    slate: "bg-zinc-100 text-zinc-600",
    brand: "bg-brand-50 text-brand-700",
    rose: "bg-rose-50 text-rose-700",
    emerald: "bg-emerald-50 text-emerald-700",
    amber: "bg-amber-50 text-amber-700",
  };
  return <span className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-xs font-medium whitespace-nowrap ${tones[tone]}`}>{children}</span>;
}

/** Compensation as a compact green tag; long values are shortened, with the full text on hover. */
export function PayTag({ salary, max = 28, pay }: { salary: string; max?: number; pay?: Pay | null }) {
  const text = salary.replace(/^(stipend|salary|ctc|pay)\s*[:\-]\s*/i, "").trim();
  const short = text.length > max ? text.slice(0, max - 1).trimEnd() + "…" : text;
  return (
    <span
      className="inline-flex max-w-full items-center rounded-md bg-emerald-50 px-1.5 py-0.5 text-xs font-medium whitespace-nowrap text-emerald-800 ring-1 ring-emerald-600/15 ring-inset"
      title={pay ? `${salary} · about ${formatMonthly(pay)}` : salary}
    >
      {short}
    </span>
  );
}

export function timeAgo(d: Date | string) {
  const t = typeof d === "string" ? new Date(d) : d;
  const s = (Date.now() - t.getTime()) / 1000;
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  if (s < 86400 * 30) return `${Math.floor(s / 86400)}d ago`;
  return t.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

export const fmtDate = (d: Date | string | null | undefined) =>
  d ? new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" }) : "—";

export const isInternship = (title: string) => /\bintern(ship)?s?\b|\btrainee\b|\bapprentice/i.test(title);
