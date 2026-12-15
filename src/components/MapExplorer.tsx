"use client";

import { useMemo, useState } from "react";
import { CityMap, type MapIssue } from "@/components/map";
import { tone, type Tone } from "@/lib/status";

type Labels = {
  reports: string;
  status: Record<string, string>;
  district: Record<string, string>;
  category: Record<string, string>;
  all: string;
  open: string;
  overdue: string;
  resolved: string;
  open_issue?: string;
  me_too?: string;
  me_too_done?: string;
};

export function MapExplorer({
  issues,
  L,
  linkPrefix,
  tall,
  compact,
  caption,
}: {
  issues: MapIssue[];
  L: Labels;
  linkPrefix?: string;
  tall?: boolean;
  compact?: boolean;
  caption?: string;
}) {
  const [cat, setCat] = useState<string>("");
  const [tn, setTn] = useState<Tone | "">("");

  const shown = useMemo(
    () => issues.filter((i) => (!cat || i.category === cat) && (!tn || tone(i.status, i.due_at) === tn)),
    [issues, cat, tn],
  );

  const counts = useMemo(() => {
    const c: Record<string, number> = {};
    for (const i of issues) c[i.category] = (c[i.category] ?? 0) + 1;
    return c;
  }, [issues]);

  const chip = (active: boolean) =>
    `shrink-0 rounded-lg border px-2.5 py-1 text-[12.5px] font-medium transition-colors ${
      active
        ? "border-ink bg-ink text-surface"
        : "border-line bg-surface text-ink-2 hover:border-ink-2 hover:text-ink"
    }`;

  const statusChips = (
    <div className="flex flex-wrap items-center gap-1.5">
      {([
        ["", L.all, ""],
        ["open", L.open, "bg-amber"],
        ["overdue", L.overdue, "bg-crimson"],
        ["resolved", L.resolved, "bg-accent"],
      ] as const).map(([v, label, dot]) => (
        <button
          key={v}
          type="button"
          onClick={() => setTn(v as Tone | "")}
          className={`${chip(tn === v)} inline-flex items-center gap-1.5`}
          aria-pressed={tn === v}
        >
          {dot && <span className={`h-2 w-2 rounded-full ${dot}`} />}
          {label}
        </button>
      ))}
    </div>
  );

  if (compact) {
    return (
      <div className="flex h-full flex-col overflow-hidden rounded-xl border border-line bg-surface">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-surface-2/60 px-3.5 py-2.5">
          {statusChips}
          <span className="font-mono text-[12px] text-muted tnum">
            {shown.length}/{issues.length}
          </span>
        </div>
        <div className="relative min-h-[380px] flex-1 sm:min-h-[440px]">
          <CityMap issues={shown} zoom={9} popupLabels={{ ...L, open: L.open_issue }} linkPrefix={linkPrefix} className="h-full w-full" />
        </div>
        {caption && (
          <div className="flex items-center justify-between border-t border-line bg-surface-2/60 px-3.5 py-2 text-[12px] text-muted">
            <span className="truncate font-medium text-ink-2">{caption}</span>
            <span className="shrink-0 font-mono text-[11px] tnum">OSM</span>
          </div>
        )}
      </div>
    );
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        {statusChips}
        <span className="font-mono text-[12.5px] text-muted tnum">
          {shown.length} / {issues.length}
        </span>
      </div>
      <div className="mt-2 flex gap-1.5 overflow-x-auto pb-1">
        <button type="button" onClick={() => setCat("")} className={chip(cat === "")} aria-pressed={cat === ""}>
          {L.all}
        </button>
        {Object.entries(L.category)
          .filter(([k]) => counts[k])
          .sort((a, b) => (counts[b[0]] ?? 0) - (counts[a[0]] ?? 0))
          .map(([k, v]) => (
            <button key={k} type="button" onClick={() => setCat(k)} className={chip(cat === k)} aria-pressed={cat === k}>
              {v} <span className="ml-0.5 font-mono text-[11.5px] opacity-65 tnum">{counts[k]}</span>
            </button>
          ))}
      </div>
      <div className={`mt-3 ${tall ? "h-[72vh]" : "h-[62vh]"} min-h-[420px] overflow-hidden rounded-xl border border-line bg-surface`}>
        <CityMap issues={shown} zoom={9} popupLabels={{ ...L, open: L.open_issue }} linkPrefix={linkPrefix} className="h-full w-full" />
      </div>
    </div>
  );
}
