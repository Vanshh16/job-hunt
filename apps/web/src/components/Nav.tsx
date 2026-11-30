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
      <span className="flex size-8 items-center justify-center rounded-lg bg-brand-600 text-white shadow-sm">
        <Briefcase className="size-4" strokeWidth={2.25} />
      </span>
      <span className="text-[15px] font-semibold tracking-tight text-slate-900">Job Hunt</span>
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
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/90 backdrop-blur md:hidden">
        <div className="flex h-14 items-center justify-between px-4">
          <Logo />
          <form action={logout}>
            <button className="btn-ghost btn-sm" aria-label="Sign out">
              <LogOut className="size-4" />
            </button>
          </form>
        </div>
        <nav className="flex gap-1 overflow-x-auto px-3 pb-2">
          {all.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className={`flex shrink-0 items-center gap-1.5 rounded-md px-2.5 py-1.5 text-[13px] font-medium ${isActive(l.href) ? "bg-brand-50 text-brand-700" : "text-slate-600"}`}
            >
              <l.icon className="size-3.5" />
              {l.label}
            </Link>
          ))}
        </nav>
      </header>

      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col border-r border-slate-200 bg-white md:flex">
        <div className="flex h-16 items-center px-5">
          <Logo />
        </div>
        <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-3">
          {GROUPS.map((g) => (
            <div key={g.label}>
              <div className="eyebrow mb-1.5 px-2.5">{g.label}</div>
              <ul className="space-y-0.5">
                {g.links.map((l) => {
                  const active = isActive(l.href);
                  return (
                    <li key={l.href}>
                      <Link
                        href={l.href}
                        className={`group flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors ${
                          active ? "bg-brand-50 text-brand-700" : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                        }`}
                      >
                        <l.icon className={`size-4 ${active ? "text-brand-600" : "text-slate-400 group-hover:text-slate-500"}`} />
                        {l.label}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>
        <div className="border-t border-slate-200 p-3">
          <form action={logout}>
            <button className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium text-slate-500 hover:bg-slate-50 hover:text-slate-900">
              <LogOut className="size-4 text-slate-400" />
              Sign out
            </button>
          </form>
        </div>
      </aside>
    </>
  );
}
