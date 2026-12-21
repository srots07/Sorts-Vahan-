/** /ads.txt — declares Google as an authorised seller of this site's ad space (required by AdSense). */
export function GET() {
  const publisher = process.env.NEXT_PUBLIC_ADSENSE_CLIENT?.trim().replace(/^ca-/, "");
  if (!publisher || !/^pub-\d+$/.test(publisher)) return new Response("Not found", { status: 404 });
  return new Response(`google.com, ${publisher}, DIRECT, f08c47fec0942fa0\n`, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
