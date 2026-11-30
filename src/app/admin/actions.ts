"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { isAdmin, login, logout, demoLogin } from "@/lib/auth";
import { setStatus } from "@/lib/queries";
import { STATUSES, type Status } from "@/lib/domain";

export async function doLogin(_: unknown, formData: FormData) {
  const ok = await login(String(formData.get("password") ?? ""));
  if (!ok) return { error: true };
  redirect("/admin");
}

export async function enterAs(role: "dispatcher" | "leader") {
  await demoLogin();
  redirect(role === "leader" ? "/admin/analytics" : "/admin/queue");
}

export async function doLogout() {
  await logout();
  redirect("/admin/login");
}

export async function changeStatus(id: number, status: Status, note: string, photo: string | null): Promise<{ ok: boolean; error?: string }> {
  if (!(await isAdmin())) redirect("/admin/login");
  if (!id || !(status in STATUSES)) return { ok: false, error: "bad" };
  const after = photo && photo.startsWith("data:image/") && photo.length < 3_000_000 ? photo : null;
  // A problem can be marked solved only with photo evidence of the result.
  if (status === "resolved" && !after) return { ok: false, error: "photo" };
  await setStatus(id, status, note.trim().slice(0, 500) || null, after);
  revalidatePath(`/admin/issues/${id}`);
  revalidatePath("/admin/queue");
  return { ok: true };
}
