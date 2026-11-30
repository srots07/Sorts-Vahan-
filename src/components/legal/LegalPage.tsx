"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowUp, Printer } from "lucide-react";
import type { LegalBlock, LegalDoc } from "@/content/legal/types";
import { t, type Locale } from "@/lib/i18n";

const DATE_FMT = new Intl.DateTimeFormat("en-IN", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

function formatLegalDate(value: string): React.ReactNode {
  const trimmed = value.trim();
  if (!trimmed || trimmed.includes("{{")) {
    return (
      <span className="inline-flex items-center rounded bg-amber-500/20 border border-amber-500/40 px-1.5 py-0.5 text-[11px] font-mono font-semibold text-amber-800 dark:text-amber-200">
        [not set]
      </span>
    );
  }
  const d = new Date(trimmed);
  if (Number.isNaN(d.getTime())) return trimmed;
  return DATE_FMT.format(d);
}

function renderInlineRichText(text: string, docKind: "terms" | "privacy"): React.ReactNode[] {
  const tokenRe =
    /(\*\*[^*]+\*\*|[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}|\{\{[A-Z0-9_]+\}\}|Privacy policy|Terms of use|Credits & licences)/g;
  const parts: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let key = 0;

  while ((match = tokenRe.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index));
    }
    const token = match[0];
    if (token.startsWith("{{") && token.endsWith("}}")) {
      parts.push(
        <span
          key={key++}
          className="inline-flex items-center rounded bg-amber-500/20 border border-amber-500/40 px-1.5 py-0.5 text-[12px] font-mono font-semibold text-amber-800 dark:text-amber-200"
          title={`Unfilled placeholder: ${token}`}
        >
          [not set]
        </span>,
      );
    } else if (token.startsWith("**") && token.endsWith("**")) {
      parts.push(
        <strong key={key++} className="font-semibold text-foreground">
          {token.slice(2, -2)}
        </strong>,
      );
    } else if (token.includes("@")) {
      parts.push(
        <a key={key++} href={`mailto:${token}`} className="text-cobalt font-medium hover:underline break-all">
          {token}
        </a>,
      );
    } else if (token === "Privacy policy" && docKind === "terms") {
      parts.push(
        <Link key={key++} href="/privacy" className="text-cobalt font-medium hover:underline">
          Privacy policy
        </Link>,
      );
    } else if (token === "Terms of use" && docKind === "privacy") {
      parts.push(
        <Link key={key++} href="/terms" className="text-cobalt font-medium hover:underline">
          Terms of use
        </Link>,
      );
    } else if (token === "Credits & licences") {
      parts.push(
        <Link key={key++} href="/credits" className="text-cobalt font-medium hover:underline">
          Credits &amp; licences
        </Link>,
      );
    } else {
      parts.push(token);
    }
    lastIndex = tokenRe.lastIndex;
  }

  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }
  return parts;
}

function renderBlock(block: LegalBlock, idx: number, docKind: "terms" | "privacy") {
  if (block.type === "p") {
    return (
      <p key={idx} className="text-[16px] leading-[1.7] text-muted max-w-[72ch]">
        {renderInlineRichText(block.text, docKind)}
      </p>
    );
  }
  if (block.type === "ul") {
    return (
      <ul key={idx} className="list-disc pl-6 space-y-2 text-[16px] leading-[1.7] text-muted max-w-[72ch]">
        {block.items.map((item, i) => (
          <li key={i}>{renderInlineRichText(item, docKind)}</li>
        ))}
      </ul>
    );
  }
  return (
    <div
      key={idx}
      className="rounded-xl border-l-4 border-cobalt bg-cobalt/10 dark:bg-cobalt/20 px-4 py-3.5 text-[15px] leading-[1.65] text-foreground max-w-[72ch]"
    >
      {renderInlineRichText(block.text, docKind)}
    </div>
  );
}

