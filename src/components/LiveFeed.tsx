import { CheckCircle2, Landmark, MessageSquarePlus, ThumbsUp } from "lucide-react";
import type { FeedItem } from "@/lib/queries";
import { districtName, formatIssueTitle, type Lang } from "@/lib/domain";
import { t, fmtAgo } from "@/lib/i18n";

const KIND = {
  new: { icon: MessageSquarePlus, cls: "bg-surface-2 text-ink border border-line", badge: "text-ink-2", key: "feed_new" },
  resolved: { icon: CheckCircle2, cls: "bg-accent-soft text-accent", badge: "text-accent", key: "feed_resolved" },
  escalated: { icon: Landmark, cls: "bg-crimson-soft text-crimson", badge: "text-crimson", key: "feed_escalated" },
  support: { icon: ThumbsUp, cls: "bg-amber-soft text-amber", badge: "text-amber", key: "feed_support" },
} as const;

export function LiveFeed({ items, lang }: { items: FeedItem[]; lang: Lang }) {
  const tt = t(lang);
  return (
    <ul className="grid gap-x-6 sm:grid-cols-2">
      {items.map((e) => {
        const k = KIND[e.kind];
        const Icon = k.icon;
        return (
          <li key={e.id} className="flex items-center gap-3 border-b border-line/70 py-3 last:border-b-0 sm:[&:nth-last-child(-n+2)]:border-b-0">
            <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg ${k.cls}`}>
              <Icon className="h-4 w-4" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="truncate text-[14px] font-medium text-ink">{formatIssueTitle(e, lang)}</div>
              <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[12px]">
                <span className={`font-medium ${k.badge}`}>{tt(k.key)}</span>
                <span className="rounded border border-line bg-surface-2 px-1.5 py-0.5 text-[11.5px] text-muted">
                  {districtName(e.district, lang)}
                </span>
              </div>
            </div>
            <span className="shrink-0 font-mono text-[11.5px] text-muted tnum">{fmtAgo(e.created_at, lang)}</span>
          </li>
        );
      })}
    </ul>
  );
}
