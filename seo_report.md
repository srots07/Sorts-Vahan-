# SEO, Sitemap, and Indexing Audit Report

- **Target URL:** `https://sorts-vahan.vercel.app`
- **Generated:** `2026-12-22 14:41:36`
- **Duration:** `113.9s`
- **User-Agent:** `Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)`

## Summary Counts

| Status | Count |
| --- | ---: |
| PASS | 20 |
| WARN | 4 |
| FAIL | 0 |
| **Total Checks** | **24** |

## Check Results Overview

| Category | Check | Status | Details |
| --- | --- | --- | --- |
| robots.txt | https://sorts-vahan.vercel.app/robots.txt | **PASS** | HTTP 200 OK |
| robots.txt | Googlebot access | **PASS** | Googlebot is allowed (disallowed paths: /admin, /account, /api/) |
| robots.txt | Sitemap directive | **PASS** | Points to https://sorts-vahan.vercel.app/sitemap.xml |
| Sitemap | https://sorts-vahan.vercel.app/sitemap.xml | **PASS** | HTTP 200 & valid XML (144,965 bytes) |
| Sitemap | URL count | **PASS** | 1185 total URLs found |
| Sitemap | Duplicate URLs | **PASS** | No duplicate URLs |
| Sitemap | <lastmod> ISO 8601 | **PASS** | All present <lastmod> dates are valid ISO 8601 with timezone |
| Live Pages | HTTP Status (200 OK) | **PASS** | All 1185 pages returned HTTP 200 |
| Live Pages | Redirect Chains | **PASS** | No redirects in sitemap URLs |
| Live Pages | File Size (<= 2 MB) | **PASS** | All HTML pages and 25 unique CSS/JS assets <= 2 MB |
| Live Pages | Robots (noindex / nofollow) | **PASS** | No noindex/nofollow directives on sitemap URLs |
| Live Pages | Title Presence & Uniqueness | **PASS** | All pages have unique <title> tags |
| Live Pages | Title Length (30-60 chars) | **WARN** | 780 page(s) outside 30-60 chars |
| Live Pages | Description Presence & Uniqueness | **PASS** | All pages have unique meta descriptions |
| Live Pages | Description Length (120-160 chars) | **WARN** | 725 page(s) outside 120-160 chars |
| Live Pages | Canonical Tag | **PASS** | All canonicals valid & self-referencing |
| Live Pages | Single <h1> Tag | **PASS** | All pages have exactly one <h1> |
| Live Pages | Image alt Attributes | **WARN** | 0 page(s) missing alt attr; 669 page(s) with empty alt='' |
| JS Rendering | SSR Hydration (/) | **WARN** | DOM text differs significantly from raw HTML (similarity 14%; raw 6321 vs rendered 6617 chars) |
| JS Rendering | Console Errors (/) | **PASS** | 0 console/page errors |
| JS Rendering | SSR Hydration (/new-cars) | **PASS** | SSR content matches rendered DOM (similarity 87%; raw 2717 vs rendered 2797 chars) |
| JS Rendering | Console Errors (/new-cars) | **PASS** | 0 console/page errors |
| JS Rendering | SSR Hydration (/new-trucks/pickup) | **PASS** | SSR content matches rendered DOM (similarity 89%; raw 2613 vs rendered 2743 chars) |
| JS Rendering | Console Errors (/new-trucks/pickup) | **PASS** | 0 console/page errors |

## 1. robots.txt

```text
User-Agent: *
Allow: /
Disallow: /admin
Disallow: /account
Disallow: /api/

Sitemap: https://sorts-vahan.vercel.app/sitemap.xml
```

## 2. Sitemap Details

- **Sitemaps checked:** `https://sorts-vahan.vercel.app/sitemap.xml`
- **Total URLs:** 1185
- **Unique URLs:** 1185

## 3. Live Page Findings

### Title Length Outside 30-60 Chars (780)

- `/new-autos (66 chars): 'Auto Rickshaws & 3-Wheelers: Prices, Range & Mileage | Sorts Vahan'`
- `/new-buses (66 chars): 'New Buses: School, Staff, City, Intercity & Electric | Sorts Vahan'`
- `/scooters (65 chars): 'Scooters in India: Prices, Mileage & Electric Range | Sorts Vahan'`
- `/upcoming-cars (66 chars): 'Upcoming Cars in India: Expected Price & Launch Date | Sorts Vahan'`
- `/upcoming-bikes (67 chars): 'Upcoming Bikes in India: Expected Price & Launch Date | Sorts Vahan'`
- `/upcoming-trucks (66 chars): 'Upcoming Commercial Trucks: Expected Launch & Prices | Sorts Vahan'`
- `/upcoming-autos (67 chars): 'Upcoming Auto Rickshaws & 3-Wheelers: Expected Prices | Sorts Vahan'`
- `/used-cars (23 chars): 'Used Cars | Sorts Vahan'`
- `/used-bikes (24 chars): 'Used Bikes | Sorts Vahan'`
- `/used-buses (24 chars): 'Used Buses | Sorts Vahan'`
- `/compare (69 chars): 'Compare Cars, Bikes, Trucks, Autos & Buses Side by Side | Sorts Vahan'`
- `/news (72 chars): 'Automobile News Live: Launches, Reviews & Industry Updates | Sorts Vahan'`
- `/about (22 chars): 'About Us | Sorts Vahan'`
- `/contact (24 chars): 'Contact Us | Sorts Vahan'`
- `/privacy (28 chars): 'Privacy policy | Sorts Vahan'`
- `/terms (26 chars): 'Terms of use | Sorts Vahan'`
- `/altigreen-autos (63 chars): 'Altigreen Auto Rickshaws: Models & On-Road Prices | Sorts Vahan'`
- `/ampere-bikes (62 chars): 'Ampere Bikes & Scooters: Models & On-Road Prices | Sorts Vahan'`
- `/aprilia-bikes (63 chars): 'Aprilia Bikes & Scooters: Models & On-Road Prices | Sorts Vahan'`
- `/ather-bikes (61 chars): 'Ather Bikes & Scooters: Models & On-Road Prices | Sorts Vahan'`
- `/atul-autos (63 chars): 'Atul Auto Auto Rickshaws: Models & On-Road Prices | Sorts Vahan'`
- `/avore-bikes (61 chars): 'Avore Bikes & Scooters: Models & On-Road Prices | Sorts Vahan'`
- `/bgauss-bikes (62 chars): 'BGauss Bikes & Scooters: Models & On-Road Prices | Sorts Vahan'`
- `/bmw-motorrad-bikes (68 chars): 'BMW Motorrad Bikes & Scooters: Models & On-Road Prices | Sorts Vahan'`
- `/bajaj-bikes (61 chars): 'Bajaj Bikes & Scooters: Models & On-Road Prices | Sorts Vahan'`
- `/bajaj-autos (75 chars): 'Bajaj Auto Commercial Auto Rickshaws: Models & On-Road Prices | Sorts Vahan'`
- `/bounce-bikes (62 chars): 'Bounce Bikes & Scooters: Models & On-Road Prices | Sorts Vahan'`
- `/brixton-bikes (63 chars): 'Brixton Bikes & Scooters: Models & On-Road Prices | Sorts Vahan'`
- `/cfmoto-bikes (62 chars): 'CFMoto Bikes & Scooters: Models & On-Road Prices | Sorts Vahan'`
- `/ducati-bikes (62 chars): 'Ducati Bikes & Scooters: Models & On-Road Prices | Sorts Vahan'`
- `/e3-electric-bikes (67 chars): 'E3 Electric Bikes & Scooters: Models & On-Road Prices | Sorts Vahan'`
- `/euler-motors-autos (66 chars): 'Euler Motors Auto Rickshaws: Models & On-Road Prices | Sorts Vahan'`
- `/evolet-bikes (62 chars): 'Evolet Bikes & Scooters: Models & On-Road Prices | Sorts Vahan'`
- `/ferrato-bikes (63 chars): 'Ferrato Bikes & Scooters: Models & On-Road Prices | Sorts Vahan'`
- `/gemopai-bikes (63 chars): 'Gemopai Bikes & Scooters: Models & On-Road Prices | Sorts Vahan'`
- `/greaves-electric-autos (79 chars): 'Greaves Electric Mobility Auto Rickshaws: Models & On-Road Prices | Sorts Vahan'`
- `/harley-davidson-bikes (71 chars): 'Harley-Davidson Bikes & Scooters: Models & On-Road Prices | Sorts Vahan'`
- `/hero-bikes (69 chars): 'Hero MotoCorp Bikes & Scooters: Models & On-Road Prices | Sorts Vahan'`
- `/honda-bikes (61 chars): 'Honda Bikes & Scooters: Models & On-Road Prices | Sorts Vahan'`
- `/hop-electric-bikes (68 chars): 'Hop Electric Bikes & Scooters: Models & On-Road Prices | Sorts Vahan'`
- ... and 740 more

