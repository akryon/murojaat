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
            /* network error: keep active so the user can retry */
          }
        })
      }
      className={`mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-[13px] font-semibold transition-colors ${
        done
          ? "border border-accent/30 bg-accent-soft text-accent"
          : "bg-accent text-white hover:bg-accent-hover disabled:opacity-70"
      }`}
    >
      {done ? <Check className="h-3.5 w-3.5" /> : <ThumbsUp className="h-3.5 w-3.5" />}
      {done ? labels.done : labels.cta}
      <span className="font-mono text-[12px] tnum opacity-85">· {n}</span>
    </button>
  );
}
