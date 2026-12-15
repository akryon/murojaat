import { NextResponse } from "next/server";
import { parseLang, type Lang } from "@/lib/domain";
import { toNewUzbekLatin } from "@/lib/uz-script";
import { intakeReport } from "@/lib/intake";
import { checkRateLimit, clientIp } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(req: Request) {
  const expectedSecret = process.env.TELEGRAM_WEBHOOK_SECRET?.trim();
  if (expectedSecret) {
    const provided = req.headers.get("x-telegram-bot-api-secret-token")?.trim();
    if (provided !== expectedSecret) {
      return NextResponse.json({ ok: false, error: "unauthorized" }, { status: 401 });
    }
  }

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: "bad_json" }, { status: 400 });
  }

  // Support both native Telegram Update objects and direct bridge JSON payloads.
  const msg = (body.message ?? body.edited_message) as Record<string, unknown> | undefined;
  const chatId = (msg?.chat as { id?: number } | undefined)?.id ?? body.chat_id;
  const rlKey = chatId ? `chat:${chatId}` : clientIp(req);
  const rl = checkRateLimit("telegram", rlKey, 20, 10 * 60_000);
  if (!rl.ok) {
    return NextResponse.json(
      { ok: false, error: "rate_limit", retryAfterSec: rl.retryAfterSec },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } },
    );
  }

  const loc = msg?.location as { latitude?: number; longitude?: number } | undefined;
  const from = msg?.from as { username?: string; first_name?: string; language_code?: string } | undefined;

  const text = String(msg?.text ?? msg?.caption ?? body.text ?? "").trim();
  const lat = Number(loc?.latitude ?? body.lat);
  const lng = Number(loc?.longitude ?? body.lng);
  const lang: Lang =
    body.lang === "ru" || body.lang === "uz_new" || body.lang === "uz"
      ? parseLang(body.lang)
      : from?.language_code === "ru"
        ? "ru"
        : /[а-яё]/i.test(text)
          ? "ru"
          : /[öğşçÖĞŞÇ]/.test(text)
            ? "uz_new"
            : "uz";
  const contact =
    typeof body.contact === "string"
      ? body.contact
      : from?.username
        ? `@${from.username}`
        : chatId
          ? `tg:${chatId}`
          : null;

  // If this is a bare Telegram bot message without coordinates, acknowledge cleanly.
  if (msg && (!Number.isFinite(lat) || !Number.isFinite(lng))) {
    return NextResponse.json({ ok: true, ignored: true, reason: "location_required" });
  }

  const res = await intakeReport({
    channel: "telegram",
    text,
    lat,
    lng,
    lang,
    address: typeof body.address === "string" ? body.address : null,
    contact,
    photo: typeof body.photo === "string" ? body.photo : null,
  });

  if (!res.ok) {
    return NextResponse.json({ ok: false, error: res.error, detail: res.detail }, { status: res.status });
  }

  // Optional reply back to Telegram user when bot token & chatId are present.
  const botToken = process.env.TELEGRAM_BOT_TOKEN?.trim();
  if (botToken && chatId) {
    const replyText =
      lang === "ru"
        ? `Обращение принято. Код отслеживания: ${res.code}`
        : lang === "uz_new"
          ? toNewUzbekLatin(`Murojaatingiz qabul qilindi. Kuzatish kodi: ${res.code}`)
          : `Murojaatingiz qabul qilindi. Kuzatish kodi: ${res.code}`;
    try {
      await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ chat_id: chatId, text: replyText }),
        signal: AbortSignal.timeout(4000),
      });
    } catch {
      // non-fatal reply error
    }
  }

  return NextResponse.json({
    ok: true,
    code: res.code,
    issueId: res.issueId,
    merged: res.merged,
    reportCount: res.reportCount,
  });
}
