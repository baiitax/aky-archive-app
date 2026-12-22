export default function AdminLoading() {
  return (
    <div className="space-y-5" aria-busy="true" aria-label="Loading page">
      <div className="h-28 rounded-2xl bg-[var(--wb-surface)] animate-pulse ring-1 ring-black/5" />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-24 rounded-2xl bg-[var(--wb-surface)] animate-pulse ring-1 ring-black/5" />
        ))}
      </div>
      <div className="h-96 rounded-2xl bg-[var(--wb-surface)] animate-pulse ring-1 ring-black/5" />
    </div>
  );
}
