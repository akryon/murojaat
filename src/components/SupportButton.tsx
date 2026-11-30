"use client";

import { useEffect, useState, useTransition } from "react";
import { ThumbsUp, Check } from "lucide-react";
import { supportAction } from "@/app/actions";

export function SupportButton({ id, count, labels }: { id: number; count: number; labels: { cta: string; done: string } }) {
  const [n, setN] = useState(count);
  const [done, setDone] = useState(false);
  const [pending, start] = useTransition();

  useEffect(() => {
    try {
      if (localStorage.getItem(`sup-${id}`)) setDone(true);
    } catch {}
  }, [id]);

  return (
    <button
      type="button"
      disabled={done || pending}
      onClick={() =>
        start(async () => {
          try {
            const r = await supportAction(id);
            setDone(true);
            if (r.ok && r.weight) setN(r.weight);
            try {
              localStorage.setItem(`sup-${id}`, "1");
            } catch {}
          } catch {
            /* network error: leave the button active so the user can retry */
          }
        })
      }
      className={`mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-[13px] font-semibold transition-colors ${
        done ? "bg-tile-soft text-[#0b6b73]" : "bg-cobalt text-white hover:bg-cobalt-deep"
      }`}
    >
      {done ? <Check className="h-3.5 w-3.5" /> : <ThumbsUp className="h-3.5 w-3.5" />}
      {done ? labels.done : labels.cta}
      <span className="tnum opacity-80">· {n}</span>
    </button>
  );
}
