"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createReport, rateReport, supportIssue } from "@/lib/queries";

export async function setLang(lang: "uz" | "ru") {
  (await cookies()).set("lang", lang, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
  revalidatePath("/", "layout");
}

export type SubmitState = { ok: false; error: string } | { ok: true; code: string } | null;

export async function submitReport(payload: {
  text: string;
  lat: number;
  lng: number;
  address?: string;
  contact?: string;
  photo?: string | null;
  lang: "uz" | "ru";
}): Promise<SubmitState> {
  const text = (payload.text ?? "").trim();
  if (text.length < 15 || text.length > 2000) return { ok: false, error: "text" };
  if (!Number.isFinite(payload.lat) || !Number.isFinite(payload.lng)) return { ok: false, error: "place" };
  if (Math.abs(payload.lat - 40.4) > 1.2 || Math.abs(payload.lng - 71.4) > 1.8) return { ok: false, error: "place" };
  const photo = payload.photo && payload.photo.length < 3_000_000 && payload.photo.startsWith("data:image/") ? payload.photo : null;
  try {
    const r = await createReport({
      text,
      lang: payload.lang,
      lat: payload.lat,
      lng: payload.lng,
      address: payload.address?.trim().slice(0, 200) || null,
      contact: payload.contact?.trim().slice(0, 80) || null,
      photo,
    });
    return { ok: true, code: r.code };
  } catch (e) {
    console.error(e);
    return { ok: false, error: "server" };
  }
}

export async function submitRating(formData: FormData) {
  const code = String(formData.get("code") ?? "");
  const rating = Number(formData.get("rating"));
  const comment = String(formData.get("comment") ?? "").trim().slice(0, 300) || null;
  if (!code || !(rating >= 1 && rating <= 5)) return;
  await rateReport(code, rating, comment);
  revalidatePath(`/track/${code}`);
  redirect(`/track/${code}?rated=1`);
}

export async function findByCode(formData: FormData) {
  const code = String(formData.get("code") ?? "").trim().toUpperCase();
  redirect(code ? `/track/${encodeURIComponent(code)}` : "/track");
}

// "Menda ham shu muammo": one tap per browser per issue.
export async function supportAction(id: number): Promise<{ ok: boolean; weight?: number }> {
  if (!Number.isInteger(id) || id <= 0) return { ok: false };
  const jar = await cookies();
  const seen = (jar.get("sup")?.value ?? "").split(".").filter(Boolean);
  if (seen.includes(String(id))) return { ok: false };
  const weight = await supportIssue(id);
  if (weight == null) return { ok: false };
  jar.set("sup", [...seen, String(id)].slice(-200).join("."), { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
  revalidatePath("/map");
  revalidatePath("/");
  return { ok: true, weight };
}
