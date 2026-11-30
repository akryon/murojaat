import Link from "next/link";
import { Logo } from "@/components/Logo";
import { LangSwitch } from "@/components/LangSwitch";
import { NavLinks } from "@/components/NavLinks";
import { getLang } from "@/lib/lang";
import { t } from "@/lib/i18n";

export default async function PublicLayout({ children }: { children: React.ReactNode }) {
  const lang = await getLang();
  const tt = t(lang);
  const links = [
    { href: "/new", label: tt("nav_submit") },
    { href: "/track", label: tt("nav_track") },
    { href: "/map", label: tt("nav_map") },
  ];
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-[1000] border-b border-line/80 bg-paper/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-6 px-5">
          <Link href="/" aria-label="Murojaat">
            <Logo />
          </Link>
          <NavLinks links={links} />
          <div className="ml-auto flex items-center gap-3">
            <Link href="/admin" className="hidden text-[14px] text-ink-2 hover:text-ink sm:block">
              {tt("nav_admin")}
            </Link>
            <LangSwitch lang={lang} />
          </div>
        </div>
        <NavLinks links={links} mobile />
      </header>
      <main className="flex-1">{children}</main>
      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-5 py-8 text-[13px] text-muted sm:flex-row sm:items-center sm:justify-between">
          <span className="flex items-center gap-2">
            <span className="font-display font-semibold text-ink">murojaat</span> · Zakovat Hackaton 2026
          </span>
          <span className="max-w-xl">{tt("demo_note")}</span>
        </div>
      </footer>
    </div>
  );
}
