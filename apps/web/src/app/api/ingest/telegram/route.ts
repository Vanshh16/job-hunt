import { NextResponse } from "next/server";
import { bad, handler } from "@/lib/api";
import { ingestTelegramMessage } from "@/lib/telegramIngest";

export const maxDuration = 60;

/** Worker: ingest one Telegram message. Idempotent per chat+messageId. */
export const POST = handler(async (req) => {
  const b = (await req.json()) as { chat?: string; messageId?: number; text?: string; link?: string; chatTitle?: string; date?: number };
  if (!b.chat || b.messageId == null) return bad("chat and messageId required");
  const r = await ingestTelegramMessage({ chat: b.chat, messageId: b.messageId, text: b.text, link: b.link, chatTitle: b.chatTitle, date: b.date });
  return NextResponse.json(r.skipped ? { skipped: true } : { jobsFound: r.jobsFound, created: r.created });
});
