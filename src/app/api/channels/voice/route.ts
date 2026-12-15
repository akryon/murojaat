import { NextResponse } from "next/server";
import { parseLang, type Lang } from "@/lib/domain";
import { intakeReport } from "@/lib/intake";
import { checkRateLimit, clientIp } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(req: Request) {
  const rl = checkRateLimit("voice", clientIp(req), 15, 10 * 60_000);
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

  const text = String(body.transcript ?? body.text ?? "").trim();
  const lat = Number(body.lat);
  const lng = Number(body.lng);
  const lang: Lang =
    body.lang === "ru" || body.lang === "uz_new" || body.lang === "uz"
      ? parseLang(body.lang)
      : /[а-яё]/i.test(text)
        ? "ru"
        : /[öğşçÖĞŞÇ]/.test(text)
          ? "uz_new"
          : "uz";
  const contact =
    typeof body.caller === "string"
      ? body.caller
      : typeof body.contact === "string"
        ? body.contact
        : null;

  const res = await intakeReport({
    channel: "voice",
    text,
    lat,
    lng,
    lang,
    address: typeof body.address === "string" ? body.address : null,
    contact,
    photo: null,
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
    category: res.analysis.category,
    priority: res.analysis.priority,
  });
}
