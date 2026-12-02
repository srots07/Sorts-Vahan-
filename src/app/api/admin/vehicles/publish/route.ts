import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/rbac";
import { isTwoFaValid, REQUIRE_ADMIN_2FA } from "@/lib/auth";
import { extractRequestMeta } from "@/lib/audit";
import { revalidateCatalog } from "@/lib/catalog";
import { LISTING_PATHS, publishModels } from "@/modules/catalog/publish";

const Body = z.object({ ids: z.array(z.string().min(1).max(64)).min(1, "Select at least one model").max(1000, "At most 1,000 models per request") });

/** POST { ids } — publish selected DRAFT models. See src/modules/catalog/publish.ts. */
export async function POST(req: NextRequest) {
  let session;
  try {
    session = await requirePermission("vehicles.publish");
  } catch (e) {
    const unauth = e instanceof Error && e.message.startsWith("Unauthorized");
    return NextResponse.json({ error: unauth ? "Please log in again." : "You don't have permission to publish vehicles." }, { status: unauth ? 401 : 403 });
  }
  // Admin 2FA is mandatory: publishing changes the public site, so a password-only session isn't enough.
  if (REQUIRE_ADMIN_2FA && !isTwoFaValid(session)) return NextResponse.json({ error: "Finish two-factor setup before publishing." }, { status: 403 });

  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid request" }, { status: 400 });

  try {
    const result = await publishModels(prisma, { ids: parsed.data.ids, userId: session.userId, ...extractRequestMeta(req) });
    if (result.published) {
      revalidateCatalog("models");
      for (const p of [...LISTING_PATHS, ...result.segments]) revalidatePath(p);
    }
    const { published, launched, upcoming, skipped } = result;
    return NextResponse.json({ ok: true, published, launched, upcoming, skipped });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Publishing failed" }, { status: 409 });
  }
}
