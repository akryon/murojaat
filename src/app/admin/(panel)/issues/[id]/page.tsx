import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { AlertTriangle, ArrowLeft, Cpu, Eye, Phone, ShieldCheck } from "lucide-react";
import { getSession } from "@/lib/auth";
import { getIssue } from "@/lib/queries";
import { allowedNext, canSee } from "@/lib/roles";
import { getLang } from "@/lib/lang";
import { ta } from "@/lib/i18n-admin";
import { fmtDate, fmtDuration } from "@/lib/i18n";
import {
  CATEGORIES,
  CATEGORY_IDS,
  DISTRICTS,
  OPEN_STATUSES,
  PRIORITIES,
  STATUSES,
  formatIssueTitle,
  pickLang,
  placeLabel,
  type Category,
  type Channel,
  type Priority,
  type Status,
} from "@/lib/domain";
import { tone, TONE_CLASS } from "@/lib/status";
import { StatusTrack } from "@/components/StatusTrack";
import { Timeline } from "@/components/Timeline";
import { CityMap } from "@/components/map";
import { BeforeAfter } from "@/components/BeforeAfter";
import { ActionForm } from "@/components/admin/ActionForm";
import { ReassignForm } from "@/components/admin/ReassignForm";

export const dynamic = "force-dynamic";

