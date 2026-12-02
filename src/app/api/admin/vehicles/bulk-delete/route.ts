import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/rbac";
import { errorResponse } from "@/lib/http-error";
import { revalidateCatalog } from "@/lib/catalog";

const Body = z.object({
  ids: z.array(z.string().min(1).max(64)).min(1, "Select at least one model").max(1000, "At most 1,000 models per request"),
});

/** Soft-deletes many models at once (removes them from the live site), so it needs the publish permission. */
export async function POST(req: NextRequest) {
  let session;
  try {
    session = await requirePermission("vehicles.publish");
  } catch (err) {
    return errorResponse(err);
  }

  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid request" }, { status: 400 });
  }

  const res = await prisma.model.updateMany({
    where: { id: { in: parsed.data.ids }, deletedAt: null },
    data: { deletedAt: new Date() },
  });

  await prisma.auditLog.create({
    data: {
      userId: session.userId,
      action: "BULK_DELETE",
      entity: "Model",
      entityId: "bulk",
      diff: { count: res.count, ids: parsed.data.ids.slice(0, 20) },
    },
  });

  revalidateCatalog("models");
  revalidatePath("/");
  revalidatePath("/new-cars");
  revalidatePath("/new-bikes");
  revalidatePath("/new-trucks");
  revalidatePath("/electric");
  revalidatePath("/scooters");
  revalidatePath("/just-launched");
  revalidatePath("/upcoming-cars");
  revalidatePath("/upcoming-bikes");

  return NextResponse.json({ ok: true, count: res.count });
}
