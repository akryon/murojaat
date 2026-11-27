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
  const shown = limit ? [...ranked.slice(0, Math.ceil(limit / 2)), ...ranked.slice(-Math.floor(limit / 2))] : ranked;
  return (
    <div className="overflow-x-auto rounded-2xl border border-line bg-card">
      <table className="w-full min-w-[640px] text-left text-[14px]">
        <thead className="border-b border-line text-[13px] text-muted">
          <tr>
            <th className="w-10 py-3 pl-5 font-normal">#</th>
            <th className="py-3 font-normal">{tt("col_district")}</th>
            <th className="py-3 font-normal">{tt("col_resolved")}</th>
            <th className="py-3 text-right font-normal">{tt("col_open")}</th>
            <th className="py-3 text-right font-normal">{tt("col_overdue")}</th>
            <th className="py-3 text-right font-normal">{tt("col_time")}</th>
            <th className="py-3 pr-5 text-right font-normal">{tt("col_rating")}</th>
          </tr>
        </thead>
        <tbody className="tnum">
          {shown.map((r) => {
            const rank = ranked.indexOf(r) + 1;
            const pct = Math.round(r.share * 100);
            const weak = pct < 50;
            return (
              <tr key={r.district} className="border-b border-line/70 last:border-0">
                <td className="py-3 pl-5 text-muted">{rank}</td>
                <td className="py-3 font-medium text-ink">{districtName(r.district, lang)}</td>
                <td className="py-3">
                  <div className="flex items-center gap-3">
                    <div className="h-1.5 w-28 overflow-hidden rounded-full bg-[#edf0f4]">
                      <div className={`h-full rounded-full ${weak ? "bg-pom" : "bg-tile"}`} style={{ width: `${pct}%` }} />
                    </div>
                    <span className={weak ? "text-pom" : "text-ink"}>{pct}%</span>
                  </div>
                </td>
                <td className="py-3 text-right text-ink-2">{r.open}</td>
                <td className={`py-3 text-right ${r.overdue ? "font-medium text-pom" : "text-muted"}`}>{r.overdue}</td>
                <td className="py-3 text-right text-ink-2">{r.avg_hours ? fmtDuration(r.avg_hours, lang) : "—"}</td>
                <td className="py-3 pr-5 text-right text-ink-2">{r.avg_rating ? r.avg_rating.toFixed(1) : "—"}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
