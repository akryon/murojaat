import { redirect } from "next/navigation";
import Link from "next/link";
import { Logo } from "@/components/Logo";
import { isAdmin } from "@/lib/auth";
import { getLang } from "@/lib/lang";
import { ta } from "@/lib/i18n-admin";
import { LoginForm } from "./LoginForm";

export const metadata = { title: "Kirish — Murojaat" };

export default async function LoginPage() {
  if (await isAdmin()) redirect("/admin");
  const lang = await getLang();
  const t = ta(lang);
  return (
    <div className="grid min-h-dvh place-items-center bg-ink px-5">
      <div className="w-full max-w-sm rounded-[24px] bg-card p-8 shadow-2xl">
        <Link href="/"><Logo /></Link>
        <h1 className="mt-8 font-display text-[22px] font-semibold tracking-[-0.02em]">{t("login_title")}</h1>
        <p className="mt-2 text-[14px] text-ink-2">{t("login_lead")}</p>
        <LoginForm labels={{ password: t("password"), login: t("login"), err: t("login_err") }} />
      </div>
    </div>
  );
}
