// Built-in Telegram sync: runs inside the dashboard (Vercel), triggered by an external scheduler.
// Same behaviour as apps/worker/src/sync.mjs, but calls the ingest code directly.
import { TelegramClient } from "telegram";
import { StringSession } from "telegram/sessions/index.js";
import { getSetting, setSetting } from "./settings";
import { ingestTelegramMessage, lastMessageId, saveChatList } from "./telegramIngest";

type AnyMsg = {
  id: number;
  date?: number;
  message?: string;
  entities?: { url?: string }[];
  replyMarkup?: { rows?: { buttons?: { url?: string }[] }[] };
};
type AnyEntity = { id: { toString(): string }; title?: string; username?: string | null };

/** Message text plus hidden links (text links, URL buttons) so apply links aren't lost. */
function fullText(m: AnyMsg) {
  let text = m.message || "";
  const urls = new Set<string>();
  for (const e of m.entities ?? []) if (e.url) urls.add(e.url);
  for (const row of m.replyMarkup?.rows ?? []) for (const b of row.buttons ?? []) if (b.url) urls.add(b.url);
  const extra = [...urls].filter((u) => !text.includes(u));
  if (extra.length) text += "\n\nLinks:\n" + extra.join("\n");
  return text;
}

function messageLink(entity: AnyEntity, id: number) {
  if (entity.username) return `https://t.me/${entity.username}/${id}`;
  return `https://t.me/c/${entity.id.toString().replace(/^-100/, "")}/${id}`;
}

export function telegramSyncConfigured() {
  return Boolean(process.env.TELEGRAM_API_ID && process.env.TELEGRAM_API_HASH && process.env.TELEGRAM_SESSION);
}

export type SyncReport = {
  ok: boolean;
  skipped?: string;
  groups: number;
  messages: number;
  jobsFound: number;
  jobsCreated: number;
  stoppedEarly: boolean;
  perGroup: { title: string; read: number; jobs: number }[];
  ms: number;
};

const LOCK_KEY = "telegramSyncLock";
const LOCK_MS = 6 * 60_000;
const BACKFILL = Number(process.env.INITIAL_BACKFILL || 30);

/**
 * One sync pass. Stops starting new messages once `budgetMs` is used up; the next run continues from the saved cursor.
 */
export async function runTelegramSync(budgetMs: number): Promise<SyncReport> {
  const started = Date.now();
  const report: SyncReport = { ok: true, groups: 0, messages: 0, jobsFound: 0, jobsCreated: 0, stoppedEarly: false, perGroup: [], ms: 0 };
  if (!telegramSyncConfigured()) return { ...report, ok: false, skipped: "TELEGRAM_API_ID / TELEGRAM_API_HASH / TELEGRAM_SESSION are not set on the dashboard" };

  // Avoid overlapping runs (e.g. scheduler retries while a slow run is still going).
  const lock = await getSetting<number>(LOCK_KEY);
  if (lock && Date.now() - lock < LOCK_MS) return { ...report, skipped: "another sync is still running" };
  await setSetting(LOCK_KEY, Date.now());

  const client = new TelegramClient(new StringSession(process.env.TELEGRAM_SESSION!), Number(process.env.TELEGRAM_API_ID), process.env.TELEGRAM_API_HASH!, {
    connectionRetries: 3,
  });
  client.setLogLevel("error" as never);
  const timeLeft = () => budgetMs - (Date.now() - started);

  try {
    await client.connect();

    // 1. Refresh the chat list and get the groups selected on the Settings page.
    const dialogs = await client.getDialogs({ limit: 500 });
    const chats = dialogs
      .filter((d) => (d.isGroup || d.isChannel) && d.entity)
      .map((d) => {
        const e = d.entity as unknown as AnyEntity;
        return { id: e.id.toString(), title: d.title || "(untitled)", username: e.username ?? null, kind: d.isChannel && !d.isGroup ? "channel" : "group", entity: e };
      });
    const envGroups = (process.env.TELEGRAM_GROUPS || "")
      .split(",")
      .map((s) => s.trim().replace(/^-100/, "").replace(/^-/, ""))
      .filter(Boolean);
    const { groups } = await saveChatList(
      chats.map(({ id, title, username, kind }) => ({ id, title, username, kind })),
      chats.filter((c) => envGroups.includes(c.id)).map((c) => c.id),
    );
    // Groups synced longest ago go first, so a run that stops early doesn't starve the groups at the end.
    const syncedAt = (await getSetting<Record<string, number>>("telegramGroupSyncedAt")) ?? {};
    const selected = chats.filter((c) => groups.includes(c.id)).sort((a, b) => (syncedAt[a.id] ?? 0) - (syncedAt[b.id] ?? 0));
    report.groups = selected.length;

    // 2. New messages from each selected group, oldest first.
    for (const c of selected) {
      if (timeLeft() < 15_000) {
        report.stoppedEarly = true;
        break;
      }
      const cursor = await lastMessageId(c.id);
      const raw = cursor
        ? await client.getMessages(c.entity as never, { minId: cursor, limit: 100, reverse: true })
        : (await client.getMessages(c.entity as never, { limit: BACKFILL })).reverse();
      const msgs = raw as unknown as AnyMsg[];
      const g = { title: c.title, read: 0, jobs: 0 };
      let finished = true;
      for (const m of msgs) {
        if (timeLeft() < 15_000) {
          report.stoppedEarly = true;
          finished = false;
          break;
        }
        if (!m.message && !m.replyMarkup) continue;
        try {
          const r = await ingestTelegramMessage({ chat: c.id, chatTitle: c.title, messageId: m.id, date: m.date ?? null, text: fullText(m), link: messageLink(c.entity, m.id) });
          g.read++;
          g.jobs += r.jobsFound;
          report.messages++;
          report.jobsFound += r.jobsFound;
          report.jobsCreated += r.created;
        } catch (e) {
          console.error(`[telegram-sync] ${c.title} #${m.id} failed:`, e);
          finished = false;
          break; // keep the cursor here; retry next run
        }
      }
      if (g.read) report.perGroup.push(g);
      // Fully caught-up groups move to the back of the queue; unfinished ones stay at the front.
      if (finished) {
        syncedAt[c.id] = Date.now();
        await setSetting("telegramGroupSyncedAt", syncedAt);
      }
    }
  } finally {
    await client.destroy().catch(() => {});
    await setSetting(LOCK_KEY, 0);
    report.ms = Date.now() - started;
  }
  await setSetting("telegramLastSync", { at: new Date().toISOString(), ...report, perGroup: report.perGroup.slice(0, 20) });
  return report;
}
