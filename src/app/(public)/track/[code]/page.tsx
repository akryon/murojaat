import Link from "next/link";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { AlertTriangle, CheckCircle2, Cpu, Landmark, PhoneCall, ShieldCheck } from "lucide-react";
import { getByCode } from "@/lib/queries";
import { getLang } from "@/lib/lang";
import { t, fmtDate, fmtDuration } from "@/lib/i18n";
import { CATEGORIES, PRIORITIES, emergencyNumbers, formatIssueTitle, pickLang, placeLabel, type Category } from "@/lib/domain";
import { StatusTrack } from "@/components/StatusTrack";
import { Timeline } from "@/components/Timeline";
import { CityMap } from "@/components/map";
import { submitRating } from "@/app/actions";
import { tone } from "@/lib/status";
import { CopyButtons } from "@/components/CopyButtons";
import { BeforeAfter } from "@/components/BeforeAfter";
import { QrCode } from "@/components/QrCode";

export const dynamic = "force-dynamic";

export default async function TrackPage({
  params,
  searchParams,
}: {
  params: Promise<{ code: string }>;
  searchParams: Promise<{ new?: string; rated?: string; rate_error?: string; err?: string; error?: string }>;
}) {
  const { code } = await params;
  const sp = await searchParams;
  const lang = await getLang();
  const tt = t(lang);
  const data = await getByCode(decodeURIComponent(code));
  if (!data) redirect("/track?nf=1");
  if (!data) notFound();

  const { report, issue, events } = data;
  const cat = CATEGORIES[issue.category as Category] ?? CATEGORIES.other;
  const tn = tone(issue.status, issue.due_at);
  const overdue = tn === "overdue";
  const hoursLeft = (issue.due_at.getTime() - Date.now()) / 3600_000;
  const isOpen = ["new", "assigned", "in_progress"].includes(issue.status);
  const people = issue.report_count + issue.supporters;
  const merged = people > 1;

  const aiModelLabel =
    report.ai_model ||
    issue.ai_model ||
    (report.ai_source === "rules" ? "rules/local" : report.ai_source || null);

  const needsReview = Boolean(issue.needs_review);
  const ratingErr = sp.rate_error || sp.err || sp.error;

  const h = await headers();
  const host = h.get("x-forwarded-host") || h.get("host");
  const proto = h.get("x-forwarded-proto") || (host?.startsWith("localhost") ? "http" : "https");
  const trackUrl = host ? `${proto}://${host}/track/${report.code}` : `https://murojaat.uz/track/${report.code}`;

  const beforeImg = report.media_id ? `/api/media/${report.media_id}` : report.photo;
  const afterImg = issue.after_media_id ? `/api/media/${issue.after_media_id}` : issue.after_photo;

  return (
    <div className="mx-auto max-w-6xl px-5 py-8 lg:py-10">
      {sp.new && (
        <div className="mb-6 rounded-xl border border-accent/35 bg-surface p-5 sm:p-6">
          <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
            <div className="min-w-0 flex-1">
              <div className="inline-flex items-center gap-2 rounded-md bg-accent-soft px-2.5 py-1 text-[13px] font-semibold text-accent">
                <CheckCircle2 className="h-4 w-4" /> {tt("sent_title")}
              </div>
              <div className="mt-3 font-mono text-[32px] font-semibold leading-none tracking-[0.04em] text-ink sm:text-[40px] tnum">
                {report.code}
              </div>
              <p className="mt-1.5 text-[13.5px] text-muted">{tt("sent_code")}</p>
              <CopyButtons
                code={report.code}
                labels={{ code: tt("copy_code"), link: tt("copy_link"), copied: tt("copied") }}
              />
              <p className="mt-4 max-w-[60ch] text-[13px] leading-relaxed text-muted">{tt("sent_where")}</p>
              <p className="mt-2.5 max-w-[60ch] text-[14.5px] font-medium leading-relaxed text-ink">
                {merged ? tt("sent_merged", { n: people }) : tt("sent_new")}
              </p>
            </div>
            <div className="shrink-0 self-start sm:self-center">
              <QrCode url={trackUrl} label={tt("qr_label")} size={128} />
            </div>
          </div>
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <div className="space-y-5">
          {/* Status & SLA card */}
          <section className="rounded-xl border border-line bg-surface p-5 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2 text-[12.5px] text-muted">
                  {!sp.new && (
                    <span className="rounded border border-line bg-surface-2 px-2 py-0.5 font-mono font-semibold tracking-wider text-ink">
                      {report.code}
                    </span>
                  )}
                  <span>{placeLabel(issue.district, lang)}</span>
                </div>
                <h1 className="mt-2 text-[20px] font-semibold leading-snug text-ink sm:text-[22px]">
                  {formatIssueTitle(issue, lang)}
                </h1>
              </div>
              {merged && (
                <div className="shrink-0 rounded-xl border border-accent/25 bg-accent-soft px-3 py-2 text-right">
                  <div className="font-mono text-[20px] font-semibold leading-none text-accent tnum">{people}</div>
                  <div className="mt-1 text-[11.5px] font-medium text-accent">{tt("people_confirm")}</div>
                </div>
              )}
            </div>

            <div className="mt-6">
              <StatusTrack status={issue.status} events={events} lang={lang} overdue={overdue} />
            </div>

            {isOpen && issue.priority === "urgent" && (
              <div
                role="alert"
                className="mt-4 rounded-xl border border-crimson/35 bg-crimson-soft px-3.5 py-3 text-[13px] text-crimson"
              >
                <div className="flex items-center gap-2 font-semibold">
                  <PhoneCall className="h-4 w-4 shrink-0" />
                  <span>{tt("emergency_title")}</span>
                </div>
                <div className="mt-2 flex flex-wrap gap-2">
                  {emergencyNumbers(issue.category as Category).map((em) => (
                    <a
                      key={em.number}
                      href={`tel:${em.number}`}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-crimson px-2.5 py-1 font-mono text-[12.5px] font-semibold text-white hover:opacity-90"
                    >
                      {em.number} <span className="font-sans font-normal opacity-90">· {pickLang(em.label, lang)}</span>
                    </a>
                  ))}
                </div>
              </div>
            )}

            {isOpen && issue.escalated_at && (
              <p className="mt-5 flex items-start gap-2.5 rounded-xl border border-crimson/30 bg-crimson-soft px-3.5 py-3 text-[13.5px] font-medium leading-snug text-crimson">
                <Landmark className="mt-0.5 h-4 w-4 shrink-0" /> {tt("escalated_note")}
              </p>
            )}

            {isOpen && (
              <p
                className={`mt-3 rounded-xl border px-3.5 py-2.5 text-[13.5px] ${
                  overdue
                    ? "border-crimson/25 bg-crimson-soft text-crimson"
                    : "border-line bg-surface-2 text-ink-2"
                }`}
              >
                {overdue ? tt("overdue_by") : tt("due_in")}:{" "}
                <span className="font-mono font-semibold tnum">{fmtDuration(hoursLeft, lang)}</span>
                <span className="font-mono text-[12.5px] text-muted"> · {fmtDate(issue.due_at, lang)}</span>
              </p>
            )}

            {needsReview && (
              <p className="mt-3 flex items-start gap-2 rounded-xl border border-amber/30 bg-amber-soft px-3.5 py-2.5 text-[13px] text-amber">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{tt("needs_review_note")}</span>
              </p>
            )}

            {report.verified_oneid && (
              <p className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-accent/25 bg-accent-soft px-2.5 py-1 text-[12.5px] font-medium text-accent">
                <ShieldCheck className="h-3.5 w-3.5" /> {tt("oneid_badge")}
              </p>
            )}
          </section>

          {/* Before/After Evidence */}
          {afterImg && (
            <section className="rounded-xl border border-line bg-surface p-5 sm:p-6">
              <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-[16px] font-semibold text-ink">{tt("result_title")}</h2>
                {issue.verification_status === "verified" && (
                  <span className="inline-flex items-center gap-1 rounded-md bg-accent-soft px-2 py-0.5 text-[12px] font-semibold text-accent">
                    <ShieldCheck className="h-3.5 w-3.5" /> {tt("verify_ok")}
                  </span>
                )}
                {issue.verification_status === "suspicious" && (
                  <span className="inline-flex items-center gap-1 rounded-md bg-amber-soft px-2 py-0.5 text-[12px] font-semibold text-amber">
                    <AlertTriangle className="h-3.5 w-3.5" /> {tt("verify_warn")}
                  </span>
                )}
              </div>
              <BeforeAfter before={beforeImg} after={afterImg} labels={{ before: tt("before"), after: tt("after") }} />
            </section>
          )}

          {/* Citizen Rating (strictly shown for resolved issues, plus clean error feedback) */}
          {ratingErr === "not_resolved" && issue.status !== "resolved" && (
            <p role="alert" className="rounded-xl border border-amber/30 bg-amber-soft px-4 py-3 text-[13.5px] font-medium text-amber">
              {tt("rate_err_open")}
            </p>
          )}

          {issue.status === "resolved" && (
            <section className="rounded-xl border border-accent/30 bg-accent-soft/50 p-5 sm:p-6">
              {ratingErr === "already_rated" && (
                <p role="alert" className="mb-3 rounded-lg border border-amber/30 bg-amber-soft px-3 py-2 text-[13px] font-medium text-amber">
                  {tt("rate_err_already")}
                </p>
              )}
              {report.rating ? (
                <p className="text-[14.5px] text-ink">
                  {sp.rated ? tt("rate_done") : tt("rated")}:{" "}
                  <span className="font-mono font-semibold text-accent">{report.rating}/5</span>
                  {report.rating_comment && <span className="text-ink-2"> — «{report.rating_comment}»</span>}
                </p>
              ) : (
                <form action={submitRating}>
                  <h2 className="text-[16px] font-semibold text-ink">{tt("rate_title")}</h2>
                  <p className="mt-1 text-[13.5px] text-ink-2">{tt("rate_lead")}</p>
                  <input type="hidden" name="code" value={report.code} />
                  <fieldset className="mt-4 flex gap-2">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <label key={n} className="cursor-pointer">
                        <input type="radio" name="rating" value={n} required className="peer sr-only" />
                        <span className="grid h-10 w-10 place-items-center rounded-lg border border-line bg-surface font-mono text-[15px] font-semibold text-ink-2 transition-colors hover:border-accent peer-checked:border-accent peer-checked:bg-accent peer-checked:text-white peer-focus-visible:ring-2 peer-focus-visible:ring-accent">
                          {n}
                        </span>
                      </label>
                    ))}
                  </fieldset>
                  <input
                    name="comment"
                    placeholder={tt("rate_comment")}
                    maxLength={300}
                    className="mt-3 w-full rounded-lg border border-line bg-surface px-3.5 py-2 text-[14px] text-ink placeholder:text-muted focus:border-accent focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="mt-3 rounded-lg bg-accent px-4 py-2 text-[14px] font-semibold text-white transition-colors hover:bg-accent-hover"
                  >
                    {tt("rate_send")}
                  </button>
                </form>
              )}
            </section>
          )}

          {/* AI Classification Breakdown — instant, zero artificial delays, clean Cpu icon */}
          <section className="rounded-xl border border-line bg-surface p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 text-[16px] font-semibold text-ink">
                <Cpu className="h-4.5 w-4.5 text-accent" /> {tt("ai_read")}
              </h2>
              {aiModelLabel && (
                <span className="rounded-md border border-line bg-surface-2 px-2 py-0.5 font-mono text-[11.5px] text-muted">
                  {aiModelLabel}
                </span>
              )}
            </div>
            <dl className="mt-4 grid gap-x-6 gap-y-4 text-[14px] sm:grid-cols-2">
              <div>
                <dt className="text-[12.5px] text-muted">{tt("ai_category")}</dt>
                <dd className="mt-0.5 font-medium text-ink">{pickLang(cat.name, lang)}</dd>
              </div>
              <div>
                <dt className="text-[12.5px] text-muted">{tt("ai_agency")}</dt>
                <dd className="mt-0.5 font-medium text-ink">{pickLang(cat.agency, lang)}</dd>
              </div>
              <div>
                <dt className="text-[12.5px] text-muted">{tt("ai_priority")}</dt>
                <dd
                  className={`mt-0.5 font-semibold ${
                    issue.priority === "urgent"
                      ? "text-crimson"
                      : issue.priority === "high"
                        ? "text-amber"
                        : "text-ink"
                  }`}
                >
                  {pickLang(PRIORITIES[issue.priority], lang)}
                </dd>
              </div>
              <div>
                <dt className="text-[12.5px] text-muted">{tt("ai_deadline")}</dt>
                <dd className="mt-0.5 font-mono text-[13.5px] font-medium text-ink tnum">{fmtDate(issue.due_at, lang)}</dd>
              </div>
            </dl>
          </section>

          {/* Timeline */}
          <section className="rounded-xl border border-line bg-surface p-5 sm:p-6">
            <h2 className="text-[16px] font-semibold text-ink">{tt("history")}</h2>
            <div className="mt-4">
              <Timeline events={events} lang={lang} />
            </div>
          </section>
        </div>

        {/* Right sidebar */}
        <aside className="space-y-5">
          <section className="overflow-hidden rounded-xl border border-line bg-surface">
            <div className="h-52">
              <CityMap
                interactive={false}
                zoom={15}
                center={[issue.lat, issue.lng]}
                issues={[
                  {
                    id: issue.id,
                    lat: issue.lat,
                    lng: issue.lng,
                    status: issue.status,
                    priority: issue.priority,
                    title: formatIssueTitle(issue, lang),
                    category: issue.category,
                    district: issue.district,
                    report_count: issue.report_count,
                    supporters: issue.supporters,
                    due_at: issue.due_at.toISOString(),
                  },
                ]}
              />
            </div>
            <div className="p-5">
              <h2 className="font-mono text-[12px] text-muted tnum">
                {tt("your_report")} · {fmtDate(report.created_at, lang)}
              </h2>
              <p className="mt-2 whitespace-pre-line text-[14.5px] leading-relaxed text-ink">{report.text}</p>
              {report.address && <p className="mt-2.5 text-[13.5px] text-ink-2">{report.address}</p>}
              {beforeImg && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={beforeImg} alt="" className="mt-4 w-full rounded-lg border border-line object-cover" />
              )}
            </div>
          </section>
          <Link
            href="/new"
            className="block rounded-xl border border-line bg-surface px-4 py-3 text-center text-[14.5px] font-semibold text-ink transition-colors hover:border-accent hover:text-accent"
          >
            {tt("new_report")}
          </Link>
        </aside>
      </div>
    </div>
  );
}
