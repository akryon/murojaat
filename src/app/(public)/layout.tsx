import Link from "next/link";
import { Logo } from "@/components/Logo";
import { LangSwitch } from "@/components/LangSwitch";
import { NavLinks } from "@/components/NavLinks";
import { ThemeToggle } from "@/components/ThemeToggle";
import { getLang, getTheme } from "@/lib/lang";
import { t } from "@/lib/i18n";

export default async function PublicLayout({ children }: { children: React.ReactNode }) {
  const [lang, theme] = await Promise.all([getLang(), getTheme()]);
  const tt = t(lang);
  const links = [
    { href: "/new", label: tt("nav_submit") },
    { href: "/track", label: tt("nav_track") },
    { href: "/map", label: tt("nav_map") },
  ];
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-[1000] border-b border-line bg-surface/92 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-6xl items-center gap-4 px-5">
          <div className="flex items-center gap-2.5">
            <Link href="/" aria-label="Murojaat">
              <Logo />
            </Link>
            <span className="hidden rounded-md border border-line bg-surface-2 px-2 py-0.5 text-[11.5px] font-medium text-muted lg:inline-flex">
              {tt("region_badge")}
            </span>
          </div>
          <NavLinks links={links} />
          <div className="ml-auto flex items-center gap-2.5">
            <Link
              href="/admin"
              className="hidden rounded-lg border border-line bg-surface-2 px-2.5 py-1.5 text-[13px] font-medium text-ink-2 transition-colors hover:border-accent hover:text-accent sm:inline-flex"
            >
              {tt("nav_admin")}
            </Link>
            <ThemeToggle theme={theme} labels={{ dark: tt("theme_dark"), light: tt("theme_light") }} />
            <LangSwitch lang={lang} />
          </div>
        </div>
        <NavLinks links={links} mobile />
      </header>
      <main className="flex-1">{children}</main>
      <footer className="border-t border-line bg-surface">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-5 py-6 text-[12.5px] text-muted sm:flex-row sm:items-center sm:justify-between">
          <span className="flex items-center gap-2">
            <span className="font-semibold tracking-[-0.02em] text-ink">murojaat</span> · Zakovat Hackaton 2026
          </span>
          <span className="max-w-xl">{tt("demo_note")}</span>
        </div>
      </footer>
    </div>
  );
}
