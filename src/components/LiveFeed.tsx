import { CheckCircle2, Landmark, MessageSquarePlus, ThumbsUp } from "lucide-react";
import type { FeedItem } from "@/lib/queries";
import { districtName, type Lang } from "@/lib/domain";
import { t, fmtAgo } from "@/lib/i18n";

const KIND = {
  new: { icon: MessageSquarePlus, cls: "bg-cobalt-soft text-cobalt", key: "feed_new" },
  resolved: { icon: CheckCircle2, cls: "bg-tile-soft text-tile", key: "feed_resolved" },
  escalated: { icon: Landmark, cls: "bg-pom-soft text-pom", key: "feed_escalated" },
  support: { icon: ThumbsUp, cls: "bg-saffron-soft text-[#8a5c00]", key: "feed_support" },
} as const;

export function LiveFeed({ items, lang }: { items: FeedItem[]; lang: Lang }) {
  const tt = t(lang);
  return (
    <ul className="grid gap-x-8 sm:grid-cols-2">
      {items.map((e, idx) => {
        const k = KIND[e.kind];
        const Icon = k.icon;
        return (
          <li key={e.id} className="anim-fade-up flex items-center gap-3 border-b border-line/70 py-3.5" style={{ animationDelay: `${0.06 * idx}s` }}>
            <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-full ${k.cls}`}>
              <Icon className="h-4 w-4" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="truncate text-[14.5px] font-medium text-ink">{lang === "uz" ? e.title_uz : e.title_ru}</div>
              <div className="truncate text-[13px] text-muted">
                {tt(k.key)} · {districtName(e.district, lang)}
              </div>
            </div>
            <span className="shrink-0 text-[12.5px] text-muted tnum">{fmtAgo(e.created_at, lang)}</span>
          </li>
        );
      })}
    </ul>
  );
}
