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
};

export function MapExplorer({ issues, L, linkPrefix, tall }: { issues: MapIssue[]; L: Labels; linkPrefix?: string; tall?: boolean }) {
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
    `shrink-0 rounded-full border px-3.5 py-1.5 text-[13px] transition-colors ${
      active ? "border-ink bg-ink text-white" : "border-line bg-card text-ink-2 hover:border-ink-2"
    }`;

  return (
    <div>
      <div className="flex flex-wrap gap-2">
        {([["", L.all, ""], ["open", L.open, "bg-saffron"], ["overdue", L.overdue, "bg-pom"], ["resolved", L.resolved, "bg-tile"]] as const).map(
          ([v, label, dot]) => (
            <button key={v} type="button" onClick={() => setTn(v as Tone | "")} className={`${chip(tn === v)} flex items-center gap-1.5`} aria-pressed={tn === v}>
              {dot && <span className={`h-2 w-2 rounded-full ${dot}`} />}
              {label}
            </button>
          ),
        )}
      </div>
      <div className="mt-2 flex gap-2 overflow-x-auto pb-1">
        <button type="button" onClick={() => setCat("")} className={chip(cat === "")} aria-pressed={cat === ""}>
          {L.all}
        </button>
        {Object.entries(L.category)
          .filter(([k]) => counts[k])
          .sort((a, b) => (counts[b[0]] ?? 0) - (counts[a[0]] ?? 0))
          .map(([k, v]) => (
            <button key={k} type="button" onClick={() => setCat(k)} className={chip(cat === k)} aria-pressed={cat === k}>
              {v} <span className="opacity-60 tnum">{counts[k]}</span>
            </button>
          ))}
      </div>
      <div className={`mt-4 ${tall ? "h-[72vh]" : "h-[62vh]"} min-h-[420px] overflow-hidden rounded-[22px] border border-line bg-card`}>
        <CityMap issues={shown} zoom={9} popupLabels={{ ...L, open: L.open_issue }} linkPrefix={linkPrefix} className="map-pop h-full w-full" />
      </div>
    </div>
  );
}
