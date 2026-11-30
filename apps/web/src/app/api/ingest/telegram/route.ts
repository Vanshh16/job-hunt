import { NextResponse } from "next/server";
import { bad, handler } from "@/lib/api";
import { prisma } from "@/lib/db";
import { ingestText } from "@/lib/jobs";

export const maxDuration = 60;

/** Worker: ingest one Telegram message. Idempotent per chat+messageId. */
export const POST = handler(async (req) => {
  const { chat, messageId, text, link, chatTitle, date } = (await req.json()) as {
    chat?: string;
    messageId?: number;
    text?: string;
    link?: string;
    chatTitle?: string;
    date?: number; // unix seconds
  };
  if (!chat || messageId == null) return bad("chat and messageId required");
  const id = `${chat}:${messageId}`;
  if (await prisma.telegramMessage.findUnique({ where: { id } })) return NextResponse.json({ skipped: true });

  // Older workers don't send the title: fall back to the chat list the worker uploads.
  const sourceName = chatTitle || (await prisma.telegramChat.findUnique({ where: { id: chat }, select: { title: true } }))?.title || null;
  const postedAt = typeof date === "number" && date > 0 ? new Date(date * 1000) : null;

  let jobsFound = 0;
  let created = 0;
  // Skip tiny messages (stickers, "thanks", etc.) without spending an AI call.
  if (text && text.trim().length >= 60) {
    const results = await ingestText(text, "telegram", link ?? id, { sourceName, postedAt });
    jobsFound = results.length;
    created = results.filter((r) => r.created).length;
  }
  await prisma.telegramMessage.create({ data: { id, chat, messageId, jobsFound } });
  return NextResponse.json({ jobsFound, created });
});
