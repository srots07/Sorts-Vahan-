import { NextRequest } from "next/server";
import { revalidateTag } from "next/cache";
import { timingSafeEqual } from "node:crypto";
import { prisma } from "@/lib/prisma";
import { CACHE_TAGS } from "@/lib/catalog";
import { importPincodes, normaliseRows, parseCsv } from "@/modules/pricing/server/pincode-import";
import { fetchDataGovPincodes } from "@/modules/pricing/server/datagov";
import { PRICING_TAG } from "@/modules/pricing/server/data";
import { json } from "@/modules/pricing/server/http";
import { env } from "@/lib/env";

export const maxDuration = 300;

/**
 * POST /api/v1/jobs/pincode-refresh — monthly PIN-directory refresh.
 * Call from any scheduler (Inngest, Vercel Cron, GitHub Actions) with
 * `Authorization: Bearer $JOB_SECRET`. Disabled when JOB_SECRET is not set.
 */
export async function POST(req: NextRequest) {
  const secret = env.JOB_SECRET;
  if (!secret) return json({ error: "Jobs are disabled (JOB_SECRET not set)" }, 503);
  const given = Buffer.from(req.headers.get("authorization")?.replace(/^Bearer /, "") ?? "");
  const want = Buffer.from(secret);
  if (given.length !== want.length || !timingSafeEqual(given, want)) return json({ error: "Unauthorized" }, 401);

  // Official data.gov.in API when a personal key is configured; otherwise the CSV (PINCODE_CSV_URL or mirror).
  let table: string[][];
  let source: string;
  try {
    if (env.DATA_GOV_IN_API_KEY) {
      ({ table } = await fetchDataGovPincodes({ apiKey: env.DATA_GOV_IN_API_KEY }));
      source = "data.gov.in API";
    } else {
      const url = env.PINCODE_CSV_URL || "https://raw.githubusercontent.com/dropdevrahul/pincodes-india/main/pincode.csv";
      const res = await fetch(url, { cache: "no-store" });
      if (!res.ok) return json({ error: `Download failed (${res.status})` }, 502);
      table = parseCsv(await res.text());
      source = url;
    }
  } catch (e) {
    return json({ error: e instanceof Error ? e.message : "Download failed" }, 502);
  }
  const { rows, skipped, unknownStates } = normaliseRows(table);
  if (rows.length < 100_000) return json({ error: `Refusing to import only ${rows.length} rows` }, 422);

  const log: string[] = [];
  await importPincodes(prisma, rows, (m) => log.push(m));
  revalidateTag(PRICING_TAG, { expire: 0 });
  revalidateTag(CACHE_TAGS.cities, { expire: 0 });
  return json({ ok: true, source, rows: rows.length, skipped, unknown_states: unknownStates, log });
}
