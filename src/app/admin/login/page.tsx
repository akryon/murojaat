import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Logo } from "@/components/Logo";
import { LangSwitch } from "@/components/LangSwitch";
import { ThemeToggle } from "@/components/ThemeToggle";
import { getDemoCredentials, getSession, isDemoMode } from "@/lib/auth";
import { getLang, getTheme } from "@/lib/lang";
import { ta } from "@/lib/i18n-admin";
import { t as tPublic } from "@/lib/i18n";
import { CATEGORIES, pickLang, type Role } from "@/lib/domain";
import { LoginForm, type DemoRoleCard } from "./LoginForm";

export const dynamic = "force-dynamic";
export const metadata = { title: "Kirish — Murojaat" };

export default async function LoginPage() {
  const session = await getSession();
  if (session) {
    redirect(session.role === "leader" ? "/admin/analytics" : "/admin/queue");
  }

  const [lang, theme] = await Promise.all([getLang(), getTheme()]);
  const t = ta(lang);
  const tp = tPublic(lang);

  const roleMeta: Record<Exclude<Role, "agency">, { title: string; desc: string }> = {
    dispatcher: { title: t("role_dispatcher"), desc: t("role_dispatcher_d") },
    leader: { title: t("role_leader"), desc: t("role_leader_d") },
    admin: { title: t("role_admin"), desc: t("role_admin_d") },
  };

  const demoRoles: DemoRoleCard[] = isDemoMode()
    ? getDemoCredentials().map((c) =>
        c.role === "agency" && c.agency
          ? {
              ...c,
              title: pickLang(CATEGORIES[c.agency].name, lang),
              desc: pickLang(CATEGORIES[c.agency].agency, lang),
            }
          : {
              ...c,
              title: roleMeta[c.role as Exclude<Role, "agency">].title,
              desc: roleMeta[c.role as Exclude<Role, "agency">].desc,
            },
      )
    : [];

  return (
    <div className="flex min-h-dvh flex-col bg-bg">
      <header className="border-b border-line bg-surface">
        <div className="mx-auto flex h-14 max-w-[1040px] items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <Link href="/" className="flex items-center gap-2">
              <Logo />
            </Link>
            <span className="hidden rounded-md border border-line bg-surface-2 px-2 py-0.5 text-[11.5px] font-medium text-ink-2 sm:inline-block">
              {t("panel")}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/"
              className="hidden items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[13px] text-ink-2 transition-colors hover:bg-surface-2 hover:text-ink sm:inline-flex"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              {t("back_site")}
            </Link>
            <ThemeToggle
              theme={theme}
              labels={{ dark: tp("theme_dark"), light: tp("theme_light") }}
            />
            <LangSwitch lang={lang} />
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-[1040px] flex-1 flex-col justify-center px-4 py-8 sm:px-6">
        <LoginForm
          demoRoles={demoRoles}
          labels={{
            login_title: t("login_title"),
            login_lead: t("login_lead"),
            username: t("username"),
            username_ph: t("username_ph"),
            password: t("password"),
            password_ph: t("password_ph"),
            login: t("login"),
            login_submitting: t("login_submitting"),
            err: t("login_err"),
            demo_title: t("demo_title"),
            demo_lead: t("demo_lead"),
            demo_autofill: t("demo_autofill"),
            demo_enter: t("demo_enter"),
            demo_services: t("demo_services"),
            demo_services_d: t("demo_services_d"),
          }}
        />

        <div className="mt-6 text-center sm:hidden">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-[13.5px] text-ink-2 hover:text-ink"
          >
            <ArrowLeft className="h-4 w-4" /> {t("back_site")}
          </Link>
        </div>
      </main>
    </div>
  );
}
