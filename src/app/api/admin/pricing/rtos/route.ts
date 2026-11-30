import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { audit, bustPricing, pricingGuard } from "@/modules/pricing/server/admin";
import { json, zodError } from "@/modules/pricing/server/http";

const RtoBody = z.object({
  code: z.string().regex(/^[A-Z]{2}\d{1,3}[A-Z]?$/, "RTO code like AP04"),
  name: z.string().min(2).max(120),
  stateCode: z.string().regex(/^[A-Z]{2}$/),
  districtId: z.string().nullable().default(null),
  active: z.boolean().default(true),
});

/** POST — create or update an RTO office. */
export async function POST(req: NextRequest) {
  const g = await pricingGuard("rto.edit");
  if (!g.ok) return g.res;
  const s = g.session;
  const parsed = RtoBody.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return zodError(parsed.error);
  const r = parsed.data;
  if (!r.code.startsWith(r.stateCode)) return json({ error: `RTO code should start with ${r.stateCode}` }, 400);
  if (r.districtId) {
    const d = await prisma.district.findUnique({ where: { id: r.districtId } });
    if (!d || d.stateCode !== r.stateCode) return json({ error: "District is not in that state" }, 400);
  }
  const rto = await prisma.rtoOffice.upsert({
    where: { code: r.code },
    create: { ...r, source: `admin:${s.userId}` },
    update: { name: r.name, districtId: r.districtId, active: r.active, source: `admin:${s.userId}` },
  });
  await audit(s.userId, "RTO_UPSERT", "RtoOffice", rto.code, r);
  bustPricing();
  return json({ ok: true, rto });
}

const MapBody = z.object({
  pin: z.string().regex(/^\d{6}$/),
  rtoCode: z.string(),
  isDefault: z.boolean().default(false),
  remove: z.boolean().default(false),
});

/** PATCH — add/remove a PIN → RTO link. */
export async function PATCH(req: NextRequest) {
  const g = await pricingGuard("rto.edit");
  if (!g.ok) return g.res;
  const s = g.session;
  const parsed = MapBody.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return zodError(parsed.error);
  const m = parsed.data;
  if (m.remove) {
    await prisma.pinRtoMap.deleteMany({ where: { pin: m.pin, rtoCode: m.rtoCode } });
  } else {
    const [pin, rto] = await Promise.all([prisma.pinCode.findFirst({ where: { pin: m.pin } }), prisma.rtoOffice.findUnique({ where: { code: m.rtoCode } })]);
    if (!pin) return json({ error: "Unknown PIN" }, 400);
    if (!rto || rto.stateCode !== pin.stateCode) return json({ error: "RTO is not in the PIN's state" }, 400);
    if (m.isDefault) await prisma.pinRtoMap.updateMany({ where: { pin: m.pin }, data: { isDefault: false } });
    await prisma.pinRtoMap.upsert({
      where: { pin_rtoCode: { pin: m.pin, rtoCode: m.rtoCode } },
      create: { pin: m.pin, rtoCode: m.rtoCode, isDefault: m.isDefault }, // not `m`: it also carries the `remove` flag
      update: { isDefault: m.isDefault },
    });
  }
  await audit(s.userId, m.remove ? "PIN_RTO_REMOVE" : "PIN_RTO_SET", "PinRtoMap", `${m.pin}:${m.rtoCode}`, m);
  bustPricing();
  return json({ ok: true });
}
