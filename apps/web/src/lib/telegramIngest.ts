// Shared Telegram ingest logic — used by the worker API routes and the built-in Vercel sync.
import { prisma } from "./db";
import { ingestText } from "./jobs";
import { getSetting, setSetting } from "./settings";

export type ChatIn = { id: string; title: string; username?: string | null; kind: string };

/** Save the groups/channels the account can see; returns the ids selected for syncing. */
export async function saveChatList(chats: ChatIn[], envGroups: string[] = []) {
  const now = new Date();
  const valid = chats.filter((c) => c?.id && c.title).slice(0, 1000);
  for (let i = 0; i < valid.length; i += 100) {
    await prisma.$transaction(
      valid.slice(i, i + 100).map((c) =>
        prisma.telegramChat.upsert({
          where: { id: String(c.id) },
          update: { title: c.title.slice(0, 200), username: c.username ?? null, kind: c.kind, seenAt: now },
          create: { id: String(c.id), title: c.title.slice(0, 200), username: c.username ?? null, kind: c.kind, seenAt: now },
        }),
      ),
    );
  }
  let managed = (await getSetting<boolean>("telegramManaged")) === true;
  if (!managed && envGroups.length) {
    await prisma.telegramChat.updateMany({ where: { id: { in: envGroups.map(String) } }, data: { enabled: true } });
    await setSetting("telegramManaged", true);
    managed = true;
  }
  const groups = managed ? (await prisma.telegramChat.findMany({ where: { enabled: true }, select: { id: true } })).map((c) => c.id) : [];
  return { managed, groups };
}

export async function lastMessageId(chat: string) {
  const last = await prisma.telegramMessage.findFirst({ where: { chat }, orderBy: { messageId: "desc" }, select: { messageId: true } });
  return last?.messageId ?? 0;
}

/** Ingest one Telegram message (idempotent per chat + message id). */
export async function ingestTelegramMessage(m: { chat: string; messageId: number; text?: string | null; link?: string | null; chatTitle?: string | null; date?: number | null }) {
  const id = `${m.chat}:${m.messageId}`;
  if (await prisma.telegramMessage.findUnique({ where: { id } })) return { skipped: true, jobsFound: 0, created: 0 };

  const sourceName = m.chatTitle || (await prisma.telegramChat.findUnique({ where: { id: m.chat }, select: { title: true } }))?.title || null;
  const postedAt = typeof m.date === "number" && m.date > 0 ? new Date(m.date * 1000) : null;

  let jobsFound = 0;
  let created = 0;
  // Skip tiny messages (stickers, "thanks", etc.) without spending an AI call.
  if (m.text && m.text.trim().length >= 60) {
    const results = await ingestText(m.text, "telegram", m.link ?? id, { sourceName, postedAt });
    jobsFound = results.length;
    created = results.filter((r) => r.created).length;
  }
  // Another sync may have finished this message meanwhile — that's fine.
  await prisma.telegramMessage.create({ data: { id, chat: m.chat, messageId: m.messageId, jobsFound } }).catch(() => {});
  return { skipped: false, jobsFound, created };
}
