"use client";

import { useTransition } from "react";
import { setLang } from "@/app/actions";
import type { Lang } from "@/lib/domain";

const OPTIONS: readonly { id: Lang; label: string; title: string }[] = [
  { id: "uz", label: "Oʻzb", title: "Oʻzbekcha (1995)" },
  { id: "uz_new", label: "Özb", title: "Özbekça (2026)" },
  { id: "ru", label: "Рус", title: "Русский" },
];

export function LangSwitch({ lang }: { lang: Lang }) {
  const [pending, start] = useTransition();
  return (
    <div
      className="inline-flex shrink-0 rounded-lg border border-line bg-surface-2 p-0.5 text-[12px] font-medium sm:text-[12.5px]"
      role="group"
      aria-label="Language"
      aria-busy={pending}
    >
      {OPTIONS.map((opt) => (
        <button
          key={opt.id}
          type="button"
          title={opt.title}
          onClick={() => start(() => setLang(opt.id))}
          aria-pressed={lang === opt.id}
          className={`rounded-md px-2 py-1 transition-colors sm:px-2.5 ${
            lang === opt.id ? "bg-ink font-semibold text-surface" : "text-muted hover:text-ink"
          }`}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}
