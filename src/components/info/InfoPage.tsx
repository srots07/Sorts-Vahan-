import Link from "next/link";

/** Simple content page for footer links. */
export function InfoPage({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="container-sv py-10">
      <article className="mx-auto max-w-3xl rounded-[14px] border border-border bg-surface p-6 md:p-10 space-y-4">
        <nav aria-label="Breadcrumb" className="text-xs text-muted">
          <Link href="/" className="hover:text-accent">Home</Link> <span aria-hidden="true">/</span> {title}
        </nav>
        <h1 className="font-display font-extrabold text-3xl md:text-4xl">{title}</h1>
        <div className="space-y-4 text-sm leading-relaxed text-muted [&_strong]:text-foreground">{children}</div>
      </article>
    </div>
  );
}
