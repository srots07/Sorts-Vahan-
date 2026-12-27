/** Body text given to an imported draft. */
export function sourceCredit(kind: string, source: string): string {
  return kind === "VIDEO" ? `This video was published by ${source} on YouTube.` : `This story was first published by ${source}.`;
}

/**
 * True while an imported story still has only the publisher's headline and excerpt. Such a page repeats someone else's
 * content, so it stays out of search results and the sitemap until an editor writes our own text in the body.
 */
export function isExcerptOnly(a: { kind: string; sourceName: string | null; bodyMDX: string }): boolean {
  return a.sourceName !== null && a.bodyMDX.trim() === sourceCredit(a.kind, a.sourceName);
}
