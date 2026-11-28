/**
 * Import the India Post PIN directory.
 *
 *   npm run import:pincodes                          # data.gov.in API if DATA_GOV_IN_API_KEY is set, else CSV mirror
 *   npm run import:pincodes -- --source datagov      # force the official API
 *   npm run import:pincodes -- --file ./pincodes.csv
 *   npm run import:pincodes -- --url https://…/pincode.csv
 *   npm run import:pincodes -- --source datagov --dry-run --max-records 20 --sample-key   # smoke test
 *
 * Source: data.gov.in "All India Pincode Directory till last month" (Government Open Data License – India).
 */
import { readFileSync } from "node:fs";
import { PrismaClient } from "@prisma/client";
import { importPincodes, normaliseRows, parseCsv } from "../src/modules/pricing/server/pincode-import";
import { DATAGOV_SAMPLE_KEY, fetchDataGovPincodes } from "../src/modules/pricing/server/datagov";
import { env } from "../src/lib/env";

const MIRROR_URL = "https://raw.githubusercontent.com/dropdevrahul/pincodes-india/main/pincode.csv";

async function main() {
  const args = process.argv.slice(2);
  const arg = (name: string) => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined);
  const flag = (name: string) => args.includes(name);

  const apiKey = flag("--sample-key") ? DATAGOV_SAMPLE_KEY : env.DATA_GOV_IN_API_KEY ?? "";
  const source = arg("--source") ?? (arg("--file") ? "file" : arg("--url") ? "url" : apiKey ? "datagov" : "url");
  const maxRecords = arg("--max-records") ? Number(arg("--max-records")) : undefined;

  let table: string[][];
  if (source === "datagov") {
    ({ table } = await fetchDataGovPincodes({ apiKey, maxRecords, allowSampleKey: flag("--sample-key") }));
  } else if (source === "file") {
    table = parseCsv(readFileSync(arg("--file")!, "utf8"));
  } else {
    const url = arg("--url") ?? env.PINCODE_CSV_URL ?? MIRROR_URL;
    console.log(`downloading ${url}`);
    const res = await fetch(url);
    if (!res.ok) throw new Error(`download failed: ${res.status}`);
    table = parseCsv(await res.text());
  }

  const { rows, skipped, unknownStates } = normaliseRows(table);
  console.log(`source=${source} parsed ${rows.length} rows (${skipped} skipped)${unknownStates.length ? `; unknown states: ${unknownStates.join(", ")}` : ""}`);

  if (flag("--dry-run")) {
    console.log("dry run — sample rows:", JSON.stringify(rows.slice(0, 3), null, 1));
    return;
  }
  if (rows.length < 100_000) throw new Error(`Refusing to import only ${rows.length} rows (expected the full directory)`);

  const prisma = new PrismaClient();
  try {
    await importPincodes(prisma, rows);
  } finally {
    await prisma.$disconnect();
  }
  console.log("done");
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
