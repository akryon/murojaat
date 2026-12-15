import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { listIssuesForIntelligence } from "@/lib/queries";
import { buildDispatchRoute } from "@/lib/intelligence";

export const runtime = "nodejs";

export async function GET(req: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ ok: false, error: "unauthorized" }, { status: 401 });
  }
  const url = new URL(req.url);
  const category = session.role === "agency" ? session.agency : url.searchParams.get("category") || undefined;
  const district = url.searchParams.get("district") || undefined;
  const maxStops = Number(url.searchParams.get("limit") || 8);

  const issues = await listIssuesForIntelligence();
  const route = buildDispatchRoute(issues, {
    category,
    district,
    maxStops: Number.isFinite(maxStops) ? maxStops : 8,
  });

  return NextResponse.json({ ok: true, route });
}
