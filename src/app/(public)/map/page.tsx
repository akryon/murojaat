import { getLang } from "@/lib/lang";
import { t } from "@/lib/i18n";
import { mapIssues, districtStats } from "@/lib/queries-public";
import { mapLabels } from "@/lib/labels";
import { formatIssueTitle } from "@/lib/domain";
import { MapExplorer } from "@/components/MapExplorer";
import { DistrictTable } from "@/components/DistrictTable";

export const dynamic = "force-dynamic";
export const metadata = { title: "Shahar xaritasi — Murojaat" };

export default async function MapPage() {
  const lang = await getLang();
  const tt = t(lang);
  const [issues, districts] = await Promise.all([mapIssues(), districtStats()]);
  const data = issues.map((i) => ({
    ...i,
    title: formatIssueTitle(i, lang),
    due_at: i.due_at.toISOString(),
  }));

  return (
    <div className="mx-auto max-w-6xl px-5 py-8 lg:py-10">
      <h1 className="text-[26px] font-semibold tracking-[-0.025em] text-ink sm:text-[32px]">{tt("map_title")}</h1>
      <p className="mt-2 max-w-[62ch] text-[15px] text-ink-2">{tt("map_lead")}</p>
      <div className="mt-6 rounded-xl border border-line bg-surface p-4 sm:p-5">
        <MapExplorer
          issues={data}
          L={{
            ...mapLabels(lang),
            all: tt("filter_all"),
            open: tt("legend_open"),
            overdue: tt("legend_overdue"),
            resolved: tt("legend_resolved"),
          }}
        />
      </div>
      <section className="mt-10">
        <h2 className="text-[22px] font-semibold tracking-[-0.02em] text-ink">{tt("districts_title")}</h2>
        <p className="mt-1.5 text-[14.5px] text-ink-2">{tt("districts_lead")}</p>
        <div className="mt-4">
          <DistrictTable rows={districts} lang={lang} />
        </div>
      </section>
    </div>
  );
}
