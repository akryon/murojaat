import type { DistrictRow } from "@/lib/queries";
import { districtName, type Lang } from "@/lib/domain";
import { t, fmtDuration } from "@/lib/i18n";

export function rankDistricts(rows: DistrictRow[]) {
  return [...rows]
    .map((r) => ({ ...r, share: r.total ? r.resolved / r.total : 0 }))
    .sort((a, b) => b.share - a.share || a.overdue - b.overdue);
}

export function DistrictTable({ rows, lang, limit }: { rows: DistrictRow[]; lang: Lang; limit?: number }) {
  const tt = t(lang);
  const ranked = rankDistricts(rows);
  const truncated = Boolean(limit && ranked.length > limit);
  const topCount = limit ? Math.ceil(limit / 2) : ranked.length;
  const botCount = limit ? Math.floor(limit / 2) : 0;
  const topRows = truncated ? ranked.slice(0, topCount) : ranked;
  const botRows = truncated ? ranked.slice(-botCount) : [];
  const hiddenCount = truncated ? ranked.length - topRows.length - botRows.length : 0;

  const renderRow = (r: (typeof ranked)[number], rank: number) => {
    const pct = Math.round(r.share * 100);
    const weak = pct < 50;
    return (
      <tr key={r.district} className="border-b border-line/70 last:border-0 hover:bg-surface-2/60">
        <td className="py-3 pl-5 font-mono text-[12.5px] text-muted">#{rank}</td>
        <td className="py-3 font-medium text-ink">{districtName(r.district, lang)}</td>
        <td className="py-3">
          <div className="flex items-center gap-3">
            <div className="h-1.5 w-24 overflow-hidden rounded-full bg-surface-2">
              <div className={`h-full rounded-full ${weak ? "bg-crimson" : "bg-accent"}`} style={{ width: `${pct}%` }} />
            </div>
            <span className={`font-mono text-[13px] ${weak ? "font-medium text-crimson" : "text-ink"}`}>{pct}%</span>
          </div>
        </td>
        <td className="py-3 text-right font-mono text-[13px] text-ink-2">{r.open}</td>
        <td className={`py-3 text-right font-mono text-[13px] ${r.overdue ? "font-semibold text-crimson" : "text-muted"}`}>{r.overdue}</td>
        <td className="py-3 text-right font-mono text-[13px] text-ink-2">{r.avg_hours ? fmtDuration(r.avg_hours, lang) : "—"}</td>
        <td className="py-3 pr-5 text-right font-mono text-[13px] text-ink-2">{r.avg_rating ? r.avg_rating.toFixed(1) : "—"}</td>
      </tr>
    );
  };

  return (
    <div className="overflow-x-auto rounded-xl border border-line bg-surface">
      <table className="w-full min-w-[640px] text-left text-[13.5px]">
        <thead className="border-b border-line bg-surface-2/60 text-[12px] uppercase tracking-wider text-muted">
          <tr>
            <th className="w-12 py-3 pl-5 font-medium">#</th>
            <th className="py-3 font-medium">{tt("col_district")}</th>
            <th className="py-3 font-medium">{tt("col_resolved")}</th>
            <th className="py-3 text-right font-medium">{tt("col_open")}</th>
            <th className="py-3 text-right font-medium">{tt("col_overdue")}</th>
            <th className="py-3 text-right font-medium">{tt("col_time")}</th>
            <th className="py-3 pr-5 text-right font-medium">{tt("col_rating")}</th>
          </tr>
        </thead>
        <tbody className="tnum">
          {topRows.map((r, i) => renderRow(r, i + 1))}
          {hiddenCount > 0 && (
            <tr className="border-b border-line/70 bg-surface-2/50">
              <td colSpan={7} className="py-2.5 text-center font-mono text-[12px] text-muted">
                ••• {tt("districts_more", { n: hiddenCount })}
              </td>
            </tr>
          )}
          {botRows.map((r, i) => renderRow(r, ranked.length - botRows.length + i + 1))}
        </tbody>
      </table>
    </div>
  );
}
