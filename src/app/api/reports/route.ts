import { NextResponse } from "next/server";
import { parseLang } from "@/lib/domain";
import { intakeReport } from "@/lib/intake";
import { checkRateLimit, clientIp } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(req: Request) {
  const ip = clientIp(req);
  const rl = checkRateLimit("reports", ip, 10, 10 * 60_000);
  if (!rl.ok) {
    return NextResponse.json(
      { ok: false, error: "rate_limit", retryAfterSec: rl.retryAfterSec },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } },
    );
  }

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: "bad_json" }, { status: 400 });
  }

  const res = await intakeReport({
    channel: "web",
    text: String(body.text ?? ""),
    lat: Number(body.lat),
    lng: Number(body.lng),
    lang: parseLang(body.lang),
    address: typeof body.address === "string" ? body.address : null,
    contact: typeof body.contact === "string" ? body.contact : null,
    photo: typeof body.photo === "string" ? body.photo : null,
    verifiedOneId: Boolean(body.verifiedOneId),
  });

  if (!res.ok) {
    return NextResponse.json({ ok: false, error: res.error, detail: res.detail }, { status: res.status });
  }

  return NextResponse.json({
    ok: true,
    code: res.code,
    issueId: res.issueId,
    merged: res.merged,
    reportCount: res.reportCount,
  });
}
