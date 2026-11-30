import Link from "next/link";
import { CityMap } from "@/components/map";
import { getLang } from "@/lib/lang";
import { t, fmtDuration } from "@/lib/i18n";
import { mapIssues, totals, districtStats, getIssue, sql_topIssue } from "@/lib/queries-public";
import { liveFeed } from "@/lib/queries";
import { LiveFeed } from "@/components/LiveFeed";
import { CountUp } from "@/components/CountUp";
import { AutoRefresh } from "@/components/AutoRefresh";
import { mapLabels } from "@/lib/labels";
import { CATEGORIES, districtName, type Category } from "@/lib/domain";
import { DistrictTable } from "@/components/DistrictTable";

export const dynamic = "force-dynamic";

export default async function Home() {
  const lang = await getLang();
  const tt = t(lang);
  const [issues, tot, districts, topId, feed] = await Promise.all([mapIssues(), totals(), districtStats(), sql_topIssue(), liveFeed(8)]);
  const top = topId ? await getIssue(topId) : null;
  const labels = mapLabels(lang);
  const mapData = issues.map((i) => ({
    ...i,
    title: lang === "uz" ? i.title_uz : i.title_ru,
    due_at: i.due_at.toISOString(),
    created_at: undefined,
  }));

  return (
    <>
      {/* Hero: the city itself is the first thing you see */}
      <section className="mx-auto grid max-w-6xl gap-10 px-5 pb-16 pt-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:pt-16">
        <div className="flex flex-col justify-center">
          <h1 className="anim-fade-up font-display text-[34px] font-semibold leading-[1.12] tracking-[-0.025em] text-ink sm:text-[44px]">
            {tt("hero_title")}
          </h1>
          <p className="anim-fade-up mt-6 max-w-[56ch] text-[17px] leading-relaxed text-ink-2" style={{ animationDelay: "0.12s" }}>{tt("hero_lead")}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href="/new"
              className="rounded-xl bg-cobalt px-6 py-3.5 text-[15px] font-semibold text-white shadow-[0_6px_20px_-6px_rgb(30_79_216/0.6)] transition-colors hover:bg-cobalt-deep"
            >
              {tt("hero_cta")}
            </Link>
            <Link
              href="/map"
              className="rounded-xl border border-line bg-card px-6 py-3.5 text-[15px] font-medium text-ink transition-colors hover:border-ink-2"
            >
              {tt("hero_cta2")}
            </Link>
          </div>
          <dl className="mt-10 grid max-w-md grid-cols-2 gap-x-8 gap-y-5 border-t border-line pt-6">
            {[
              [tot.reports, tt("stat_reports"), "text-ink"],
              [tot.issues, tt("stat_issues"), "text-ink"],
              [tot.resolved, tt("stat_resolved"), "text-tile"],
              [tot.overdue, tt("stat_overdue"), "text-pom"],
            ].map(([n, l, c]) => (
              <div key={String(l)}>
                <dd className={`font-display text-[26px] font-semibold tnum ${c}`}><CountUp value={Number(n)} /></dd>
                <dt className="text-[14px] text-muted">{l}</dt>
              </div>
            ))}
          </dl>
        </div>

        <figure className="relative overflow-hidden rounded-[28px] border border-line bg-card shadow-[0_24px_60px_-30px_rgb(20_40_71/0.45)]">
          <div className="h-[420px] sm:h-[520px] lg:h-full lg:min-h-[520px]">
            <CityMap issues={mapData} zoom={9} popupLabels={labels} className="map-pop h-full w-full" />
          </div>
          <figcaption className="pointer-events-none absolute inset-x-3 bottom-3 z-[500] flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-white/92 px-4 py-3 text-[13px] shadow-sm backdrop-blur">
            <span className="font-medium text-ink">{tt("hero_map_caption")}</span>
            <span className="flex gap-3 text-ink-2">
              <Legend color="bg-saffron" label={tt("legend_open")} />
              <Legend color="bg-pom" label={tt("legend_overdue")} />
              <Legend color="bg-tile" label={tt("legend_resolved")} />
            </span>
          </figcaption>
        </figure>
      </section>

      <section className="mx-auto max-w-6xl px-5 pb-14">
        <h2 className="flex items-center gap-2.5 font-display text-[22px] font-semibold tracking-[-0.02em]">
          <span className="relative flex h-2.5 w-2.5">
            <span className="pin-pulse relative h-2.5 w-2.5 rounded-full bg-tile text-tile" />
          </span>
          {tt("feed_title")}
        </h2>
        <AutoRefresh every={20000} />
        <div className="mt-3">
          <LiveFeed items={feed} lang={lang} />
        </div>
      </section>

      {/* The journey of one report: a genuine sequence, so numbered */}
      <section className="border-y border-line bg-card">
        <div className="mx-auto max-w-6xl px-5 py-16">
          <h2 className="font-display text-[26px] font-semibold tracking-[-0.02em]">{tt("how_title")}</h2>
          <ol className="mt-10 grid gap-8 md:grid-cols-4 md:gap-6">
            {(["1", "2", "3", "4"] as const).map((n, idx) => (
              <li key={n} className="relative">
                <div className="flex items-center gap-3">
                  <span
                    className={`grid h-9 w-9 place-items-center rounded-full font-display text-[15px] font-semibold ${
                      idx === 3 ? "bg-tile text-white" : "bg-cobalt-soft text-cobalt-deep"
                    }`}
                  >
                    {n}
                  </span>
                  {idx < 3 && <span className="hidden h-px flex-1 bg-line md:block" />}
                </div>
                <h3 className="mt-4 text-[17px] font-semibold">{tt(`how_${n}_t` as never)}</h3>
                <p className="mt-2 text-[15px] leading-relaxed text-ink-2">{tt(`how_${n}_d` as never)}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Duplicates merged into one weighted task — shown on a real issue */}
      {top && (
        <section className="mx-auto grid max-w-6xl items-center gap-10 px-5 py-16 lg:grid-cols-2">
          <div>
            <h2 className="font-display text-[26px] font-semibold tracking-[-0.02em]">{tt("why_title")}</h2>
            <p className="mt-4 max-w-[52ch] text-[16px] leading-relaxed text-ink-2">{tt("why_text")}</p>
            <p className="mt-6 text-[15px] text-ink-2">
              <span className="font-display text-[22px] font-semibold text-cobalt tnum">{tot.merged}</span>{" "}
              {tt("why_merged")}
            </p>
          </div>
          <div className="relative">
            <div className="space-y-2">
              {top.reports.filter((r, i, a) => a.findIndex((x) => x.text === r.text) === i).slice(0, 3).map((r, i) => (
                <blockquote
                  key={r.id}
                  className="rounded-2xl border border-line bg-card px-4 py-3 text-[14px] leading-snug text-ink-2"
                  style={{ marginLeft: `${i * 18}px`, opacity: 1 - i * 0.12 }}
                >
                  “{r.text}”
                </blockquote>
              ))}
            </div>
            <div className="mx-auto my-3 h-8 w-px bg-line" />
            <div className="rounded-2xl bg-ink p-5 text-white">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="text-[13px] text-white/60">
                    {CATEGORIES[top.issue.category as Category].agency[lang]}
                  </div>
                  <div className="mt-1 text-[17px] font-semibold">
                    {lang === "uz" ? top.issue.title_uz : top.issue.title_ru}
                  </div>
                  <div className="mt-1 text-[13px] text-white/60">{districtName(top.issue.district, lang)}</div>
                </div>
                <div className="text-right">
                  <div className="font-display text-[30px] font-semibold leading-none tnum">{top.issue.report_count + top.issue.supporters}</div>
                  <div className="mt-1 text-[12px] text-white/60">{tt("people_confirm")}</div>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      <section className="mx-auto max-w-6xl px-5 pb-16">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-[26px] font-semibold tracking-[-0.02em]">{tt("districts_title")}</h2>
            <p className="mt-2 text-[15px] text-ink-2">{tt("districts_lead")}</p>
          </div>
          <Link href="/map" className="text-[15px] font-medium text-cobalt hover:underline">
            {tt("hero_cta2")}
          </Link>
        </div>
        <div className="mt-6">
          <DistrictTable rows={districts} lang={lang} limit={6} />
        </div>
      </section>

      <section className="bg-ink text-white">
        <div className="mx-auto grid max-w-6xl gap-8 px-5 py-14 md:grid-cols-[1.2fr_1fr] md:items-center">
          <div>
            <h2 className="font-display text-[26px] font-semibold tracking-[-0.02em]">{tt("agency_title")}</h2>
            <p className="mt-3 max-w-[52ch] text-[16px] leading-relaxed text-white/75">{tt("agency_text")}</p>
          </div>
          <div className="flex flex-col items-start gap-4 md:items-end">
            <div className="text-[14px] text-white/70">
              {tot.avg_hours ? `${tt("col_time")}: ${fmtDuration(tot.avg_hours, lang)}` : null}
            </div>
            <Link
              href="/admin"
              className="rounded-xl bg-white px-6 py-3.5 text-[15px] font-semibold text-ink transition-colors hover:bg-cobalt-soft"
            >
              {tt("agency_cta")}
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <span className="flex items-center gap-1.5">
      <span className={`h-2.5 w-2.5 rounded-full ${color}`} />
      {label}
    </span>
  );
}
