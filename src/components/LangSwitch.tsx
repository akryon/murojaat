"use client";

import { useTransition } from "react";
import { setLang } from "@/app/actions";

export function LangSwitch({ lang }: { lang: "uz" | "ru" }) {
  const [pending, start] = useTransition();
  return (
    <div className="flex rounded-full border border-line bg-card p-0.5 text-[13px] font-medium" aria-busy={pending}>
      {(["uz", "ru"] as const).map((l) => (
        <button
          key={l}
          type="button"
          onClick={() => start(() => setLang(l))}
          aria-pressed={lang === l}
          className={`rounded-full px-3 py-1 transition-colors ${
            lang === l ? "bg-ink text-white" : "text-ink-2 hover:text-ink"
          }`}
        >
          {l === "uz" ? "Oʻzb" : "Рус"}
        </button>
      ))}
    </div>
  );
}
