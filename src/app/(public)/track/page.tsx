import Link from "next/link";
import { Search } from "lucide-react";
import { getLang } from "@/lib/lang";
import { t } from "@/lib/i18n";
import { findByCode } from "@/app/actions";
import { sampleCodes } from "@/lib/queries-public";
import { STATUSES, formatIssueTitle, pickLang } from "@/lib/domain";

export const dynamic = "force-dynamic";

export default async function TrackLookup({ searchParams }: { searchParams: Promise<{ nf?: string }> }) {
  const lang = await getLang();
  const tt = t(lang);
  const { nf } = await searchParams;
  const samples = await sampleCodes();

  return (
    <div className="mx-auto max-w-xl px-5 py-10 lg:py-14">
      <div className="rounded-xl border border-line bg-surface p-6 sm:p-7">
        <h1 className="text-[24px] font-semibold tracking-[-0.025em] text-ink sm:text-[28px]">{tt("track_title")}</h1>
        <p className="mt-2 text-[14.5px] text-ink-2">{tt("track_lead")}</p>

        <form action={findByCode} className="mt-6 flex gap-2">
          <label htmlFor="code" className="sr-only">
            {tt("track_code")}
          </label>
          <div className="relative min-w-0 flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              id="code"
              name="code"
              required
              placeholder="MJ-XXXXXX"
              autoCapitalize="characters"
              className="w-full rounded-xl border border-line bg-surface-2 py-3 pl-10 pr-4 font-mono text-[15px] tracking-wider uppercase text-ink placeholder:text-muted/70 focus:border-accent focus:bg-surface focus:outline-none focus:ring-2 focus:ring-accent/15"
            />
          </div>
          <button
            type="submit"
            className="shrink-0 rounded-xl bg-accent px-5 py-3 text-[14.5px] font-semibold text-white transition-colors hover:bg-accent-hover"
          >
            {tt("track_find")}
          </button>
        </form>

        {nf && (
          <p role="alert" className="mt-4 rounded-xl border border-crimson/25 bg-crimson-soft px-4 py-3 text-[13.5px] font-medium text-crimson">
            {tt("track_notfound")}
          </p>
        )}

        {samples.length > 0 && (
          <div className="mt-6 border-t border-line pt-5">
            <p className="text-[12.5px] font-medium text-muted">{tt("track_try")}</p>
            <div className="mt-2.5 grid gap-2 sm:grid-cols-2">
              {samples.map((s) => (
                <Link
                  key={s.code}
                  href={`/track/${s.code}`}
                  className="group flex flex-col gap-1 rounded-lg border border-line bg-surface-2 p-3 transition-colors hover:border-accent"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[13.5px] font-semibold text-accent group-hover:underline">
                      {s.code}
                    </span>
                    <span
                      className={`rounded px-1.5 py-0.5 text-[11px] font-medium ${
                        s.status === "resolved"
                          ? "bg-accent-soft text-accent"
                          : "bg-amber-soft text-amber"
                      }`}
                    >
                      {pickLang(STATUSES[s.status], lang)}
                    </span>
                  </div>
                  <span className="truncate text-[12.5px] text-ink-2">
                    {formatIssueTitle(s, lang)}
                  </span>
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
