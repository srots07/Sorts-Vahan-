import { prisma } from "@/lib/prisma";
import { env } from "@/lib/env";
import { getModelUrl } from "@/lib/utils";
import { emailLayout, escapeHtml, sendEmail } from "@/lib/mailer";

/**
 * Emails everyone who asked "notify me when it launches" for models that are now LAUNCHED (live on the site).
 * Each alert is sent once (notifiedAt). SMS / WhatsApp alerts wait until an SMS provider is configured.
 */
export async function sendDueLaunchAlerts(limit = 300) {
  const due = await prisma.launchAlert.findMany({
    where: { notifiedAt: null, email: { not: null }, channel: "EMAIL", model: { status: "LAUNCHED", deletedAt: null } },
    include: { model: { select: { name: true, slug: true, type: true, brand: { select: { name: true, slug: true } } } } },
    orderBy: { createdAt: "asc" },
    take: limit,
  });
  const base = env.NEXT_PUBLIC_SITE_URL.replace(/\/$/, "");
  let sent = 0;
  let failed = 0;
  for (const a of due) {
    const name = `${a.model.brand.name} ${a.model.name}`;
    const url = `${base}${getModelUrl(a.model.type, a.model.brand.slug, a.model.slug)}`;
    const res = await sendEmail({
      to: a.email!,
      subject: `${name} has launched`,
      html: emailLayout(
        `${name} is here`,
        `<p>You asked us to tell you when the <strong>${escapeHtml(name)}</strong> launches in India. It's now live with prices, specs and photos.</p>
         <p><a href="${escapeHtml(url)}" style="display:inline-block;padding:10px 18px;background:#1d4ed8;color:#fff;text-decoration:none;border-radius:8px;font-weight:600">See price &amp; variants</a></p>`,
      ),
    });
    if (res.delivered) {
      await prisma.launchAlert.update({ where: { id: a.id }, data: { notifiedAt: new Date() } });
      sent++;
    } else failed++;
  }
  return { due: due.length, sent, failed, emailConfigured: Boolean(env.RESEND_API_KEY) };
}
