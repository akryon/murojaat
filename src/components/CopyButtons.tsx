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
      // Older browsers: fall back to a temporary text field.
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

  const btn =
    "flex items-center gap-2 rounded-xl px-4 py-2.5 text-[14px] font-semibold transition-colors";
  return (
    <div className="mt-5 flex flex-wrap gap-2" aria-live="polite">
      <button type="button" onClick={() => copy("code")} className={`${btn} bg-white text-ink hover:bg-cobalt-soft`}>
        {done === "code" ? <Check className="h-4 w-4 text-tile" /> : <Copy className="h-4 w-4" />}
        {done === "code" ? labels.copied : labels.code}
      </button>
      <button type="button" onClick={() => copy("link")} className={`${btn} border border-white/25 text-white hover:bg-white/10`}>
        {done === "link" ? <Check className="h-4 w-4 text-[#7fe0e7]" /> : <Link2 className="h-4 w-4" />}
        {done === "link" ? labels.copied : labels.link}
      </button>
    </div>
  );
}