export default async function IssuePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const issueId = Number(id);
  if (!Number.isInteger(issueId) || issueId <= 0) notFound();

  const [data, session, lang] = await Promise.all([getIssue(issueId), getSession(), getLang()]);
  if (!data) notFound();

  const { issue, reports, events } = data;
  const t = ta(lang);
  const cat = CATEGORIES[issue.category as Category] ?? CATEGORIES.other;
  const tn = tone(issue.status, issue.due_at);
  const h = (issue.due_at.getTime() - Date.now()) / 3_600_000;
  const open = OPEN_STATUSES.includes(issue.status);
  const first = reports[0];
  if (!session) redirect("/admin/login");
  // A service opens only problems handed over to it.
  if (!canSee(session, issue)) redirect("/admin/queue");
  const canMutate = session.role !== "leader";
  const canReassign = session.role === "dispatcher" || session.role === "admin";
  const nextStatuses = allowedNext(session, issue);

  const transitionLabel = (s: Status) =>
    s === "assigned"
      ? issue.status === "resolved"
        ? t("send_back")
        : t("to_assigned")
      : s === "in_progress"
        ? t("to_in_progress")
        : s === "resolved"
          ? t("to_resolved")
          : s === "rejected"
            ? t("to_rejected")
            : session.role === "agency"
              ? t("return_hok")
              : t("reopen");

  const channelLabel = (ch: Channel) =>
    ch === "telegram" ? t("ch_telegram") : ch === "voice" ? t("ch_voice") : t("ch_web");

  const modelName = issue.ai_model ?? first?.ai_model ?? first?.ai_source ?? "rules/local";
  const beforePhoto = reports.find((r) => r.photo)?.photo ?? null;

  return (
    <div>
      <Link
        href="/admin/queue"
        className="inline-flex items-center gap-1.5 text-[13.5px] font-medium text-ink-2 transition-colors hover:text-ink"
      >
        <ArrowLeft className="h-4 w-4" /> {t("back")}
      </Link>

      {issue.needs_review && (
        <div
          role="status"
          className="mt-4 flex items-start gap-3 rounded-xl border border-amber/35 bg-amber-soft/70 px-4 py-3.5"
        >
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber" />
          <div>
            <div className="text-[14px] font-semibold text-ink">
              {t("needs_review_callout_title")}
            </div>
            <p className="mt-0.5 text-[13px] leading-snug text-ink-2">
              {t("needs_review_callout_desc")}
            </p>
          </div>
        </div>
      )}

      <div className="mt-4 grid gap-5 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <div className="space-y-5">
          <section className="rounded-xl border border-line bg-surface p-5 sm:p-6">
            <div className="flex flex-wrap items-center gap-2 text-[12.5px]">
              <span className="font-mono text-muted">#{issue.id}</span>
              <span className={`rounded-md px-2 py-0.5 font-medium ${TONE_CLASS[tn]}`}>
                {pickLang(STATUSES[issue.status], lang)}
              </span>
              <span
                className={`rounded-md px-2 py-0.5 font-medium ${
                  issue.priority === "urgent"
                    ? "bg-crimson text-white"
                    : issue.priority === "high"
                      ? "bg-amber-soft text-amber"
                      : "bg-surface-2 text-ink-2"
                }`}
              >
                {pickLang(PRIORITIES[issue.priority], lang)}
              </span>
              {issue.escalated_at && open && (
                <span
                  className="rounded-md bg-crimson px-2 py-0.5 font-semibold text-white"
                  title={t("escalated_long")}
                >
                  {t("escalated")}
                </span>
              )}
              {issue.needs_review && (
                <span className="rounded-md bg-amber-soft px-2 py-0.5 font-semibold text-amber">
                  {t("needs_review_badge")}
                </span>
              )}
              <span className="rounded-md border border-line bg-surface-2 px-2 py-0.5 font-mono text-[11.5px] text-ink-2">
                {channelLabel(issue.channel)}
              </span>
              {issue.is_demo && (
                <span className="rounded-md bg-surface-2 px-2 py-0.5 font-mono text-[11.5px] text-muted">
                  demo
                </span>
              )}
            </div>

            <h1 className="mt-3 text-[22px] font-semibold leading-snug tracking-[-0.015em] text-ink">
              {formatIssueTitle(issue, lang)}
            </h1>
            <p className="mt-1 text-[13.5px] text-ink-2">
              {pickLang(cat.agency, lang)} · {placeLabel(issue.district, lang)}
              {issue.secondary_category && (
                <span className="ml-2 inline-flex items-center rounded-md border border-line bg-surface-2 px-2 py-0.5 text-[12px] text-ink-2">
                  {t("secondary_agency")}: {pickLang(CATEGORIES[issue.secondary_category].agency, lang)}
                </span>
              )}
            </p>

            <div className="mt-5">
              <StatusTrack
                status={issue.status}
                events={events}
                lang={lang}
                overdue={tn === "overdue"}
              />
            </div>

            <dl className="mt-5 grid grid-cols-2 gap-4 border-t border-line pt-4 text-[13.5px] sm:grid-cols-4">
              <div>
                <dt className="text-[12px] text-muted">{t("created")}</dt>
                <dd className="mt-0.5 font-mono text-[13px] text-ink tnum">
                  {fmtDate(issue.created_at, lang)}
                </dd>
              </div>
              <div>
                <dt className="text-[12px] text-muted">{t("sla")}</dt>
                <dd className="mt-0.5 font-mono text-[13px] text-ink tnum">
                  {fmtDate(issue.due_at, lang)}
                </dd>
              </div>
              <div>
                <dt className="text-[12px] text-muted">{t("c_due")}</dt>
                <dd
                  className={`mt-0.5 font-mono text-[13px] font-medium tnum ${
                    tn === "overdue" ? "text-crimson" : "text-ink"
                  }`}
                >
                  {open ? `${fmtDuration(h, lang)} ${h < 0 ? t("late") : t("left")}` : t("closed")}
                </dd>
              </div>
              <div>
                <dt className="text-[12px] text-muted">{t("c_reports")}</dt>
                <dd className="mt-0.5 font-mono text-[17px] font-semibold text-accent tnum">
                  {issue.report_count}
                  {issue.supporters > 0 && (
                    <span className="ml-1.5 font-sans text-[12.5px] font-normal text-ink-2">
                      +{issue.supporters} {t("supporters")}
                    </span>
                  )}
                </dd>
              </div>
            </dl>
          </section>

          {issue.after_photo && (
            <section className="rounded-xl border border-line bg-surface p-5 sm:p-6">
              {issue.verification_status && issue.verification_status !== "unverified" && (
                <div className="mb-3 flex flex-wrap items-center gap-2">
                  <span
                    className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[12px] font-semibold ${
                      issue.verification_status === "verified"
                        ? "bg-accent-soft text-accent"
                        : "bg-amber-soft text-amber"
                    }`}
                  >
                    {issue.verification_status === "verified" ? (
                      <ShieldCheck className="h-3.5 w-3.5" />
                    ) : (
                      <AlertTriangle className="h-3.5 w-3.5" />
                    )}
                    {issue.verification_status === "verified" ? t("verify_ok") : t("verify_warn")}
                  </span>
                  {issue.verification_note && (
                    <span className="text-[12.5px] text-muted">{issue.verification_note}</span>
                  )}
                </div>
              )}
              <BeforeAfter
                before={beforePhoto}
                after={issue.after_photo}
                labels={{ before: t("before"), after: t("after") }}
              />
            </section>
          )}

          <section className="rounded-xl border border-line bg-surface p-5 sm:p-6">
            <h2 className="text-[15.5px] font-semibold text-ink">
              {t("reports_title")}{" "}
              <span className="ml-1 font-mono text-[13px] font-normal text-muted tnum">
                {reports.length}
              </span>
            </h2>
            <ul className="mt-4 divide-y divide-line">
              {reports.slice(0, 30).map((r) => (
                <li key={r.id} className="py-4 first:pt-0 last:pb-0">
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[12px] text-muted">
                    <span className="font-mono font-semibold tracking-wide text-ink">{r.code}</span>
                    <span className="font-mono tnum">{fmtDate(r.created_at, lang)}</span>
                    <span className="rounded border border-line bg-surface-2 px-1.5 py-0.5 font-mono text-[10.5px] text-ink-2">
                      {channelLabel(r.channel)}
                    </span>
                    <span className="uppercase">{r.lang === "uz_new" ? "ÖZB" : r.lang}</span>
                    {r.verified_oneid && (
                      <span className="inline-flex items-center gap-1 rounded bg-accent-soft px-1.5 py-0.5 font-mono text-[10.5px] font-semibold text-accent">
                        {t("oneid_verified")}
                      </span>
                    )}
                    {r.contact && (
                      <span className="inline-flex items-center gap-1 text-ink-2">
                        <Phone className="h-3 w-3" /> {r.contact}
                      </span>
                    )}
                    {r.rating != null && (
                      <span className="font-mono font-semibold text-accent">★ {r.rating}/5</span>
                    )}
                  </div>
                  <p className="mt-1.5 text-[14px] leading-relaxed text-ink">{r.text}</p>
                  {r.address && <p className="mt-1 text-[12.5px] text-ink-2">{r.address}</p>}
                  {r.photo && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={r.photo}
                      alt=""
                      className="mt-3 max-h-72 rounded-lg border border-line object-cover"
                    />
                  )}
                </li>
              ))}
            </ul>
          </section>
        </div>

        <aside className="space-y-5">
          {canMutate ? (
            <>
              <section className="rounded-xl border border-line bg-surface p-5">
                <h2 className="text-[15px] font-semibold text-ink">{t("action_title")}</h2>
                {nextStatuses.length === 0 ? (
                  <p className="mt-3 rounded-lg border border-line bg-surface-2 px-3.5 py-3 text-[13.5px] leading-snug text-ink-2">
                    {open && session.role !== "agency"
                      ? t("with_agency", { a: pickLang(cat.agency, lang) })
                      : open
                        ? t("with_hokimiyat")
                        : t("closed")}
                  </p>
                ) : (
                <ActionForm
                  id={issue.id}
                  buttons={nextStatuses.map((st) => ({
                    status: st,
                    label: transitionLabel(st),
                  }))}
                  assign={
                    nextStatuses.includes("assigned")
                      ? {
                          label: t("assign_to"),
                          current: issue.category in CATEGORIES ? issue.category : "other",
                          ai: t("ai_pick"),
                          options: CATEGORY_IDS.map(
                            (c) => [c, pickLang(CATEGORIES[c].agency, lang)] as [string, string],
                          ),
                        }
                      : undefined
                  }
                  L={{
                    note: t("action_note"),
                    note_ph: t("action_note_ph"),
                    photo: t("proof"),
                    photo_hint: t("proof_hint"),
                    photo_add: t("proof_add"),
                    need_photo: t("need_photo"),
                    remove: t("remove"),
                    failed: t("failed"),
                  }}
                />
                )}
              </section>

              {canReassign && (
              <ReassignForm
                id={issue.id}
                initial={{
                  category: (issue.category in CATEGORIES ? issue.category : "other") as Category,
                  priority: issue.priority,
                  district: issue.district,
                }}
                categories={CATEGORY_IDS.map((c) => [c, pickLang(CATEGORIES[c].name, lang)])}
                priorities={(["urgent", "high", "normal"] as Priority[]).map((p) => [
                  p,
                  pickLang(PRIORITIES[p], lang),
                ])}
                districts={DISTRICTS.map((d) => [d.id, pickLang(d.name, lang)])}
                L={{
                  title: t("reassign_title"),
                  category: t("reassign_category"),
                  priority: t("reassign_priority"),
                  district: t("reassign_district"),
                  note: t("reassign_note"),
                  note_ph: t("reassign_note_ph"),
                  save: t("reassign_save"),
                  saving: t("reassign_saving"),
                  ok: t("reassign_ok"),
                  err: t("reassign_err"),
                }}
              />
              )}
            </>
          ) : (
            <section className="rounded-xl border border-amber/35 bg-amber-soft/55 p-5">
              <div className="flex items-start gap-3">
                <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-amber-soft text-amber">
                  <Eye className="h-4 w-4" />
                </span>
                <div>
                  <h2 className="text-[14.5px] font-semibold text-ink">
                    {t("leader_readonly_title")}
                  </h2>
                  <p className="mt-1 text-[13px] leading-relaxed text-ink-2">
                    {t("leader_readonly_desc")}
                  </p>
                </div>
              </div>
            </section>
          )}

          <section className="rounded-xl border border-line bg-surface p-5">
            <h2 className="flex items-center gap-2 text-[15px] font-semibold text-ink">
              <Cpu className="h-4 w-4 text-accent" />
              {t("ai_box")}
            </h2>
            <p className="mt-2 text-[13.5px] leading-relaxed text-ink-2">{issue.summary}</p>
            <div className="mt-3.5 flex flex-wrap gap-1.5 border-t border-line pt-3 text-[12px]">
              <span className="rounded-md bg-accent-soft px-2 py-0.5 font-medium text-accent">
                {pickLang(cat.name, lang)}
              </span>
              {first?.ai_confidence != null && (
                <span className="rounded-md border border-line bg-surface-2 px-2 py-0.5 font-mono text-ink-2 tnum">
                  {t("confidence")}: {Math.round(first.ai_confidence * 100)}%
                </span>
              )}
              <span className="rounded-md border border-line bg-surface-2 px-2 py-0.5 font-mono text-ink-2">
                {t("ai_model")}: {modelName}
              </span>
              <span className="rounded-md border border-line bg-surface-2 px-2 py-0.5 font-mono text-ink-2">
                {t("channel")}: {channelLabel(issue.channel)}
              </span>
            </div>
          </section>

          <section className="overflow-hidden rounded-xl border border-line bg-surface">
            <div className="h-56">
              <CityMap
                interactive={false}
                zoom={15}
                center={[issue.lat, issue.lng]}
                issues={[
                  {
                    ...issue,
                    title: "",
                    due_at: issue.due_at.toISOString(),
                  } as never,
                ]}
              />
            </div>
          </section>

          <section className="rounded-xl border border-line bg-surface p-5">
            <Timeline events={events} lang={lang} />
          </section>
        </aside>
      </div>
    </div>
  );
}
