import { NextResponse } from "next/server";
import { aiStatus } from "@/lib/ai";
import { getStorageStatus, ready } from "@/lib/db";
import { getDailyAiLimit, getDailyAiUsage, totals } from "@/lib/queries";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  await ready();
  const [counts, usedAi] = await Promise.all([totals(), getDailyAiUsage()]);

  return NextResponse.json({
    ok: true,
    timestamp: new Date().toISOString(),
    storage: getStorageStatus(),
    ai: aiStatus(),
    dailyAiUsage: {
      used: usedAi,
      limit: getDailyAiLimit(),
    },
    counts: {
      issues: counts.issues,
      reports: counts.reports,
      open: counts.open,
      overdue: counts.overdue,
      needs_review: counts.needs_review,
    },
  });
}
