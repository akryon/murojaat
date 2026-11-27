import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Phone, Sparkles } from "lucide-react";
import { getIssue } from "@/lib/queries";
import { getLang } from "@/lib/lang";
import { ta } from "@/lib/i18n-admin";
import { fmtDate, fmtDuration } from "@/lib/i18n";
import { CATEGORIES, PRIORITIES, STATUSES, districtName, type Category, type Status } from "@/lib/domain";
import { tone, TONE_CLASS } from "@/lib/status";
import { StatusTrack } from "@/components/StatusTrack";
import { Timeline } from "@/components/Timeline";
import { CityMap } from "@/components/map";
import { changeStatus } from "../../../actions";

export const dynamic = "force-dynamic";

const NEXT: Record<Status, Status[]> = {
  new: ["assigned", "in_progress", "rejected"],
  assigned: ["in_progress", "resolved", "rejected"],
  in_progress: ["resolved", "rejected"],
  resolved: ["in_progress"],
  rejected: ["new"],
};

export default async function IssuePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const data = await getIssue(Number(id));
  if (!data) notFound();
  const { issue, reports, events } = data;
  const lang = await getLang();
  const t = ta(lang);
  const cat = CATEGORIES[issue.category as Category];
  const tn = tone(issue.status, issue.due_at);
  const h = (issue.due_at.getTime() - Date.now()) / 3600_000;
  const open = ["new", "assigned", "in_progress"].includes(issue.status);
  const first = reports[0];
  const label = (s: Status) =>
    s === "assigned" ? t("to_assigned") :
    s === "in_progress" ? (issue.status === "resolved" ? t("reopen") : t("to_in_progress")) :
    s === "resolved" ? t("to_resolved") :
    s === "rejected" ? t("to_rejected") : t("reopen");

  return (
    <div>
      <Link href="/admin/queue" className="inline-flex items-center gap-1.5 text-[14px] text-ink-2 hover:text-ink">
        <ArrowLeft className="h-4 w-4" /> {t("back")}
      </Link>

      <div className="mt-4 grid gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <div className="space-y-6">
          <section className="rounded-[20px] border border-line bg-card p-6">
            <div className="flex flex-wrap items-center gap-2 text-[13px]">
              <span className="text-muted">#{issue.id}</span>
              <span className={`rounded-full px-2.5 py-0.5 font-medium ${TONE_CLASS[tn]}`}>{STATUSES[issue.status][lang]}</span>
              <span
                className={`rounded-full px-2.5 py-0.5 font-medium ${
                  issue.priority === "urgent" ? "bg-pom text-white" : issue.priority === "high" ? "bg-saffron-soft text-[#8a5c00]" : "bg-paper text-ink-2"
                }`}
              >
                {PRIORITIES[issue.priority][lang]}
              </span>
              {issue.is_demo && <span className="rounded-full bg-paper px-2.5 py-0.5 text-muted">demo</span>}
            </div>
            <h1 className="mt-3 text-[24px] font-semibold leading-snug">{lang === "uz" ? issue.title_uz : issue.title_ru}</h1>
            <p className="mt-1 text-[14px] text-ink-2">
              {cat.agency[lang]} · {districtName(issue.district, lang)}
            </p>
            <div className="mt-6">
              <StatusTrack status={issue.status} events={events} lang={lang} overdue={tn === "overdue"} />
            </div>
            <dl className="mt-6 grid grid-cols-2 gap-4 border-t border-line pt-5 text-[14px] sm:grid-cols-4">
              <div>
                <dt className="text-muted">{t("created")}</dt>
                <dd className="mt-0.5 tnum">{fmtDate(issue.created_at, lang)}</dd>
              </div>
              <div>
                <dt className="text-muted">{t("sla")}</dt>
                <dd className="mt-0.5 tnum">{fmtDate(issue.due_at, lang)}</dd>
              </div>
              <div>
                <dt className="text-muted">{t("c_due")}</dt>
                <dd className={`mt-0.5 font-medium tnum ${tn === "overdue" ? "text-pom" : ""}`}>
                  {open ? `${fmtDuration(h, lang)} ${h < 0 ? t("late") : t("left")}` : t("closed")}
                </dd>
              </div>
              <div>
                <dt className="text-muted">{t("c_reports")}</dt>
                <dd className="mt-0.5 font-display text-[18px] font-semibold text-cobalt tnum">{issue.report_count}</dd>
              </div>
            </dl>
          </section>

          <section className="rounded-[20px] border border-line bg-card p-6">
            <h2 className="text-[16px] font-semibold">
              {t("reports_title")} <span className="font-normal text-muted tnum">{reports.length}</span>
            </h2>
            <ul className="mt-4 divide-y divide-line">
              {reports.slice(0, 30).map((r) => (
                <li key={r.id} className="py-4 first:pt-0 last:pb-0">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[12.5px] text-muted">
                    <span className="font-display font-medium tracking-wider text-ink-2">{r.code}</span>
                    <span className="tnum">{fmtDate(r.created_at, lang)}</span>
                    <span className="uppercase">{r.lang}</span>
                    {r.contact ? (
                      <span className="flex items-center gap-1 text-ink-2"><Phone className="h-3 w-3" /> {r.contact}</span>
                    ) : null}
                    {r.rating && <span className="text-tile">★ {r.rating}/5</span>}
                  </div>
                  <p className="mt-1.5 text-[14.5px] leading-relaxed text-ink">{r.text}</p>
                  {r.address && <p className="mt-1 text-[13px] text-ink-2">{r.address}</p>}
                  {r.photo && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={r.photo} alt="" className="mt-3 max-h-72 rounded-xl object-cover" />
                  )}
                </li>
              ))}
            </ul>
          </section>
        </div>

        <aside className="space-y-6">
          <section className="rounded-[20px] border border-line bg-card p-6">
            <h2 className="text-[16px] font-semibold">{t("action_title")}</h2>
            <form className="mt-4">
              <input type="hidden" name="id" value={issue.id} />
              <label htmlFor="note" className="text-[13px] text-muted">{t("action_note")}</label>
              <textarea
                id="note"
                name="note"
                rows={3}
                placeholder={t("action_note_ph")}
                className="mt-1.5 w-full rounded-xl border border-line px-3.5 py-2.5 text-[14px] focus:border-cobalt focus:outline-none focus:ring-4 focus:ring-cobalt/10"
              />
              <div className="mt-3 flex flex-wrap gap-2">
                {NEXT[issue.status].map((s) => (
                  <button
                    key={s}
                    formAction={changeStatus.bind(null, s)}
                    className={`rounded-xl px-4 py-2.5 text-[14px] font-semibold ${
                      s === "resolved" ? "bg-tile text-white hover:brightness-95" :
                      s === "rejected" ? "border border-line text-ink-2 hover:border-pom hover:text-pom" :
                      "bg-cobalt text-white hover:bg-cobalt-deep"
                    }`}
                  >
                    {label(s)}
                  </button>
                ))}
              </div>
            </form>
          </section>

          <section className="rounded-[20px] border border-cobalt/20 bg-cobalt-soft/60 p-6">
            <h2 className="flex items-center gap-2 text-[16px] font-semibold text-cobalt-deep">
              <Sparkles className="h-4 w-4" /> {t("ai_box")}
            </h2>
            <p className="mt-2 text-[14px] leading-relaxed text-ink">{issue.summary}</p>
            {first?.ai_confidence != null && (
              <p className="mt-3 text-[12.5px] text-ink-2">
                {cat.name[lang]} · {t("confidence")} {Math.round(first.ai_confidence * 100)}% · {first.ai_source}
              </p>
            )}
          </section>

          <section className="overflow-hidden rounded-[20px] border border-line bg-card">
            <div className="h-56">
              <CityMap interactive={false} zoom={15} center={[issue.lat, issue.lng]} issues={[{ ...issue, title: "", due_at: issue.due_at.toISOString() } as never]} />
            </div>
          </section>

          <section className="rounded-[20px] border border-line bg-card p-6">
            <Timeline events={events} lang={lang} />
          </section>
        </aside>
      </div>
    </div>
  );
}
