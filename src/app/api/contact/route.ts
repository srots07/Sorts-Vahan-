import { NextRequest, NextResponse, after } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { env } from "@/lib/env";
import { emailLayout, escapeHtml, sendEmail } from "@/lib/mailer";
import { rateLimit } from "@/modules/pricing/server/http";
import { PUBLIC_CONTACT_TOPICS, CONTACT_TOPIC_LABELS } from "@/lib/contact";

const ContactSchema = z.object({
  topic: z.enum(PUBLIC_CONTACT_TOPICS),
  name: z.string().trim().min(2, "Please enter your name").max(80),
  email: z.string().trim().email("Enter a valid email address").max(120),
  phone: z
    .string()
    .trim()
    .optional()
    .transform((v) => (v ? v : undefined))
    .refine((v) => !v || /^[0-9+\-\s]{8,20}$/.test(v), "Enter a valid phone number"),
  company: z.string().trim().max(120).optional(),
  message: z.string().trim().min(10, "Please write at least 10 characters").max(3000),
  /** Honeypot: real people never fill this hidden field. */
  website: z.string().optional(),
  consent: z.literal(true, { message: "Please agree to be contacted about this message" }),
});

/** POST — Contact form → Admin → Inbox. */
export async function POST(req: NextRequest) {
  const limited = await rateLimit(req, "contact", 5, 600);
  if (limited) return limited;

  const parsed = ContactSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Please check the form" }, { status: 400 });
  }
  const d = parsed.data;
  // Bots fill every field: pretend success, store nothing.
  if (d.website) return NextResponse.json({ ok: true });

  const session = await getSession();
  // Team copy (optional): reply-to is the sender, so the team can answer from their mail client.
  if (env.SUPPORT_EMAIL) {
    const to = env.SUPPORT_EMAIL;
    after(() =>
      sendEmail({
        to,
        replyTo: d.email,
        subject: `[${CONTACT_TOPIC_LABELS[d.topic]}] ${d.name}${d.company ? ` (${d.company})` : ""}`,
        html: emailLayout(
          CONTACT_TOPIC_LABELS[d.topic],
          `<p><strong>${escapeHtml(d.name)}</strong> · ${escapeHtml(d.email)}${d.phone ? ` · ${escapeHtml(d.phone)}` : ""}${d.company ? ` · ${escapeHtml(d.company)}` : ""}</p>
           <p style="white-space:pre-wrap">${escapeHtml(d.message)}</p>
           <p>Also in Admin → Inbox.</p>`,
        ),
      }).then(() => undefined),
    );
  }
  const msg = await prisma.contactMessage.create({
    data: {
      topic: d.topic,
      name: d.name,
      email: d.email.toLowerCase(),
      phone: d.phone ?? null,
      company: d.company || null,
      message: d.message,
      userId: session?.userId ?? null,
    },
    select: { id: true },
  });
  return NextResponse.json({ ok: true, id: msg.id });
}
