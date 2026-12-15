"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getRole, login, logout, demoLogin } from "@/lib/auth";
import { getIssue, setStatus, assignIssue } from "@/lib/queries";
import { CATEGORY_IDS, STATUSES, type Category, type Status } from "@/lib/domain";
import { allowedNext, parseRole } from "@/lib/roles";

export async function doLogin(_: unknown, formData: FormData) {
  const ok = await login(String(formData.get("password") ?? ""));
  if (!ok) return { error: true };
  redirect("/admin");
}

export async function enterAs(role: string) {
  const r = parseRole(role);
  if (!r) redirect("/admin/login");
  await demoLogin(r);
  redirect("/admin/queue");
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
  category?: string,
): Promise<{ ok: boolean; error?: string }> {
  const role = await getRole();
  if (!role) redirect("/admin/login");
  if (!id || !(status in STATUSES)) return { ok: false, error: "bad" };
  const data = await getIssue(id);
  if (!data) return { ok: false, error: "bad" };
  // Each role may only make its own moves: the hokimiyat hands over, the agency works.
  if (!allowedNext(role, data.issue).includes(status)) return { ok: false, error: "role" };
  const comment = note.trim().slice(0, 500) || null;

  if (status === "assigned") {
    const cat = (category && CATEGORY_IDS.includes(category as Category) ? category : data.issue.category) as Category;
    await assignIssue(id, cat, comment);
  } else {
    const after = photo && photo.startsWith("data:image/") && photo.length < 3_000_000 ? photo : null;
    // A problem can be marked solved only with photo evidence of the result.
    if (status === "resolved" && !after) return { ok: false, error: "photo" };
    const returned = status === "new" && role.kind === "agency";
    await setStatus(
      id,
      status,
      returned ? `Служба вернула проблему в хокимият${comment ? `: ${comment}` : ""}` : comment,
      after,
      role.kind === "hokimiyat" ? "hokimiyat" : "agency",
    );
  }
  revalidatePath(`/admin/issues/${id}`);
  revalidatePath("/admin/queue");
  return { ok: true };
}
