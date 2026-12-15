export default function AdminLoading() {
  return (
    <div className="space-y-6 animate-pulse" aria-busy="true">
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_400px]">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div key={idx} className="rounded-xl border border-line bg-surface p-4">
              <div className="h-3.5 w-24 rounded bg-surface-2" />
              <div className="mt-3 h-7 w-16 rounded bg-surface-2" />
            </div>
          ))}
        </div>
        <div className="rounded-xl border border-line bg-surface p-5">
          <div className="h-4 w-44 rounded bg-surface-2" />
          <div className="mt-4 space-y-2.5">
            <div className="h-3.5 w-full rounded bg-surface-2" />
            <div className="h-3.5 w-5/6 rounded bg-surface-2" />
            <div className="h-3.5 w-4/5 rounded bg-surface-2" />
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-line bg-surface p-5">
        <div className="flex flex-wrap gap-2 border-b border-line pb-4">
          {Array.from({ length: 5 }).map((_, idx) => (
            <div key={idx} className="h-8 w-24 rounded-lg bg-surface-2" />
          ))}
        </div>
        <div className="mt-4 space-y-3">
          {Array.from({ length: 8 }).map((_, idx) => (
            <div key={idx} className="flex items-center justify-between gap-4 border-b border-line/60 pb-3 last:border-0">
              <div className="space-y-1.5">
                <div className="h-4 w-72 rounded bg-surface-2" />
                <div className="h-3 w-40 rounded bg-surface-2" />
              </div>
              <div className="h-6 w-20 rounded-full bg-surface-2" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
