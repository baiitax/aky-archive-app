export default function ProjectsLoading() {
  return (
    <div className="shell py-12" aria-busy="true" aria-label="Loading projects">
      <div className="skeleton h-4 w-40 rounded" />
      <div className="skeleton mt-4 h-12 w-72 max-w-full rounded-lg" />
      <div className="mt-10 grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="skeleton h-64 rounded-2xl lg:col-span-1" />
        <div className="skeleton h-64 rounded-2xl lg:col-span-2" />
      </div>
      <div className="skeleton mt-6 h-24 rounded-2xl" />
      <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="skeleton aspect-[16/20] rounded-2xl" />
        ))}
      </div>
    </div>
  );
}
