import Link from "next/link";
import { getLang } from "@/lib/lang";
import { t } from "@/lib/i18n";
import { findByCode } from "@/app/actions";
import { sql, ready } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function TrackLookup({ searchParams }: { searchParams: Promise<{ nf?: string }> }) {
  const lang = await getLang();
  const tt = t(lang);
  const { nf } = await searchParams;
  await ready();
  const samples = await sql<{ code: string }[]>`
    select distinct on (i.status) r.code from reports r join issues i on i.id = r.issue_id
    where r.is_demo and i.status in ('in_progress','resolved') order by i.status, r.id limit 2`;
  return (
    <div className="mx-auto max-w-xl px-5 py-14">
      <h1 className="font-display text-[30px] font-semibold tracking-[-0.02em]">{tt("track_title")}</h1>
      <p className="mt-3 text-[16px] text-ink-2">{tt("track_lead")}</p>
      <form action={findByCode} className="mt-8 flex gap-2">
        <label htmlFor="code" className="sr-only">{tt("track_code")}</label>
        <input
          id="code"
          name="code"
          required
          placeholder="MJ-XXXXXX"
          autoCapitalize="characters"
          className="min-w-0 flex-1 rounded-xl border border-line bg-card px-4 py-3 font-display text-[16px] tracking-wider uppercase placeholder:text-[#9aa6b8] focus:border-cobalt focus:outline-none focus:ring-4 focus:ring-cobalt/10"
        />
        <button className="rounded-xl bg-cobalt px-5 py-3 text-[15px] font-semibold text-white hover:bg-cobalt-deep">
          {tt("track_find")}
        </button>
      </form>
      {nf && <p role="alert" className="mt-4 rounded-xl bg-pom-soft px-4 py-3 text-[14px] text-pom">{tt("track_notfound")}</p>}
      {samples.length > 0 && (
        <p className="mt-6 text-[14px] text-muted">
          {tt("track_try")}{" "}
          {samples.map((s, i) => (
            <span key={s.code}>
              {i > 0 && ", "}
              <Link href={`/track/${s.code}`} className="font-medium text-cobalt hover:underline">{s.code}</Link>
            </span>
          ))}
        </p>
      )}
    </div>
  );
}
