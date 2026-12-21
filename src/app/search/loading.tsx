export default function SearchLoading() {
  return (
    <div role="status" aria-label="Loading search results" className="container-sv py-8 space-y-6">
      <div className="skeleton h-9 w-72 max-w-full rounded-lg" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 9 }, (_, i) => (
          <div key={i} className="skeleton h-24 rounded-[14px]" />
        ))}
      </div>
    </div>
  );
}
