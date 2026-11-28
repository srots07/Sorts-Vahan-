import { NextRequest, NextResponse } from "next/server";
import { getHomeContext, recommendFrom } from "@/lib/home-data";

/**
 * Personal rails for the home page. `ids` = recently viewed model ids from localStorage
 * (most recent first). Prices use the visitor's city cookie, so the response is private.
 */
export async function GET(req: NextRequest) {
  const ids = (req.nextUrl.searchParams.get("ids") || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 12);

  const { catalog, city, card } = await getHomeContext();
  const byId = new Map(catalog.map((m) => [m.id, m]));

  const recent = ids
    .map((id) => byId.get(id))
    .filter((m): m is NonNullable<typeof m> => !!m)
    .map((m) => {
      const c = card(m);
      return { id: c.id, name: `${c.brandName} ${c.name}`, href: c.href, image: c.image };
    });

  const recommended = recommendFrom(catalog, ids, 8).map(card);

  return NextResponse.json(
    { city: { name: city.name, slug: city.slug }, recent, recommended },
    { headers: { "Cache-Control": "private, no-store" } }
  );
}
