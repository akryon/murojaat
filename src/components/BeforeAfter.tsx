/* eslint-disable @next/next/no-img-element */

// Evidence that the work was done: the citizen's photo next to the agency's.
export function BeforeAfter({ before, after, labels }: { before: string | null; after: string; labels: { before: string; after: string } }) {
  return (
    <div className={`grid gap-3 ${before ? "sm:grid-cols-2" : "max-w-sm"}`}>
      {before && (
        <figure>
          <img src={before} alt={labels.before} className="aspect-[4/3] w-full rounded-xl object-cover" />
          <figcaption className="mt-2 flex items-center gap-2 text-[13px] font-medium text-pom">
            <span className="h-2 w-2 rounded-full bg-pom" /> {labels.before}
          </figcaption>
        </figure>
      )}
      <figure>
        <img src={after} alt={labels.after} className="aspect-[4/3] w-full rounded-xl object-cover" />
        <figcaption className="mt-2 flex items-center gap-2 text-[13px] font-medium text-tile">
          <span className="h-2 w-2 rounded-full bg-tile" /> {labels.after}
        </figcaption>
      </figure>
    </div>
  );
}
