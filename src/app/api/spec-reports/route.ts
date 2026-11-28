import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

const ReportSchema = z.object({
  modelId: z.string().min(1),
  field: z.string().min(2).max(80),
  message: z.string().min(5).max(500),
});

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const parsed = ReportSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid report" }, { status: 400 });
  }
  const report = await prisma.specReport.create({ data: parsed.data });
  return NextResponse.json({ ok: true, id: report.id });
}

