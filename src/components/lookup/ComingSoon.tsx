import Link from "next/link";
import { ExternalLink } from "lucide-react";

export function ComingSoon({ title, site }: { title: string; site: { href: string; name: string } }) {
  return (
    <div className="container-sv py-10">
      <div className="max-w-2xl mx-auto rounded-[24px] border border-border bg-surface p-6 md:p-10 text-center space-y-4">
        <span className="inline-block rounded-full border border-warning px-3 py-1 text-xs font-bold uppercase">Coming soon</span>
        <h1 className="font-display text-3xl font-extrabold">{title}</h1>
        <p className="text-sm text-muted">We are working on this service. Until then, you can check on the government&apos;s official website.</p>
        <a href={site.href} target="_blank" rel="noopener noreferrer" className="h-12 px-6 rounded-full bg-cta text-white text-sm font-semibold inline-flex items-center gap-2 hover:brightness-110">
          Open {site.name} <ExternalLink className="w-4 h-4" aria-hidden="true" />
        </a>
        <p>
          <Link href="/" className="text-sm font-semibold text-accent hover:underline">
            Back to home
          </Link>
        </p>
      </div>
    </div>
  );
}
