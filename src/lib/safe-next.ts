/**
 * Post-login redirect target from the `?next=` query parameter.
 * Only same-site paths are allowed ("/admin", "/hyundai-cars/creta?x=1"); anything that could leave the site
 * — absolute URLs, protocol-relative "//host", "/\host", control characters — falls back to `fallback`.
 */
export function safeNext(raw: string | null | undefined, fallback = "/"): string {
  if (!raw || raw.length > 512) return fallback;
  if (!raw.startsWith("/") || raw.startsWith("//") || raw.startsWith("/\\")) return fallback;
  if (/[\u0000-\u001f\u007f\\]/.test(raw)) return fallback;
  try {
    const u = new URL(raw, "http://sv.invalid");
    if (u.origin !== "http://sv.invalid") return fallback;
  } catch {
    return fallback;
  }
  return raw;
}
