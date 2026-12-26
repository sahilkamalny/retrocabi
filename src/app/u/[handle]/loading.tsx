export default function ProfileLoading() {
  return (
    <div className="min-h-dvh bg-[#0A0F1F] px-safe py-6" aria-busy="true" aria-label="Loading trophy cabinet">
      <div className="mx-auto max-w-7xl animate-pulse space-y-6">
        <div className="flex h-12 items-center justify-between">
          <div className="h-7 w-36 rounded-lg bg-white/8" />
          <div className="h-9 w-56 rounded-full bg-white/8" />
        </div>
        <div className="h-32 rounded-2xl border border-white/8 bg-[#0E162B]/80" />
        <div className="grid gap-6 lg:grid-cols-[360px_1fr]">
          <div className="hidden h-[460px] rounded-2xl border border-white/8 bg-[#0E162B]/70 lg:block" />
          <div className="space-y-8">
            {Array.from({ length: 2 }).map((_, row) => (
              <div key={row} className="space-y-3">
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
                  {Array.from({ length: 4 }).map((__, col) => (
                    <div key={col} className="h-44 rounded-xl bg-white/6" />
                  ))}
                </div>
                <div className="h-2.5 w-full rounded-full bg-white/10" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
