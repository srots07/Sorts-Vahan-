import { env } from "@/lib/env";

const FROM = "Sorts Vahan <no-reply@sortsvahan.in>";

/** Escape user-supplied text before putting it in an email's HTML. */
export function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

/** Simple branded wrapper; `bodyHtml` must already be escaped. */
export function emailLayout(title: string, bodyHtml: string): string {
  return `<div style="font-family:sans-serif;max-width:560px;margin:auto;padding:24px;border:1px solid #e2e8f0;border-radius:12px;color:#0f172a">
  <h2 style="margin:0 0 12px">Sorts Vahan</h2>
  <h3 style="margin:0 0 12px">${escapeHtml(title)}</h3>
  ${bodyHtml}
  <p style="font-size:12px;color:#94a3b8;margin-top:24px">You are receiving this because of an action on sortsvahan.in.</p>
</div>`;
}

export type SendResult = { delivered: boolean; provider: "resend" | "console" };

/**
 * Sends an email through Resend when RESEND_API_KEY is set. Without it (development) the email is printed to the
 * server console and `delivered` is false, so callers never mark something as "sent" when it wasn't.
 */
export async function sendEmail(opts: { to: string; subject: string; html: string; replyTo?: string }): Promise<SendResult> {
  if (!env.RESEND_API_KEY) {
    console.info(`[mail:console] to=${opts.to} subject="${opts.subject}"`);
    return { delivered: false, provider: "console" };
  }
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: FROM, to: [opts.to], subject: opts.subject, html: opts.html, ...(opts.replyTo ? { reply_to: opts.replyTo } : {}) }),
    });
    if (!res.ok) {
      console.error("[mail:resend] failed", res.status, await res.text().catch(() => ""));
      return { delivered: false, provider: "resend" };
    }
    return { delivered: true, provider: "resend" };
  } catch (err) {
    console.error("[mail:resend] error", err);
    return { delivered: false, provider: "resend" };
  }
}
