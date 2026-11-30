import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { rateLimit } from "@/modules/pricing/server/http";

const ReportSchema = z.object({
  modelId: z.string().min(1),
  field: z.string().trim().min(2).max(80),
  message: z.string().trim().min(5).max(500),
});

/** "Report a spec error" on a model page → Admin → Leads & Moderation → Open spec reports. */
export async function POST(req: NextRequest) {
  const limited = await rateLimit(req, "spec-report", 5, 600);
  if (limited) return limited;

  const parsed = ReportSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Please describe the problem (at least 5 characters)." }, { status: 400 });
  }
  const model = await prisma.model.findFirst({
    where: { id: parsed.data.modelId, deletedAt: null, status: { not: "DRAFT" } },
    select: { id: true },
  });
  if (!model) return NextResponse.json({ error: "Model not found" }, { status: 404 });

  const report = await prisma.specReport.create({ data: parsed.data });
  return NextResponse.json({ ok: true, id: report.id });
}
