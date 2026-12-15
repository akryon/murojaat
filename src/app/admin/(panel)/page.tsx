import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function AdminHome() {
  const session = await getSession();
  if (!session) redirect("/admin/login");
  redirect(session.role === "leader" ? "/admin/analytics" : "/admin/queue");
}
