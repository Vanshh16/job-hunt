import { headers } from "next/headers";
import type { Metadata } from "next";
import { CheckCircle2, Circle } from "lucide-react";
import { prisma } from "@/lib/db";
import { TelegramTools } from "@/components/Forms";
import { AI_MODEL } from "@/lib/ai";
import { TelegramGroups, type ChatRow } from "@/components/TelegramGroups";
import { Card, PageHeader } from "@/components/ui";
import { SyncNow } from "@/components/SyncNow";
import { getSetting } from "@/lib/settings";
import { telegramSyncConfigured, type SyncReport } from "@/lib/telegramSync";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Settings" };
export const maxDuration = 60; // "Sync now" runs a short sync on this page

function Check({ ok, children }: { ok: boolean; children: React.ReactNode }) {
  return (
    <li className="flex items-center gap-3 py-2.5 text-sm">
      {ok ? <CheckCircle2 className="size-4 shrink-0 text-emerald-600" /> : <Circle className="size-4 shrink-0 text-zinc-300" />}
      <span className={ok ? "text-zinc-800" : "text-zinc-500"}>{children}</span>
    </li>
  );
}

export default async function SettingsPage() {
  const h = await headers();
  const origin = process.env.APP_URL?.startsWith("http") ? process.env.APP_URL : `${h.get("x-forwarded-proto") ?? "http"}://${h.get("host")}`;
  const [lastTg, tgCount, resumes, profile, tgChats, tgStats] = await Promise.all([
    prisma.telegramMessage.findFirst({ orderBy: { createdAt: "desc" } }),
    prisma.telegramMessage.count(),
    prisma.resume.count(),
    prisma.profile.findUnique({ where: { id: 1 } }),
    prisma.telegramChat.findMany({ orderBy: { title: "asc" } }),
    prisma.telegramMessage.groupBy({ by: ["chat"], _count: true, _sum: { jobsFound: true } }),
  ]);
  const stat = new Map(tgStats.map((s) => [s.chat, s]));
  const chatRows: ChatRow[] = tgChats.map((c) => ({
    id: c.id,
    title: c.title,
    username: c.username,
    kind: c.kind,
    enabled: c.enabled,
    messages: stat.get(c.id)?._count ?? 0,
    jobs: stat.get(c.id)?._sum.jobsFound ?? 0,
    lastSync: null,
  }));
  const lastUpload = tgChats.reduce<Date | null>((m, c) => (!m || c.seenAt > m ? c.seenAt : m), null);
  const env = (k: string) => Boolean(process.env[k]);
  const builtInSync = telegramSyncConfigured();
  const lastSync = await getSetting<SyncReport & { at: string }>("telegramLastSync");
  const ist = (d: Date) => d.toLocaleString("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });

  return (
    <div className="max-w-4xl">
      <PageHeader title="Settings" description="Connections and sync. Full setup steps are in the project README." />
      <div className="space-y-6">
        <div id="telegram-groups" className="scroll-mt-24">
          <Card title="Telegram groups to read" description="Tick the groups and channels to scan for jobs. Good matches are sent to your bot.">
            <TelegramGroups chats={chatRows} lastUpload={lastUpload ? ist(lastUpload) : null} />
          </Card>
        </div>

        <Card
          title="Telegram sync"
          description={
            builtInSync
              ? "Runs on the dashboard every 10 minutes when triggered by cron-job.org (see README), plus the GitHub Actions backup."
              : "Add TELEGRAM_API_ID, TELEGRAM_API_HASH and TELEGRAM_SESSION to the dashboard's environment to enable the built-in sync."
          }
          actions={builtInSync ? <SyncNow /> : null}
          bodyClassName="px-5 py-4"
        >
          {lastSync ? (
            <dl className="grid gap-4 text-sm sm:grid-cols-4">
              <div>
                <dt className="text-xs text-zinc-500">Last run</dt>
                <dd className="mt-0.5 font-medium text-zinc-900">{ist(new Date(lastSync.at))}</dd>
              </div>
              <div>
                <dt className="text-xs text-zinc-500">Posts read</dt>
                <dd className="mt-0.5 font-medium text-zinc-900 tabular-nums">{lastSync.messages}</dd>
              </div>
              <div>
                <dt className="text-xs text-zinc-500">New jobs</dt>
                <dd className="mt-0.5 font-medium text-zinc-900 tabular-nums">{lastSync.jobsCreated}</dd>
              </div>
              <div>
                <dt className="text-xs text-zinc-500">Took</dt>
                <dd className="mt-0.5 font-medium text-zinc-900 tabular-nums">{Math.round(lastSync.ms / 1000)}s{lastSync.stoppedEarly ? " (continues next run)" : ""}</dd>
              </div>
            </dl>
          ) : (
            <p className="muted">{lastTg ? `Last post read ${ist(lastTg.createdAt)} (via GitHub Actions).` : "No sync has run yet."}</p>
          )}
        </Card>

        <Card title="System status" bodyClassName="px-5 py-1">
          <ul className="divide-y divide-zinc-100">
            <Check ok={env("GEMINI_API_KEY")}>
              Gemini API key <span className="text-zinc-400">· {AI_MODEL()}</span>
            </Check>
            <Check ok={env("API_TOKEN")}>API token for the extension and worker</Check>
            <Check ok={Object.keys((profile?.fields as object) ?? {}).length >= 3}>Profile filled in</Check>
            <Check ok={resumes > 0}>
              {resumes} resume{resumes === 1 ? "" : "s"} uploaded
            </Check>
            <Check ok={env("TELEGRAM_BOT_TOKEN") && env("TELEGRAM_CHAT_ID")}>Telegram notification bot</Check>
            <Check ok={tgCount > 0}>
              Telegram sync{" "}
              <span className="text-zinc-400">· {lastTg ? `last post read ${ist(lastTg.createdAt)} · ${tgCount.toLocaleString("en-IN")} total` : "nothing read yet"}</span>
            </Check>
            <Check ok={env("CRON_SECRET")}>Daily digest schedule</Check>
          </ul>
        </Card>

        <Card title="Chrome extension" description="Autofill applications and save jobs from any page.">
          <ol className="list-decimal space-y-1.5 pl-5 text-sm text-zinc-700">
            <li>
              Open <code className="kbd">chrome://extensions</code>, turn on <b>Developer mode</b>, click <b>Load unpacked</b> and choose the <code className="kbd">apps/extension</code> folder.
            </li>
            <li>
              Pin it, click its icon, open <b>Settings</b> in the side panel and enter:
            </li>
          </ol>
          <dl className="mt-4 divide-y divide-zinc-200 rounded-lg border border-zinc-200 bg-zinc-50 text-sm">
            <div className="flex flex-col gap-1 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
              <dt className="text-zinc-500">Dashboard URL</dt>
              <dd className="font-mono text-zinc-900">{origin}</dd>
            </div>
            <details className="px-4 py-3">
              <summary className="cursor-pointer text-zinc-500 select-none">
                API token <span className="text-xs">(click to reveal)</span>
              </summary>
              <div className="mt-2 font-mono break-all text-zinc-900">{process.env.API_TOKEN || "Set the API_TOKEN environment variable"}</div>
            </details>
          </dl>
        </Card>

        <Card title="Telegram notifications" description="Your personal bot that messages you good matches and the daily digest.">
          <ol className="mb-4 list-decimal space-y-1.5 pl-5 text-sm text-zinc-700">
            <li>
              In Telegram, message <b>@BotFather</b>, send <code className="kbd">/newbot</code>, and put the token in <code className="kbd">TELEGRAM_BOT_TOKEN</code>.
            </li>
            <li>
              Open your new bot and press <b>Start</b>.
            </li>
            <li>
              Click <b>Detect my chat ID</b>, put the number in <code className="kbd">TELEGRAM_CHAT_ID</code>, redeploy, then send a test.
            </li>
          </ol>
          <TelegramTools />
        </Card>
      </div>
    </div>
  );
}
