import { getLang } from "@/lib/lang";
import { formatIssueTitle } from "@/lib/domain";
import { ta } from "@/lib/i18n-admin";
import { t } from "@/lib/i18n";
import { mapIssues } from "@/lib/queries";
import { getSession } from "@/lib/auth";
import { canSee } from "@/lib/roles";
import { mapLabels } from "@/lib/labels";
import { MapExplorer } from "@/components/MapExplorer";

export const dynamic = "force-dynamic";
export const metadata = { title: "Xarita — Murojaat" };

export default async function AdminMap() {
  const lang = await getLang();
  const a = ta(lang);
  const tt = t(lang);
  const session = await getSession();
  // A service sees only the problems handed over to it.
  const issues = (await mapIssues()).filter((i) => !session || canSee(session, i));
  const data = issues.map((i) => ({
    ...i,
    title: formatIssueTitle(i, lang),
    due_at: i.due_at.toISOString(),
    created_at: undefined,
  }));

  return (
    <div className="space-y-4">
      <p className="text-[14px] text-ink-2">{a("map_lead")}</p>
      <MapExplorer
        issues={data}
        linkPrefix="/admin/issues/"
        tall
        L={{
          ...mapLabels(lang),
          all: tt("filter_all"),
          open: tt("legend_open"),
          overdue: tt("legend_overdue"),
          resolved: tt("legend_resolved"),
          open_issue: a("open_issue"),
        }}
      />
    </div>
  );
}
