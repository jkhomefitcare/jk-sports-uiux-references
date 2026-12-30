export default function TrainerLoading() {
  return (
    <div aria-busy="true" aria-label="Loading" className="space-y-4">
      <div className="h-8 w-44 animate-pulse rounded-lg bg-surface-container-high" />
      <div className="h-52 animate-pulse rounded-xl bg-surface-container-high" />
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="h-32 animate-pulse rounded-xl bg-surface-container-high" />
        <div className="h-32 animate-pulse rounded-xl bg-surface-container-high" />
      </div>
    </div>
  );
}
