# Google setup: Search Console, indexing and ads

## 1. Before you start

- **Use your own domain.** Set `NEXT_PUBLIC_SITE_URL` to it (for example `https://www.example.com`) in Vercel, then redeploy. Canonical links, the sitemap and social cards all come from this value. A `vercel.app` address is not suitable for AdSense.
- **Required:** fill in the legal details in `src/config/legal.ts`. While any value is a placeholder, `/privacy` and `/terms` fail with an error on the live site, and AdSense rejects a site without a working privacy policy.
- Replace or remove sample catalogue entries and sample dealers. Models marked as sample are already hidden from Google.

## 2. Search Console (once)

1. Open https://search.google.com/search-console and add your site.
2. Verify it: either add the DNS record Google shows (covers all subdomains), or choose "HTML tag", copy only the `content="..."` value into `GOOGLE_SITE_VERIFICATION` in Vercel and redeploy.
3. Under **Sitemaps**, submit `sitemap.xml`. This hands Google the full page list in one step.

## 3. Confirm all pages at once

```
npm run seo:check -- https://your-domain.com
```

It opens every page in the sitemap and reports any that fail to load, are set to `noindex`, lack a title or description, have a wrong canonical link, or share a title.

This confirms the pages are **ready** to be indexed. It cannot make Google index them. Google decides that itself, usually over days to weeks, and offers no bulk "index now" for ordinary pages (its Indexing API is only for job postings and livestreams). Track progress in Search Console under **Indexing → Pages**. For a few important pages you can also use **URL Inspection → Request indexing**.

## 4. AdSense (ads shown on your site)

1. Apply at https://adsense.google.com with your domain.
2. Set `NEXT_PUBLIC_ADSENSE_CLIENT` (`ca-pub-...`) and redeploy. `/ads.txt` is then served automatically.
3. After approval, create a display ad unit and set `NEXT_PUBLIC_ADSENSE_SLOT`.
4. If you have visitors from the EEA, UK or Switzerland, turn on Google's consent message under **Privacy & messaging** in AdSense. The site's own cookie banner is not a Google-certified consent platform.

Your own campaigns (Admin → Ads) take priority. AdSense fills a slot only when no campaign is active.

Rules that can get an account closed: never click your own ads, never ask visitors to click them, and do not place ads where they can be mistaken for menus or buttons.

## 5. Google Ads (ads you pay for to bring visitors)

Set `NEXT_PUBLIC_GOOGLE_ADS_ID` (`AW-...`) and redeploy. This adds the Google tag with Consent Mode: advertising storage stays off until the visitor allows it. To count enquiries as conversions, create a "Submit lead form" conversion action in Google Ads and set `NEXT_PUBLIC_GOOGLE_ADS_LEAD_LABEL` to its label (the part after the slash in `send_to`), then redeploy. Visitors who refuse advertising cookies are not tracked individually.
