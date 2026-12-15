export default function PublicLoading() {
  return (
    <div className="mx-auto max-w-6xl space-y-5 px-5 py-8">
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
        <div className="space-y-4">
          <div className="h-[290px] animate-pulse rounded-xl border border-line bg-surface" />
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-[84px] animate-pulse rounded-xl border border-line bg-surface" />
            ))}
          </div>
        </div>
        <div className="h-[460px] animate-pulse rounded-xl border border-line bg-surface" />
      </div>
      <div className="h-[220px] animate-pulse rounded-xl border border-line bg-surface" />
    </div>
  );
}