export function LegalPage({
  doc,
  locale,
  showPlaceholderBanner,
}: {
  doc: LegalDoc;
  locale: Locale;
  showPlaceholderBanner: boolean;
}) {
  const [activeId, setActiveId] = useState<string>(doc.sections[0]?.id ?? "");
  const tocRefs = useRef<Record<string, HTMLAnchorElement | null>>({});

  useEffect(() => {
    const els = doc.sections
      .map((s) => document.getElementById(s.id))
      .filter((el): el is HTMLElement => Boolean(el));
    if (els.length === 0) return;

    const obs = new IntersectionObserver(
      (entries) => {
        const visible = entries.find((e) => e.isIntersecting);
        if (visible?.target.id) {
          setActiveId(visible.target.id);
        }
      },
      { rootMargin: "-15% 0px -70% 0px", threshold: 0 },
    );

    for (const el of els) obs.observe(el);
    return () => obs.disconnect();
  }, [doc.sections]);

  useEffect(() => {
    if (!activeId) return;
    tocRefs.current[activeId]?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [activeId]);

  return (
    <div id="top" className="container-sv py-10">
      {showPlaceholderBanner && (
        <div className="no-print mb-6 rounded-xl border border-amber-500/40 bg-amber-500/15 px-4 py-2.5 text-xs font-semibold text-amber-800 dark:text-amber-200">
          {t(locale, "legalPlaceholdersBanner")}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Main Legal Document Card */}
        <article className="lg:col-span-8 rounded-[24px] border border-border bg-surface p-6 md:p-10 space-y-6">
          <nav aria-label="Breadcrumb" className="no-print text-xs text-muted">
            <Link href="/" className="hover:text-accent">
              {t(locale, "home")}
            </Link>{" "}
            <span aria-hidden="true">/</span> {doc.title}
          </nav>

          <header className="space-y-3 border-b border-border pb-5">
            <h1 className="font-display font-extrabold text-3xl md:text-4xl text-foreground">
              {doc.title}
            </h1>
            <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-muted">
              <span className="flex flex-wrap items-center gap-1.5">
                <span>{t(locale, "lastUpdated")}:</span>
                <span className="font-medium text-foreground/85">{formatLegalDate(doc.lastUpdated)}</span>
                <span aria-hidden="true">·</span>
                <span>{t(locale, "effective")}:</span>
                <span className="font-medium text-foreground/85">{formatLegalDate(doc.effectiveDate)}</span>
              </span>
              <button
                type="button"
                onClick={() => window.print()}
                className="no-print inline-flex items-center gap-1.5 font-semibold text-cobalt hover:underline"
              >
                <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t(locale, "printSavePdf")}</span>
              </button>
            </div>
          </header>

          <p className="text-[16px] leading-[1.7] text-muted max-w-[72ch]">
            {renderInlineRichText(doc.intro, doc.kind)}
          </p>

          {/* Mobile / Tablet Collapsible TOC */}
          <details className="no-print lg:hidden rounded-xl border border-border bg-surface-2 px-4 py-3 text-sm">
            <summary className="font-display font-bold cursor-pointer text-foreground">
              {t(locale, "onThisPage")}
            </summary>
            <ol className="mt-3 space-y-1.5 text-xs text-muted list-decimal pl-5">
              {doc.sections.map((s) => (
                <li key={s.id}>
                  <a href={`#${s.id}`} className="hover:text-cobalt hover:underline">
                    {s.title}
                  </a>
                </li>
              ))}
            </ol>
          </details>

          {/* Numbered Sections */}
          <div className="space-y-8 pt-2 max-w-[72ch]">
            {doc.sections.map((section, idx) => (
              <section key={section.id} className="space-y-3">
                <h2
                  id={section.id}
                  className="scroll-mt-24 font-display font-bold text-xl md:text-2xl text-foreground"
                >
                  {idx + 1}. {section.title}
                </h2>
                <div className="space-y-3">
                  {section.body.map((block, bIdx) => renderBlock(block, bIdx, doc.kind))}
                </div>
              </section>
            ))}
          </div>

          <div className="no-print pt-6 border-t border-border flex items-center justify-between text-xs">
            <a href="#top" className="inline-flex items-center gap-1.5 font-semibold text-cobalt hover:underline">
              <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t(locale, "backToTop")}</span>
            </a>
            <Link
              href={doc.kind === "terms" ? "/privacy" : "/terms"}
              className="font-semibold text-muted hover:text-cobalt hover:underline"
            >
              {doc.kind === "terms" ? "Privacy policy →" : "Terms of use →"}
            </Link>
          </div>
        </article>

        {/* Desktop Sticky TOC */}
        <aside
          style={{ maxHeight: "calc(100vh - 6rem - 2rem)" }}
          className="no-print hidden lg:block lg:col-span-4 sticky top-24 overflow-y-auto rounded-[24px] border border-border bg-surface p-6 space-y-3"
        >
          <h2 className="font-display font-bold text-sm uppercase tracking-wider text-muted">
            {t(locale, "onThisPage")}
          </h2>
          <ol className="space-y-2 text-xs">
            {doc.sections.map((s, idx) => {
              const active = activeId === s.id;
              return (
                <li key={s.id}>
                  <a
                    ref={(el) => {
                      tocRefs.current[s.id] = el;
                    }}
                    href={`#${s.id}`}
                    className={`block py-1 pl-3 border-l-2 transition-colors ${
                      active
                        ? "border-cobalt text-cobalt font-semibold"
                        : "border-transparent text-muted hover:text-foreground hover:border-border"
                    }`}
                  >
                    {idx + 1}. {s.title}
                  </a>
                </li>
              );
            })}
          </ol>
        </aside>
      </div>
    </div>
  );
}
