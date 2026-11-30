import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireStaffSession } from "@/lib/rbac";
import { recordAudit } from "@/lib/audit";
import { HttpError, errorResponse } from "@/lib/http-error";
import { maskEmail, maskPhone } from "@/lib/mask";
import { CONTACT_STATUSES, CONTACT_TOPICS, type ContactTopic } from "@/lib/contact";

/** Which team reads which contact topic. */
const TOPIC_PERMISSION: Record<ContactTopic, string> = {
  ADVERTISING: "ads.manage",
  DEALER: "dealers.manage",
  SUPPORT: "customers.view",
  DATA_CORRECTION: "customers.view",
  OTHER: "customers.view",
};

async function inboxAccess() {
  const ctx = await requireStaffSession();
  const topics = CONTACT_TOPICS.filter((t) => ctx.permissions.has(TOPIC_PERMISSION[t]));
  if (!topics.length) throw new HttpError(403, "Forbidden: you need customer, dealer or ads permissions to read the inbox.");
  return { ...ctx, topics };
}

/** GET ?status= — messages from the Contact / Advertise forms for the topics you handle. */
export async function GET(req: NextRequest) {
  try {
    const { permissions, topics } = await inboxAccess();
    const status = req.nextUrl.searchParams.get("status");
    const rows = await prisma.contactMessage.findMany({
      where: { topic: { in: [...topics] }, ...(status && (CONTACT_STATUSES as readonly string[]).includes(status) ? { status } : {}) },
      orderBy: { createdAt: "desc" },
      take: 200,
    });
    const canSeePii = permissions.has("customer.pii.view");
    return NextResponse.json({
      topics,
      messages: rows.map((m) => {
        // Business enquiries (ads, dealers) are business contacts; customer messages are personal data.
        const personal = m.topic !== "ADVERTISING" && m.topic !== "DEALER";
        const mask = personal && !canSeePii;
        return {
          id: m.id,
          topic: m.topic,
          name: m.name,
          email: mask ? maskEmail(m.email) : m.email,
          phone: m.phone ? (mask ? maskPhone(m.phone) : m.phone) : null,
          company: m.company,
          message: m.message,
          status: m.status,
          fromAccount: Boolean(m.userId),
          createdAt: m.createdAt.toISOString(),
          handledAt: m.handledAt?.toISOString() ?? null,
        };
      }),
    });
  } catch (err) {
    return errorResponse(err);
  }
}

const PatchSchema = z.object({ id: z.string().min(1), status: z.enum(CONTACT_STATUSES) });

/** PATCH { id, status } — mark a message in progress / closed. */
export async function PATCH(req: NextRequest) {
  try {
    const { session, topics } = await inboxAccess();
    const parsed = PatchSchema.safeParse(await req.json());
    if (!parsed.success) return NextResponse.json({ error: "id and a valid status are required" }, { status: 400 });
    const msg = await prisma.contactMessage.findUnique({ where: { id: parsed.data.id }, select: { topic: true } });
    if (!msg || !(topics as readonly string[]).includes(msg.topic)) return NextResponse.json({ error: "Message not found" }, { status: 404 });
    await prisma.contactMessage.update({
      where: { id: parsed.data.id },
      data: { status: parsed.data.status, handledBy: session.userId, handledAt: new Date() },
    });
    await recordAudit({ userId: session.userId, action: `INBOX_${parsed.data.status}`, entity: "ContactMessage", entityId: parsed.data.id, req });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return errorResponse(err);
  }
}
