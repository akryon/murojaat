"use server";

import { cookies, headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { parseLang, type Lang } from "@/lib/domain";
import { rateReport, supportIssue } from "@/lib/queries";
import { checkRateLimit } from "@/lib/rate-limit";

export async function setLang(lang: Lang) {
  (await cookies()).set("lang", parseLang(lang), { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
  revalidatePath("/", "layout");
}

export async function setTheme(theme: "light" | "dark") {
  const value = theme === "dark" ? "dark" : "light";
  (await cookies()).set("theme", value, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
  revalidatePath("/", "layout");
}

export async function submitRating(formData: FormData) {
  const code = String(formData.get("code") ?? "").trim().toUpperCase();
  const rating = Number(formData.get("rating"));
  const comment = String(formData.get("comment") ?? "").trim().slice(0, 300) || null;
  if (!code || !Number.isInteger(rating) || rating < 1 || rating > 5) return;

  const res = await rateReport(code, rating, comment);
  revalidatePath(`/track/${code}`);
  if (!res.ok) {
    redirect(`/track/${encodeURIComponent(code)}?rate_error=${res.error}`);
  }
  redirect(`/track/${encodeURIComponent(code)}?rated=1`);
}

export async function findByCode(formData: FormData) {
  const code = String(formData.get("code") ?? "").trim().toUpperCase();
  redirect(code ? `/track/${encodeURIComponent(code)}` : "/track");
}

// "Menda ham shu muammo": one tap per browser per issue, rate-limited.
export async function supportAction(id: number): Promise<{ ok: boolean; weight?: number; error?: string }> {
  if (!Number.isInteger(id) || id <= 0) return { ok: false };

  const hdrs = await headers();
  const fwd = hdrs.get("x-forwarded-for")?.split(",")[0]?.trim();
  const ip = fwd || hdrs.get("x-real-ip")?.trim() || "127.0.0.1";
  const rl = checkRateLimit("support", ip, 30, 10 * 60_000);
  if (!rl.ok) return { ok: false, error: "rate_limit" };

  const jar = await cookies();
  const seen = (jar.get("sup")?.value ?? "").split(".").filter(Boolean);
  if (seen.includes(String(id))) return { ok: false, error: "already_supported" };

  const weight = await supportIssue(id);
  if (weight == null) return { ok: false };

  jar.set("sup", [...seen, String(id)].slice(-200).join("."), {
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
    sameSite: "lax",
  });
  revalidatePath("/map");
  revalidatePath("/");
  return { ok: true, weight };
}
