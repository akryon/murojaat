import { Bot, User, Building2, Cog, Landmark, Wrench } from "lucide-react";
import type { Event } from "@/lib/queries";
import { STATUSES, type Lang } from "@/lib/domain";
import { fmtDate } from "@/lib/i18n";
import { noteText } from "@/lib/notes";

const ACTOR = {
  ai: { icon: Bot, cls: "bg-cobalt-soft text-cobalt" },
  operator: { icon: Building2, cls: "bg-[#eef1f5] text-ink-2" },
  hokimiyat: { icon: Landmark, cls: "bg-ink text-white" },
  agency: { icon: Wrench, cls: "bg-saffron-soft text-[#8a5c00]" },
  citizen: { icon: User, cls: "bg-tile-soft text-tile" },
  system: { icon: Cog, cls: "bg-[#eef1f5] text-muted" },
} as const;

export function Timeline({ events, lang }: { events: Event[]; lang: Lang }) {
  return (
    <ol className="relative space-y-5 before:absolute before:bottom-2 before:left-[15px] before:top-2 before:w-px before:bg-line">
      {[...events].reverse().map((e) => {
        const a = ACTOR[(e.actor as keyof typeof ACTOR) ?? "system"] ?? ACTOR.system;
        const Icon = a.icon;
        return (
          <li key={e.id} className="relative flex gap-3">
            <span className={`relative z-10 grid h-8 w-8 shrink-0 place-items-center rounded-full ring-4 ring-card ${a.cls}`}>
              <Icon className="h-4 w-4" />
            </span>
            <div className="min-w-0 pt-1">
              <div className="text-[13px] text-muted tnum">
                {fmtDate(e.created_at, lang)}
                {e.status && <span className="ml-2 font-medium text-ink">{STATUSES[e.status][lang]}</span>}
              </div>
              {e.note && <p className="mt-0.5 text-[14px] leading-snug text-ink-2">{noteText(e.note, lang)}</p>}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
