import { NextResponse } from "next/server";
import { bad, handler } from "@/lib/api";
import { saveChatList, type ChatIn } from "@/lib/telegramIngest";

export const maxDuration = 60;

/**
 * Worker: upload the groups/channels the Telegram account can see; returns which ones to sync.
 * Until you pick groups in the dashboard, the worker's TELEGRAM_GROUPS (`envGroups`) are adopted as the selection.
 */
export const POST = handler(async (req) => {
  const { chats, envGroups } = (await req.json()) as { chats?: ChatIn[]; envGroups?: string[] };
  if (!Array.isArray(chats)) return bad("chats required");
  return NextResponse.json(await saveChatList(chats, envGroups ?? []));
});
