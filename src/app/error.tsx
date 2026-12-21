"use client";

import { useEffect } from "react";
import Link from "next/link";

export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div role="alert" className="container-sv py-20 text-center space-y-4">
      <h1 className="font-display font-bold text-2xl">Something went wrong</h1>
      <p className="text-sm text-muted">We couldn&apos;t load this page. Please try again.</p>
      <div className="flex flex-wrap justify-center gap-3 pt-2 text-sm font-semibold">
        <button type="button" onClick={() => retry()} className="rounded-lg bg-cobalt hover:bg-cobalt-hover text-white px-5 py-3">
          Try again
        </button>
        <Link href="/" className="rounded-lg border border-border bg-surface hover:bg-surface-2 px-5 py-3">Go to home</Link>
      </div>
    </div>
  );
}
