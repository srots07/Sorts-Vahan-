import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { BRAND_ASSET_CREDITS, LIBRARY_CREDITS, type AssetCredit } from "@/lib/site-credits";
import { safeHref } from "@/lib/validation";

function CreditTable({ title, rows }: { title: string; rows: AssetCredit[] }) {
  return (
    <section className="space-y-3">
      <h2 className="font-display font-bold text-xl">{title}</h2>
      <div className="overflow-x-auto rounded-[14px] border border-border bg-surface">
        <table className="w-full text-sm">
          <thead className="bg-surface-2 text-left text-xs uppercase tracking-wide text-muted">
            <tr>
              <th scope="col" className="px-4 py-3">Asset</th>
              <th scope="col" className="px-4 py-3">Author</th>
              <th scope="col" className="px-4 py-3">Source</th>
              <th scope="col" className="px-4 py-3">Licence</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.asset} className="border-t border-border align-top">
                <td className="px-4 py-3">
                  <div className="font-semibold">{r.asset}</div>
                  <div className="text-xs text-muted break-all">{r.file}</div>
                </td>
                <td className="px-4 py-3">{r.author}</td>
                <td className="px-4 py-3">
                  {safeHref(r.sourceUrl) ? (
                    <a href={safeHref(r.sourceUrl)} className="text-cobalt underline break-all" target="_blank" rel="noopener noreferrer">
                      {(r.sourceUrl ?? "").replace(/^https?:\/\//, "")}
                    </a>
                  ) : (
                    <span className="text-muted">—</span>
                  )}
                </td>
                <td className="px-4 py-3">
                  {r.licenceUrl ? (
                    <a href={r.licenceUrl} className="text-cobalt underline" target="_blank" rel="noopener noreferrer">
                      {r.licence}
                    </a>
                  ) : (
                    r.licence
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export const metadata: Metadata = pageMeta({
  title: "Credits & Attribution",
  description: "Credits for the images, vehicle data and open-source software used on Sorts Vahan, with the source and licence for each brand and hero image.",
  path: "/credits",
});

export default function CreditsPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 space-y-8">
      <h1 className="font-display font-extrabold text-3xl">Data, Media &amp; Attribution Credits</h1>

      <CreditTable title="Brand & hero images" rows={BRAND_ASSET_CREDITS} />
      <CreditTable title="Open-source libraries" rows={LIBRARY_CREDITS} />

      <div className="rounded-[14px] border border-border bg-surface p-6 space-y-4 text-sm text-muted">
        <p>
          <strong className="text-foreground">Original Branding:</strong> Sorts Vahan is an original Indian automotive portal demonstration. No logos, copy, or proprietary data from third-party portals are used.
        </p>
        <p>
          <strong className="text-foreground">Vehicle images:</strong> Gallery photos are uploaded by our team from manufacturer media kits or our own shoots. Each image records its source and licence; we never copy images from other automotive portals.
        </p>
        <p>
          <strong className="text-foreground">Seed Data Notice:</strong> All seeded vehicle prices, specs, and dealers are marked as <code>SAMPLE</code> for demonstration purposes.
        </p>
      </div>
    </div>
  );
}
