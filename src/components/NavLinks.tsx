"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function NavLinks({ links, mobile }: { links: { href: string; label: string }[]; mobile?: boolean }) {
  const path = usePathname();
  const active = (href: string) => path === href || path.startsWith(href + "/");
  if (mobile)
    return (
      <nav className="flex gap-1 overflow-x-auto px-3 pb-2 md:hidden">
        {links.map((l) => (
          <Link
            key={l.href}
            href={l.href}
            className={`shrink-0 rounded-full px-3 py-1.5 text-[13px] ${active(l.href) ? "bg-ink text-white" : "text-ink-2"}`}
          >
            {l.label}
          </Link>
        ))}
      </nav>
    );
  return (
    <nav className="hidden items-center gap-1 md:flex">
      {links.map((l) => (
        <Link
          key={l.href}
          href={l.href}
          aria-current={active(l.href) ? "page" : undefined}
          className={`rounded-full px-3.5 py-1.5 text-[14px] transition-colors ${
            active(l.href) ? "bg-cobalt-soft font-medium text-cobalt-deep" : "text-ink-2 hover:text-ink"
          }`}
        >
          {l.label}
        </Link>
      ))}
    </nav>
  );
}
