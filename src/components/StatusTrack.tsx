import { Check } from "lucide-react";
import { STATUSES, STATUS_FLOW, type Lang, type Status } from "@/lib/domain";
import type { Event } from "@/lib/queries";
import { fmtDate } from "@/lib/i18n";

// Parcel-style tracker: the one place the citizen looks to know "where is my complaint".
export function StatusTrack({ status, events, lang, overdue }: { status: Status; events: Event[]; lang: Lang; overdue: boolean }) {
  const rejected = status === "rejected";
  const flow: Status[] = rejected ? ["new", "assigned", "in_progress", "rejected"] : STATUS_FLOW;
  const idx = flow.indexOf(status);
  const when = (s: Status) => [...events].reverse().find((e) => e.status === s)?.created_at;
  return (
    <ol className="grid grid-cols-4 gap-2" aria-label="status">
      {flow.map((s, i) => {
        const done = i <= idx;
        const current = i === idx;
        const at = done ? when(s) : undefined;
        const color =
          s === "resolved" && done ? "bg-tile" :
          s === "rejected" && done ? "bg-[#8a97aa]" :
          current && overdue ? "bg-pom" :
          done ? "bg-cobalt" : "bg-[#dfe4eb]";
        return (
          <li key={s} className="min-w-0" aria-current={current ? "step" : undefined}>
            <div className="h-1.5 overflow-hidden rounded-full bg-[#dfe4eb]">
              {done && <div className={`anim-grow-x h-full rounded-full ${color}`} style={{ animationDelay: `${i * 0.35}s` }} />}
            </div>
            <div className="mt-3 flex items-center gap-1.5">
              {done && !current && <Check className="h-3.5 w-3.5 shrink-0 text-cobalt" strokeWidth={3} />}
              <span className={`truncate text-[13px] sm:text-[14px] ${current ? "font-semibold text-ink" : done ? "text-ink-2" : "text-muted"}`}>
                {STATUSES[s][lang]}
              </span>
            </div>
            {at && <div className="mt-0.5 text-[12px] text-muted tnum">{fmtDate(at, lang)}</div>}
          </li>
        );
      })}
    </ol>
  );
}
