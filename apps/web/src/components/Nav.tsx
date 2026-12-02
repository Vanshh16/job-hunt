"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Briefcase,
  FileText,
  KanbanSquare,
  LayoutDashboard,
  LogOut,
  MessageSquareQuote,
  Settings,
  Upload,
  UserRound,
  type LucideIcon,
} from "lucide-react";
import { logout } from "@/app/actions";

const GROUPS: { label: string; links: { href: string; label: string; icon: LucideIcon }[] }[] = [
  {
    label: "Workspace",
    links: [
      { href: "/", label: "Overview", icon: LayoutDashboard },
      { href: "/jobs", label: "Jobs", icon: Briefcase },
      { href: "/tracker", label: "Pipeline", icon: KanbanSquare },
      { href: "/import", label: "Add jobs", icon: Upload },
    ],
  },
  {
    label: "Library",
    links: [
      { href: "/resumes", label: "Resumes", icon: FileText },
      { href: "/answers", label: "Answer bank", icon: MessageSquareQuote },
      { href: "/profile", label: "Profile", icon: UserRound },
    ],
  },
  { label: "System", links: [{ href: "/settings", label: "Settings", icon: Settings }] },
];

function Logo() {
  return (
    <Link href="/" className="flex items-center gap-2.5">
      <span className="flex size-8 items-center justify-center rounded-lg bg-gradient-to-b from-brand-500 to-brand-700 text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.2)] ring-1 ring-white/10">
        <Briefcase className="size-4" strokeWidth={2.25} />
      </span>
      <span className="leading-tight">
        <span className="block text-[15px] font-semibold tracking-tight text-white">Job Hunt</span>
        <span className="block text-[11px] text-zinc-400">Application copilot</span>
      </span>
    </Link>
  );
}

export function Nav() {
  const path = usePathname();
  if (path === "/login") return null;
  const isActive = (href: string) => (href === "/" ? path === "/" : path.startsWith(href));
  const all = GROUPS.flatMap((g) => g.links);

  return (
    <>
      {/* Mobile top bar */}
      <header className="sticky top-0 z-20 bg-ink-950 md:hidden">
        <div className="flex h-14 items-center justify-between px-4">
          <Logo />
          <form action={logout}>
            <button className="flex size-9 items-center justify-center rounded-lg text-zinc-400 hover:bg-white/5 hover:text-white" aria-label="Sign out">
              <LogOut className="size-4" />
            </button>
          </form>
        </div>
        <nav className="flex gap-1 overflow-x-auto px-3 pb-2.5">
          {all.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className={`flex shrink-0 items-center gap-1.5 rounded-md px-2.5 py-1.5 text-[13px] font-medium ${
                isActive(l.href) ? "bg-white/10 text-white" : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              <l.icon className="size-3.5" />
              {l.label}
            </Link>
          ))}
        </nav>
      </header>

      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col bg-ink-950 md:flex">
        <div className="flex h-16 items-center px-5">
          <Logo />
        </div>
        <nav className="flex-1 space-y-7 overflow-y-auto px-3 py-4">
          {GROUPS.map((g) => (
            <div key={g.label}>
              <div className="mb-2 px-3 text-[11px] font-medium tracking-wider text-zinc-500 uppercase">{g.label}</div>
              <ul className="space-y-0.5">
                {g.links.map((l) => {
                  const active = isActive(l.href);
                  return (
                    <li key={l.href}>
                      <Link
                        href={l.href}
                        className={`group relative flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                          active ? "bg-white/[0.08] text-white" : "text-zinc-400 hover:bg-white/[0.04] hover:text-zinc-100"
                        }`}
                      >
                        {active && <span className="absolute top-1/2 -left-3 h-5 w-1 -translate-y-1/2 rounded-r-full bg-brand-500" />}
                        <l.icon className={`size-4 ${active ? "text-brand-300" : "text-zinc-500 group-hover:text-zinc-300"}`} />
                        {l.label}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>
        <div className="border-t border-white/[0.06] p-3">
          <form action={logout}>
            <button className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-zinc-400 transition-colors hover:bg-white/[0.04] hover:text-zinc-100">
              <LogOut className="size-4 text-zinc-500" />
              Sign out
            </button>
          </form>
        </div>
      </aside>
    </>
  );
}
