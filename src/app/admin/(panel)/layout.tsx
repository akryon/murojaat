import Link from "next/link";
import { redirect } from "next/navigation";
import { ExternalLink, LogOut } from "lucide-react";
import { Logo } from "@/components/Logo";
import { LangSwitch } from "@/components/LangSwitch";
import { NavLinks } from "@/components/NavLinks";
import { ThemeToggle } from "@/components/ThemeToggle";
import { getSession } from "@/lib/auth";
import { getStorageStatus } from "@/lib/db";
import { getLang, getTheme } from "@/lib/lang";
import { ta } from "@/lib/i18n-admin";
import { t as tPublic } from "@/lib/i18n";
import { CATEGORIES, pickLang, type Role } from "@/lib/domain";
import { doLogout } from "../actions";

const ROLE_PILL: Record<Role, string> = {
  dispatcher: "bg-accent-soft text-accent",
  leader: "bg-amber-soft text-amber",
  admin: "border border-line bg-surface-2 text-ink",
  agency: "bg-amber-soft text-amber",
};

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (!session) redirect("/admin/login");

  const [lang, theme] = await Promise.all([getLang(), getTheme()]);
  const t = ta(lang);
  const tp = tPublic(lang);
  const storage = getStorageStatus();

  const roleLabel: Record<Role, string> = {
    dispatcher: t("role_dispatcher"),
    leader: t("role_leader"),
    admin: t("role_admin"),
    agency:
      session.role === "agency" && session.agency
        ? pickLang(CATEGORIES[session.agency].agency, lang)
        : t("role_agency"),
  };

  // A service works only with its own queue: analytics is for the hokimiyat.
  const navItems = [
    { href: "/admin/queue", label: t("queue") },
    { href: "/admin/map", label: t("map") },
    ...(session.role === "agency" ? [] : [{ href: "/admin/analytics", label: t("analytics") }]),
  ];

  const isPg = storage.mode === "postgres+json";

  return (
    <div className="min-h-dvh bg-bg text-ink">
      <header className="sticky top-0 z-[1000] border-b border-line bg-surface/95 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-[1320px] items-center gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <Link href="/admin" className="flex items-center">
              <Logo />
            </Link>
            <span
              className={`hidden rounded-md px-2 py-0.5 text-[11.5px] font-semibold sm:inline-block ${ROLE_PILL[session.role]}`}
            >
              {roleLabel[session.role]}
            </span>
          </div>

          <NavLinks links={navItems} />

          <div className="ml-auto flex items-center gap-2 sm:gap-2.5">
            <span
              title={isPg ? t("storage_pg_title") : t("storage_json_title")}
              className="hidden items-center gap-1.5 rounded-lg border border-line bg-surface-2 px-2.5 py-1 font-mono text-[11.5px] text-ink-2 lg:inline-flex"
            >
              <span
                className={`h-2 w-2 rounded-full ${isPg ? "bg-accent" : "bg-amber"}`}
                aria-hidden="true"
              />
              {isPg ? t("storage_pg") : t("storage_json")}
            </span>

            <Link
              href="/"
              className="hidden items-center gap-1 rounded-lg px-2.5 py-1.5 text-[13px] text-ink-2 transition-colors hover:bg-surface-2 hover:text-ink sm:inline-flex"
            >
              <span>{t("to_site")}</span>
              <ExternalLink className="h-3.5 w-3.5 opacity-65" />
            </Link>

            <ThemeToggle
              theme={theme}
              labels={{ dark: tp("theme_dark"), light: tp("theme_light") }}
            />
            <LangSwitch lang={lang} />

            <form action={doLogout}>
              <button
                type="submit"
                className="grid h-8 w-8 place-items-center rounded-lg border border-line bg-surface-2 text-ink-2 transition-colors hover:border-crimson/40 hover:text-crimson"
                aria-label={t("logout")}
                title={t("logout")}
              >
                <LogOut className="h-4 w-4" />
              </button>
            </form>
          </div>
        </div>
        <NavLinks mobile links={navItems} />
      </header>
      <main className="mx-auto max-w-[1320px] px-4 py-6 sm:px-6">{children}</main>
    </div>
  );
}
