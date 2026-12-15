"use client";

import { useState } from "react";
import { Check, Copy, Link2 } from "lucide-react";

export function CopyButtons({ code, labels }: { code: string; labels: { code: string; link: string; copied: string } }) {
  const [done, setDone] = useState<"code" | "link" | null>(null);

  async function copy(kind: "code" | "link") {
    const text = kind === "code" ? code : `${window.location.origin}/track/${code}`;
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const el = document.createElement("textarea");
      el.value = text;
      document.body.appendChild(el);
      el.select();
      document.execCommand("copy");
      el.remove();
    }
    setDone(kind);
    setTimeout(() => setDone(null), 2000);
  }

  const btn = "inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-[13.5px] font-medium transition-colors";
  return (
    <div className="mt-4 flex flex-wrap gap-2" aria-live="polite">
      <button type="button" onClick={() => copy("code")} className={`${btn} bg-accent text-white hover:bg-accent-hover`}>
        {done === "code" ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
        {done === "code" ? labels.copied : labels.code}
      </button>
      <button
        type="button"
        onClick={() => copy("link")}
        className={`${btn} border border-line bg-surface-2 text-ink hover:border-accent hover:text-accent`}
      >
        {done === "link" ? <Check className="h-4 w-4 text-accent" /> : <Link2 className="h-4 w-4" />}
        {done === "link" ? labels.copied : labels.link}
      </button>
    </div>
  );
}
