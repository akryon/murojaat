"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { isAdmin, login, logout } from "@/lib/auth";
import { setStatus } from "@/lib/queries";
import { STATUSES, type Status } from "@/lib/domain";

export async function doLogin(_: unknown, formData: FormData) {
  const ok = await login(String(formData.get("password") ?? ""));
  if (!ok) return { error: true };
  redirect("/admin");
}

export async function doLogout() {
  await logout();
  redirect("/admin/login");
}

export async function changeStatus(status: Status, formData: FormData) {
  if (!(await isAdmin())) redirect("/admin/login");
  const id = Number(formData.get("id"));
  const note = String(formData.get("note") ?? "").trim().slice(0, 500) || null;
  if (!id || !(status in STATUSES)) return;
  await setStatus(id, status, note);
  revalidatePath(`/admin/issues/${id}`);
  revalidatePath("/admin");
}
