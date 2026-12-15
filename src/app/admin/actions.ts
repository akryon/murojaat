"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getSession, loginWithCredentials, logout } from "@/lib/auth";
import { getIssue, reassignIssue, resetDemoData, setIssueVerification, setStatus } from "@/lib/queries";
import { verifyResolutionPhoto } from "@/lib/verify-photo";
import { allowedNext } from "@/lib/roles";
import { isDemoSeedEnabled } from "@/lib/demo";
import {
  CATEGORIES,
  CATEGORY_IDS,
  DISTRICTS,
  STATUSES,
  type Category,
  type Priority,
  type Status,
} from "@/lib/domain";

export async function doLogin(_prev: unknown, formData: FormData) {
  const username = String(formData.get("username") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const session = await loginWithCredentials(username, password);
  if (!session) return { error: true };
  redirect(session.role === "leader" ? "/admin/analytics" : "/admin/queue");
}

export async function doLogout() {
  await logout();
  redirect("/admin/login");
}

export async function changeStatus(
  id: number,
  status: Status,
  note: string,
  photo: string | null,
  agency?: string,
): Promise<{ ok: boolean; error?: string }> {
  const session = await getSession();
  if (!session) redirect("/admin/login");
  if (!Number.isInteger(id) || id <= 0 || !(status in STATUSES)) {
    return { ok: false, error: "bad" };
  }
  const data = await getIssue(id);
  if (!data) return { ok: false, error: "bad" };
  // Each role makes only its own moves: the hokimiyat hands over, the agency does the work.
  if (!allowedNext(session, data.issue).includes(status)) {
    return { ok: false, error: "forbidden" };
  }
  const comment = note.trim().slice(0, 500) || null;
  const actor = session.role === "agency" ? "agency" : session.username;

  if (status === "assigned") {
    // The hokimiyat may hand the problem to another agency than the AI picked.
    let target = data.issue.category as Category;
    if (agency && CATEGORY_IDS.includes(agency as Category) && agency !== target) {
      const r = await reassignIssue(id, { category: agency as Category }, actor);
      if (!r.ok) return { ok: false, error: r.error };
      target = agency as Category;
    }
    const handover = `Передано: ${CATEGORIES[target].agency.ru}${comment ? ` — ${comment}` : ""}`;
    const res = await setStatus(id, "assigned", handover, null, actor);
    if (!res.ok) return { ok: false, error: res.error === "invalid_transition" ? "transition" : res.error };
    revalidatePath(`/admin/issues/${id}`);
    revalidatePath("/admin/queue");
    return { ok: true };
  }
  if (status === "new" && session.role === "agency") {
    note = `Служба вернула проблему в хокимият${comment ? `: ${comment}` : ""}`;
  }
  const cleanPhoto =
    photo && (photo.startsWith("data:image/") || photo.startsWith("/api/media/")) && photo.length < 3_500_000
      ? photo
      : null;

  if (status === "resolved" && !cleanPhoto) {
    return { ok: false, error: "photo" };
  }

  const res = await setStatus(id, status, note.trim().slice(0, 500) || null, cleanPhoto, actor);
  if (!res.ok) {
    const mapped =
      res.error === "photo_required" || res.error === "invalid_photo"
        ? "photo"
        : res.error === "invalid_transition"
          ? "transition"
          : res.error;
    return { ok: false, error: mapped };
  }

  if (status === "resolved" && cleanPhoto) {
    try {
      const beforePhoto = data.reports.find((r) => r.photo)?.photo ?? null;
      const check = await verifyResolutionPhoto({
        beforePhoto,
        afterPhoto: cleanPhoto,
        issueTitle: data.issue.title_ru,
        category: data.issue.category as Category,
      });
      await setIssueVerification(id, check.verdict, check.note, check.verdict === "suspicious");
    } catch (err) {
      console.error("[admin/actions] photo verification failed:", err);
    }
  }

  revalidatePath(`/admin/issues/${id}`);
  revalidatePath("/admin/queue");
  revalidatePath("/admin/analytics");
  revalidatePath("/");
  return { ok: true };
}

export async function doReassign(
  id: number,
  patch: { category?: Category; priority?: Priority; district?: string; note?: string | null },
): Promise<{ ok: boolean; error?: string }> {
  const session = await getSession();
  if (!session) redirect("/admin/login");
  if (session.role !== "dispatcher" && session.role !== "admin") {
    return { ok: false, error: "forbidden" };
  }
  if (!Number.isInteger(id) || id <= 0) return { ok: false, error: "bad" };

  if (patch.category && !CATEGORY_IDS.includes(patch.category)) {
    return { ok: false, error: "bad_category" };
  }
  if (patch.priority && !(["urgent", "high", "normal"] as Priority[]).includes(patch.priority)) {
    return { ok: false, error: "bad_priority" };
  }
  if (patch.district && !DISTRICTS.some((d) => d.id === patch.district)) {
    return { ok: false, error: "bad_district" };
  }

  const res = await reassignIssue(
    id,
    {
      category: patch.category,
      priority: patch.priority,
      district: patch.district,
      note: patch.note?.trim().slice(0, 300) || null,
    },
    session.username,
  );
  if (!res.ok) return { ok: false, error: res.error };

  revalidatePath(`/admin/issues/${id}`);
  revalidatePath("/admin/queue");
  revalidatePath("/admin/analytics");
  return { ok: true };
}

export async function doResetDemo(): Promise<{
  ok: boolean;
  error?: string;
  counts?: { issues: number; reports: number; events: number; outbox: number };
}> {
  const session = await getSession();
  if (!session) redirect("/admin/login");
  if (session.role !== "admin") {
    return { ok: false, error: "forbidden" };
  }
  // Resetting wipes everything and reloads demo data: never on a site with real complaints.
  if (!isDemoSeedEnabled()) {
    return { ok: false, error: "demo_disabled" };
  }

  const counts = await resetDemoData();
  revalidatePath("/", "layout");
  revalidatePath("/map");
  revalidatePath("/admin/queue");
  revalidatePath("/admin/analytics");
  revalidatePath("/admin/map");
  return { ok: true, counts };
}
