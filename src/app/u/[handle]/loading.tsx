export default function ProfileLoading() {
  return (
    <div
      className="min-h-dvh bg-[#111214] px-safe py-6"
      aria-busy="true"
      aria-label="Loading shelf"
    >
      <div className="mx-auto max-w-6xl animate-pulse space-y-8">
        <div className="flex h-12 items-center justify-between border-b border-white/[0.06] pb-3">
          <div className="h-5 w-28 rounded bg-white/[0.06]" />
          <div className="h-8 w-44 rounded bg-white/[0.06]" />
        </div>
        <div className="h-24 border-b border-white/[0.06]" />
        <div className="grid gap-10 lg:grid-cols-[300px_1fr]">
          <div className="hidden h-[380px] bg-white/[0.03] lg:block" />
          <div className="space-y-10">
            {Array.from({ length: 2 }).map((_, row) => (
              <div key={row} className="space-y-4">
                <div className="grid grid-cols-2 gap-6 lg:grid-cols-3">
                  {Array.from({ length: 3 }).map((__, col) => (
                    <div key={col} className="h-44 bg-white/[0.03]" />
                  ))}
                </div>
                <div className="h-px w-full bg-white/[0.08]" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
