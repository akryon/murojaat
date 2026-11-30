"use client";

import { useEffect, useState } from "react";
import { Check, Loader2 } from "lucide-react";
import { LogoMark } from "@/components/Logo";

// Shown while the server analyses a report. The steps mirror what really
// happens (classification, routing, duplicate search, deadline); the last
// one keeps spinning until the server answers.
export function AiOverlay({ title, steps }: { title: string; steps: string[] }) {
  const [done, setDone] = useState(0);
  useEffect(() => {
    const timers = steps.slice(0, -1).map((_, i) => setTimeout(() => setDone(i + 1), 700 * (i + 1)));
    return () => timers.forEach(clearTimeout);
  }, [steps]);
  return (
    <div className="anim-overlay fixed inset-0 z-[2000] grid place-items-center bg-ink/70 px-5 backdrop-blur-sm" role="status" aria-live="polite">
      <div className="anim-card w-full max-w-md overflow-hidden rounded-[24px] bg-ink p-7 text-white shadow-2xl">
        <div className="flex items-center gap-3">
          <span className="relative">
            <LogoMark className="h-10 w-10" />
            <span className="absolute -right-1 -top-1 h-3 w-3 rounded-full bg-[#7fe0e7] pin-pulse text-[#7fe0e7]" />
          </span>
          <div className="font-display text-[18px] font-semibold">{title}</div>
        </div>
        <div className="scan-bar relative mt-5 h-1 overflow-hidden rounded-full bg-white/10" />
        <ol className="mt-6 space-y-3.5">
          {steps.map((s, i) => {
            const state = i < done ? "done" : i === done ? "active" : "wait";
            return (
              <li key={s} className={`flex items-center gap-3 text-[15px] transition-opacity duration-300 ${state === "wait" ? "opacity-35" : "opacity-100"}`}>
                <span
                  className={`grid h-7 w-7 shrink-0 place-items-center rounded-full transition-colors duration-300 ${
                    state === "done" ? "bg-tile text-white" : state === "active" ? "bg-cobalt text-white" : "bg-white/10"
                  }`}
                >
                  {state === "done" ? <Check className="h-4 w-4" strokeWidth={3} /> : state === "active" ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                </span>
                <span>{s}</span>
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}