### Meta Description Length Outside 120-160 Chars (725)

- `/new-cars (108 chars)`
- `/new-bikes (113 chars)`
- `/new-trucks (100 chars)`
- `/new-autos (103 chars)`
- `/new-buses (115 chars)`
- `/new-trucks/pickup (90 chars)`
- `/new-trucks/mini-trucks (94 chars)`
- `/new-trucks/medium-trucks (87 chars)`
- `/new-trucks/heavy-trucks (81 chars)`
- `/new-trucks/tipper (90 chars)`
- `/new-trucks/trailers (86 chars)`
- `/new-autos/passenger (87 chars)`
- `/new-autos/goods-carrier (86 chars)`
- `/new-autos/electric (96 chars)`
- `/new-buses/school-bus (80 chars)`
- `/new-buses/staff-bus (85 chars)`
- `/new-buses/city-bus (81 chars)`
- `/new-buses/coach (87 chars)`
- `/new-buses/electric-bus (81 chars)`
- `/new-buses/chassis (94 chars)`
- `/scooters (92 chars)`
- `/electric (107 chars)`
- `/just-launched (97 chars)`
- `/upcoming-cars (73 chars)`
- `/upcoming-bikes (92 chars)`
- `/upcoming-trucks (91 chars)`
- `/upcoming-autos (73 chars)`
- `/upcoming-buses (78 chars)`
- `/used-cars (50 chars)`
- `/used-bikes (64 chars)`
- `/used-trucks (90 chars)`
- `/used-autos (85 chars)`
- `/used-buses (70 chars)`
- `/compare (96 chars)`
- `/news (108 chars)`
- `/offers (67 chars)`
- `/ev-intelligence (94 chars)`
- `/charging-stations (49 chars)`
- `/service-cost (66 chars)`
- `/insurance (69 chars)`
- ... and 685 more

### Pages with <img> Empty alt='' (669)

