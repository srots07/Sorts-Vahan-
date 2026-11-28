/**
 * data.gov.in OGD API — "All India Pincode Directory till last month"
 * https://www.data.gov.in/resource/all-india-pincode-directory-till-last-month
 * Licence: Government Open Data License – India.
 *
 * Needs a personal API key (data.gov.in → login → My Account → Generate API key) in DATA_GOV_IN_API_KEY.
 * The public sample key on the portal only returns 10 records per call, so it is refused for full imports.
 */

export const DATAGOV_PINCODE_RESOURCE = "5c2f62fe-5afa-4119-a499-fec9d604d5bd";
export const DATAGOV_SAMPLE_KEY = "579b464db66ec23bdd000001cdd3946e44ce4aad7209ff7b23ac571b";
const FIELDS = ["circlename", "regionname", "divisionname", "officename", "pincode", "officetype", "delivery", "district", "statename", "latitude", "longitude"] as const;

type ApiPage = { status?: string; total?: number; count?: number; records?: Array<Record<string, string>>; message?: string };

async function fetchPage(apiKey: string, offset: number, limit: number, attempt = 1): Promise<ApiPage> {
  const url = `https://api.data.gov.in/resource/${DATAGOV_PINCODE_RESOURCE}?api-key=${encodeURIComponent(apiKey)}&format=json&offset=${offset}&limit=${limit}`;
  try {
    const res = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(60_000) });
    if (res.status === 403) throw new Error("data.gov.in rejected the API key (403)");
    if (!res.ok) throw new Error(`data.gov.in returned ${res.status}`);
    const page = (await res.json()) as ApiPage;
    if (page.status && page.status !== "ok") throw new Error(`data.gov.in: ${page.message ?? page.status}`);
    return page;
  } catch (e) {
    if (attempt >= 4 || (e instanceof Error && e.message.includes("403"))) throw e;
    await new Promise((r) => setTimeout(r, 1000 * 2 ** attempt)); // 2s, 4s, 8s
    return fetchPage(apiKey, offset, limit, attempt + 1);
  }
}

/**
 * Pages through the whole resource and returns a CSV-like table (header + rows) for normaliseRows().
 * `maxRecords` limits the download (for dry runs / smoke tests).
 */
export async function fetchDataGovPincodes(opts: {
  apiKey: string;
  pageSize?: number;
  maxRecords?: number;
  allowSampleKey?: boolean;
  log?: (m: string) => void;
}): Promise<{ table: string[][]; total: number }> {
  const { apiKey, log = console.log } = opts;
  if (!apiKey) throw new Error("DATA_GOV_IN_API_KEY is not set");
  const isSample = apiKey === DATAGOV_SAMPLE_KEY;
  if (isSample && !opts.allowSampleKey) {
    throw new Error("The data.gov.in sample key returns only 10 records per request. Generate your own key (My Account) and set DATA_GOV_IN_API_KEY.");
  }
  const pageSize = isSample ? 10 : opts.pageSize ?? 5000;
  const first = await fetchPage(apiKey, 0, pageSize);
  const total = Number(first.total ?? 0);
  const target = Math.min(total, opts.maxRecords ?? Infinity);
  const rows: string[][] = [];
  const push = (recs: ApiPage["records"]) => {
    for (const r of recs ?? []) rows.push(FIELDS.map((f) => String(r[f] ?? "")));
  };
  push(first.records);
  log(`data.gov.in: ${total} records available; fetching ${target}`);
  while (rows.length < target) {
    const page = await fetchPage(apiKey, rows.length, Math.min(pageSize, target - rows.length));
    if (!page.records?.length) break;
    push(page.records);
    if (rows.length % 25_000 < pageSize) log(`data.gov.in: ${rows.length}/${target}`);
  }
  return { table: [[...FIELDS], ...rows.slice(0, target)], total };
}
