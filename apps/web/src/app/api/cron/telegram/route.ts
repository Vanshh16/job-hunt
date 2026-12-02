import { NextResponse } from "next/server";
import { safeEqual } from "@/lib/auth";
import { runTelegramSync } from "@/lib/telegramSync";

// Up to 5 minutes per run (Vercel Fluid compute). The sync stops early and resumes next run if it needs longer.
export const maxDuration = 300;
export const dynamic = "force-dynamic";

/**
 * Telegram group sync, triggered every ~10 minutes by an external scheduler (cron-job.org).
 * Auth: `Authorization: Bearer <CRON_SECRET>` (or API_TOKEN).
 */
async function run(req: Request) {
  const auth = req.headers.get("authorization") ?? "";
  const ok =
    (process.env.CRON_SECRET && safeEqual(auth, `Bearer ${process.env.CRON_SECRET}`)) ||
    (process.env.API_TOKEN && safeEqual(auth, `Bearer ${process.env.API_TOKEN}`));
  if (!ok) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const budgetMs = Math.min(Number(process.env.SYNC_BUDGET_SECONDS || 240), 280) * 1000;
  try {
    const report = await runTelegramSync(budgetMs);
    return NextResponse.json(report, { status: report.ok ? 200 : 500 });
  } catch (e) {
    console.error("[telegram-sync] failed", e);
    return NextResponse.json({ ok: false, error: e instanceof Error ? e.message : String(e) }, { status: 500 });
  }
}

export const GET = run;
export const POST = run;
