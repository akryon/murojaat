import { getLang } from "@/lib/lang";
import { t } from "@/lib/i18n";
import { mapIssues, districtStats } from "@/lib/queries";
import { mapLabels } from "@/lib/labels";
import { MapExplorer } from "@/components/MapExplorer";
import { DistrictTable } from "@/components/DistrictTable";

export const dynamic = "force-dynamic";
export const metadata = { title: "Shahar xaritasi — Murojaat" };

export default async function MapPage() {
  const lang = await getLang();
  const tt = t(lang);
  const [issues, districts] = await Promise.all([mapIssues(), districtStats()]);
  const data = issues.map((i) => ({ ...i, title: lang === "uz" ? i.title_uz : i.title_ru, due_at: i.due_at.toISOString(), created_at: undefined }));
  return (
    <div className="mx-auto max-w-6xl px-5 py-10 lg:py-14">
      <h1 className="font-display text-[30px] font-semibold tracking-[-0.02em] sm:text-[36px]">{tt("map_title")}</h1>
      <p className="mt-3 max-w-[62ch] text-[16px] text-ink-2">{tt("map_lead")}</p>
      <div className="mt-8">
        <MapExplorer
          issues={data}
          L={{ ...mapLabels(lang), all: tt("filter_all"), open: tt("legend_open"), overdue: tt("legend_overdue"), resolved: tt("legend_resolved") }}
        />
      </div>
      <h2 className="mt-14 font-display text-[24px] font-semibold tracking-[-0.02em]">{tt("districts_title")}</h2>
      <p className="mt-2 text-[15px] text-ink-2">{tt("districts_lead")}</p>
      <div className="mt-6">
        <DistrictTable rows={districts} lang={lang} />
      </div>
    </div>
  );
}
