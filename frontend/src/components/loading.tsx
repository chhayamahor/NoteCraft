export function Loading({ label = "Loading your notes…" }: { label?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-20 text-sm text-[#6B7280] dark:text-[#9CA3AF]">
      <span className="h-5 w-5 animate-spin rounded-full border-2 border-[#E2E8F0] border-t-[#145A43] dark:border-[#1F352E] dark:border-t-[#10B981]" />
      <span>{label}</span>
    </div>
  );
}

export function DashboardSkeleton() {
  return (
    <div className="space-y-6 y-6" aria-label="Loading notes">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {[0, 1, 2].map((item) => (
          <div
            key={item}
            className="nf-card animate-pulse rounded-2xl p-5"
          >
            <div className="flex items-center justify-between">
              <div className="h-3.5 w-24 rounded-md bg-[#E2E8F0] dark:bg-[#1F352E]" />
              <div className="h-8 w-8 rounded-xl bg-[#F5F3FF] dark:bg-[#172924]" />
            </div>
            <div className="mt-4 h-7 w-14 rounded-lg bg-[#E2E8F0] dark:bg-[#1F352E]" />
            <div className="mt-2 h-3 w-28 rounded-md bg-[#F5F3FF] dark:bg-[#172924]" />
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {[0, 1, 2, 3].map((card) => (
          <div
            key={card}
            className="nf-card flex min-h-[210px] animate-pulse flex-col rounded-2xl p-5"
          >
            <div className="flex items-center justify-between">
              <div className="h-6 w-20 rounded-full bg-[#F5F3FF] dark:bg-[#172924]" />
              <div className="h-5 w-14 rounded-md bg-[#F5F3FF] dark:bg-[#172924]" />
            </div>
            <div className="mt-4 h-5 w-3/4 rounded-lg bg-[#E2E8F0] dark:bg-[#1F352E]" />
            <div className="mt-3 space-y-2">
              <div className="h-3.5 w-full rounded bg-[#F5F3FF] dark:bg-[#172924]" />
              <div className="h-3.5 w-5/6 rounded bg-[#F5F3FF] dark:bg-[#172924]" />
              <div className="h-3.5 w-2/3 rounded bg-[#F5F3FF] dark:bg-[#172924]" />
            </div>
            <div className="mt-auto flex items-center justify-between border-t border-[#E2E8F0] pt-3.5 dark:border-[#1F352E]">
              <div className="h-3 w-20 rounded bg-[#F5F3FF] dark:bg-[#172924]" />
              <div className="h-3 w-12 rounded bg-[#E2E8F0] dark:bg-[#1F352E]" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
