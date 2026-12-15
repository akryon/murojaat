import Link from "next/link";
import { ArrowRight, Search } from "lucide-react";
import { getLang } from "@/lib/lang";
import { t, fmtDuration } from "@/lib/i18n";
import { mapIssues, totals, districtStats, getIssue, sql_topIssue } from "@/lib/queries-public";
import { liveFeed } from "@/lib/queries";
import { findByCode } from "@/app/actions";
import { LiveFeed } from "@/components/LiveFeed";
import { AutoRefresh } from "@/components/AutoRefresh";
import { MapExplorer } from "@/components/MapExplorer";
import { mapLabels } from "@/lib/labels";
import { CATEGORIES, districtName, formatIssueTitle, pickLang, type Category } from "@/lib/domain";
import { DistrictTable } from "@/components/DistrictTable";

export const dynamic = "force-dynamic";

export default async function Home() {
  const lang = await getLang();
  const tt = t(lang);
  const [issues, tot, districts, topId, feed] = await Promise.all([
    mapIssues(),
    totals(),
    districtStats(),
    sql_topIssue(),
    liveFeed(8),
  ]);
  const top = topId ? await getIssue(topId) : null;
  const labels = mapLabels(lang);
  const mapData = issues.map((i) => ({
    ...i,
    title: formatIssueTitle(i, lang),
    due_at: i.due_at.toISOString(),
  }));
  const inWork = Math.max(0, tot.issues - tot.resolved);

  return (
    <div className="mx-auto max-w-6xl space-y-5 px-5 py-6 lg:py-8">
      {/* Top 2-column Bento Grid */}
      <section className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
        {/* Left Column: Hero Action Bento + 4 KPI tiles */}
        <div className="flex flex-col gap-4">
          <div className="flex flex-1 flex-col justify-between rounded-xl border border-line bg-surface p-6">
            <div>
              <div className="inline-flex items-center gap-2 rounded-md border border-line bg-surface-2 px-2.5 py-1 text-[12px] font-medium text-muted">
                <span className="h-1.5 w-1.5 rounded-full bg-accent" />
                {tt("region_badge")}
              </div>
              <h1 className="mt-4 text-[28px] font-semibold leading-[1.15] tracking-[-0.025em] text-ink sm:text-[34px]">
                {tt("hero_title")}
              </h1>
              <p className="mt-3 max-w-[54ch] text-[15px] leading-relaxed text-ink-2">{tt("hero_lead")}</p>
              <div className="mt-6 flex flex-wrap gap-2.5">
                <Link
                  href="/new"
                  className="inline-flex items-center gap-2 rounded-xl bg-accent px-5 py-3 text-[14.5px] font-semibold text-white transition-colors hover:bg-accent-hover"
                >
                  {tt("hero_cta")}
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/map"
                  className="inline-flex items-center rounded-xl border border-line bg-surface-2 px-4 py-3 text-[14.5px] font-medium text-ink transition-colors hover:border-ink-2"
                >
                  {tt("hero_cta2")}
                </Link>
              </div>
            </div>

            {/* Inline tracking code lookup inside Hero Bento */}
            <form action={findByCode} className="mt-6 border-t border-line pt-4">
              <label htmlFor="hero-code" className="block text-[12.5px] font-medium text-muted">
                {tt("hero_track_label")}
              </label>
              <div className="mt-2 flex gap-2">
                <div className="relative min-w-0 flex-1">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                  <input
                    id="hero-code"
                    name="code"
                    required
                    placeholder={tt("hero_track_ph")}
                    autoCapitalize="characters"
                    className="w-full rounded-lg border border-line bg-surface-2 py-2 pl-9 pr-3 font-mono text-[14px] tracking-wider uppercase text-ink placeholder:text-muted/70 focus:border-accent focus:bg-surface focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  className="shrink-0 rounded-lg border border-line bg-surface-2 px-4 py-2 text-[13.5px] font-semibold text-ink transition-colors hover:border-accent hover:text-accent"
                >
                  {tt("hero_track_btn")}
                </button>
              </div>
            </form>
          </div>

          {/* 4 crisp tabular SSR KPI tiles */}
          <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              [tot.reports, tt("stat_reports"), "text-ink"],
              [inWork, tt("stat_in_work"), "text-amber"],
              [tot.overdue, tt("stat_overdue"), "text-crimson"],
              [tot.resolved, tt("stat_resolved"), "text-accent"],
            ].map(([n, label, cls]) => (
              <div key={String(label)} className="rounded-xl border border-line bg-surface px-4 py-3.5">
                <dd className={`font-mono text-[24px] font-semibold leading-none tnum ${cls}`}>{Number(n).toLocaleString("ru-RU")}</dd>
                <dt className="mt-1.5 text-[12px] font-medium text-muted">{label}</dt>
              </div>
            ))}
          </dl>
        </div>

        {/* Right Column: Tall Interactive Map Bento Card */}
        <div className="min-h-[440px]">
          <MapExplorer
            compact
            issues={mapData}
            caption={tt("hero_map_caption")}
            L={{
              ...labels,
              all: tt("filter_all"),
              open: tt("legend_open"),
              overdue: tt("legend_overdue"),
              resolved: tt("legend_resolved"),
            }}
          />
        </div>
      </section>

      {/* Live Activity Bento Card */}
      <section className="rounded-xl border border-line bg-surface p-5 sm:p-6">
        <div className="flex items-center justify-between gap-3 border-b border-line pb-3.5">
          <h2 className="flex items-center gap-2.5 text-[17px] font-semibold tracking-[-0.015em] text-ink">
            <span className="relative flex h-2.5 w-2.5">
              <span className="pin-pulse relative h-2.5 w-2.5 rounded-full bg-accent text-accent" />
            </span>
            {tt("feed_title")}
          </h2>
          <Link href="/map" className="text-[13px] font-medium text-accent hover:underline">
            {tt("hero_cta2")}
          </Link>
        </div>
        <AutoRefresh every={60000} />
        <div className="mt-2">
          <LiveFeed items={feed} lang={lang} />
        </div>
      </section>

      {/* Compact 4-step process bento strip */}
      <section>
        <h2 className="mb-3 text-[18px] font-semibold tracking-[-0.015em] text-ink">{tt("how_title")}</h2>
        <ol className="grid gap-3 md:grid-cols-4">
          {(["1", "2", "3", "4"] as const).map((n, idx) => (
            <li key={n} className="rounded-xl border border-line bg-surface p-4">
              <span
                className={`inline-flex h-7 w-7 items-center justify-center rounded-lg font-mono text-[12px] font-semibold ${
                  idx === 3 ? "bg-accent text-white" : "bg-accent-soft text-accent"
                }`}
              >
                0{n}
              </span>
              <h3 className="mt-3 text-[15px] font-semibold text-ink">{tt(`how_${n}_t` as never)}</h3>
              <p className="mt-1.5 text-[13.5px] leading-relaxed text-ink-2">{tt(`how_${n}_d` as never)}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* Concrete duplicate-merging showcase — clean bento surface */}
      {top && (
        <section className="grid items-center gap-6 rounded-xl border border-line bg-surface p-5 sm:p-6 lg:grid-cols-2">
          <div>
            <h2 className="text-[20px] font-semibold tracking-[-0.02em] text-ink">{tt("why_title")}</h2>
            <p className="mt-2.5 max-w-[52ch] text-[14.5px] leading-relaxed text-ink-2">{tt("why_text")}</p>
            <div className="mt-5 inline-flex items-baseline gap-2 rounded-lg border border-line bg-surface-2 px-3.5 py-2">
              <span className="font-mono text-[20px] font-semibold text-accent tnum">{tot.merged}</span>
              <span className="text-[13px] text-ink-2">{tt("why_merged")}</span>
            </div>
          </div>

          <div className="space-y-2.5">
            <div className="space-y-2">
              {top.reports
                .filter((r, i, a) => a.findIndex((x) => x.text === r.text) === i)
                .slice(0, 3)
                .map((r, i) => (
                  <blockquote
                    key={r.id}
                    className="rounded-lg border border-line bg-surface-2 px-3.5 py-2.5 text-[13.5px] leading-snug text-ink-2"
                    style={{ marginLeft: `${i * 12}px` }}
                  >
                    «{r.text}»
                  </blockquote>
                ))}
            </div>
            <div className="mx-auto h-5 w-px bg-line" />
            <div className="rounded-xl border border-accent/30 bg-accent-soft/60 p-4">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <div className="text-[12px] font-medium text-accent">
                    {pickLang(CATEGORIES[top.issue.category as Category].agency, lang)}
                  </div>
                  <div className="mt-1 text-[15.5px] font-semibold text-ink">
                    {formatIssueTitle(top.issue, lang)}
                  </div>
                  <div className="mt-1 text-[12.5px] text-muted">{districtName(top.issue.district, lang)}</div>
                </div>
                <div className="shrink-0 text-right">
                  <div className="font-mono text-[26px] font-semibold leading-none text-accent tnum">
                    {top.issue.report_count + top.issue.supporters}
                  </div>
                  <div className="mt-1 text-[11.5px] text-ink-2">{tt("people_confirm")}</div>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* District Leaderboard */}
      <section>
        <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-[20px] font-semibold tracking-[-0.02em] text-ink">{tt("districts_title")}</h2>
            <p className="mt-1 text-[14px] text-ink-2">{tt("districts_lead")}</p>
          </div>
          <Link href="/map" className="text-[13.5px] font-medium text-accent hover:underline">
            {tt("hero_cta2")}
          </Link>
        </div>
        <DistrictTable rows={districts} lang={lang} limit={6} />
      </section>

      {/* Agency Portal Bento Card */}
      <section className="flex flex-col justify-between gap-4 rounded-xl border border-line bg-surface p-5 sm:flex-row sm:items-center sm:p-6">
        <div>
          <h2 className="text-[18px] font-semibold tracking-[-0.015em] text-ink">{tt("agency_title")}</h2>
          <p className="mt-1.5 max-w-[56ch] text-[14px] leading-relaxed text-ink-2">{tt("agency_text")}</p>
        </div>
        <div className="flex shrink-0 flex-col items-start gap-2 sm:items-end">
          {tot.avg_hours ? (
            <span className="font-mono text-[12px] text-muted tnum">
              {tt("col_time")}: {fmtDuration(tot.avg_hours, lang)}
            </span>
          ) : null}
          <Link
            href="/admin"
            className="inline-flex items-center gap-2 rounded-xl border border-accent bg-accent-soft px-4 py-2.5 text-[14px] font-semibold text-accent transition-colors hover:bg-accent hover:text-white"
          >
            {tt("agency_cta")}
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>
    </div>
  );
}
