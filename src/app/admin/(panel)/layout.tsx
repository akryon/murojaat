import Link from "next/link";
import { redirect } from "next/navigation";
import { LogOut } from "lucide-react";
import { Logo } from "@/components/Logo";
import { LangSwitch } from "@/components/LangSwitch";
import { NavLinks } from "@/components/NavLinks";
import { getRole } from "@/lib/auth";
import { roleName } from "@/lib/roles";
import { getLang } from "@/lib/lang";
import { ta } from "@/lib/i18n-admin";
import { doLogout } from "../actions";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const role = await getRole();
  if (!role) redirect("/admin/login");
  const lang = await getLang();
  const t = ta(lang);
  const links = [
    { href: "/admin/queue", label: t("queue") },
    { href: "/admin/map", label: t("map") },
    ...(role.kind === "hokimiyat" ? [{ href: "/admin/analytics", label: t("analytics") }] : []),
  ];
  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-[1000] border-b border-line bg-card">
        <div className="mx-auto flex h-16 max-w-[1320px] items-center gap-6 px-5">
          <Link href="/admin" className="flex items-center gap-3">
            <Logo />
            <span className="hidden rounded-md bg-ink px-2 py-0.5 text-[12px] font-medium text-white sm:block">{t("panel")}</span>
          </Link>
          <NavLinks links={links} />
          <div className="ml-auto flex items-center gap-4">
            <span className="hidden max-w-[260px] truncate text-[13px] text-ink-2 lg:block">
              {t("you_are")} <b className="font-semibold text-ink">{roleName(role, lang)}</b>
            </span>
            <Link href="/" className="hidden text-[14px] text-ink-2 hover:text-ink sm:block">{t("to_site")}</Link>
            <LangSwitch lang={lang} />
            <form action={doLogout}>
              <button className="flex h-9 items-center gap-1.5 rounded-full px-3 text-[13px] text-ink-2 hover:bg-paper hover:text-ink" aria-label={t("switch_role")} title={t("switch_role")}>
                <LogOut className="h-4 w-4" /> <span className="hidden sm:inline">{t("switch_role")}</span>
              </button>
            </form>
          </div>
        </div>
        <NavLinks mobile links={links} />
      </header>
      <main className="mx-auto max-w-[1320px] px-5 py-8">{children}</main>
    </div>
  );
}
