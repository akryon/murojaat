/* eslint-disable @next/next/no-img-element */

// Evidence that the work was done: the citizen's photo next to the agency's.
export function BeforeAfter({ before, after, labels }: { before: string | null; after: string; labels: { before: string; after: string } }) {
  return (
    <div className={`grid gap-3 ${before ? "sm:grid-cols-2" : "max-w-sm"}`}>
      {before && (
        <figure className="overflow-hidden rounded-xl border border-line bg-surface-2 p-2">
          <img src={before} alt={labels.before} className="aspect-[4/3] w-full rounded-lg object-cover" />
          <figcaption className="mt-2 flex items-center gap-2 px-1 text-[13px] font-medium text-crimson">
            <span className="h-2 w-2 rounded-full bg-crimson" /> {labels.before}
          </figcaption>
        </figure>
      )}
      <figure className="overflow-hidden rounded-xl border border-line bg-surface-2 p-2">
        <img src={after} alt={labels.after} className="aspect-[4/3] w-full rounded-lg object-cover" />
        <figcaption className="mt-2 flex items-center gap-2 px-1 text-[13px] font-medium text-accent">
          <span className="h-2 w-2 rounded-full bg-accent" /> {labels.after}
        </figcaption>
      </figure>
    </div>
  );
}
