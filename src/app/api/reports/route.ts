import { NextResponse } from "next/server";
import { createReport } from "@/lib/queries";
import { inUzbekistan } from "@/lib/domain";

// Plain JSON endpoint for submitting a report. Unlike a server action it does
// not depend on the build that served the page, so a tab opened before a
// redeploy (common in Telegram's in-app browser) can still submit.
export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(req: Request) {
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: "bad_json" }, { status: 400 });
  }
  const text = String(body.text ?? "").trim();
  const lat = Number(body.lat);
  const lng = Number(body.lng);
  const lang = body.lang === "ru" ? "ru" : "uz";
  if (text.length < 15 || text.length > 2000) return NextResponse.json({ ok: false, error: "text" }, { status: 422 });
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || !inUzbekistan(lat, lng))
    return NextResponse.json({ ok: false, error: "place" }, { status: 422 });
  const photoRaw = typeof body.photo === "string" ? body.photo : null;
  const photo = photoRaw && photoRaw.startsWith("data:image/") && photoRaw.length < 3_000_000 ? photoRaw : null;
  try {
    const r = await createReport({
      text,
      lang,
      lat,
      lng,
      address: String(body.address ?? "").trim().slice(0, 200) || null,
      contact: String(body.contact ?? "").trim().slice(0, 80) || null,
      photo,
    });
    return NextResponse.json({ ok: true, code: r.code });
  } catch (e) {
    console.error("[api/reports] failed:", e);
    return NextResponse.json({ ok: false, error: "server" }, { status: 500 });
  }
}
