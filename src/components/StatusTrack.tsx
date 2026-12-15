import { Check } from "lucide-react";
import { STATUSES, STATUS_FLOW, pickLang, type Lang, type Status } from "@/lib/domain";
import type { Event } from "@/lib/queries";
import { fmtDate } from "@/lib/i18n";

export function StatusTrack({ status, events, lang, overdue }: { status: Status; events: Event[]; lang: Lang; overdue: boolean }) {
  const rejected = status === "rejected";
  const flow: Status[] = rejected ? ["new", "assigned", "in_progress", "rejected"] : STATUS_FLOW;
  const idx = flow.indexOf(status);
  const when = (s: Status) => [...events].reverse().find((e) => e.status === s)?.created_at;
  return (
    <ol className="grid grid-cols-2 gap-3 sm:grid-cols-4" aria-label="status">
      {flow.map((s, i) => {
        const done = i <= idx;
        const current = i === idx;
        const at = done ? when(s) : undefined;
        const barColor =
          s === "resolved" && done
            ? "bg-accent"
            : s === "rejected" && done
              ? "bg-muted"
              : current && overdue
                ? "bg-crimson"
                : done
                  ? "bg-accent"
                  : "bg-line";
        return (
          <li key={s} className="min-w-0" aria-current={current ? "step" : undefined}>
            <div className="h-1.5 overflow-hidden rounded-full bg-surface-2">
              <div className={`h-full rounded-full ${barColor}`} style={{ width: done ? "100%" : "0%" }} />
            </div>
            <div className="mt-2.5 flex items-center gap-1.5">
              {done && !current && <Check className="h-3.5 w-3.5 shrink-0 text-accent" strokeWidth={2.75} />}
              <span className={`truncate text-[13px] sm:text-[13.5px] ${current ? "font-semibold text-ink" : done ? "text-ink-2" : "text-muted"}`}>
                {pickLang(STATUSES[s], lang)}
              </span>
            </div>
            {at && <div className="mt-0.5 font-mono text-[11.5px] text-muted tnum">{fmtDate(at, lang)}</div>}
          </li>
        );
      })}
    </ol>
  );
}
