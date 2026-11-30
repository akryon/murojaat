import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { CheckCircle2, Sparkles } from "lucide-react";
import { getByCode } from "@/lib/queries";
import { getLang } from "@/lib/lang";
import { t, fmtDate, fmtDuration } from "@/lib/i18n";
import { CATEGORIES, PRIORITIES, districtName, type Category } from "@/lib/domain";
import { StatusTrack } from "@/components/StatusTrack";
import { Timeline } from "@/components/Timeline";
import { CityMap } from "@/components/map";
import { submitRating } from "@/app/actions";
import { tone } from "@/lib/status";
import { CopyButtons } from "@/components/CopyButtons";
import { BeforeAfter } from "@/components/BeforeAfter";
import { Landmark } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function TrackPage({
  params,
  searchParams,
}: {
  params: Promise<{ code: string }>;
  searchParams: Promise<{ new?: string; rated?: string }>;
}) {
  const { code } = await params;
  const sp = await searchParams;
  const lang = await getLang();
  const tt = t(lang);
  const data = await getByCode(decodeURIComponent(code));
  if (!data) redirect("/track?nf=1");
  if (!data) notFound();
  const { report, issue, events } = data;
  const cat = CATEGORIES[issue.category as Category];
  const tn = tone(issue.status, issue.due_at);
  const overdue = tn === "overdue";
  const hoursLeft = (issue.due_at.getTime() - Date.now()) / 3600_000;
  const isOpen = ["new", "assigned", "in_progress"].includes(issue.status);
  const people = issue.report_count + issue.supporters;
  const merged = people > 1;
  const aiSource = report.ai_source === "claude" ? tt("ai_claude") : report.ai_source === "rules" ? tt("ai_rules") : null;

  return (
    <div className="mx-auto max-w-6xl px-5 py-10 lg:py-14">
      {sp.new && (
        <div className="anim-card mb-8 rounded-[22px] bg-ink p-6 text-white sm:p-8">
          <div className="flex items-center gap-2 text-[15px] text-[#7fe0e7]">
            <CheckCircle2 className="h-5 w-5" /> {tt("sent_title")}
          </div>
          <div className="mt-3 font-display text-[34px] font-semibold tracking-[0.04em] sm:text-[44px]">{report.code}</div>
          <p className="mt-1 text-[14px] text-white/70">{tt("sent_code")}</p>
          <CopyButtons code={report.code} labels={{ code: tt("copy_code"), link: tt("copy_link"), copied: tt("copied") }} />
          <p className="mt-4 max-w-[62ch] text-[13.5px] leading-relaxed text-white/70">{tt("sent_where")}</p>
          <p className="mt-5 max-w-[62ch] text-[15px] leading-relaxed text-white/90">
            {merged ? tt("sent_merged", { n: people }) : tt("sent_new")}
          </p>
        </div>
      )}

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <div className="space-y-6">
          <section className="rounded-[22px] border border-line bg-card p-6 sm:p-7">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="min-w-0">
                <div className="text-[13px] text-muted">
                  {!sp.new && <span className="mr-2 font-display font-medium tracking-wider text-ink-2">{report.code}</span>}
                  {districtName(issue.district, lang)}
                </div>
                <h1 className="mt-1 text-[22px] font-semibold leading-snug text-ink">
                  {lang === "uz" ? issue.title_uz : issue.title_ru}
                </h1>
              </div>
              {merged && (
                <div className="rounded-xl bg-cobalt-soft px-3 py-2 text-right">
                  <div className="font-display text-[20px] font-semibold leading-none text-cobalt-deep tnum">{people}</div>
                  <div className="mt-1 text-[12px] text-cobalt-deep/80">{tt("people_confirm")}</div>
                </div>
              )}
            </div>
            <div className="mt-7">
              <StatusTrack status={issue.status} events={events} lang={lang} overdue={overdue} />
            </div>
            {isOpen && issue.escalated_at && (
              <p className="mt-6 flex items-start gap-2.5 rounded-xl bg-pom px-4 py-3 text-[14px] leading-snug text-white">
                <Landmark className="mt-0.5 h-4 w-4 shrink-0" /> {tt("escalated_note")}
              </p>
            )}
            {isOpen && (
              <p className={`mt-3 rounded-xl px-4 py-3 text-[14px] ${overdue ? "bg-pom-soft text-pom" : "bg-paper text-ink-2"}`}>
                {overdue ? tt("overdue_by") : tt("due_in")}: <span className="font-semibold tnum">{fmtDuration(hoursLeft, lang)}</span>
                <span className="text-muted"> · {fmtDate(issue.due_at, lang)}</span>
              </p>
            )}
          </section>

          {issue.after_photo && (
            <section className="rounded-[22px] border border-line bg-card p-6 sm:p-7">
              <h2 className="mb-4 text-[17px] font-semibold">{tt("result_title")}</h2>
              <BeforeAfter before={report.photo} after={issue.after_photo} labels={{ before: tt("before"), after: tt("after") }} />
            </section>
          )}

          {issue.status === "resolved" && (
            <section className="rounded-[22px] border border-tile/30 bg-tile-soft/60 p-6 sm:p-7">
              {report.rating ? (
                <p className="text-[15px] text-ink">
                  {sp.rated ? tt("rate_done") : tt("rated")}: <span className="font-semibold">{report.rating}/5</span>
                  {report.rating_comment && <span className="text-ink-2"> — «{report.rating_comment}»</span>}
                </p>
              ) : (
                <form action={submitRating}>
                  <h2 className="text-[17px] font-semibold">{tt("rate_title")}</h2>
                  <p className="mt-1 text-[14px] text-ink-2">{tt("rate_lead")}</p>
                  <input type="hidden" name="code" value={report.code} />
                  <fieldset className="mt-4 flex gap-2">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <label key={n} className="cursor-pointer">
                        <input type="radio" name="rating" value={n} required className="peer sr-only" />
                        <span className="grid h-11 w-11 place-items-center rounded-xl border border-line bg-card font-display text-[16px] font-semibold text-ink-2 peer-checked:border-tile peer-checked:bg-tile peer-checked:text-white peer-focus-visible:ring-2 peer-focus-visible:ring-cobalt">
                          {n}
                        </span>
                      </label>
                    ))}
                  </fieldset>
                  <input
                    name="comment"
                    placeholder={tt("rate_comment")}
                    className="mt-3 w-full rounded-xl border border-line bg-card px-4 py-2.5 text-[14px] focus:border-cobalt focus:outline-none"
                  />
                  <button className="mt-3 rounded-xl bg-tile px-5 py-2.5 text-[14px] font-semibold text-white hover:brightness-95">
                    {tt("rate_send")}
                  </button>
                </form>
              )}
            </section>
          )}

          <section className="rounded-[22px] border border-line bg-card p-6 sm:p-7">
            <h2 className="flex items-center gap-2 text-[17px] font-semibold">
              <Sparkles className="h-4.5 w-4.5 text-cobalt" /> {tt("ai_read")}
            </h2>
            <dl className="mt-4 grid gap-x-6 gap-y-4 text-[14px] sm:grid-cols-2">
              <div className="anim-fade-up" style={{ animationDelay: "1.15s" }}>
                <dt className="text-muted">{tt("ai_category")}</dt>
                <dd className="mt-0.5 font-medium">{cat.name[lang]}</dd>
              </div>
              <div className="anim-fade-up" style={{ animationDelay: "1.40s" }}>
                <dt className="text-muted">{tt("ai_agency")}</dt>
                <dd className="mt-0.5 font-medium">{cat.agency[lang]}</dd>
              </div>
              <div className="anim-fade-up" style={{ animationDelay: "1.65s" }}>
                <dt className="text-muted">{tt("ai_priority")}</dt>
                <dd className={`mt-0.5 font-medium ${issue.priority === "urgent" ? "text-pom" : issue.priority === "high" ? "text-[#8a5c00]" : ""}`}>
                  {PRIORITIES[issue.priority][lang]}
                </dd>
              </div>
              <div className="anim-fade-up" style={{ animationDelay: "1.90s" }}>
                <dt className="text-muted">{tt("ai_deadline")}</dt>
                <dd className="mt-0.5 font-medium tnum">{fmtDate(issue.due_at, lang)}</dd>
              </div>
            </dl>
            {aiSource && <p className="mt-4 text-[12px] text-muted">{aiSource}</p>}
          </section>

          <section className="rounded-[22px] border border-line bg-card p-6 sm:p-7">
            <h2 className="text-[17px] font-semibold">{tt("history")}</h2>
            <div className="mt-5">
              <Timeline events={events} lang={lang} />
            </div>
          </section>
        </div>

        <aside className="space-y-6">
          <section className="overflow-hidden rounded-[22px] border border-line bg-card">
            <div className="h-56">
              <CityMap
                interactive={false}
                zoom={15}
                center={[issue.lat, issue.lng]}
                issues={[{ ...issue, title: issue.title_ru, due_at: issue.due_at.toISOString() } as never]}
              />
            </div>
            <div className="p-6">
              <h2 className="text-[13px] text-muted">{tt("your_report")} · {fmtDate(report.created_at, lang)}</h2>
              <p className="mt-2 whitespace-pre-line text-[15px] leading-relaxed text-ink">{report.text}</p>
              {report.address && <p className="mt-3 text-[14px] text-ink-2">{report.address}</p>}
              {report.photo && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={report.photo} alt="" className="mt-4 w-full rounded-xl object-cover" />
              )}
            </div>
          </section>
          <Link
            href="/new"
            className="block rounded-xl border border-line bg-card px-5 py-3.5 text-center text-[15px] font-medium text-ink hover:border-ink-2"
          >
            {tt("new_report")}
          </Link>
        </aside>
      </div>
    </div>
  );
}
