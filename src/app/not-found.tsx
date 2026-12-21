import Link from "next/link";

export const metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <div className="container-sv py-20 text-center space-y-4">
      <p className="font-display font-extrabold text-6xl text-cobalt">404</p>
      <h1 className="font-display font-bold text-2xl">We couldn&apos;t find that page</h1>
      <p className="text-sm text-muted">The link may be old, or the vehicle may have been renamed.</p>
      <div className="flex flex-wrap justify-center gap-3 pt-2 text-sm font-semibold">
        <Link href="/" className="rounded-lg bg-cobalt hover:bg-cobalt-hover text-white px-5 py-3">Go to home</Link>
        <Link href="/new-cars" className="rounded-lg border border-border bg-surface hover:bg-surface-2 px-5 py-3">Browse new cars</Link>
        <Link href="/search" className="rounded-lg border border-border bg-surface hover:bg-surface-2 px-5 py-3">Search</Link>
      </div>
    </div>
  );
}
