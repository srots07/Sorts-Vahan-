import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/rbac";
import { revalidateCatalog } from "@/lib/catalog";
import { errorResponse } from "@/lib/http-error";

const Body = z.object({
  ids: z.array(z.string().min(1).max(64)).min(1, "Select at least one brand").max(500),
});

export async function POST(req: NextRequest) {
  try {
    const session = await requirePermission("vehicles.publish");
    const parsed = Body.safeParse(await req.json().catch(() => null));
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid request" }, { status: 400 });
    }

    const res = await prisma.brand.deleteMany({
      where: { id: { in: parsed.data.ids } },
    });

    await prisma.auditLog.create({
      data: {
        userId: session.userId,
        action: "BULK_DELETE",
        entity: "Brand",
        entityId: "bulk",
        diff: { count: res.count, ids: parsed.data.ids.slice(0, 20) },
      },
    });

    revalidateCatalog("brands", "models");
    revalidatePath("/");
    revalidatePath("/new-cars");
    revalidatePath("/new-bikes");
    revalidatePath("/new-trucks");

    return NextResponse.json({ ok: true, count: res.count });
  } catch (err) {
    return errorResponse(err);
  }
}

