import { Bot, User, Building2, Cog, Landmark, Wrench } from "lucide-react";
import type { Event } from "@/lib/queries";
import { STATUSES, pickLang, type Lang } from "@/lib/domain";
import { fmtDate } from "@/lib/i18n";
import { noteText } from "@/lib/notes";

const ACTOR = {
  ai: { icon: Bot, cls: "bg-accent-soft text-accent" },
  operator: { icon: Building2, cls: "bg-surface-2 text-ink-2 border border-line" },
  citizen: { icon: User, cls: "bg-amber-soft text-amber" },
  system: { icon: Cog, cls: "bg-surface-2 text-muted border border-line" },
  dispatcher: { icon: Landmark, cls: "bg-ink text-surface" },
  agency: { icon: Wrench, cls: "bg-amber-soft text-amber" },
} as const;

export function Timeline({ events, lang }: { events: Event[]; lang: Lang }) {
  return (
    <ol className="relative space-y-5 before:absolute before:bottom-2 before:left-[15px] before:top-2 before:w-px before:bg-line">
      {[...events].reverse().map((e) => {
        const a = ACTOR[(e.actor as keyof typeof ACTOR) ?? "system"] ?? ACTOR.system;
        const Icon = a.icon;
        return (
          <li key={e.id} className="relative flex gap-3">
            <span className={`relative z-10 grid h-8 w-8 shrink-0 place-items-center rounded-lg ring-4 ring-surface ${a.cls}`}>
              <Icon className="h-4 w-4" />
            </span>
            <div className="min-w-0 pt-0.5">
              <div className="flex flex-wrap items-center gap-x-2 text-[12.5px] text-muted">
                <span className="font-mono tnum">{fmtDate(e.created_at, lang)}</span>
                {e.status && <span className="font-medium text-ink">{pickLang(STATUSES[e.status], lang)}</span>}
              </div>
              {e.note && <p className="mt-1 text-[14px] leading-snug text-ink-2">{noteText(e.note, lang)}</p>}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