- `/: /_next/image?url=%2Fbrand-logos%2Fcars%2Faston-martin.png%3Fv%3D1540000000&w=256&q=75, /_next/image?url=%2Fbrand-logos%2Fcars%2Faudi.png%3Fv%3D1540000000&w=256&q=75, /_next/image?url=%2Fbrand-logos%2Fcars%2Fbmw.png%3Fv%3D1540000000&w=256&q=75, /_next/image?url=%2Fbrand-logos%2Fcars%2Fbyd.png%3Fv%3D1540000000&w=256&q=75, /_next/image?url=%2Fbrand-logos%2Fcars%2Fbentley.png%3Fv%3D1540000000&w=256&q=75`
- `/hero-bikes/splendor-plus: /_next/image?url=https%3A%2F%2Fqclurjtknxhtzzdqzkqj.supabase.co%2Fstorage%2Fv1%2Fobject%2Fpublic%2Fmedia-dev%2Fcontent%2F12296c70-3263-454c-9604-da3a21b80efb-splendor-plus.jpg&w=3840&q=75, /_next/image?url=https%3A%2F%2Fqclurjtknxhtzzdqzkqj.supabase.co%2Fstorage%2Fv1%2Fobject%2Fpublic%2Fmedia-dev%2Fcontent%2F53570ad2-8248-443a-bc7e-0af3a7f87b7b-splendor-plus.avif&w=3840&q=75, /_next/image?url=https%3A%2F%2Fqclurjtknxhtzzdqzkqj.supabase.co%2Fstorage%2Fv1%2Fobject%2Fpublic%2Fmedia-dev%2Fcontent%2F11bc3283-89e6-48eb-a6f1-d847134f121f-splendor-plus.avif&w=3840&q=75, /_next/image?url=https%3A%2F%2Fqclurjtknxhtzzdqzkqj.supabase.co%2Fstorage%2Fv1%2Fobject%2Fpublic%2Fmedia-dev%2Fcontent%2F22380a95-b95a-4585-b37b-8ff377b29214-splendor-plus.avif&w=3840&q=75, /_next/image?url=https%3A%2F%2Fqclurjtknxhtzzdqzkqj.supabase.co%2Fstorage%2Fv1%2Fobject%2Fpublic%2Fmedia-dev%2Fcontent%2Ffd474329-e686-42e0-bfe1-7f0e1fb491e1-splendor-plus.avif&w=3840&q=75`
- `/honda-bikes/activa: /_next/image?url=https%3A%2F%2Fqclurjtknxhtzzdqzkqj.supabase.co%2Fstorage%2Fv1%2Fobject%2Fpublic%2Fmedia-dev%2Fcontent%2Fd8a97940-82e9-41d6-af58-b2c1043cb9e0-activa.jpg&w=3840&q=75, /_next/image?url=https%3A%2F%2Fqclurjtknxhtzzdqzkqj.supabase.co%2Fstorage%2Fv1%2Fobject%2Fpublic%2Fmedia-dev%2Fcontent%2F28910db4-b90f-4883-bb78-816392d8e554-activa.avif&w=3840&q=75`
- `/maruti-suzuki-cars/swift: /_next/image?url=https%3A%2F%2Fqclurjtknxhtzzdqzkqj.supabase.co%2Fstorage%2Fv1%2Fobject%2Fpublic%2Fmedia-dev%2Fcontent%2F2a0d9b4f-36fb-46db-9c17-c92b224c2c52-swift.jpg&w=3840&q=75, /_next/image?url=https%3A%2F%2Fqclurjtknxhtzzdqzkqj.supabase.co%2Fstorage%2Fv1%2Fobject%2Fpublic%2Fmedia-dev%2Fcontent%2Fc5e1bc08-f2fd-4371-9496-c5ee9fd3c3c6-swift.jpg&w=3840&q=75, /_next/image?url=https%3A%2F%2Fqclurjtknxhtzzdqzkqj.supabase.co%2Fstorage%2Fv1%2Fobject%2Fpublic%2Fmedia-dev%2Fcontent%2Ff2ab0e0b-9119-4b85-b533-36df669631fa-swift.avif&w=3840&q=75, /_next/image?url=https%3A%2F%2Fqclurjtknxhtzzdqzkqj.supabase.co%2Fstorage%2Fv1%2Fobject%2Fpublic%2Fmedia-dev%2Fcontent%2Fa9f654fc-039f-444f-92a6-f42162f43d7d-swift.avif&w=3840&q=75, /_next/image?url=https%3A%2F%2Fqclurjtknxhtzzdqzkqj.supabase.co%2Fstorage%2Fv1%2Fobject%2Fpublic%2Fmedia-dev%2Fcontent%2Fc521b1cb-de84-4196-b28f-4812f1fd301c-swift.avif&w=3840&q=75`
- `/tata-cars/nexon: /_next/image?url=https%3A%2F%2Fqclurjtknxhtzzdqzkqj.supabase.co%2Fstorage%2Fv1%2Fobject%2Fpublic%2Fmedia-dev%2Fcontent%2Fbe52bdc3-e156-403b-89b3-22869bf57911-nexon.avif&w=3840&q=75, /_next/image?url=https%3A%2F%2Fqclurjtknxhtzzdqzkqj.supabase.co%2Fstorage%2Fv1%2Fobject%2Fpublic%2Fmedia-dev%2Fcontent%2F669045e1-7593-4509-b946-8e63988d020c-nexon.jpg&w=3840&q=75, /_next/image?url=https%3A%2F%2Fqclurjtknxhtzzdqzkqj.supabase.co%2Fstorage%2Fv1%2Fobject%2Fpublic%2Fmedia-dev%2Fcontent%2Fed3b71a9-4bee-405b-9e7c-04d12cc6dfba-nexon.avif&w=3840&q=75, /_next/image?url=https%3A%2F%2Fqclurjtknxhtzzdqzkqj.supabase.co%2Fstorage%2Fv1%2Fobject%2Fpublic%2Fmedia-dev%2Fcontent%2Fa14b6115-ee65-4acf-9099-e3a0d87a1213-nexon.avif&w=3840&q=75, /_next/image?url=https%3A%2F%2Fqclurjtknxhtzzdqzkqj.supabase.co%2Fstorage%2Fv1%2Fobject%2Fpublic%2Fmedia-dev%2Fcontent%2F6644e96f-b4f8-4813-8656-70fab6aa06f4-nexon.avif&w=3840&q=75`
- `/mahindra-autos/mahindra-treo: /_next/image?url=https%3A%2F%2Fqclurjtknxhtzzdqzkqj.supabase.co%2Fstorage%2Fv1%2Fobject%2Fpublic%2Fmedia%2Fcontent%2F74b1b1d9-47d5-4014-9f78-cabb9a2ca337-mahindratreo.jpg&w=3840&q=75, /_next/image?url=https%3A%2F%2Fqclurjtknxhtzzdqzkqj.supabase.co%2Fstorage%2Fv1%2Fobject%2Fpublic%2Fmedia%2Fcontent%2Fbf7a6190-63e2-4ba3-921f-f110924705e6-mahindratreo.jpg&w=3840&q=75, /_next/image?url=https%3A%2F%2Fqclurjtknxhtzzdqzkqj.supabase.co%2Fstorage%2Fv1%2Fobject%2Fpublic%2Fmedia%2Fcontent%2Fa0c991d4-f189-473f-a8e6-25dcea5e4f89-mahindratreo.jpg&w=3840&q=75`
- `/mahindra-trucks/bolero-pik-up: /_next/image?url=%2Ftrucks%2Fbolero-pik-up.jpg&w=3840&q=75, /_next/image?url=https%3A%2F%2Fqclurjtknxhtzzdqzkqj.supabase.co%2Fstorage%2Fv1%2Fobject%2Fpublic%2Fmedia-dev%2Fcontent%2F1640cf09-fec0-41b1-9719-60d28358ee42-mahindra-bolero-pik-up.avif&w=3840&q=75, /_next/image?url=https%3A%2F%2Fqclurjtknxhtzzdqzkqj.supabase.co%2Fstorage%2Fv1%2Fobject%2Fpublic%2Fmedia-dev%2Fcontent%2F9e297b81-032b-4d95-9446-efbfac750520-mahindra-bolero-pik-up.jpg&w=3840&q=75, /_next/image?url=https%3A%2F%2Fqclurjtknxhtzzdqzkqj.supabase.co%2Fstorage%2Fv1%2Fobject%2Fpublic%2Fmedia-dev%2Fcontent%2F78f96a7b-14ad-44e6-9ee2-7c458f6fadf9-mahindra-bolero-pik-up.avif&w=3840&q=75, /_next/image?url=https%3A%2F%2Fqclurjtknxhtzzdqzkqj.supabase.co%2Fstorage%2Fv1%2Fobject%2Fpublic%2Fmedia-dev%2Fcontent%2F6741c2c7-7c14-4e22-88be-f7030026e065-mahindra-bolero-pik-up.avif&w=3840&q=75`
- `/tata-cars/punch: /_next/image?url=https%3A%2F%2Fqclurjtknxhtzzdqzkqj.supabase.co%2Fstorage%2Fv1%2Fobject%2Fpublic%2Fmedia-dev%2Fcontent%2Fed92d1c4-3eec-4256-bbb1-a6c26533d4c0-punch.avif&w=3840&q=75, /_next/image?url=https%3A%2F%2Fqclurjtknxhtzzdqzkqj.supabase.co%2Fstorage%2Fv1%2Fobject%2Fpublic%2Fmedia-dev%2Fcontent%2F2edfe097-9fe6-4dde-a74d-bcdf70f3263a-punch.png&w=3840&q=75, /_next/image?url=https%3A%2F%2Fqclurjtknxhtzzdqzkqj.supabase.co%2Fstorage%2Fv1%2Fobject%2Fpublic%2Fmedia-dev%2Fcontent%2F04010ebd-eb43-49bf-9e17-ef3f6987b1e5-punch.avif&w=3840&q=75, /_next/image?url=https%3A%2F%2Fqclurjtknxhtzzdqzkqj.supabase.co%2Fstorage%2Fv1%2Fobject%2Fpublic%2Fmedia-dev%2Fcontent%2F25e1d4f0-223a-4fcc-8606-cc5f400e7de6-punch.avif&w=3840&q=75, /_next/image?url=https%3A%2F%2Fqclurjtknxhtzzdqzkqj.supabase.co%2Fstorage%2Fv1%2Fobject%2Fpublic%2Fmedia-dev%2Fcontent%2F25bb1ba8-6000-4702-99fe-8ef35f02071b-punch.avif&w=3840&q=75`
- `/bajaj-autos/re-compact: /_next/image?url=https%3A%2F%2Fqclurjtknxhtzzdqzkqj.supabase.co%2Fstorage%2Fv1%2Fobject%2Fpublic%2Fmedia%2Fcontent%2F919ed4bd-4331-4259-8396-65868da03280-recompact.jpg&w=3840&q=75, /_next/image?url=https%3A%2F%2Fqclurjtknxhtzzdqzkqj.supabase.co%2Fstorage%2Fv1%2Fobject%2Fpublic%2Fmedia%2Fcontent%2F328118a5-b354-495d-bbc4-26afb8f15fae-recompact.jpg&w=3840&q=75, /_next/image?url=https%3A%2F%2Fqclurjtknxhtzzdqzkqj.supabase.co%2Fstorage%2Fv1%2Fobject%2Fpublic%2Fmedia%2Fcontent%2Fbcd2247f-8da9-4aea-8881-e8c56c4f8d1e-recompact.jpg&w=3840&q=75`
- `/mahindra-cars/scorpio-n: /_next/image?url=https%3A%2F%2Fqclurjtknxhtzzdqzkqj.supabase.co%2Fstorage%2Fv1%2Fobject%2Fpublic%2Fmedia-dev%2Fcontent%2Ffbc83958-9982-4390-a968-2b5c5aebaf34-scorpio-n.jpg&w=3840&q=75, /_next/image?url=https%3A%2F%2Fqclurjtknxhtzzdqzkqj.supabase.co%2Fstorage%2Fv1%2Fobject%2Fpublic%2Fmedia-dev%2Fcontent%2Fef8ea942-9b3d-4bdf-9709-d86d07c24403-scorpio-n.jpg&w=3840&q=75, /_next/image?url=https%3A%2F%2Fqclurjtknxhtzzdqzkqj.supabase.co%2Fstorage%2Fv1%2Fobject%2Fpublic%2Fmedia-dev%2Fcontent%2F34769ccc-6228-439f-b54f-35a6ddd57df2-scorpio-n.avif&w=3840&q=75, /_next/image?url=https%3A%2F%2Fqclurjtknxhtzzdqzkqj.supabase.co%2Fstorage%2Fv1%2Fobject%2Fpublic%2Fmedia-dev%2Fcontent%2Fe8b72954-b4bf-4f87-b234-2741a830c836-scorpio-n.avif&w=3840&q=75, /_next/image?url=https%3A%2F%2Fqclurjtknxhtzzdqzkqj.supabase.co%2Fstorage%2Fv1%2Fobject%2Fpublic%2Fmedia-dev%2Fcontent%2F0655dc76-c2ad-4876-ab50-f81b760ef5c6-scorpio-n.avif&w=3840&q=75`
- `/tata-trucks/ace-gold: /_next/image?url=https%3A%2F%2Fqclurjtknxhtzzdqzkqj.supabase.co%2Fstorage%2Fv1%2Fobject%2Fpublic%2Fmedia%2Fcontent%2F11a6a917-ab99-4ddb-aa73-9fe5fada1b06-acegold.png&w=3840&q=75, /_next/image?url=https%3A%2F%2Fqclurjtknxhtzzdqzkqj.supabase.co%2Fstorage%2Fv1%2Fobject%2Fpublic%2Fmedia%2Fcontent%2Fd7c72cfc-b7f8-4ef7-9025-d9e8414488e0-acegold.jpg&w=3840&q=75, /_next/image?url=https%3A%2F%2Fqclurjtknxhtzzdqzkqj.supabase.co%2Fstorage%2Fv1%2Fobject%2Fpublic%2Fmedia%2Fcontent%2Ff4874778-0b45-407b-9567-04572d33e444-acegold.png&w=3840&q=75, /_next/image?url=https%3A%2F%2Fqclurjtknxhtzzdqzkqj.supabase.co%2Fstorage%2Fv1%2Fobject%2Fpublic%2Fmedia%2Fcontent%2Fb8ef62ee-b63d-4eb7-824f-60498f0eefcd-acegold.png&w=3840&q=75, /_next/image?url=https%3A%2F%2Fqclurjtknxhtzzdqzkqj.supabase.co%2Fstorage%2Fv1%2Fobject%2Fpublic%2Fmedia%2Fcontent%2F893f265a-1699-47ee-b5cb-7dfee9509066-acegold.jpg&w=3840&q=75`
- `/tvs-bikes/iqube: /_next/image?url=https%3A%2F%2Fqclurjtknxhtzzdqzkqj.supabase.co%2Fstorage%2Fv1%2Fobject%2Fpublic%2Fmedia%2Fcontent%2Ff022b9cc-ee8a-486b-89f3-80b0aa849f6e-iqube.jpg&w=3840&q=75, /_next/image?url=https%3A%2F%2Fqclurjtknxhtzzdqzkqj.supabase.co%2Fstorage%2Fv1%2Fobject%2Fpublic%2Fmedia%2Fcontent%2Fac9cc026-029b-4999-a26d-33625ea16eca-iqube.jpg&w=3840&q=75, /_next/image?url=https%3A%2F%2Fqclurjtknxhtzzdqzkqj.supabase.co%2Fstorage%2Fv1%2Fobject%2Fpublic%2Fmedia%2Fcontent%2F4258268b-e545-4061-9f51-a4eb56ed3d6f-iqube.jpg&w=3840&q=75`
- `/maruti-suzuki-cars/dzire: /_next/image?url=https%3A%2F%2Fqclurjtknxhtzzdqzkqj.supabase.co%2Fstorage%2Fv1%2Fobject%2Fpublic%2Fmedia-dev%2Fcontent%2Fb8881ab3-0110-49cb-aa6f-7e8921cb55cb-dzire.jpg&w=3840&q=75, /_next/image?url=https%3A%2F%2Fqclurjtknxhtzzdqzkqj.supabase.co%2Fstorage%2Fv1%2Fobject%2Fpublic%2Fmedia-dev%2Fcontent%2F1e14f533-18f4-4fdd-8071-cbd1ad0d2da4-dzire.jpg&w=3840&q=75, /_next/image?url=https%3A%2F%2Fqclurjtknxhtzzdqzkqj.supabase.co%2Fstorage%2Fv1%2Fobject%2Fpublic%2Fmedia-dev%2Fcontent%2Fb8af2978-e964-4627-b87d-6ec0f1dc964f-dzire.avif&w=3840&q=75, /_next/image?url=https%3A%2F%2Fqclurjtknxhtzzdqzkqj.supabase.co%2Fstorage%2Fv1%2Fobject%2Fpublic%2Fmedia-dev%2Fcontent%2F1af29cf7-28fc-4ad4-b095-b8f0bfa50eaf-dzire.avif&w=3840&q=75, /_next/image?url=https%3A%2F%2Fqclurjtknxhtzzdqzkqj.supabase.co%2Fstorage%2Fv1%2Fobject%2Fpublic%2Fmedia-dev%2Fcontent%2F3ad9f91b-6c14-48c4-ba20-4972d2c8f64c-dzire.avif&w=3840&q=75`
- `/tata-cars/nexon-ev: /_next/image?url=https%3A%2F%2Fqclurjtknxhtzzdqzkqj.supabase.co%2Fstorage%2Fv1%2Fobject%2Fpublic%2Fmedia-dev%2Fcontent%2Faee8a78b-b61f-4031-9f47-00e999607d20-nexon-ev.avif&w=3840&q=75, /_next/image?url=https%3A%2F%2Fqclurjtknxhtzzdqzkqj.supabase.co%2Fstorage%2Fv1%2Fobject%2Fpublic%2Fmedia-dev%2Fcontent%2Fd05bad60-f96d-407a-b2db-f15050e4c1e1-nexon-ev.jpg&w=3840&q=75, /_next/image?url=https%3A%2F%2Fqclurjtknxhtzzdqzkqj.supabase.co%2Fstorage%2Fv1%2Fobject%2Fpublic%2Fmedia-dev%2Fcontent%2F0d5c63d8-5a2e-42e1-aad0-ee7456dca1f5-nexon-ev.avif&w=3840&q=75, /_next/image?url=https%3A%2F%2Fqclurjtknxhtzzdqzkqj.supabase.co%2Fstorage%2Fv1%2Fobject%2Fpublic%2Fmedia-dev%2Fcontent%2Ffe45bdd4-f9c7-4223-8477-8be5345d39b0-nexon-ev.avif&w=3840&q=75, /_next/image?url=https%3A%2F%2Fqclurjtknxhtzzdqzkqj.supabase.co%2Fstorage%2Fv1%2Fobject%2Fpublic%2Fmedia-dev%2Fcontent%2F3d6c4072-0a5b-48d4-ae4d-2b0cb31455e2-nexon-ev.avif&w=3840&q=75`
- `/maruti-suzuki-cars/baleno: /_next/image?url=https%3A%2F%2Fqclurjtknxhtzzdqzkqj.supabase.co%2Fstorage%2Fv1%2Fobject%2Fpublic%2Fmedia-dev%2Fcontent%2F6d0fef72-c203-4637-bae8-b18ab5aa43ad-baleno.avif&w=3840&q=75, /_next/image?url=https%3A%2F%2Fqclurjtknxhtzzdqzkqj.supabase.co%2Fstorage%2Fv1%2Fobject%2Fpublic%2Fmedia-dev%2Fcontent%2Fef11a54a-c32c-4832-927d-7a035400dfd0-baleno.jpg&w=3840&q=75, /_next/image?url=https%3A%2F%2Fqclurjtknxhtzzdqzkqj.supabase.co%2Fstorage%2Fv1%2Fobject%2Fpublic%2Fmedia-dev%2Fcontent%2Fa09f64df-97c1-4f44-8525-62d29d98d9c9-baleno.avif&w=3840&q=75, /_next/image?url=https%3A%2F%2Fqclurjtknxhtzzdqzkqj.supabase.co%2Fstorage%2Fv1%2Fobject%2Fpublic%2Fmedia-dev%2Fcontent%2Fd1c369ee-871e-4281-ace9-44c85b2556bd-baleno.avif&w=3840&q=75, /_next/image?url=https%3A%2F%2Fqclurjtknxhtzzdqzkqj.supabase.co%2Fstorage%2Fv1%2Fobject%2Fpublic%2Fmedia-dev%2Fcontent%2Fe7672fba-c16e-415c-b94c-40f6ec9f5077-baleno.avif&w=3840&q=75`
- `/kia-cars/seltos: /_next/image?url=https%3A%2F%2Fqclurjtknxhtzzdqzkqj.supabase.co%2Fstorage%2Fv1%2Fobject%2Fpublic%2Fmedia-dev%2Fcontent%2Fee069bd8-7b7c-4b77-8483-d7fb61421efb-seltos.jpg&w=3840&q=75, /_next/image?url=https%3A%2F%2Fqclurjtknxhtzzdqzkqj.supabase.co%2Fstorage%2Fv1%2Fobject%2Fpublic%2Fmedia-dev%2Fcontent%2F48e6af37-68e3-4559-8a6d-c064483a86ce-seltos-next-gen.jpg&w=3840&q=75, /_next/image?url=https%3A%2F%2Fqclurjtknxhtzzdqzkqj.supabase.co%2Fstorage%2Fv1%2Fobject%2Fpublic%2Fmedia-dev%2Fcontent%2Febbe20c5-6cd3-49a4-8c08-431d48ed2c2f-seltos-next-gen.jpg&w=3840&q=75, /_next/image?url=https%3A%2F%2Fqclurjtknxhtzzdqzkqj.supabase.co%2Fstorage%2Fv1%2Fobject%2Fpublic%2Fmedia-dev%2Fcontent%2F357b9645-061a-4bd0-9f91-2ae0cd94424d-seltos-next-gen.jpg&w=3840&q=75, /_next/image?url=https%3A%2F%2Fqclurjtknxhtzzdqzkqj.supabase.co%2Fstorage%2Fv1%2Fobject%2Fpublic%2Fmedia-dev%2Fcontent%2F90844f51-6c04-4f4b-9986-ed78fcd331f0-seltos-next-gen.jpg&w=3840&q=75`
- `/maruti-suzuki-cars/fronx: /_next/image?url=https%3A%2F%2Fqclurjtknxhtzzdqzkqj.supabase.co%2Fstorage%2Fv1%2Fobject%2Fpublic%2Fmedia-dev%2Fcontent%2F734b44d0-3e4e-4d14-a9e7-0518c0aaec9e-fronx.jpg&w=3840&q=75, /_next/image?url=https%3A%2F%2Fqclurjtknxhtzzdqzkqj.supabase.co%2Fstorage%2Fv1%2Fobject%2Fpublic%2Fmedia-dev%2Fcontent%2Faa3269ee-6ff3-47eb-ae30-227f2231345b-fronx.jpg&w=3840&q=75, /_next/image?url=https%3A%2F%2Fqclurjtknxhtzzdqzkqj.supabase.co%2Fstorage%2Fv1%2Fobject%2Fpublic%2Fmedia-dev%2Fcontent%2Fe4604ec2-fdbd-4071-bc72-9eea3d7533dd-fronx.avif&w=3840&q=75, /_next/image?url=https%3A%2F%2Fqclurjtknxhtzzdqzkqj.supabase.co%2Fstorage%2Fv1%2Fobject%2Fpublic%2Fmedia-dev%2Fcontent%2F0818302a-7208-4067-8fea-113d25a75c02-fronx.avif&w=3840&q=75, /_next/image?url=https%3A%2F%2Fqclurjtknxhtzzdqzkqj.supabase.co%2Fstorage%2Fv1%2Fobject%2Fpublic%2Fmedia-dev%2Fcontent%2F40b007cd-2165-4579-a602-00aa99b43ad0-fronx.avif&w=3840&q=75`
- `/ather-bikes/rizta: /_next/image?url=https%3A%2F%2Fqclurjtknxhtzzdqzkqj.supabase.co%2Fstorage%2Fv1%2Fobject%2Fpublic%2Fmedia-dev%2Fcontent%2F2e9f5e3c-4030-4ed6-8306-c90c113bb21a-rizta.avif&w=3840&q=75, /_next/image?url=https%3A%2F%2Fqclurjtknxhtzzdqzkqj.supabase.co%2Fstorage%2Fv1%2Fobject%2Fpublic%2Fmedia-dev%2Fcontent%2Fcd79e2f3-bfc8-44b2-ba99-3748d2d31867-rizta.avif&w=3840&q=75, /_next/image?url=https%3A%2F%2Fqclurjtknxhtzzdqzkqj.supabase.co%2Fstorage%2Fv1%2Fobject%2Fpublic%2Fmedia-dev%2Fcontent%2F7d315b61-7a45-44cf-9ac8-3b9a0308347d-rizta.avif&w=3840&q=75, /_next/image?url=https%3A%2F%2Fqclurjtknxhtzzdqzkqj.supabase.co%2Fstorage%2Fv1%2Fobject%2Fpublic%2Fmedia-dev%2Fcontent%2F91b7f6c6-0ef9-4a85-aa3d-81f6682684ce-rizta.avif&w=3840&q=75`
- `/mahindra-cars/xuv-3xo: /_next/image?url=https%3A%2F%2Fqclurjtknxhtzzdqzkqj.supabase.co%2Fstorage%2Fv1%2Fobject%2Fpublic%2Fmedia-dev%2Fcontent%2F528cb161-5917-4713-984e-c5a78a7f02b3-xuv-3xo.jpg&w=3840&q=75, /_next/image?url=https%3A%2F%2Fqclurjtknxhtzzdqzkqj.supabase.co%2Fstorage%2Fv1%2Fobject%2Fpublic%2Fmedia-dev%2Fcontent%2Ff99a2cd3-24b8-4ec9-bf75-eea8f3631be7-xuv-3xo.jpg&w=3840&q=75, /_next/image?url=https%3A%2F%2Fqclurjtknxhtzzdqzkqj.supabase.co%2Fstorage%2Fv1%2Fobject%2Fpublic%2Fmedia-dev%2Fcontent%2F2aa5a911-2bc5-41ea-881a-308566a8577d-xuv-3xo.avif&w=3840&q=75, /_next/image?url=https%3A%2F%2Fqclurjtknxhtzzdqzkqj.supabase.co%2Fstorage%2Fv1%2Fobject%2Fpublic%2Fmedia-dev%2Fcontent%2Fc1ca69e4-f34e-476f-9eac-bff51bf9266d-xuv-3xo.avif&w=3840&q=75, /_next/image?url=https%3A%2F%2Fqclurjtknxhtzzdqzkqj.supabase.co%2Fstorage%2Fv1%2Fobject%2Fpublic%2Fmedia-dev%2Fcontent%2Fd51e34ff-4ab8-4153-a7a5-8d3626c29270-xuv-3xo.avif&w=3840&q=75`
- `/bajaj-bikes/pulsar-n160: /_next/image?url=https%3A%2F%2Fqclurjtknxhtzzdqzkqj.supabase.co%2Fstorage%2Fv1%2Fobject%2Fpublic%2Fmedia-dev%2Fcontent%2F700fa743-9f16-4fe0-a610-3001fe7c3cf5-pulsar-n160.jpg&w=3840&q=75, /_next/image?url=https%3A%2F%2Fqclurjtknxhtzzdqzkqj.supabase.co%2Fstorage%2Fv1%2Fobject%2Fpublic%2Fmedia-dev%2Fcontent%2Fe6dee5be-3e5b-451e-8acf-e2a8439841de-pulsar-n160.avif&w=3840&q=75, /_next/image?url=https%3A%2F%2Fqclurjtknxhtzzdqzkqj.supabase.co%2Fstorage%2Fv1%2Fobject%2Fpublic%2Fmedia-dev%2Fcontent%2F1aef4175-5c45-4eae-b0e4-9cfd42a85146-pulsar-n160.avif&w=3840&q=75, /_next/image?url=https%3A%2F%2Fqclurjtknxhtzzdqzkqj.supabase.co%2Fstorage%2Fv1%2Fobject%2Fpublic%2Fmedia-dev%2Fcontent%2F62d1fec1-b08b-4206-ad2e-5daa7291536a-pulsar-n160.avif&w=3840&q=75, /_next/image?url=https%3A%2F%2Fqclurjtknxhtzzdqzkqj.supabase.co%2Fstorage%2Fv1%2Fobject%2Fpublic%2Fmedia-dev%2Fcontent%2F743d6c7d-d9b9-4ba2-aa38-4856b0e7ddc8-pulsar-n160.avif&w=3840&q=75`
- `/maruti-suzuki-cars/brezza: /_next/image?url=https%3A%2F%2Fqclurjtknxhtzzdqzkqj.supabase.co%2Fstorage%2Fv1%2Fobject%2Fpublic%2Fmedia-dev%2Fcontent%2F05bd189b-3afb-4ddd-bfd9-2b543a7025a1-brezza.jpg&w=3840&q=75, /_next/image?url=https%3A%2F%2Fqclurjtknxhtzzdqzkqj.supabase.co%2Fstorage%2Fv1%2Fobject%2Fpublic%2Fmedia-dev%2Fcontent%2Ff8af91bc-eece-4bef-9729-924631b2cb60-brezza.jpg&w=3840&q=75, /_next/image?url=https%3A%2F%2Fqclurjtknxhtzzdqzkqj.supabase.co%2Fstorage%2Fv1%2Fobject%2Fpublic%2Fmedia-dev%2Fcontent%2F84306438-5f42-4256-a21d-4128c551c73f-brezza.avif&w=3840&q=75, /_next/image?url=https%3A%2F%2Fqclurjtknxhtzzdqzkqj.supabase.co%2Fstorage%2Fv1%2Fobject%2Fpublic%2Fmedia-dev%2Fcontent%2Fde3aad81-84f8-485a-a17e-224f842d93b2-brezza.avif&w=3840&q=75, /_next/image?url=https%3A%2F%2Fqclurjtknxhtzzdqzkqj.supabase.co%2Fstorage%2Fv1%2Fobject%2Fpublic%2Fmedia-dev%2Fcontent%2Fb1c0c335-4418-4529-8db2-4323ec1748f7-brezza.avif&w=3840&q=75`
- `/bajaj-autos/bajaj-maxima-c: /_next/image?url=https%3A%2F%2Fqclurjtknxhtzzdqzkqj.supabase.co%2Fstorage%2Fv1%2Fobject%2Fpublic%2Fmedia%2Fcontent%2F7c12aa09-c3a2-48e8-93b8-5d7eed086b2e-bajajmaximac.jpg&w=3840&q=75, /_next/image?url=https%3A%2F%2Fqclurjtknxhtzzdqzkqj.supabase.co%2Fstorage%2Fv1%2Fobject%2Fpublic%2Fmedia%2Fcontent%2F48706eae-5138-4d08-b3f7-cd2aa98a40de-bajajmaximac.jpg&w=3840&q=75`
- `/maruti-trucks/super-carry: /_next/image?url=%2Ftrucks%2Fsuper-carry.jpg&w=3840&q=75, /_next/image?url=https%3A%2F%2Fqclurjtknxhtzzdqzkqj.supabase.co%2Fstorage%2Fv1%2Fobject%2Fpublic%2Fmedia-dev%2Fcontent%2Fc7b7dcf3-eeb6-4202-9ded-f16bfc19ca01-maruti-suzuki-super-carry.jpg&w=3840&q=75, /_next/image?url=https%3A%2F%2Fqclurjtknxhtzzdqzkqj.supabase.co%2Fstorage%2Fv1%2Fobject%2Fpublic%2Fmedia-dev%2Fcontent%2Ffa8dee98-b707-47d7-bd6a-94993b92686b-maruti-suzuki-super-carry.avif&w=3840&q=75, /_next/image?url=https%3A%2F%2Fqclurjtknxhtzzdqzkqj.supabase.co%2Fstorage%2Fv1%2Fobject%2Fpublic%2Fmedia-dev%2Fcontent%2F86f2ea17-6994-475c-9057-618d38a16772-maruti-suzuki-super-carry.avif&w=3840&q=75, /_next/image?url=https%3A%2F%2Fqclurjtknxhtzzdqzkqj.supabase.co%2Fstorage%2Fv1%2Fobject%2Fpublic%2Fmedia-dev%2Fcontent%2F6510dc49-0faf-4366-83fc-ff0049a578b2-maruti-suzuki-super-carry.avif&w=3840&q=75`
- `/maruti-suzuki-cars/grand-vitara: /_next/image?url=https%3A%2F%2Fqclurjtknxhtzzdqzkqj.supabase.co%2Fstorage%2Fv1%2Fobject%2Fpublic%2Fmedia-dev%2Fcontent%2Ff015321a-78ac-4ee2-86e8-8a5d3a67b0d7-grand-vitara.jpg&w=3840&q=75, /_next/image?url=https%3A%2F%2Fqclurjtknxhtzzdqzkqj.supabase.co%2Fstorage%2Fv1%2Fobject%2Fpublic%2Fmedia-dev%2Fcontent%2Ff752fce9-4707-410d-9636-9133c5b3f495-grand-vitara.png&w=3840&q=75, /_next/image?url=https%3A%2F%2Fqclurjtknxhtzzdqzkqj.supabase.co%2Fstorage%2Fv1%2Fobject%2Fpublic%2Fmedia-dev%2Fcontent%2F6d3113dd-ad53-469f-a4aa-1c81449ae68c-grand-vitara.avif&w=3840&q=75, /_next/image?url=https%3A%2F%2Fqclurjtknxhtzzdqzkqj.supabase.co%2Fstorage%2Fv1%2Fobject%2Fpublic%2Fmedia-dev%2Fcontent%2F432f2926-f638-48b9-8248-599e431e004d-grand-vitara.avif&w=3840&q=75, /_next/image?url=https%3A%2F%2Fqclurjtknxhtzzdqzkqj.supabase.co%2Fstorage%2Fv1%2Fobject%2Fpublic%2Fmedia-dev%2Fcontent%2F535bddde-ddba-414a-92c7-96e3c4fcde70-grand-vitara.avif&w=3840&q=75`
- `/tata-trucks/tata-ace-ev-1000: /_next/image?url=https%3A%2F%2Fqclurjtknxhtzzdqzkqj.supabase.co%2Fstorage%2Fv1%2Fobject%2Fpublic%2Fmedia%2Fcontent%2Fee894340-2160-47de-8f5e-ccb3e421165c-tataaceev1000.png&w=3840&q=75, /_next/image?url=https%3A%2F%2Fqclurjtknxhtzzdqzkqj.supabase.co%2Fstorage%2Fv1%2Fobject%2Fpublic%2Fmedia%2Fcontent%2F86457481-43c4-4c2b-9d7f-cc6fae0d3638-tataaceev1000.jpg&w=3840&q=75, /_next/image?url=https%3A%2F%2Fqclurjtknxhtzzdqzkqj.supabase.co%2Fstorage%2Fv1%2Fobject%2Fpublic%2Fmedia%2Fcontent%2Fbb2dfd17-e1d1-46af-ad40-729079773443-tataaceev1000.jpg&w=3840&q=75, /_next/image?url=%2Fbrand%2Fvehicle-types%2Fmini-truck.png&w=3840&q=75`
- `/honda-bikes/shine-100: /_next/image?url=https%3A%2F%2Fqclurjtknxhtzzdqzkqj.supabase.co%2Fstorage%2Fv1%2Fobject%2Fpublic%2Fmedia-dev%2Fcontent%2F7291efca-8b77-4e83-a237-1b1241910b55-shine-100.avif&w=3840&q=75, /_next/image?url=https%3A%2F%2Fqclurjtknxhtzzdqzkqj.supabase.co%2Fstorage%2Fv1%2Fobject%2Fpublic%2Fmedia-dev%2Fcontent%2F67371c4f-28da-4486-afb5-63a1c5ef816b-shine-100.avif&w=3840&q=75, /_next/image?url=https%3A%2F%2Fqclurjtknxhtzzdqzkqj.supabase.co%2Fstorage%2Fv1%2Fobject%2Fpublic%2Fmedia-dev%2Fcontent%2F99001f71-9513-4dd7-9225-9d64d61d4f9c-shine-100.avif&w=3840&q=75, /_next/image?url=https%3A%2F%2Fqclurjtknxhtzzdqzkqj.supabase.co%2Fstorage%2Fv1%2Fobject%2Fpublic%2Fmedia-dev%2Fcontent%2F8e4a68b4-5ba1-4dd4-82c7-c3ec95b09157-shine-100.avif&w=3840&q=75, /_next/image?url=https%3A%2F%2Fqclurjtknxhtzzdqzkqj.supabase.co%2Fstorage%2Fv1%2Fobject%2Fpublic%2Fmedia-dev%2Fcontent%2F860006fe-a68e-40b0-98a7-1914e8c4c557-shine-100.avif&w=3840&q=75`
- `/euler-motors-autos/euler-hiload-ev: /_next/image?url=https%3A%2F%2Fqclurjtknxhtzzdqzkqj.supabase.co%2Fstorage%2Fv1%2Fobject%2Fpublic%2Fmedia%2Fcontent%2Fbee89705-11b5-4b3d-aa2a-41a37d4333ec-eulerhiloadev.jpg&w=3840&q=75, /_next/image?url=https%3A%2F%2Fqclurjtknxhtzzdqzkqj.supabase.co%2Fstorage%2Fv1%2Fobject%2Fpublic%2Fmedia%2Fcontent%2F32fcf3e0-e011-4e70-bc13-be9abab6ad50-eulerhiloadev.jpg&w=3840&q=75`
- `/eicher-trucks/eicher-pro-3019: /_next/image?url=https%3A%2F%2Fqclurjtknxhtzzdqzkqj.supabase.co%2Fstorage%2Fv1%2Fobject%2Fpublic%2Fmedia%2Fcontent%2F855e55bc-8bfe-4ea0-bc45-182fdf8bc6ec-eicherpro3019.jpg&w=3840&q=75, /_next/image?url=https%3A%2F%2Fqclurjtknxhtzzdqzkqj.supabase.co%2Fstorage%2Fv1%2Fobject%2Fpublic%2Fmedia%2Fcontent%2Fdd631dea-215c-4c92-aa30-e21ccbde5ceb-eicherpro3019.jpg&w=3840&q=75`
- `/eicher-trucks/pro-2049: /_next/image?url=https%3A%2F%2Fqclurjtknxhtzzdqzkqj.supabase.co%2Fstorage%2Fv1%2Fobject%2Fpublic%2Fmedia%2Fcontent%2Fbc25bd01-d631-4339-9ac2-77bb18550fb5-pro2049.jpg&w=3840&q=75, /_next/image?url=%2Ftrucks%2Fpro-2049.jpg&w=3840&q=75, /_next/image?url=https%3A%2F%2Fqclurjtknxhtzzdqzkqj.supabase.co%2Fstorage%2Fv1%2Fobject%2Fpublic%2Fmedia%2Fcontent%2F2c5ead85-df0a-427b-b6be-a1efcbec548f-pro2049.jpg&w=3840&q=75, /_next/image?url=https%3A%2F%2Fqclurjtknxhtzzdqzkqj.supabase.co%2Fstorage%2Fv1%2Fobject%2Fpublic%2Fmedia%2Fcontent%2Fb47c7596-0b7a-4b14-95a2-c41a47bebc60-pro2049.jpg&w=3840&q=75, /_next/image?url=https%3A%2F%2Fqclurjtknxhtzzdqzkqj.supabase.co%2Fstorage%2Fv1%2Fobject%2Fpublic%2Fmedia%2Fcontent%2F7717088b-7608-4b65-97ff-db465408ba41-pro2049.jpg&w=3840&q=75`
- `/bharatbenz-trucks/bharatbenz-2826c: /_next/image?url=https%3A%2F%2Fqclurjtknxhtzzdqzkqj.supabase.co%2Fstorage%2Fv1%2Fobject%2Fpublic%2Fmedia%2Fcontent%2F9b6776a9-6ff3-45f7-9372-a48c94c2d924-bharatbenz2826c.png&w=3840&q=75, /_next/image?url=%2Fbrand%2Fvehicle-types%2Ftipper.png&w=3840&q=75`
- ... and 639 more

## 4. Playwright JS Rendering Check

| URL | Raw Text Chars | Rendered Text Chars | Similarity | Console/Page Errors |
| --- | ---: | ---: | ---: | ---: |
| `https://sorts-vahan.vercel.app/` | 6,321 | 6,617 | 14% | 0 |
| `https://sorts-vahan.vercel.app/new-cars` | 2,717 | 2,797 | 87% | 0 |
| `https://sorts-vahan.vercel.app/new-trucks/pickup` | 2,613 | 2,743 | 89% | 0 |
