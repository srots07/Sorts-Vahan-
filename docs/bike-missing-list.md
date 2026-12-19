# Bike catalogue: completeness report

Generated 2026-12-18 from the database by `npm run report:catalogue` ([scripts/vehicle-completeness-report.ts](../scripts/vehicle-completeness-report.ts)). Summary of all types: [catalogue-quality.md](catalogue-quality.md).

Live bikes: 392. Upcoming bikes: 18. Published variants: 604.

**Overall quality score: 60%** (live 61%, upcoming 54%).

## How the score works

Each bike is scored only on fields that apply to it, then the categories are averaged:

| Category | Live bike | Upcoming bike |
|---|---|---|
| Variants | share of variants with real names (not Base/Top/Standard) | – |
| Specs | share of filled spec fields across variants. Fuel engine: engine cc, power, torque, mileage, kerb weight. EV: battery, range, power, kerb weight | – |
| Colours | average of: has colours, share with OEM code, share with a photo | – |
| Photos | exterior photos (target 6) | at least 1 exterior photo |
| Price | share of variants with an ex-showroom price | expected price set |
| Source | average of: model has source + verified date, share of variants verified | model has source + verified date |

## Category scores

| Category | Score |
|---|---|
| variants | 33% |
| specs | 92% |
| colours | 45% |
| photos | 43% |
| price | 98% |
| source | 52% |

## Live bikes: gaps

| Gap | Bikes |
|---|---|
| not fully source-verified | 392 |
| colours without OEM code | 391 |
| colours without photo | 307 |
| placeholder variant names (Base/Top/Standard) | 286 |
| only 1 variant (check if more are sold) | 277 |
| fewer than 6 exterior photos | 228 |
| NO PHOTOS | 199 |
| missing spec: kerb weight | 45 |
| missing spec: power | 38 |
| missing spec: battery | 23 |
| missing spec: mileage | 21 |
| missing spec: torque | 9 |
| missing spec: range | 9 |
| no colours | 1 |
| variants without price | 0 |
| missing spec: engine cc | 0 |

## Brands

| Brand | Bikes | Score | Variants | Specs | Colours | Photos | Price | Source |
|---|---|---|---|---|---|---|---|---|
| PURE EV | 3 | **33%** | 0% | 17% | 33% | 0% | 100% | 50% |
| Norton | 2 | **33%** | 0% | 0% | 0% | 0% | 0% | 100% |
| Ferrato | 1 | **39%** | 0% | 50% | 33% | 0% | 100% | 50% |
| Lectrix | 1 | **39%** | 0% | 50% | 33% | 0% | 100% | 50% |
| Okinawa | 3 | **43%** | 0% | 75% | 33% | 0% | 100% | 50% |
| VLF | 3 | **43%** | 0% | 75% | 33% | 0% | 100% | 50% |
| Yo | 3 | **44%** | 33% | 50% | 33% | 0% | 100% | 50% |
| Kawasaki | 27 | **45%** | 0% | 84% | 33% | 0% | 100% | 50% |
| KTM | 21 | **45%** | 0% | 85% | 33% | 0% | 100% | 50% |
| Keeway | 4 | **47%** | 0% | 100% | 33% | 0% | 100% | 50% |
| Moto Morini | 4 | **47%** | 0% | 100% | 33% | 0% | 100% | 50% |
| QJ Motor | 4 | **47%** | 0% | 100% | 33% | 0% | 100% | 50% |
| Raptee HV | 1 | **47%** | 0% | 100% | 33% | 0% | 100% | 50% |
| Zontes | 4 | **47%** | 0% | 100% | 33% | 0% | 100% | 50% |
| Triumph | 21 | **48%** | 7% | 99% | 33% | 0% | 100% | 50% |
| Kinetic Green | 3 | **49%** | 50% | 58% | 33% | 0% | 100% | 50% |
| Simple Energy | 3 | **49%** | 56% | 53% | 33% | 0% | 100% | 50% |
| TVS | 18 | **52%** | 28% | 99% | 33% | 3% | 100% | 50% |
| Revolt | 4 | **52%** | 50% | 81% | 33% | 0% | 100% | 50% |
| Yezdi | 3 | **53%** | 33% | 100% | 33% | 0% | 100% | 50% |
| Vespa | 5 | **53%** | 37% | 100% | 33% | 0% | 100% | 50% |
| Kinetic | 2 | **53%** | 100% | 38% | 33% | 0% | 100% | 50% |
| Suzuki | 13 | **54%** | 38% | 100% | 33% | 1% | 100% | 50% |
| Gemopai | 3 | **54%** | 0% | 58% | 48% | 67% | 100% | 50% |
| Joy e-bike | 9 | **54%** | 0% | 53% | 51% | 70% | 100% | 50% |
| Ultraviolette | 5 | **55%** | 0% | 100% | 33% | 0% | 100% | 70% |
| Royal Enfield | 17 | **56%** | 68% | 100% | 33% | 2% | 88% | 56% |
| Yamaha | 21 | **57%** | 54% | 99% | 33% | 1% | 100% | 55% |
| CFMoto | 4 | **58%** | 0% | 100% | 56% | 71% | 75% | 63% |
| Indian Motorcycle | 11 | **59%** | 0% | 93% | 43% | 70% | 100% | 50% |
| Evolet | 1 | **60%** | 100% | 75% | 33% | 0% | 100% | 50% |
| Oben | 2 | **62%** | 100% | 88% | 33% | 0% | 100% | 50% |
| iVOOMi | 2 | **63%** | 0% | 75% | 56% | 100% | 100% | 50% |
| Matter | 1 | **64%** | 100% | 100% | 33% | 0% | 100% | 50% |
| River | 1 | **64%** | 100% | 100% | 33% | 0% | 100% | 50% |
| Vida (Hero) | 2 | **64%** | 100% | 100% | 33% | 0% | 100% | 50% |
| Avore | 3 | **64%** | 0% | 75% | 60% | 100% | 100% | 50% |
| Ola Electric | 10 | **64%** | 100% | 92% | 33% | 2% | 100% | 70% |
| Jawa | 5 | **67%** | 0% | 100% | 50% | 100% | 100% | 50% |
| Benelli | 5 | **68%** | 0% | 100% | 56% | 100% | 100% | 50% |
| Husqvarna | 2 | **68%** | 0% | 100% | 58% | 100% | 100% | 50% |
| Brixton | 5 | **68%** | 0% | 100% | 63% | 80% | 100% | 60% |
| Harley-Davidson | 11 | **70%** | 14% | 91% | 64% | 100% | 100% | 50% |
| Honda | 33 | **70%** | 39% | 99% | 58% | 82% | 94% | 56% |
| Bajaj | 18 | **72%** | 22% | 100% | 59% | 100% | 100% | 50% |
| Hop Electric | 2 | **73%** | 83% | 58% | 48% | 100% | 100% | 50% |
| BMW Motorrad | 21 | **74%** | 64% | 100% | 52% | 76% | 100% | 50% |
| Aprilia | 8 | **76%** | 56% | 100% | 53% | 98% | 100% | 50% |
| Hero MotoCorp | 20 | **77%** | 53% | 100% | 62% | 99% | 100% | 50% |
| Ducati | 18 | **78%** | 64% | 98% | 57% | 98% | 100% | 50% |
| BGauss | 4 | **78%** | 100% | 63% | 56% | 100% | 100% | 50% |
| Ampere | 4 | **78%** | 63% | 94% | 65% | 100% | 100% | 50% |
| E3 Electric | 1 | **81%** | 100% | 75% | 61% | 100% | 100% | 50% |
| Ather | 5 | **84%** | 100% | 90% | 65% | 100% | 100% | 50% |
| BSA | 2 | **86%** | 100% | 100% | 63% | 100% | 100% | 50% |
| Bounce | 1 | **86%** | 100% | 100% | 67% | 100% | 100% | 50% |

## Complete bikes (100%)

None yet.

## Live bikes

| Brand | Bike | Score | Variants | Specs | Colours | Photos | Price | Source | Photos (ext/int) | Colours | Variants | Missing |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Ampere | [Magnus GMax](/ampere-bikes/magnus) | **78%** | 50% | 100% | 67% | 100% | 100% | 50% | 17/0 | 3 | 2 | 2/2 variants unverified; placeholder variant names (Base/Top/Standard); 3 colours without OEM code |
| Ampere | [Magnus Neo](/ampere-bikes/magnus-neo) | **69%** | 0% | 100% | 67% | 100% | 100% | 50% | 10/0 | 3 | 1 | 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 3 colours without OEM code |
| Ampere | [Nexus](/ampere-bikes/nexus) | **86%** | 100% | 100% | 67% | 100% | 100% | 50% | 10/0 | 2 | 2 | 2/2 variants unverified; 2 colours without OEM code |
| Ampere | [Reo](/ampere-bikes/reo) | **81%** | 100% | 75% | 58% | 100% | 100% | 50% | 12/0 | 4 | 1 | 1/1 variants unverified; specs: kerb weight; 1 colour without photo; 4 colours without OEM code |
| Aprilia | [RS 457](/aprilia-bikes/rs-457) | **74%** | 50% | 100% | 47% | 100% | 100% | 50% | 10/0 | 5 | 2 | 2/2 variants unverified; placeholder variant names (Base/Top/Standard); 3 colours without photo; 5 colours without OEM code |
| Aprilia | [RS 660](/aprilia-bikes/rs-660) | **66%** | 0% | 100% | 44% | 100% | 100% | 50% | 7/0 | 3 | 1 | 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 2 colours without photo; 3 colours without OEM code |
| Aprilia | [RSV4 Factory 1100](/aprilia-bikes/rsv4) | **81%** | 100% | 100% | 50% | 83% | 100% | 50% | 5/0 | 2 | 1 | 5/6 exterior photos; 1/1 variants unverified; 1 colour without photo; 2 colours without OEM code |
| Aprilia | [SR 175](/aprilia-bikes/sr-175) | **84%** | 100% | 100% | 56% | 100% | 100% | 50% | 11/0 | 3 | 2 | 2/2 variants unverified; 1 colour without photo; 3 colours without OEM code |
| Aprilia | [SXR GT](/aprilia-bikes/sxr-gt) | **83%** | 100% | 100% | 47% | 100% | 100% | 50% | 12/0 | 5 | 2 | 2/2 variants unverified; 3 colours without photo; 5 colours without OEM code |
| Aprilia | [Tuareg 660](/aprilia-bikes/tuareg-660) | **68%** | 0% | 100% | 56% | 100% | 100% | 50% | 13/0 | 3 | 1 | 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 1 colour without photo; 3 colours without OEM code |
| Aprilia | [Tuono 457](/aprilia-bikes/tuono-457) | **86%** | 100% | 100% | 67% | 100% | 100% | 50% | 16/0 | 2 | 1 | 1/1 variants unverified; 2 colours without OEM code |
| Aprilia | [Tuono 660](/aprilia-bikes/tuono-660) | **68%** | 0% | 100% | 56% | 100% | 100% | 50% | 10/0 | 3 | 1 | 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 1 colour without photo; 3 colours without OEM code |
| Ather | [450 Apex](/ather-bikes/450-apex) | **86%** | 100% | 100% | 67% | 100% | 100% | 50% | 6/0 | 1 | 1 | 1/1 variants unverified; 1 colour without OEM code |
| Ather | [450S](/ather-bikes/450s) | **86%** | 100% | 100% | 67% | 100% | 100% | 50% | 7/0 | 5 | 2 | 2/2 variants unverified; 5 colours without OEM code |
| Ather | [450X](/ather-bikes/450x) | **86%** | 100% | 100% | 67% | 100% | 100% | 50% | 11/0 | 7 | 2 | 2/2 variants unverified; 7 colours without OEM code |
| Ather | [Konarc](/ather-bikes/konarc) | **77%** | 100% | 50% | 60% | 100% | 100% | 50% | 17/0 | 5 | 3 | 3/3 variants unverified; specs: power, kerb weight; 1 colour without photo; 5 colours without OEM code |
| Ather | [Rizta](/ather-bikes/rizta) | **86%** | 100% | 100% | 67% | 100% | 100% | 50% | 17/0 | 6 | 4 | 4/4 variants unverified; 6 colours without OEM code |
| Avore | [EX1](/avore-bikes/avore-ex1) | **65%** | 0% | 75% | 67% | 100% | 100% | 50% | 11/0 | 3 | 1 | 1/1 variants unverified; placeholder variant names (Base/Top/Standard); specs: kerb weight; 3 colours without OEM code |
| Avore | [EX2](/avore-bikes/avore-ex2) | **63%** | 0% | 75% | 56% | 100% | 100% | 50% | 11/0 | 3 | 1 | 1/1 variants unverified; placeholder variant names (Base/Top/Standard); specs: kerb weight; 1 colour without photo; 3 colours without OEM code |
| Avore | [EX2S](/avore-bikes/avore-ex2s) | **64%** | 0% | 75% | 58% | 100% | 100% | 50% | 15/0 | 4 | 1 | 1/1 variants unverified; placeholder variant names (Base/Top/Standard); specs: kerb weight; 1 colour without photo; 4 colours without OEM code |
| BGauss | [BG C12 MaxR](/bgauss-bikes/bgauss-c12-maxr) | **78%** | 100% | 50% | 67% | 100% | 100% | 50% | 18/0 | 4 | 1 | 1/1 variants unverified; specs: power, kerb weight; 4 colours without OEM code |
| BGauss | [BG MAX C12](/bgauss-bikes/bgauss-max-c12) | **80%** | 100% | 75% | 53% | 100% | 100% | 50% | 17/0 | 10 | 3 | 3/3 variants unverified; specs: kerb weight; 4 colours without photo; 10 colours without OEM code |
| BGauss | [BG OoWah](/bgauss-bikes/bgauss-oowah) | **75%** | 100% | 50% | 50% | 100% | 100% | 50% | 16/0 | 4 | 3 | 3/3 variants unverified; specs: power, kerb weight; 2 colours without photo; 4 colours without OEM code |
| BGauss | [BG RUV 350](/bgauss-bikes/bgauss-ruv-350) | **80%** | 100% | 75% | 56% | 100% | 100% | 50% | 9/0 | 3 | 1 | 1/1 variants unverified; specs: kerb weight; 1 colour without photo; 3 colours without OEM code |
| BMW Motorrad | [C 400 GT](/bmw-motorrad-bikes/c-400-gt) | **78%** | 50% | 100% | 67% | 100% | 100% | 50% | 12/0 | 2 | 2 | 2/2 variants unverified; placeholder variant names (Base/Top/Standard); 2 colours without OEM code |
| BMW Motorrad | [CE 02](/bmw-motorrad-bikes/ce-02) | **67%** | 0% | 100% | 50% | 100% | 100% | 50% | 11/0 | 2 | 1 | 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 1 colour without photo; 2 colours without OEM code |
| BMW Motorrad | [CE 04](/bmw-motorrad-bikes/ce-04) | **78%** | 50% | 100% | 67% | 100% | 100% | 50% | 8/0 | 2 | 2 | 2/2 variants unverified; placeholder variant names (Base/Top/Standard); 2 colours without OEM code |
| BMW Motorrad | [F 450 GS](/bmw-motorrad-bikes/f-450-gs) | **80%** | 75% | 100% | 56% | 100% | 100% | 50% | 16/0 | 3 | 4 | 4/4 variants unverified; placeholder variant names (Base/Top/Standard); 1 colour without photo; 3 colours without OEM code |
| BMW Motorrad | [F 900 GS](/bmw-motorrad-bikes/f-900-gs) | **83%** | 100% | 100% | 50% | 100% | 100% | 50% | 10/0 | 2 | 2 | 2/2 variants unverified; 1 colour without photo; 2 colours without OEM code |
| BMW Motorrad | [F 900 GS Adventure](/bmw-motorrad-bikes/f-900-gs-adventure) | **86%** | 100% | 100% | 67% | 100% | 100% | 50% | 8/0 | 2 | 2 | 2/2 variants unverified; 2 colours without OEM code |
| BMW Motorrad | [G 310 GS](/bmw-motorrad-bikes/g-310-gs) | **50%** | 0% | 100% | 33% | 17% | 100% | 50% | 1/0 | 3 | 1 | 1/6 exterior photos; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 3 colours without photo; 3 colours without OEM code |
| BMW Motorrad | [G 310 R](/bmw-motorrad-bikes/g-310-r) | **52%** | 0% | 100% | 44% | 17% | 100% | 50% | 1/0 | 3 | 1 | 1/6 exterior photos; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 2 colours without photo; 3 colours without OEM code |
| BMW Motorrad | [G 310 RR](/bmw-motorrad-bikes/g-310-rr) | **58%** | 67% | 100% | 33% | 0% | 100% | 50% | 0/0 | 2 | 3 | NO PHOTOS; 3/3 variants unverified; placeholder variant names (Base/Top/Standard); 2 colours without photo; 2 colours without OEM code |
| BMW Motorrad | [K 1600 B](/bmw-motorrad-bikes/k-1600-b) | **81%** | 100% | 100% | 67% | 67% | 100% | 50% | 4/0 | 1 | 1 | 4/6 exterior photos; 1/1 variants unverified; 1 colour without OEM code |
| BMW Motorrad | [K 1600 GTL](/bmw-motorrad-bikes/k-1600-gtl) | **83%** | 100% | 100% | 50% | 100% | 100% | 50% | 6/0 | 2 | 1 | 1/1 variants unverified; 1 colour without photo; 2 colours without OEM code |
| BMW Motorrad | [K 1600 Grand America](/bmw-motorrad-bikes/k-1600-grand-america) | **86%** | 100% | 100% | 67% | 100% | 100% | 50% | 6/0 | 1 | 1 | 1/1 variants unverified; 1 colour without OEM code |
| BMW Motorrad | [M 1000 R](/bmw-motorrad-bikes/m-1000-r) | **78%** | 50% | 100% | 67% | 100% | 100% | 50% | 13/0 | 2 | 2 | 2/2 variants unverified; placeholder variant names (Base/Top/Standard); 2 colours without OEM code |
| BMW Motorrad | [M 1000 RR](/bmw-motorrad-bikes/m-1000-rr) | **64%** | 0% | 100% | 33% | 100% | 100% | 50% | 9/0 | 1 | 1 | 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 1 colour without photo; 1 colour without OEM code |
| BMW Motorrad | [R 12](/bmw-motorrad-bikes/r-12) | **78%** | 50% | 100% | 67% | 100% | 100% | 50% | 12/0 | 2 | 2 | 2/2 variants unverified; placeholder variant names (Base/Top/Standard); 2 colours without OEM code |
| BMW Motorrad | [R 12 G/S](/bmw-motorrad-bikes/r-12-gs) | **83%** | 100% | 100% | 50% | 100% | 100% | 50% | 9/0 | 2 | 1 | 1/1 variants unverified; 1 colour without photo; 2 colours without OEM code |
| BMW Motorrad | [R 12 nineT](/bmw-motorrad-bikes/r-12-ninet) | **78%** | 50% | 100% | 67% | 100% | 100% | 50% | 9/0 | 2 | 2 | 2/2 variants unverified; placeholder variant names (Base/Top/Standard); 2 colours without OEM code |
| BMW Motorrad | [R 1300 GS](/bmw-motorrad-bikes/r-1300-gs) | **83%** | 100% | 100% | 50% | 100% | 100% | 50% | 10/0 | 4 | 5 | 5/5 variants unverified; 2 colours without photo; 4 colours without OEM code |
| BMW Motorrad | [R 1300 GS Adventure](/bmw-motorrad-bikes/r-1300-gs-adventure) | **83%** | 100% | 100% | 50% | 100% | 100% | 50% | 13/0 | 4 | 5 | 5/5 variants unverified; 2 colours without photo; 4 colours without OEM code |
| BMW Motorrad | [S 1000 R](/bmw-motorrad-bikes/s-1000-r) | **61%** | 80% | 100% | 33% | 0% | 100% | 50% | 0/0 | 2 | 5 | NO PHOTOS; 5/5 variants unverified; placeholder variant names (Base/Top/Standard); 2 colours without photo; 2 colours without OEM code |
| BMW Motorrad | [S 1000 RR](/bmw-motorrad-bikes/s-1000-rr) | **61%** | 80% | 100% | 33% | 0% | 100% | 50% | 0/0 | 2 | 5 | NO PHOTOS; 5/5 variants unverified; placeholder variant names (Base/Top/Standard); 2 colours without photo; 2 colours without OEM code |
| BSA | [Gold Star 650](/bsa-bikes/gold-star-650) | **85%** | 100% | 100% | 60% | 100% | 100% | 50% | 16/0 | 5 | 5 | 5/5 variants unverified; 1 colour without photo; 5 colours without OEM code |
| BSA | [Scrambler 650](/bsa-bikes/scrambler-650) | **86%** | 100% | 100% | 67% | 100% | 100% | 50% | 13/0 | 3 | 3 | 3/3 variants unverified; 3 colours without OEM code |
| Bajaj | [Avenger Cruise 220](/bajaj-bikes/avenger-cruise-220) | **67%** | 0% | 100% | 50% | 100% | 100% | 50% | 8/0 | 2 | 1 | 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 1 colour without photo; 2 colours without OEM code |
| Bajaj | [Avenger Street 220](/bajaj-bikes/avenger-street-220) | **67%** | 0% | 100% | 50% | 100% | 100% | 50% | 13/0 | 2 | 1 | 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 1 colour without photo; 2 colours without OEM code |
| Bajaj | [CT 110X](/bajaj-bikes/ct-110x) | **68%** | 0% | 100% | 56% | 100% | 100% | 50% | 11/0 | 3 | 1 | 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 1 colour without photo; 3 colours without OEM code |
| Bajaj | [Dominar 250](/bajaj-bikes/dominar-250) | **69%** | 0% | 100% | 67% | 100% | 100% | 50% | 15/0 | 3 | 1 | 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 3 colours without OEM code |
| Bajaj | [Dominar 400](/bajaj-bikes/dominar-400) | **69%** | 0% | 100% | 67% | 100% | 100% | 50% | 14/0 | 2 | 1 | 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 2 colours without OEM code |
| Bajaj | [Freedom 125](/bajaj-bikes/freedom-125) | **85%** | 100% | 100% | 60% | 100% | 100% | 50% | 15/0 | 5 | 3 | 3/3 variants unverified; 1 colour without photo; 5 colours without OEM code |
| Bajaj | [Platina 100](/bajaj-bikes/platina-100) | **68%** | 0% | 100% | 58% | 100% | 100% | 50% | 16/0 | 4 | 1 | 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 1 colour without photo; 4 colours without OEM code |
| Bajaj | [Platina 110](/bajaj-bikes/platina-110) | **85%** | 100% | 100% | 58% | 100% | 100% | 50% | 14/0 | 4 | 1 | 1/1 variants unverified; 1 colour without photo; 4 colours without OEM code |
| Bajaj | [Pulsar 125](/bajaj-bikes/pulsar-125) | **82%** | 100% | 100% | 42% | 100% | 100% | 50% | 22/0 | 4 | 1 | 1/1 variants unverified; 3 colours without photo; 4 colours without OEM code |
| Bajaj | [Pulsar 150](/bajaj-bikes/pulsar-150) | **67%** | 0% | 100% | 50% | 100% | 100% | 50% | 6/0 | 4 | 1 | 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 2 colours without photo; 4 colours without OEM code |
| Bajaj | [Pulsar 220F](/bajaj-bikes/pulsar-220f) | **68%** | 0% | 100% | 58% | 100% | 100% | 50% | 15/0 | 4 | 1 | 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 1 colour without photo; 4 colours without OEM code |
| Bajaj | [Pulsar N160](/bajaj-bikes/pulsar-n160) | **85%** | 100% | 100% | 61% | 100% | 100% | 50% | 20/0 | 6 | 2 | 2/2 variants unverified; 1 colour without photo; 6 colours without OEM code |
| Bajaj | [Pulsar N250](/bajaj-bikes/pulsar-n250) | **69%** | 0% | 100% | 67% | 100% | 100% | 50% | 19/0 | 3 | 1 | 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 3 colours without OEM code |
| Bajaj | [Pulsar NS125](/bajaj-bikes/pulsar-ns125) | **69%** | 0% | 100% | 67% | 100% | 100% | 50% | 20/0 | 5 | 1 | 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 5 colours without OEM code |
| Bajaj | [Pulsar NS160](/bajaj-bikes/pulsar-ns160) | **69%** | 0% | 100% | 67% | 100% | 100% | 50% | 14/0 | 4 | 1 | 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 4 colours without OEM code |
| Bajaj | [Pulsar NS200](/bajaj-bikes/pulsar-ns200) | **69%** | 0% | 100% | 67% | 100% | 100% | 50% | 21/0 | 4 | 1 | 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 4 colours without OEM code |
| Bajaj | [Pulsar NS400Z](/bajaj-bikes/pulsar-ns400z) | **69%** | 0% | 100% | 67% | 100% | 100% | 50% | 18/0 | 4 | 1 | 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 4 colours without OEM code |
| Bajaj | [Pulsar RS200](/bajaj-bikes/pulsar-rs200) | **68%** | 0% | 100% | 56% | 100% | 100% | 50% | 14/0 | 3 | 1 | 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 1 colour without photo; 3 colours without OEM code |
| Benelli | [502C](/benelli-bikes/502c) | **67%** | 0% | 100% | 50% | 100% | 100% | 50% | 13/0 | 2 | 1 | 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 1 colour without photo; 2 colours without OEM code |
| Benelli | [Imperiale 400](/benelli-bikes/imperiale-400) | **69%** | 0% | 100% | 67% | 100% | 100% | 50% | 20/0 | 3 | 1 | 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 3 colours without OEM code |
| Benelli | [Leoncino 500](/benelli-bikes/leoncino-500) | **67%** | 0% | 100% | 50% | 100% | 100% | 50% | 7/0 | 2 | 1 | 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 1 colour without photo; 2 colours without OEM code |
| Benelli | [TRK 502](/benelli-bikes/trk-502) | **68%** | 0% | 100% | 56% | 100% | 100% | 50% | 9/0 | 3 | 1 | 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 1 colour without photo; 3 colours without OEM code |
| Benelli | [TRK 502X](/benelli-bikes/trk-502x) | **68%** | 0% | 100% | 56% | 100% | 100% | 50% | 10/0 | 3 | 1 | 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 1 colour without photo; 3 colours without OEM code |
| Bounce | [Infinity E1](/bounce-bikes/bounce-infinity-e1) | **86%** | 100% | 100% | 67% | 100% | 100% | 50% | 23/0 | 5 | 3 | 3/3 variants unverified; 5 colours without OEM code |
| Brixton | [Cromwell 1200](/brixton-bikes/cromwell-1200) | **69%** | 0% | 100% | 67% | 100% | 100% | 50% | 10/0 | 2 | 1 | 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 2 colours without OEM code |
| Brixton | [Cromwell 1200 X](/brixton-bikes/cromwell-1200x) | **69%** | 0% | 100% | 67% | 100% | 100% | 50% | 8/0 | 1 | 1 | 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 1 colour without OEM code |
| Brixton | [Crossfire 500 X](/brixton-bikes/crossfire-500x) | **69%** | 0% | 100% | 67% | 100% | 100% | 50% | 10/0 | 3 | 1 | 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 3 colours without OEM code |
| Brixton | [Crossfire 500 XC](/brixton-bikes/crossfire-500xc) | **67%** | 0% | 100% | 50% | 100% | 100% | 50% | 16/0 | 2 | 1 | 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 1 colour without photo; 2 colours without OEM code |
| CFMoto | [300NK](/cfmoto-bikes/300nk) | **69%** | 0% | 100% | 67% | 100% | 100% | 50% | 9/0 | 2 | 1 | 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 2 colours without OEM code |
| CFMoto | [650MT](/cfmoto-bikes/650mt) | **64%** | 0% | 100% | 50% | 83% | 100% | 50% | 5/0 | 2 | 1 | 5/6 exterior photos; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 1 colour without photo; 2 colours without OEM code |
| CFMoto | [650NK](/cfmoto-bikes/650nk) | **67%** | 0% | 100% | 50% | 100% | 100% | 50% | 6/0 | 2 | 1 | 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 1 colour without photo; 2 colours without OEM code |
| Ducati | [DesertX](/ducati-bikes/desertx) | **86%** | 100% | 100% | 67% | 100% | 100% | 50% | 11/0 | 1 | 2 | 2/2 variants unverified; 1 colour without OEM code |
| Ducati | [Desmo450 EDX](/ducati-bikes/desmo450-edx) | **66%** | 0% | 80% | 67% | 100% | 100% | 50% | 7/0 | 1 | 1 | 1/1 variants unverified; placeholder variant names (Base/Top/Standard); specs: mileage; 1 colour without OEM code |
| Ducati | [Desmo450 MX](/ducati-bikes/desmo450-mx) | **74%** | 50% | 80% | 67% | 100% | 100% | 50% | 11/0 | 1 | 2 | 2/2 variants unverified; placeholder variant names (Base/Top/Standard); specs: mileage; 1 colour without OEM code |
| Ducati | [Diavel V4](/ducati-bikes/diavel-v4) | **69%** | 0% | 100% | 67% | 100% | 100% | 50% | 16/0 | 2 | 1 | 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 2 colours without OEM code |
| Ducati | [Formula 73](/ducati-bikes/formula-73) | **78%** | 100% | 100% | 33% | 83% | 100% | 50% | 5/0 | 1 | 1 | 5/6 exterior photos; 1/1 variants unverified; 1 colour without photo; 1 colour without OEM code |
| Ducati | [Hypermotard 698 Mono](/ducati-bikes/hypermotard-698-mono) | **83%** | 100% | 100% | 50% | 100% | 100% | 50% | 8/0 | 2 | 2 | 2/2 variants unverified; 1 colour without photo; 2 colours without OEM code |
| Ducati | [Hypermotard V2](/ducati-bikes/hypermotard-v2) | **69%** | 0% | 100% | 67% | 100% | 100% | 50% | 12/0 | 1 | 1 | 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 1 colour without OEM code |
| Ducati | [Monster](/ducati-bikes/monster) | **86%** | 100% | 100% | 67% | 100% | 100% | 50% | 16/0 | 2 | 2 | 2/2 variants unverified; 2 colours without OEM code |
| Ducati | [Multistrada V2](/ducati-bikes/multistrada-v2) | **86%** | 100% | 100% | 67% | 100% | 100% | 50% | 13/0 | 1 | 2 | 2/2 variants unverified; 1 colour without OEM code |
| Ducati | [Multistrada V4](/ducati-bikes/multistrada-v4) | **82%** | 100% | 100% | 44% | 100% | 100% | 50% | 20/0 | 3 | 6 | 6/6 variants unverified; 2 colours without photo; 3 colours without OEM code |
| Ducati | [Panigale V2](/ducati-bikes/panigale-v2) | **86%** | 100% | 100% | 67% | 100% | 100% | 50% | 13/0 | 2 | 2 | 2/2 variants unverified; 2 colours without OEM code |
| Ducati | [Panigale V4](/ducati-bikes/panigale-v4) | **86%** | 100% | 100% | 67% | 100% | 100% | 50% | 9/0 | 1 | 3 | 3/3 variants unverified; 1 colour without OEM code |
| Ducati | [Scrambler Full Throttle](/ducati-bikes/scrambler-full-throttle) | **61%** | 0% | 100% | 33% | 83% | 100% | 50% | 5/0 | 1 | 1 | 5/6 exterior photos; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 1 colour without photo; 1 colour without OEM code |
| Ducati | [Scrambler Icon](/ducati-bikes/scrambler-icon) | **81%** | 100% | 100% | 33% | 100% | 100% | 50% | 9/0 | 4 | 2 | 2/2 variants unverified; 4 colours without photo; 4 colours without OEM code |
| Ducati | [Scrambler Nightshift](/ducati-bikes/scrambler-nightshift) | **64%** | 0% | 100% | 33% | 100% | 100% | 50% | 10/0 | 1 | 1 | 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 1 colour without photo; 1 colour without OEM code |
| Ducati | [Streetfighter V2](/ducati-bikes/streetfighter-v2) | **86%** | 100% | 100% | 67% | 100% | 100% | 50% | 6/0 | 2 | 3 | 3/3 variants unverified; 2 colours without OEM code |
| Ducati | [Streetfighter V4](/ducati-bikes/streetfighter-v4) | **86%** | 100% | 100% | 67% | 100% | 100% | 50% | 9/0 | 1 | 2 | 2/2 variants unverified; 1 colour without OEM code |
| Ducati | [XDiavel V4](/ducati-bikes/xdiavel-v4) | **69%** | 0% | 100% | 67% | 100% | 100% | 50% | 12/0 | 2 | 1 | 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 2 colours without OEM code |
| E3 Electric | [TRION](/e3-electric-bikes/e3-trion) | **81%** | 100% | 75% | 61% | 100% | 100% | 50% | 12/0 | 6 | 3 | 3/3 variants unverified; specs: kerb weight; 1 colour without photo; 6 colours without OEM code |
| Evolet | [Pony](/evolet-bikes/evolet-pony) | **60%** | 100% | 75% | 33% | 0% | 100% | 50% | 0/0 | 3 | 2 | NO PHOTOS; 2/2 variants unverified; specs: kerb weight; 3 colours without photo; 3 colours without OEM code |
| Ferrato | [FEV 650](/ferrato-bikes/ferrato-fev-650) | **39%** | 0% | 50% | 33% | 0% | 100% | 50% | 0/0 | 3 | 1 | NO PHOTOS; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); specs: battery, power; 3 colours without photo; 3 colours without OEM code |
| Gemopai | [Astrid Lite](/gemopai-bikes/gemopai-astrid-lite) | **63%** | 0% | 75% | 50% | 100% | 100% | 50% | 13/0 | 6 | 1 | 1/1 variants unverified; placeholder variant names (Base/Top/Standard); specs: kerb weight; 3 colours without photo; 6 colours without OEM code |
| Gemopai | [Ryder](/gemopai-bikes/gemopai-ryder) | **39%** | 0% | 50% | 33% | 0% | 100% | 50% | 0/0 | 6 | 1 | NO PHOTOS; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); specs: battery, kerb weight; 6 colours without photo; 6 colours without OEM code |
| Gemopai | [Ryder Supermax](/gemopai-bikes/gemopai-ryder-supermax) | **60%** | 0% | 50% | 61% | 100% | 100% | 50% | 14/0 | 6 | 1 | 1/1 variants unverified; placeholder variant names (Base/Top/Standard); specs: battery, kerb weight; 1 colour without photo; 6 colours without OEM code |
| Harley-Davidson | [Breakout](/harley-davidson-bikes/breakout) | **69%** | 0% | 100% | 67% | 100% | 100% | 50% | 15/0 | 2 | 1 | 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 2 colours without OEM code |
| Harley-Davidson | [Fat Boy](/harley-davidson-bikes/fat-boy) | **66%** | 0% | 80% | 67% | 100% | 100% | 50% | 13/0 | 2 | 1 | 1/1 variants unverified; placeholder variant names (Base/Top/Standard); specs: power; 2 colours without OEM code |
| Harley-Davidson | [Heritage Classic](/harley-davidson-bikes/heritage-classic) | **66%** | 0% | 80% | 67% | 100% | 100% | 50% | 13/0 | 2 | 1 | 1/1 variants unverified; placeholder variant names (Base/Top/Standard); specs: power; 2 colours without OEM code |
| Harley-Davidson | [Nightster](/harley-davidson-bikes/nightster) | **78%** | 50% | 100% | 67% | 100% | 100% | 50% | 15/0 | 2 | 2 | 2/2 variants unverified; placeholder variant names (Base/Top/Standard); 2 colours without OEM code |
| Harley-Davidson | [Pan America 1250 Special](/harley-davidson-bikes/pan-america-1250) | **83%** | 100% | 100% | 50% | 100% | 100% | 50% | 14/0 | 2 | 1 | 1/1 variants unverified; 1 colour without photo; 2 colours without OEM code |
| Harley-Davidson | [Road Glide](/harley-davidson-bikes/road-glide) | **66%** | 0% | 80% | 67% | 100% | 100% | 50% | 14/0 | 2 | 1 | 1/1 variants unverified; placeholder variant names (Base/Top/Standard); specs: power; 2 colours without OEM code |
| Harley-Davidson | [Sportster S](/harley-davidson-bikes/sportster-s) | **67%** | 0% | 100% | 50% | 100% | 100% | 50% | 14/0 | 2 | 1 | 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 1 colour without photo; 2 colours without OEM code |
| Harley-Davidson | [Street Bob](/harley-davidson-bikes/street-bob) | **66%** | 0% | 80% | 67% | 100% | 100% | 50% | 14/0 | 2 | 1 | 1/1 variants unverified; placeholder variant names (Base/Top/Standard); specs: power; 2 colours without OEM code |
| Harley-Davidson | [Street Glide](/harley-davidson-bikes/street-glide) | **66%** | 0% | 80% | 67% | 100% | 100% | 50% | 15/0 | 2 | 1 | 1/1 variants unverified; placeholder variant names (Base/Top/Standard); specs: power; 2 colours without OEM code |
| Harley-Davidson | [X440](/harley-davidson-bikes/x440) | **69%** | 0% | 100% | 67% | 100% | 100% | 50% | 14/0 | 3 | 1 | 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 3 colours without OEM code |
| Harley-Davidson | [X440 T](/harley-davidson-bikes/x440t) | **69%** | 0% | 100% | 67% | 100% | 100% | 50% | 17/0 | 4 | 1 | 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 4 colours without OEM code |
| Hero MotoCorp | [Destini 110](/hero-bikes/destini-110) | **84%** | 100% | 100% | 53% | 100% | 100% | 50% | 12/0 | 5 | 1 | 1/1 variants unverified; 2 colours without photo; 5 colours without OEM code |
| Hero MotoCorp | [Destini 125](/hero-bikes/destini-125) | **86%** | 100% | 100% | 67% | 100% | 100% | 50% | 22/0 | 5 | 1 | 1/1 variants unverified; 5 colours without OEM code |
| Hero MotoCorp | [Destini Prime](/hero-bikes/destini-prime) | **69%** | 0% | 100% | 67% | 100% | 100% | 50% | 13/0 | 4 | 1 | 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 4 colours without OEM code |
| Hero MotoCorp | [Glamour](/hero-bikes/glamour) | **68%** | 0% | 100% | 56% | 100% | 100% | 50% | 12/0 | 3 | 1 | 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 1 colour without photo; 3 colours without OEM code |
| Hero MotoCorp | [Glamour X](/hero-bikes/glamour-x) | **86%** | 100% | 100% | 67% | 100% | 100% | 50% | 16/0 | 5 | 1 | 1/1 variants unverified; 5 colours without OEM code |
| Hero MotoCorp | [HF 100](/hero-bikes/hf-100) | **68%** | 0% | 100% | 56% | 100% | 100% | 50% | 10/0 | 3 | 1 | 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 1 colour without photo; 3 colours without OEM code |
| Hero MotoCorp | [HF Deluxe](/hero-bikes/hf-deluxe) | **79%** | 67% | 100% | 57% | 100% | 100% | 50% | 15/0 | 7 | 3 | 3/3 variants unverified; placeholder variant names (Base/Top/Standard); 2 colours without photo; 7 colours without OEM code |
| Hero MotoCorp | [Karizma XMR](/hero-bikes/karizma-xmr) | **67%** | 0% | 100% | 67% | 83% | 100% | 50% | 5/0 | 1 | 1 | 5/6 exterior photos; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 1 colour without OEM code |
| Hero MotoCorp | [Passion Plus](/hero-bikes/passion-plus) | **69%** | 0% | 100% | 67% | 100% | 100% | 50% | 19/0 | 4 | 1 | 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 4 colours without OEM code |
| Hero MotoCorp | [Pleasure Plus](/hero-bikes/pleasure-plus) | **86%** | 100% | 100% | 67% | 100% | 100% | 50% | 18/0 | 5 | 2 | 2/2 variants unverified; 5 colours without OEM code |
| Hero MotoCorp | [Splendor Plus](/hero-bikes/splendor-plus) | **85%** | 100% | 93% | 67% | 100% | 100% | 50% | 18/0 | 5 | 8 | 8/8 variants unverified; specs: mileage; 5 colours without OEM code |
| Hero MotoCorp | [Super Splendor](/hero-bikes/super-splendor) | **86%** | 100% | 100% | 67% | 100% | 100% | 50% | 15/0 | 5 | 2 | 2/2 variants unverified; 5 colours without OEM code |
| Hero MotoCorp | [Xoom 110](/hero-bikes/xoom-110) | **84%** | 100% | 100% | 56% | 100% | 100% | 50% | 12/0 | 6 | 1 | 1/1 variants unverified; 2 colours without photo; 6 colours without OEM code |
| Hero MotoCorp | [Xoom 125](/hero-bikes/xoom-125) | **86%** | 100% | 100% | 67% | 100% | 100% | 50% | 18/0 | 4 | 1 | 1/1 variants unverified; 4 colours without OEM code |
| Hero MotoCorp | [Xoom 160](/hero-bikes/xoom-160) | **69%** | 0% | 100% | 67% | 100% | 100% | 50% | 17/0 | 4 | 1 | 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 4 colours without OEM code |
| Hero MotoCorp | [Xpulse 200 4V](/hero-bikes/xpulse-200-4v) | **68%** | 0% | 100% | 60% | 100% | 100% | 50% | 13/0 | 5 | 1 | 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 1 colour without photo; 5 colours without OEM code |
| Hero MotoCorp | [Xpulse 210](/hero-bikes/xpulse-210) | **68%** | 0% | 100% | 56% | 100% | 100% | 50% | 15/0 | 3 | 2 | 2/2 variants unverified; placeholder variant names (Base/Top/Standard); 1 colour without photo; 3 colours without OEM code |
| Hero MotoCorp | [Xtreme 125R](/hero-bikes/xtreme-125r) | **86%** | 100% | 100% | 67% | 100% | 100% | 50% | 19/0 | 1 | 3 | 3/3 variants unverified; 1 colour without OEM code |
| Hero MotoCorp | [Xtreme 160R](/hero-bikes/xtreme-160r) | **82%** | 100% | 100% | 40% | 100% | 100% | 50% | 8/0 | 5 | 2 | 2/2 variants unverified; 4 colours without photo; 5 colours without OEM code |
| Hero MotoCorp | [Xtreme 250R](/hero-bikes/xtreme-250r) | **69%** | 0% | 100% | 67% | 100% | 100% | 50% | 15/0 | 3 | 1 | 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 3 colours without OEM code |
| Honda | [ADV160](/honda-bikes/adv160) | **38%** | 0% | 80% | 0% | 0% | 100% | 50% | 0/0 | 0 | 1 | NO PHOTOS; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); specs: mileage; no colours |
| Honda | [Activa](/honda-bikes/activa) | **80%** | 67% | 100% | 61% | 100% | 100% | 50% | 16/0 | 6 | 3 | 3/3 variants unverified; placeholder variant names (Base/Top/Standard); 1 colour without photo; 6 colours without OEM code |
| Honda | [Activa 125](/honda-bikes/activa-125) | **68%** | 0% | 100% | 56% | 100% | 100% | 50% | 19/0 | 6 | 1 | 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 2 colours without photo; 6 colours without OEM code |
| Honda | [Activa e:](/honda-bikes/activa-e) | **86%** | 100% | 100% | 67% | 100% | 100% | 50% | 14/0 | 5 | 1 | 1/1 variants unverified; 5 colours without OEM code |
| Honda | [CB125 Hornet](/honda-bikes/cb125-hornet) | **69%** | 0% | 100% | 67% | 100% | 100% | 50% | 15/0 | 4 | 1 | 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 4 colours without OEM code |
| Honda | [CB300F](/honda-bikes/cb300f) | **69%** | 0% | 100% | 67% | 100% | 100% | 50% | 11/0 | 3 | 1 | 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 3 colours without OEM code |
| Honda | [CB350](/honda-bikes/cb350) | **81%** | 67% | 100% | 67% | 100% | 100% | 50% | 24/0 | 2 | 3 | 3/3 variants unverified; placeholder variant names (Base/Top/Standard); 2 colours without OEM code |
| Honda | [CB350 H'ness](/honda-bikes/h-ness-cb350) | **81%** | 67% | 100% | 67% | 100% | 100% | 50% | 11/0 | 3 | 3 | 3/3 variants unverified; placeholder variant names (Base/Top/Standard); 3 colours without OEM code |
| Honda | [CB350C](/honda-bikes/cb350c) | **81%** | 67% | 100% | 67% | 100% | 100% | 50% | 18/0 | 2 | 3 | 3/3 variants unverified; placeholder variant names (Base/Top/Standard); 2 colours without OEM code |
| Honda | [CB350RS](/honda-bikes/cb350rs) | **78%** | 50% | 100% | 67% | 100% | 100% | 50% | 15/0 | 2 | 2 | 2/2 variants unverified; placeholder variant names (Base/Top/Standard); 2 colours without OEM code |
| Honda | [CB500](/honda-bikes/cb500) | **67%** | 0% | 100% | 50% | 100% | 100% | 50% | 11/0 | 2 | 1 | 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 1 colour without photo; 2 colours without OEM code |
| Honda | [CB650R](/honda-bikes/cb650r) | **64%** | 0% | 100% | 67% | 67% | 100% | 50% | 4/0 | 2 | 1 | 4/6 exterior photos; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 2 colours without OEM code |
| Honda | [CB750 Hornet E-Clutch](/honda-bikes/cb750-hornet) | **83%** | 100% | 100% | 50% | 100% | 100% | 50% | 10/0 | 2 | 1 | 1/1 variants unverified; 1 colour without photo; 2 colours without OEM code |
| Honda | [CBR650R](/honda-bikes/cbr650r) | **56%** | 0% | 100% | 50% | 33% | 100% | 50% | 2/0 | 2 | 1 | 2/6 exterior photos; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 1 colour without photo; 2 colours without OEM code |
| Honda | [Dio](/honda-bikes/dio) | **68%** | 0% | 100% | 58% | 100% | 100% | 50% | 14/0 | 4 | 1 | 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 1 colour without photo; 4 colours without OEM code |
| Honda | [Dio 125](/honda-bikes/dio-125) | **69%** | 0% | 100% | 67% | 100% | 100% | 50% | 15/0 | 3 | 1 | 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 3 colours without OEM code |
| Honda | [Gold Wing Tour](/honda-bikes/gold-wing-tour) | **67%** | 0% | 100% | 50% | 100% | 100% | 50% | 9/0 | 2 | 1 | 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 1 colour without photo; 2 colours without OEM code |
| Honda | [Hornet 2.0](/honda-bikes/hornet-2-0) | **65%** | 0% | 100% | 42% | 100% | 100% | 50% | 10/0 | 4 | 1 | 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 3 colours without photo; 4 colours without OEM code |
| Honda | [Livo](/honda-bikes/livo) | **82%** | 100% | 100% | 44% | 100% | 100% | 50% | 9/0 | 3 | 1 | 1/1 variants unverified; 2 colours without photo; 3 colours without OEM code |
| Honda | [NX200](/honda-bikes/nx200) | **68%** | 0% | 100% | 56% | 100% | 100% | 50% | 12/0 | 3 | 1 | 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 1 colour without photo; 3 colours without OEM code |
| Honda | [NX500 E-Clutch](/honda-bikes/nx500) | **82%** | 100% | 100% | 44% | 100% | 100% | 50% | 13/0 | 3 | 1 | 1/1 variants unverified; 2 colours without photo; 3 colours without OEM code |
| Honda | [QC1](/honda-bikes/qc1) | **69%** | 0% | 100% | 67% | 100% | 100% | 50% | 14/0 | 4 | 1 | 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 4 colours without OEM code |
| Honda | [Rebel 300](/honda-bikes/rebel-300) | **78%** | 50% | 100% | 67% | 100% | 100% | 50% | 11/0 | 2 | 2 | 2/2 variants unverified; placeholder variant names (Base/Top/Standard); 2 colours without OEM code |
| Honda | [SP 125](/honda-bikes/sp-125) | **68%** | 0% | 100% | 60% | 100% | 100% | 50% | 15/0 | 5 | 1 | 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 1 colour without photo; 5 colours without OEM code |
| Honda | [SP 160](/honda-bikes/sp-160) | **86%** | 100% | 100% | 67% | 100% | 100% | 50% | 12/0 | 4 | 1 | 1/1 variants unverified; 4 colours without OEM code |
| Honda | [Shine 100](/honda-bikes/shine-100) | **77%** | 50% | 100% | 60% | 100% | 100% | 50% | 17/0 | 5 | 2 | 2/2 variants unverified; placeholder variant names (Base/Top/Standard); 1 colour without photo; 5 colours without OEM code |
| Honda | [Shine 125](/honda-bikes/shine-125) | **84%** | 100% | 100% | 56% | 100% | 100% | 50% | 10/0 | 6 | 1 | 1/1 variants unverified; 2 colours without photo; 6 colours without OEM code |
| Honda | [Unicorn](/honda-bikes/unicorn) | **69%** | 0% | 100% | 67% | 100% | 100% | 50% | 12/0 | 3 | 1 | 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 3 colours without OEM code |
| Honda | [XL750 Transalp E-Clutch](/honda-bikes/xl750-transalp) | **86%** | 100% | 100% | 67% | 100% | 100% | 50% | 7/0 | 2 | 1 | 1/1 variants unverified; 2 colours without OEM code |
| Hop Electric | [LEO](/hop-electric-bikes/hop-leo) | **70%** | 100% | 17% | 56% | 100% | 100% | 50% | 18/0 | 3 | 3 | 3/3 variants unverified; specs: battery, kerb weight, range, power; 1 colour without photo; 3 colours without OEM code |
| Hop Electric | [OXO](/hop-electric-bikes/hop-oxo) | **76%** | 67% | 100% | 40% | 100% | 100% | 50% | 8/0 | 5 | 3 | 3/3 variants unverified; placeholder variant names (Base/Top/Standard); 4 colours without photo; 5 colours without OEM code |
| Husqvarna | [Svartpilen 401](/husqvarna-bikes/svartpilen-401) | **69%** | 0% | 100% | 67% | 100% | 100% | 50% | 7/0 | 2 | 1 | 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 2 colours without OEM code |
| Husqvarna | [Vitpilen 250](/husqvarna-bikes/vitpilen-250) | **67%** | 0% | 100% | 50% | 100% | 100% | 50% | 7/0 | 2 | 1 | 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 1 colour without photo; 2 colours without OEM code |
| Indian Motorcycle | [101 Scout](/indian-motorcycle-bikes/indian-101-scout) | **66%** | 0% | 100% | 44% | 100% | 100% | 50% | 6/0 | 6 | 1 | 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 4 colours without photo; 6 colours without OEM code |
| Indian Motorcycle | [Chief Bobber Dark Horse](/indian-motorcycle-bikes/indian-chief-bobber-dark-horse) | **61%** | 0% | 80% | 33% | 100% | 100% | 50% | 8/0 | 2 | 1 | 1/1 variants unverified; placeholder variant names (Base/Top/Standard); specs: power; 2 colours without photo; 2 colours without OEM code |
| Indian Motorcycle | [Chief Dark Horse](/indian-motorcycle-bikes/indian-chief-dark-horse) | **63%** | 0% | 80% | 50% | 100% | 100% | 50% | 7/0 | 2 | 1 | 1/1 variants unverified; placeholder variant names (Base/Top/Standard); specs: power; 1 colour without photo; 2 colours without OEM code |
| Indian Motorcycle | [Scout Bobber](/indian-motorcycle-bikes/indian-scout-bobber) | **62%** | 0% | 100% | 39% | 83% | 100% | 50% | 5/0 | 6 | 1 | 5/6 exterior photos; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 5 colours without photo; 6 colours without OEM code |
| Indian Motorcycle | [Scout Classic](/indian-motorcycle-bikes/indian-scout-classic) | **62%** | 0% | 100% | 39% | 83% | 100% | 50% | 5/0 | 6 | 1 | 5/6 exterior photos; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 5 colours without photo; 6 colours without OEM code |
| Indian Motorcycle | [Scout Sixty Bobber](/indian-motorcycle-bikes/indian-scout-sixty-bobber) | **51%** | 0% | 100% | 39% | 17% | 100% | 50% | 1/0 | 6 | 1 | 1/6 exterior photos; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 5 colours without photo; 6 colours without OEM code |
| Indian Motorcycle | [Scout Sixty Classic](/indian-motorcycle-bikes/indian-scout-sixty-classic) | **54%** | 0% | 100% | 39% | 33% | 100% | 50% | 2/0 | 6 | 1 | 2/6 exterior photos; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 5 colours without photo; 6 colours without OEM code |
| Indian Motorcycle | [Sport Scout](/indian-motorcycle-bikes/indian-sport-scout) | **51%** | 0% | 100% | 39% | 17% | 100% | 50% | 1/0 | 6 | 1 | 1/6 exterior photos; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 5 colours without photo; 6 colours without OEM code |
| Indian Motorcycle | [Sport Scout Sixty](/indian-motorcycle-bikes/indian-sport-scout-sixty) | **56%** | 0% | 100% | 39% | 50% | 100% | 50% | 3/0 | 6 | 1 | 3/6 exterior photos; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 5 colours without photo; 6 colours without OEM code |
| Indian Motorcycle | [Super Chief Limited](/indian-motorcycle-bikes/indian-super-chief-limited) | **66%** | 0% | 80% | 67% | 100% | 100% | 50% | 9/0 | 2 | 1 | 1/1 variants unverified; placeholder variant names (Base/Top/Standard); specs: power; 2 colours without OEM code |
| Indian Motorcycle | [Super Scout](/indian-motorcycle-bikes/indian-super-scout) | **60%** | 0% | 80% | 44% | 83% | 100% | 50% | 5/0 | 6 | 1 | 5/6 exterior photos; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); specs: power; 4 colours without photo; 6 colours without OEM code |
| Jawa | [All Stars 42 Bobber](/jawa-bikes/jawa-42-bobber) | **66%** | 0% | 100% | 47% | 100% | 100% | 50% | 12/0 | 5 | 1 | 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 3 colours without photo; 5 colours without OEM code |
| Jawa | [All Stars 42 FJ](/jawa-bikes/jawa-42-fj) | **65%** | 0% | 100% | 39% | 100% | 100% | 50% | 6/0 | 6 | 1 | 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 5 colours without photo; 6 colours without OEM code |
| Jawa | [All Stars 42 OG](/jawa-bikes/jawa-all-stars-42-og) | **64%** | 0% | 100% | 33% | 100% | 100% | 50% | 9/0 | 5 | 1 | 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 5 colours without photo; 5 colours without OEM code |
| Jawa | [Jawa 350](/jawa-bikes/jawa-350) | **69%** | 0% | 100% | 67% | 100% | 100% | 50% | 10/0 | 3 | 1 | 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 3 colours without OEM code |
| Jawa | [Jawa Perak](/jawa-bikes/perak) | **69%** | 0% | 100% | 67% | 100% | 100% | 50% | 8/0 | 1 | 1 | 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 1 colour without OEM code |
| Joy e-bike | [Gen Next Nanu](/joy-ebike-bikes/joy-gen-next-nanu) | **69%** | 0% | 100% | 67% | 100% | 100% | 50% | 7/0 | 3 | 1 | 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 3 colours without OEM code |
| Joy e-bike | [Gen Next Nanu Eco](/joy-ebike-bikes/joy-gen-next-nanu-eco) | **45%** | 0% | 0% | 56% | 67% | 100% | 50% | 4/0 | 3 | 1 | 4/6 exterior photos; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); specs: battery, range, power, kerb weight; 1 colour without photo; 3 colours without OEM code |
| Joy e-bike | [Gen Next Nanu+](/joy-ebike-bikes/joy-gen-next-nanu-plus) | **63%** | 0% | 75% | 56% | 100% | 100% | 50% | 7/0 | 3 | 1 | 1/1 variants unverified; placeholder variant names (Base/Top/Standard); specs: kerb weight; 1 colour without photo; 3 colours without OEM code |
| Joy e-bike | [Glob](/joy-ebike-bikes/joy-glob) | **52%** | 0% | 50% | 44% | 67% | 100% | 50% | 4/0 | 3 | 1 | 4/6 exterior photos; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); specs: battery, power; 2 colours without photo; 3 colours without OEM code |
| Joy e-bike | [Mihos](/joy-ebike-bikes/joy-mihos) | **68%** | 0% | 100% | 56% | 100% | 100% | 50% | 6/0 | 3 | 1 | 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 1 colour without photo; 3 colours without OEM code |
| Joy e-bike | [Nemo](/joy-ebike-bikes/joy-nemo) | **31%** | 0% | 0% | 33% | 0% | 100% | 50% | 0/0 | 3 | 1 | NO PHOTOS; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); specs: battery, range, power, kerb weight; 3 colours without photo; 3 colours without OEM code |
| Joy e-bike | [Wolf](/joy-ebike-bikes/joy-wolf) | **62%** | 0% | 75% | 44% | 100% | 100% | 50% | 8/0 | 3 | 1 | 1/1 variants unverified; placeholder variant names (Base/Top/Standard); specs: kerb weight; 2 colours without photo; 3 colours without OEM code |
| Joy e-bike | [Wolf Eco](/joy-ebike-bikes/joy-wolf-eco) | **35%** | 0% | 0% | 44% | 17% | 100% | 50% | 1/0 | 3 | 1 | 1/6 exterior photos; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); specs: battery, range, power, kerb weight; 2 colours without photo; 3 colours without OEM code |
| Joy e-bike | [Wolf+](/joy-ebike-bikes/joy-wolf-plus) | **61%** | 0% | 75% | 56% | 83% | 100% | 50% | 5/0 | 3 | 1 | 5/6 exterior photos; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); specs: kerb weight; 1 colour without photo; 3 colours without OEM code |
| KTM | [1390 Super Duke R](/ktm-bikes/1390-super-duke-r) | **47%** | 0% | 100% | 33% | 0% | 100% | 50% | 0/0 | 2 | 1 | NO PHOTOS; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 2 colours without photo; 2 colours without OEM code |
| KTM | [160 Duke](/ktm-bikes/160-duke) | **47%** | 0% | 100% | 33% | 0% | 100% | 50% | 0/0 | 3 | 1 | NO PHOTOS; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 3 colours without photo; 3 colours without OEM code |
| KTM | [200 Duke](/ktm-bikes/200-duke) | **47%** | 0% | 100% | 33% | 0% | 100% | 50% | 0/0 | 4 | 1 | NO PHOTOS; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 4 colours without photo; 4 colours without OEM code |
| KTM | [250 Adventure](/ktm-bikes/250-adventure) | **47%** | 0% | 100% | 33% | 0% | 100% | 50% | 0/0 | 2 | 1 | NO PHOTOS; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 2 colours without photo; 2 colours without OEM code |
| KTM | [250 Duke](/ktm-bikes/250-duke) | **47%** | 0% | 100% | 33% | 0% | 100% | 50% | 0/0 | 3 | 1 | NO PHOTOS; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 3 colours without photo; 3 colours without OEM code |
| KTM | [250 SX-F](/ktm-bikes/ktm-250-sx-f) | **41%** | 0% | 60% | 33% | 0% | 100% | 50% | 0/0 | 1 | 1 | NO PHOTOS; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); specs: mileage, kerb weight; 1 colour without photo; 1 colour without OEM code |
| KTM | [350 EXC-F](/ktm-bikes/ktm-350-exc-f) | **34%** | 0% | 20% | 33% | 0% | 100% | 50% | 0/0 | 1 | 1 | NO PHOTOS; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); specs: power, torque, mileage, kerb weight; 1 colour without photo; 1 colour without OEM code |
| KTM | [390 Adventure](/ktm-bikes/390-adventure) | **47%** | 0% | 100% | 33% | 0% | 100% | 50% | 0/0 | 2 | 1 | NO PHOTOS; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 2 colours without photo; 2 colours without OEM code |
| KTM | [390 Adventure R](/ktm-bikes/ktm-390-adventure-r) | **47%** | 0% | 100% | 33% | 0% | 100% | 50% | 0/0 | 1 | 1 | NO PHOTOS; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 1 colour without photo; 1 colour without OEM code |
| KTM | [390 Adventure S](/ktm-bikes/ktm-390-adventure-s) | **47%** | 0% | 100% | 33% | 0% | 100% | 50% | 0/0 | 1 | 1 | NO PHOTOS; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 1 colour without photo; 1 colour without OEM code |
| KTM | [390 Adventure X](/ktm-bikes/ktm-390-adventure-x) | **47%** | 0% | 100% | 33% | 0% | 100% | 50% | 0/0 | 2 | 1 | NO PHOTOS; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 2 colours without photo; 2 colours without OEM code |
| KTM | [390 Duke](/ktm-bikes/390-duke) | **47%** | 0% | 100% | 33% | 0% | 100% | 50% | 0/0 | 3 | 1 | NO PHOTOS; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 3 colours without photo; 3 colours without OEM code |
| KTM | [390 Duke R](/ktm-bikes/ktm-390-duke-r) | **47%** | 0% | 100% | 33% | 0% | 100% | 50% | 0/0 | 2 | 1 | NO PHOTOS; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 2 colours without photo; 2 colours without OEM code |
| KTM | [390 Enduro R](/ktm-bikes/390-enduro-r) | **47%** | 0% | 100% | 33% | 0% | 100% | 50% | 0/0 | 1 | 1 | NO PHOTOS; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 1 colour without photo; 1 colour without OEM code |
| KTM | [450 SX-F](/ktm-bikes/ktm-450-sx-f) | **34%** | 0% | 20% | 33% | 0% | 100% | 50% | 0/0 | 1 | 1 | NO PHOTOS; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); specs: power, torque, mileage, kerb weight; 1 colour without photo; 1 colour without OEM code |
| KTM | [50 SX](/ktm-bikes/ktm-50-sx) | **41%** | 0% | 60% | 33% | 0% | 100% | 50% | 0/0 | 1 | 1 | NO PHOTOS; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); specs: mileage, kerb weight; 1 colour without photo; 1 colour without OEM code |
| KTM | [65 SX](/ktm-bikes/ktm-65-sx) | **41%** | 0% | 60% | 33% | 0% | 100% | 50% | 0/0 | 1 | 1 | NO PHOTOS; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); specs: mileage, kerb weight; 1 colour without photo; 1 colour without OEM code |
| KTM | [85 SX](/ktm-bikes/ktm-85-sx) | **41%** | 0% | 60% | 33% | 0% | 100% | 50% | 0/0 | 1 | 1 | NO PHOTOS; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); specs: mileage, kerb weight; 1 colour without photo; 1 colour without OEM code |
| KTM | [RC 160](/ktm-bikes/rc-160) | **47%** | 0% | 100% | 33% | 0% | 100% | 50% | 0/0 | 3 | 1 | NO PHOTOS; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 3 colours without photo; 3 colours without OEM code |
| KTM | [RC 200](/ktm-bikes/rc-200) | **47%** | 0% | 100% | 33% | 0% | 100% | 50% | 0/0 | 2 | 1 | NO PHOTOS; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 2 colours without photo; 2 colours without OEM code |
| KTM | [RC 390](/ktm-bikes/rc-390) | **47%** | 0% | 100% | 33% | 0% | 100% | 50% | 0/0 | 2 | 1 | NO PHOTOS; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 2 colours without photo; 2 colours without OEM code |
| Kawasaki | [Eliminator](/kawasaki-bikes/eliminator) | **47%** | 0% | 100% | 33% | 0% | 100% | 50% | 0/0 | 2 | 1 | NO PHOTOS; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 2 colours without photo; 2 colours without OEM code |
| Kawasaki | [KLE500 S](/kawasaki-bikes/kle500-s) | **47%** | 0% | 100% | 33% | 0% | 100% | 50% | 0/0 | 2 | 1 | NO PHOTOS; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 2 colours without photo; 2 colours without OEM code |
| Kawasaki | [KLX110R L](/kawasaki-bikes/klx110r-l) | **37%** | 0% | 40% | 33% | 0% | 100% | 50% | 0/0 | 1 | 1 | NO PHOTOS; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); specs: power, torque, mileage; 1 colour without photo; 1 colour without OEM code |
| Kawasaki | [KLX140R F](/kawasaki-bikes/klx140r-f) | **37%** | 0% | 40% | 33% | 0% | 100% | 50% | 0/0 | 1 | 1 | NO PHOTOS; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); specs: power, torque, mileage; 1 colour without photo; 1 colour without OEM code |
| Kawasaki | [KLX230](/kawasaki-bikes/klx230) | **47%** | 0% | 100% | 33% | 0% | 100% | 50% | 0/0 | 2 | 1 | NO PHOTOS; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 2 colours without photo; 2 colours without OEM code |
| Kawasaki | [KLX230 S](/kawasaki-bikes/klx230-s) | **47%** | 0% | 100% | 33% | 0% | 100% | 50% | 0/0 | 1 | 1 | NO PHOTOS; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 1 colour without photo; 1 colour without OEM code |
| Kawasaki | [KLX230R S](/kawasaki-bikes/klx230r-s) | **37%** | 0% | 40% | 33% | 0% | 100% | 50% | 0/0 | 1 | 1 | NO PHOTOS; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); specs: power, torque, mileage; 1 colour without photo; 1 colour without OEM code |
| Kawasaki | [KLX450R](/kawasaki-bikes/klx450r) | **37%** | 0% | 40% | 33% | 0% | 100% | 50% | 0/0 | 1 | 1 | NO PHOTOS; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); specs: power, torque, mileage; 1 colour without photo; 1 colour without OEM code |
| Kawasaki | [KX112](/kawasaki-bikes/kx112) | **37%** | 0% | 40% | 33% | 0% | 100% | 50% | 0/0 | 1 | 1 | NO PHOTOS; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); specs: power, torque, mileage; 1 colour without photo; 1 colour without OEM code |
| Kawasaki | [KX450](/kawasaki-bikes/kx450) | **37%** | 0% | 40% | 33% | 0% | 100% | 50% | 0/0 | 1 | 1 | NO PHOTOS; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); specs: power, torque, mileage; 1 colour without photo; 1 colour without OEM code |
| Kawasaki | [KX85](/kawasaki-bikes/kx85) | **37%** | 0% | 40% | 33% | 0% | 100% | 50% | 0/0 | 1 | 1 | NO PHOTOS; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); specs: power, torque, mileage; 1 colour without photo; 1 colour without OEM code |
| Kawasaki | [Ninja 1100SX](/kawasaki-bikes/ninja-1100sx) | **47%** | 0% | 100% | 33% | 0% | 100% | 50% | 0/0 | 1 | 1 | NO PHOTOS; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 1 colour without photo; 1 colour without OEM code |
| Kawasaki | [Ninja 650](/kawasaki-bikes/ninja-650) | **47%** | 0% | 100% | 33% | 0% | 100% | 50% | 0/0 | 2 | 1 | NO PHOTOS; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 2 colours without photo; 2 colours without OEM code |
| Kawasaki | [Ninja H2 SX SE](/kawasaki-bikes/ninja-h2-sx-se) | **47%** | 0% | 100% | 33% | 0% | 100% | 50% | 0/0 | 1 | 1 | NO PHOTOS; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 1 colour without photo; 1 colour without OEM code |
| Kawasaki | [Ninja ZX-10R](/kawasaki-bikes/ninja-zx-10r) | **47%** | 0% | 100% | 33% | 0% | 100% | 50% | 0/0 | 1 | 1 | NO PHOTOS; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 1 colour without photo; 1 colour without OEM code |
| Kawasaki | [Ninja ZX-6R](/kawasaki-bikes/ninja-zx-6r) | **47%** | 0% | 100% | 33% | 0% | 100% | 50% | 0/0 | 1 | 1 | NO PHOTOS; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 1 colour without photo; 1 colour without OEM code |
| Kawasaki | [Versys 1100](/kawasaki-bikes/versys-1100) | **47%** | 0% | 100% | 33% | 0% | 100% | 50% | 0/0 | 1 | 1 | NO PHOTOS; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 1 colour without photo; 1 colour without OEM code |
| Kawasaki | [Versys 650](/kawasaki-bikes/versys-650) | **47%** | 0% | 100% | 33% | 0% | 100% | 50% | 0/0 | 2 | 1 | NO PHOTOS; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 2 colours without photo; 2 colours without OEM code |
| Kawasaki | [Versys-X 300](/kawasaki-bikes/versys-x-300) | **47%** | 0% | 100% | 33% | 0% | 100% | 50% | 0/0 | 2 | 1 | NO PHOTOS; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 2 colours without photo; 2 colours without OEM code |
| Kawasaki | [Vulcan S](/kawasaki-bikes/vulcan-s) | **47%** | 0% | 100% | 33% | 0% | 100% | 50% | 0/0 | 2 | 1 | NO PHOTOS; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 2 colours without photo; 2 colours without OEM code |
| Kawasaki | [W175](/kawasaki-bikes/w175) | **47%** | 0% | 100% | 33% | 0% | 100% | 50% | 0/0 | 2 | 1 | NO PHOTOS; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 2 colours without photo; 2 colours without OEM code |
| Kawasaki | [Z1100](/kawasaki-bikes/z1100) | **47%** | 0% | 100% | 33% | 0% | 100% | 50% | 0/0 | 2 | 1 | NO PHOTOS; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 2 colours without photo; 2 colours without OEM code |
| Kawasaki | [Z300](/kawasaki-bikes/z300) | **47%** | 0% | 100% | 33% | 0% | 100% | 50% | 0/0 | 2 | 1 | NO PHOTOS; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 2 colours without photo; 2 colours without OEM code |
| Kawasaki | [Z650](/kawasaki-bikes/z650) | **47%** | 0% | 100% | 33% | 0% | 100% | 50% | 0/0 | 1 | 1 | NO PHOTOS; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 1 colour without photo; 1 colour without OEM code |
| Kawasaki | [Z650 S](/kawasaki-bikes/z650-s) | **47%** | 0% | 100% | 33% | 0% | 100% | 50% | 0/0 | 2 | 1 | NO PHOTOS; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 2 colours without photo; 2 colours without OEM code |
| Kawasaki | [Z650RS](/kawasaki-bikes/z650rs) | **47%** | 0% | 100% | 33% | 0% | 100% | 50% | 0/0 | 2 | 1 | NO PHOTOS; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 2 colours without photo; 2 colours without OEM code |
| Kawasaki | [Z900](/kawasaki-bikes/z900) | **47%** | 0% | 100% | 33% | 0% | 100% | 50% | 0/0 | 2 | 1 | NO PHOTOS; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 2 colours without photo; 2 colours without OEM code |
| Keeway | [Hypevolt-R](/keeway-bikes/keeway-hypevolt-r) | **47%** | 0% | 100% | 33% | 0% | 100% | 50% | 0/0 | 2 | 1 | NO PHOTOS; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 2 colours without photo; 2 colours without OEM code |
| Keeway | [SR125](/keeway-bikes/keeway-sr-125) | **47%** | 0% | 100% | 33% | 0% | 100% | 50% | 0/0 | 3 | 1 | NO PHOTOS; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 3 colours without photo; 3 colours without OEM code |
| Keeway | [SR250](/keeway-bikes/sr-250) | **47%** | 0% | 100% | 33% | 0% | 100% | 50% | 0/0 | 3 | 1 | NO PHOTOS; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 3 colours without photo; 3 colours without OEM code |
| Keeway | [V302C](/keeway-bikes/v302c) | **47%** | 0% | 100% | 33% | 0% | 100% | 50% | 0/0 | 3 | 1 | NO PHOTOS; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 3 colours without photo; 3 colours without OEM code |
| Kinetic | [DX](/kinetic-bikes/kinetic-dx) | **51%** | 100% | 25% | 33% | 0% | 100% | 50% | 0/0 | 2 | 2 | NO PHOTOS; 2/2 variants unverified; specs: range, power, kerb weight; 2 colours without photo; 2 colours without OEM code |
| Kinetic | [DX+](/kinetic-bikes/kinetic-dx-plus) | **56%** | 100% | 50% | 33% | 0% | 100% | 50% | 0/0 | 5 | 2 | NO PHOTOS; 2/2 variants unverified; specs: power, kerb weight; 5 colours without photo; 5 colours without OEM code |
| Kinetic Green | [E-Luna](/kinetic-green-bikes/e-luna) | **60%** | 100% | 75% | 33% | 0% | 100% | 50% | 0/0 | 5 | 4 | NO PHOTOS; 4/4 variants unverified; specs: battery; 5 colours without photo; 5 colours without OEM code |
| Kinetic Green | [Zing](/kinetic-green-bikes/kinetic-green-zing) | **47%** | 50% | 50% | 33% | 0% | 100% | 50% | 0/0 | 3 | 2 | NO PHOTOS; 2/2 variants unverified; placeholder variant names (Base/Top/Standard); specs: battery, kerb weight; 3 colours without photo; 3 colours without OEM code |
| Kinetic Green | [Zulu](/kinetic-green-bikes/zulu) | **39%** | 0% | 50% | 33% | 0% | 100% | 50% | 0/0 | 3 | 1 | NO PHOTOS; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); specs: battery, power; 3 colours without photo; 3 colours without OEM code |
| Lectrix | [LXS](/lectrix-bikes/lectrix-lxs) | **39%** | 0% | 50% | 33% | 0% | 100% | 50% | 0/0 | 4 | 1 | NO PHOTOS; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); specs: power, kerb weight; 4 colours without photo; 4 colours without OEM code |
| Matter | [AERA](/matter-bikes/aera) | **64%** | 100% | 100% | 33% | 0% | 100% | 50% | 0/0 | 5 | 2 | NO PHOTOS; 2/2 variants unverified; 5 colours without photo; 5 colours without OEM code |
| Moto Morini | [Seiemmezzo SCR](/moto-morini-bikes/seiemmezzo-scr) | **47%** | 0% | 100% | 33% | 0% | 100% | 50% | 0/0 | 2 | 1 | NO PHOTOS; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 2 colours without photo; 2 colours without OEM code |
| Moto Morini | [Seiemmezzo STR](/moto-morini-bikes/seiemmezzo-str) | **47%** | 0% | 100% | 33% | 0% | 100% | 50% | 0/0 | 2 | 1 | NO PHOTOS; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 2 colours without photo; 2 colours without OEM code |
| Moto Morini | [X-Cape 650](/moto-morini-bikes/x-cape-650) | **47%** | 0% | 100% | 33% | 0% | 100% | 50% | 0/0 | 2 | 1 | NO PHOTOS; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 2 colours without photo; 2 colours without OEM code |
| Moto Morini | [X-Cape 650X](/moto-morini-bikes/x-cape-650x) | **47%** | 0% | 100% | 33% | 0% | 100% | 50% | 0/0 | 2 | 1 | NO PHOTOS; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 2 colours without photo; 2 colours without OEM code |
| Oben | [Rorr EZ Sigma](/oben-bikes/rorr-ez) | **64%** | 100% | 100% | 33% | 0% | 100% | 50% | 0/0 | 4 | 2 | NO PHOTOS; 2/2 variants unverified; 4 colours without photo; 4 colours without OEM code |
| Oben | [Rorr Evo](/oben-bikes/rorr) | **60%** | 100% | 75% | 33% | 0% | 100% | 50% | 0/0 | 4 | 1 | NO PHOTOS; 1/1 variants unverified; specs: range; 4 colours without photo; 4 colours without OEM code |
| Okinawa | [OKHI-90](/okinawa-bikes/okinawa-okhi-90) | **43%** | 0% | 75% | 33% | 0% | 100% | 50% | 0/0 | 4 | 1 | NO PHOTOS; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); specs: kerb weight; 4 colours without photo; 4 colours without OEM code |
| Okinawa | [PraisePro](/okinawa-bikes/okinawa-praisepro) | **43%** | 0% | 75% | 33% | 0% | 100% | 50% | 0/0 | 3 | 1 | NO PHOTOS; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); specs: kerb weight; 3 colours without photo; 3 colours without OEM code |
| Okinawa | [iPraise+](/okinawa-bikes/okinawa-ipraise-plus) | **43%** | 0% | 75% | 33% | 0% | 100% | 50% | 0/0 | 6 | 1 | NO PHOTOS; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); specs: kerb weight; 6 colours without photo; 6 colours without OEM code |
| Ola Electric | [Roadster X](/ola-electric-bikes/roadster-x) | **60%** | 100% | 75% | 33% | 0% | 100% | 50% | 0/0 | 5 | 3 | NO PHOTOS; 3/3 variants unverified; specs: kerb weight; 5 colours without photo; 5 colours without OEM code |
| Ola Electric | [Roadster X+](/ola-electric-bikes/roadster-x-plus) | **60%** | 100% | 75% | 33% | 0% | 100% | 50% | 0/0 | 5 | 2 | NO PHOTOS; 2/2 variants unverified; specs: kerb weight; 5 colours without photo; 5 colours without OEM code |
| Ola Electric | [S1 Pro](/ola-electric-bikes/s1-pro) | **67%** | 100% | 100% | 33% | 17% | 100% | 50% | 1/0 | 6 | 4 | 1/6 exterior photos; 4/4 variants unverified; 6 colours without photo; 6 colours without OEM code |
| Ola Electric | [S1 Pro Sport](/ola-electric-bikes/s1-pro-sport) | **64%** | 100% | 100% | 33% | 0% | 100% | 50% | 0/0 | 3 | 1 | NO PHOTOS; 1/1 variants unverified; 3 colours without photo; 3 colours without OEM code |
| Ola Electric | [S1 X](/ola-electric-bikes/s1-x) | **64%** | 100% | 100% | 33% | 0% | 100% | 50% | 0/0 | 7 | 5 | NO PHOTOS; 5/5 variants unverified; 7 colours without photo; 7 colours without OEM code |
| Ola Electric | [S1 Z](/ola-electric-bikes/s1-z) | **64%** | 100% | 100% | 33% | 0% | 100% | 50% | 0/0 | 3 | 1 | NO PHOTOS; 1/1 variants unverified; 3 colours without photo; 3 colours without OEM code |
| PURE EV | [ETRANCE NEO](/pure-ev-bikes/pure-etrance-neo) | **31%** | 0% | 0% | 33% | 0% | 100% | 50% | 0/0 | 4 | 1 | NO PHOTOS; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); specs: battery, range, power, kerb weight; 4 colours without photo; 4 colours without OEM code |
| PURE EV | [ePluto 7G](/pure-ev-bikes/pure-epluto-7g) | **35%** | 0% | 25% | 33% | 0% | 100% | 50% | 0/0 | 4 | 1 | NO PHOTOS; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); specs: range, power, kerb weight; 4 colours without photo; 4 colours without OEM code |
| PURE EV | [ePluto 7G MAX](/pure-ev-bikes/pure-epluto-7g-max) | **35%** | 0% | 25% | 33% | 0% | 100% | 50% | 0/0 | 4 | 1 | NO PHOTOS; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); specs: battery, power, kerb weight; 4 colours without photo; 4 colours without OEM code |
| QJ Motor | [SRC 250](/qj-motor-bikes/src-250) | **47%** | 0% | 100% | 33% | 0% | 100% | 50% | 0/0 | 2 | 1 | NO PHOTOS; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 2 colours without photo; 2 colours without OEM code |
| QJ Motor | [SRC 500](/qj-motor-bikes/src-500) | **47%** | 0% | 100% | 33% | 0% | 100% | 50% | 0/0 | 2 | 1 | NO PHOTOS; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 2 colours without photo; 2 colours without OEM code |
| QJ Motor | [SRK 400](/qj-motor-bikes/srk-400) | **47%** | 0% | 100% | 33% | 0% | 100% | 50% | 0/0 | 2 | 1 | NO PHOTOS; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 2 colours without photo; 2 colours without OEM code |
| QJ Motor | [SRV 300](/qj-motor-bikes/srv-300) | **47%** | 0% | 100% | 33% | 0% | 100% | 50% | 0/0 | 2 | 1 | NO PHOTOS; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 2 colours without photo; 2 colours without OEM code |
| Raptee HV | [T30](/raptee-hv-bikes/raptee-t30) | **47%** | 0% | 100% | 33% | 0% | 100% | 50% | 0/0 | 3 | 1 | NO PHOTOS; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 3 colours without photo; 3 colours without OEM code |
| Revolt | [RV BlazeX](/revolt-bikes/rv-blazex) | **47%** | 0% | 100% | 33% | 0% | 100% | 50% | 0/0 | 2 | 1 | NO PHOTOS; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 2 colours without photo; 2 colours without OEM code |
| Revolt | [RV1](/revolt-bikes/rv1) | **64%** | 100% | 100% | 33% | 0% | 100% | 50% | 0/0 | 3 | 2 | NO PHOTOS; 2/2 variants unverified; 3 colours without photo; 3 colours without OEM code |
| Revolt | [RV400](/revolt-bikes/rv400) | **64%** | 100% | 100% | 33% | 0% | 100% | 50% | 0/0 | 3 | 2 | NO PHOTOS; 2/2 variants unverified; 3 colours without photo; 3 colours without OEM code |
| Revolt | [RVX](/revolt-bikes/revolt-rvx) | **35%** | 0% | 25% | 33% | 0% | 100% | 50% | 0/0 | 2 | 1 | NO PHOTOS; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); specs: battery, power, kerb weight; 2 colours without photo; 2 colours without OEM code |
| River | [Indie](/river-bikes/indie) | **64%** | 100% | 100% | 33% | 0% | 100% | 50% | 0/0 | 3 | 2 | NO PHOTOS; 2/2 variants unverified; 3 colours without photo; 3 colours without OEM code |
| Royal Enfield | [Bear 650](/royal-enfield-bikes/bear-650) | **51%** | 25% | 100% | 33% | 0% | 100% | 50% | 0/0 | 5 | 4 | NO PHOTOS; 4/4 variants unverified; placeholder variant names (Base/Top/Standard); 5 colours without photo; 5 colours without OEM code |
| Royal Enfield | [Bullet 350](/royal-enfield-bikes/bullet-350) | **60%** | 75% | 100% | 33% | 0% | 100% | 50% | 0/0 | 6 | 4 | NO PHOTOS; 4/4 variants unverified; placeholder variant names (Base/Top/Standard); 6 colours without photo; 6 colours without OEM code |
| Royal Enfield | [Bullet 650](/royal-enfield-bikes/bullet-650) | **47%** | 0% | 100% | 33% | 0% | 100% | 50% | 0/0 | 2 | 1 | NO PHOTOS; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 2 colours without photo; 2 colours without OEM code |
| Royal Enfield | [Classic 350](/royal-enfield-bikes/classic-350) | **67%** | 100% | 100% | 33% | 17% | 100% | 50% | 1/0 | 11 | 5 | 1/6 exterior photos; 5/5 variants unverified; 11 colours without photo; 11 colours without OEM code |
| Royal Enfield | [Classic 650](/royal-enfield-bikes/classic-650) | **58%** | 67% | 100% | 33% | 0% | 100% | 50% | 0/0 | 4 | 3 | NO PHOTOS; 3/3 variants unverified; placeholder variant names (Base/Top/Standard); 4 colours without photo; 4 colours without OEM code |
| Royal Enfield | [Continental GT 650](/royal-enfield-bikes/continental-gt-650) | **47%** | 0% | 100% | 33% | 0% | 100% | 50% | 0/0 | 2 | 1 | NO PHOTOS; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 2 colours without photo; 2 colours without OEM code |
| Royal Enfield | [Goan Classic 350](/royal-enfield-bikes/goan-classic-350) | **64%** | 100% | 100% | 33% | 0% | 100% | 50% | 0/0 | 4 | 2 | NO PHOTOS; 2/2 variants unverified; 4 colours without photo; 4 colours without OEM code |
| Royal Enfield | [Guerrilla 450](/royal-enfield-bikes/guerrilla-450) | **64%** | 100% | 100% | 33% | 0% | 100% | 50% | 0/0 | 9 | 3 | NO PHOTOS; 3/3 variants unverified; 9 colours without photo; 9 colours without OEM code |
| Royal Enfield | [Himalayan 450](/royal-enfield-bikes/himalayan-450) | **60%** | 75% | 100% | 33% | 0% | 100% | 50% | 0/0 | 6 | 4 | NO PHOTOS; 4/4 variants unverified; placeholder variant names (Base/Top/Standard); 6 colours without photo; 6 colours without OEM code |
| Royal Enfield | [Hunter 350](/royal-enfield-bikes/hunter-350) | **53%** | 25% | 95% | 33% | 17% | 100% | 50% | 1/0 | 8 | 4 | 1/6 exterior photos; 4/4 variants unverified; placeholder variant names (Base/Top/Standard); specs: mileage; 8 colours without photo; 8 colours without OEM code |
| Royal Enfield | [Interceptor 650](/royal-enfield-bikes/interceptor-650) | **56%** | 50% | 100% | 33% | 0% | 100% | 50% | 0/0 | 6 | 2 | NO PHOTOS; 2/2 variants unverified; placeholder variant names (Base/Top/Standard); 6 colours without photo; 6 colours without OEM code |
| Royal Enfield | [Meteor 350](/royal-enfield-bikes/meteor-350) | **64%** | 100% | 100% | 33% | 0% | 100% | 50% | 0/0 | 7 | 4 | NO PHOTOS; 4/4 variants unverified; 7 colours without photo; 7 colours without OEM code |
| Royal Enfield | [Scram 440](/royal-enfield-bikes/scram-440) | **64%** | 100% | 100% | 33% | 0% | 100% | 50% | 0/0 | 5 | 2 | NO PHOTOS; 2/2 variants unverified; 5 colours without photo; 5 colours without OEM code |
| Royal Enfield | [Shotgun 650](/royal-enfield-bikes/shotgun-650) | **64%** | 100% | 100% | 33% | 0% | 100% | 50% | 0/0 | 4 | 2 | NO PHOTOS; 2/2 variants unverified; 4 colours without photo; 4 colours without OEM code |
| Royal Enfield | [Super Meteor 650](/royal-enfield-bikes/super-meteor-650) | **64%** | 100% | 100% | 33% | 0% | 100% | 50% | 0/0 | 6 | 3 | NO PHOTOS; 3/3 variants unverified; 6 colours without photo; 6 colours without OEM code |
| Simple Energy | [Simple One](/simple-energy-bikes/one) | **58%** | 67% | 100% | 33% | 0% | 100% | 50% | 0/0 | 5 | 3 | NO PHOTOS; 3/3 variants unverified; placeholder variant names (Base/Top/Standard); 5 colours without photo; 5 colours without OEM code |
| Simple Energy | [Simple Ultra](/simple-energy-bikes/simple-ultra) | **39%** | 0% | 50% | 33% | 0% | 100% | 50% | 0/0 | 3 | 1 | NO PHOTOS; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); specs: battery, kerb weight; 3 colours without photo; 3 colours without OEM code |
| Simple Energy | [Simple Wave](/simple-energy-bikes/simple-wave) | **49%** | 100% | 8% | 33% | 0% | 100% | 50% | 0/0 | 3 | 6 | NO PHOTOS; 6/6 variants unverified; specs: range, power, kerb weight, battery; 3 colours without photo; 3 colours without OEM code |
| Suzuki | [Access 125](/suzuki-bikes/access-125) | **67%** | 100% | 100% | 33% | 17% | 100% | 50% | 1/0 | 6 | 4 | 1/6 exterior photos; 4/4 variants unverified; 6 colours without photo; 6 colours without OEM code |
| Suzuki | [Avenis 125](/suzuki-bikes/avenis-125) | **64%** | 100% | 100% | 33% | 0% | 100% | 50% | 0/0 | 3 | 3 | NO PHOTOS; 3/3 variants unverified; 3 colours without photo; 3 colours without OEM code |
| Suzuki | [Burgman Street 125](/suzuki-bikes/burgman-street-125) | **64%** | 100% | 100% | 33% | 0% | 100% | 50% | 0/0 | 3 | 2 | NO PHOTOS; 2/2 variants unverified; 3 colours without photo; 3 colours without OEM code |
| Suzuki | [Burgman Street EX](/suzuki-bikes/burgman-street-ex) | **64%** | 100% | 100% | 33% | 0% | 100% | 50% | 0/0 | 3 | 1 | NO PHOTOS; 1/1 variants unverified; 3 colours without photo; 3 colours without OEM code |
| Suzuki | [GSX-8R](/suzuki-bikes/gsx-8r) | **47%** | 0% | 100% | 33% | 0% | 100% | 50% | 0/0 | 3 | 1 | NO PHOTOS; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 3 colours without photo; 3 colours without OEM code |
| Suzuki | [Gixxer](/suzuki-bikes/gixxer) | **47%** | 0% | 100% | 33% | 0% | 100% | 50% | 0/0 | 3 | 1 | NO PHOTOS; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 3 colours without photo; 3 colours without OEM code |
| Suzuki | [Gixxer 250](/suzuki-bikes/gixxer-250) | **47%** | 0% | 100% | 33% | 0% | 100% | 50% | 0/0 | 4 | 1 | NO PHOTOS; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 4 colours without photo; 4 colours without OEM code |
| Suzuki | [Gixxer SF](/suzuki-bikes/gixxer-sf) | **47%** | 0% | 100% | 33% | 0% | 100% | 50% | 0/0 | 4 | 1 | NO PHOTOS; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 4 colours without photo; 4 colours without OEM code |
| Suzuki | [Gixxer SF 250](/suzuki-bikes/gixxer-sf-250) | **56%** | 50% | 100% | 33% | 0% | 100% | 50% | 0/0 | 4 | 2 | NO PHOTOS; 2/2 variants unverified; placeholder variant names (Base/Top/Standard); 4 colours without photo; 4 colours without OEM code |
| Suzuki | [Hayabusa](/suzuki-bikes/hayabusa) | **56%** | 50% | 100% | 33% | 0% | 100% | 50% | 0/0 | 3 | 2 | NO PHOTOS; 2/2 variants unverified; placeholder variant names (Base/Top/Standard); 3 colours without photo; 3 colours without OEM code |
| Suzuki | [V-Strom 800DE](/suzuki-bikes/v-strom-800de) | **47%** | 0% | 100% | 33% | 0% | 100% | 50% | 0/0 | 3 | 1 | NO PHOTOS; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 3 colours without photo; 3 colours without OEM code |
| Suzuki | [V-Strom SX](/suzuki-bikes/v-strom-sx) | **47%** | 0% | 100% | 33% | 0% | 100% | 50% | 0/0 | 5 | 1 | NO PHOTOS; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 5 colours without photo; 5 colours without OEM code |
| Suzuki | [e-Access](/suzuki-bikes/e-access) | **47%** | 0% | 100% | 33% | 0% | 100% | 50% | 0/0 | 4 | 1 | NO PHOTOS; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 4 colours without photo; 4 colours without OEM code |
| TVS | [Apache RR 310](/tvs-bikes/apache-rr-310) | **47%** | 0% | 100% | 33% | 0% | 100% | 50% | 0/0 | 3 | 1 | NO PHOTOS; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 3 colours without photo; 3 colours without OEM code |
| TVS | [Apache RTR 160](/tvs-bikes/apache-rtr-160) | **67%** | 100% | 100% | 33% | 17% | 100% | 50% | 1/0 | 3 | 3 | 1/6 exterior photos; 3/3 variants unverified; 3 colours without photo; 3 colours without OEM code |
| TVS | [Apache RTR 160 4V](/tvs-bikes/apache-rtr-160-4v) | **47%** | 0% | 100% | 33% | 0% | 100% | 50% | 0/0 | 6 | 1 | NO PHOTOS; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 6 colours without photo; 6 colours without OEM code |
| TVS | [Apache RTR 200 4V](/tvs-bikes/apache-rtr-200-4v) | **47%** | 0% | 100% | 33% | 0% | 100% | 50% | 0/0 | 4 | 1 | NO PHOTOS; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 4 colours without photo; 4 colours without OEM code |
| TVS | [Apache RTR 310](/tvs-bikes/apache-rtr-310) | **47%** | 0% | 100% | 33% | 0% | 100% | 50% | 0/0 | 3 | 1 | NO PHOTOS; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 3 colours without photo; 3 colours without OEM code |
| TVS | [Jupiter](/tvs-bikes/jupiter) | **67%** | 100% | 100% | 33% | 17% | 100% | 50% | 1/0 | 3 | 3 | 1/6 exterior photos; 3/3 variants unverified; 3 colours without photo; 3 colours without OEM code |
| TVS | [Jupiter 125](/tvs-bikes/jupiter-125) | **64%** | 100% | 100% | 33% | 0% | 100% | 50% | 0/0 | 5 | 4 | NO PHOTOS; 4/4 variants unverified; 5 colours without photo; 5 colours without OEM code |
| TVS | [Ntorq 125](/tvs-bikes/ntorq-125) | **47%** | 0% | 100% | 33% | 0% | 100% | 50% | 0/0 | 6 | 1 | NO PHOTOS; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 6 colours without photo; 6 colours without OEM code |
| TVS | [Ntorq 150](/tvs-bikes/ntorq-150) | **47%** | 0% | 100% | 33% | 0% | 100% | 50% | 0/0 | 4 | 1 | NO PHOTOS; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 4 colours without photo; 4 colours without OEM code |
| TVS | [Orbiter](/tvs-bikes/orbiter) | **60%** | 100% | 75% | 33% | 0% | 100% | 50% | 0/0 | 6 | 2 | NO PHOTOS; 2/2 variants unverified; specs: power; 6 colours without photo; 6 colours without OEM code |
| TVS | [Radeon](/tvs-bikes/radeon) | **47%** | 0% | 100% | 33% | 0% | 100% | 50% | 0/0 | 4 | 1 | NO PHOTOS; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 4 colours without photo; 4 colours without OEM code |
| TVS | [Raider 125](/tvs-bikes/raider-125) | **47%** | 0% | 100% | 33% | 0% | 100% | 50% | 0/0 | 4 | 1 | NO PHOTOS; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 4 colours without photo; 4 colours without OEM code |
| TVS | [Ronin](/tvs-bikes/ronin) | **47%** | 0% | 100% | 33% | 0% | 100% | 50% | 0/0 | 5 | 1 | NO PHOTOS; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 5 colours without photo; 5 colours without OEM code |
| TVS | [Sport](/tvs-bikes/sport) | **47%** | 0% | 100% | 33% | 0% | 100% | 50% | 0/0 | 4 | 1 | NO PHOTOS; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 4 colours without photo; 4 colours without OEM code |
| TVS | [Star City+](/tvs-bikes/star-city-plus) | **47%** | 0% | 100% | 33% | 0% | 100% | 50% | 0/0 | 4 | 1 | NO PHOTOS; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 4 colours without photo; 4 colours without OEM code |
| TVS | [XL100](/tvs-bikes/xl100) | **47%** | 0% | 100% | 33% | 0% | 100% | 50% | 0/0 | 4 | 1 | NO PHOTOS; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 4 colours without photo; 4 colours without OEM code |
| TVS | [Zest 110](/tvs-bikes/zest-110) | **47%** | 0% | 100% | 33% | 0% | 100% | 50% | 0/0 | 4 | 1 | NO PHOTOS; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 4 colours without photo; 4 colours without OEM code |
| TVS | [iQube](/tvs-bikes/iqube) | **67%** | 100% | 100% | 33% | 17% | 100% | 50% | 1/0 | 3 | 5 | 1/6 exterior photos; 5/5 variants unverified; 3 colours without photo; 3 colours without OEM code |
| Triumph | [Bonneville Bobber](/triumph-bikes/triumph-bonneville-bobber) | **47%** | 0% | 100% | 33% | 0% | 100% | 50% | 0/0 | 2 | 1 | NO PHOTOS; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 2 colours without photo; 2 colours without OEM code |
| Triumph | [Bonneville Speedmaster](/triumph-bikes/triumph-bonneville-speedmaster) | **47%** | 0% | 100% | 33% | 0% | 100% | 50% | 0/0 | 2 | 1 | NO PHOTOS; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 2 colours without photo; 2 colours without OEM code |
| Triumph | [Bonneville T100](/triumph-bikes/triumph-bonneville-t100) | **47%** | 0% | 100% | 33% | 0% | 100% | 50% | 0/0 | 2 | 1 | NO PHOTOS; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 2 colours without photo; 2 colours without OEM code |
| Triumph | [Bonneville T120](/triumph-bikes/bonneville-t120) | **47%** | 0% | 100% | 33% | 0% | 100% | 50% | 0/0 | 2 | 1 | NO PHOTOS; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 2 colours without photo; 2 colours without OEM code |
| Triumph | [Bonneville T40](/triumph-bikes/bonneville-t40) | **52%** | 50% | 80% | 33% | 0% | 100% | 50% | 0/0 | 2 | 2 | NO PHOTOS; 2/2 variants unverified; placeholder variant names (Base/Top/Standard); specs: mileage; 2 colours without photo; 2 colours without OEM code |
| Triumph | [Daytona 660](/triumph-bikes/daytona-660) | **47%** | 0% | 100% | 33% | 0% | 100% | 50% | 0/0 | 2 | 1 | NO PHOTOS; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 2 colours without photo; 2 colours without OEM code |
| Triumph | [Rocket 3](/triumph-bikes/rocket-3) | **47%** | 0% | 100% | 33% | 0% | 100% | 50% | 0/0 | 2 | 1 | NO PHOTOS; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 2 colours without photo; 2 colours without OEM code |
| Triumph | [Scrambler 400 X](/triumph-bikes/scrambler-400-x) | **47%** | 0% | 100% | 33% | 0% | 100% | 50% | 0/0 | 4 | 1 | NO PHOTOS; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 4 colours without photo; 4 colours without OEM code |
| Triumph | [Scrambler 400 XC](/triumph-bikes/triumph-scrambler-400-xc) | **47%** | 0% | 100% | 33% | 0% | 100% | 50% | 0/0 | 3 | 1 | NO PHOTOS; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 3 colours without photo; 3 colours without OEM code |
| Triumph | [Scrambler 900](/triumph-bikes/scrambler-900) | **47%** | 0% | 100% | 33% | 0% | 100% | 50% | 0/0 | 2 | 1 | NO PHOTOS; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 2 colours without photo; 2 colours without OEM code |
| Triumph | [Speed 400](/triumph-bikes/speed-400) | **47%** | 0% | 100% | 33% | 0% | 100% | 50% | 0/0 | 4 | 1 | NO PHOTOS; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 4 colours without photo; 4 colours without OEM code |
| Triumph | [Speed T4](/triumph-bikes/speed-t4) | **47%** | 0% | 100% | 33% | 0% | 100% | 50% | 0/0 | 4 | 1 | NO PHOTOS; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 4 colours without photo; 4 colours without OEM code |
| Triumph | [Speed Twin 1200](/triumph-bikes/speed-twin-1200) | **47%** | 0% | 100% | 33% | 0% | 100% | 50% | 0/0 | 3 | 1 | NO PHOTOS; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 3 colours without photo; 3 colours without OEM code |
| Triumph | [Speed Twin 900](/triumph-bikes/speed-twin-900) | **47%** | 0% | 100% | 33% | 0% | 100% | 50% | 0/0 | 3 | 1 | NO PHOTOS; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 3 colours without photo; 3 colours without OEM code |
| Triumph | [Street Triple](/triumph-bikes/street-triple) | **64%** | 100% | 100% | 33% | 0% | 100% | 50% | 0/0 | 3 | 3 | NO PHOTOS; 3/3 variants unverified; 3 colours without photo; 3 colours without OEM code |
| Triumph | [Thruxton 400](/triumph-bikes/thruxton-400) | **47%** | 0% | 100% | 33% | 0% | 100% | 50% | 0/0 | 4 | 1 | NO PHOTOS; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 4 colours without photo; 4 colours without OEM code |
| Triumph | [Tiger 1200](/triumph-bikes/tiger-1200) | **47%** | 0% | 100% | 33% | 0% | 100% | 50% | 0/0 | 2 | 1 | NO PHOTOS; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 2 colours without photo; 2 colours without OEM code |
| Triumph | [Tiger 900](/triumph-bikes/tiger-900) | **47%** | 0% | 100% | 33% | 0% | 100% | 50% | 0/0 | 3 | 1 | NO PHOTOS; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 3 colours without photo; 3 colours without OEM code |
| Triumph | [Tiger Sport 660](/triumph-bikes/tiger-sport-660) | **47%** | 0% | 100% | 33% | 0% | 100% | 50% | 0/0 | 2 | 1 | NO PHOTOS; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 2 colours without photo; 2 colours without OEM code |
| Triumph | [Tracker 400](/triumph-bikes/triumph-tracker-400) | **47%** | 0% | 100% | 33% | 0% | 100% | 50% | 0/0 | 3 | 1 | NO PHOTOS; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 3 colours without photo; 3 colours without OEM code |
| Triumph | [Trident 660](/triumph-bikes/trident-660) | **47%** | 0% | 100% | 33% | 0% | 100% | 50% | 0/0 | 5 | 1 | NO PHOTOS; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 5 colours without photo; 5 colours without OEM code |
| Ultraviolette | [F77 Mach 2](/ultraviolette-bikes/f77-mach-2) | **47%** | 0% | 100% | 33% | 0% | 100% | 50% | 0/0 | 3 | 1 | NO PHOTOS; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 3 colours without photo; 3 colours without OEM code |
| Ultraviolette | [F77 SuperStreet](/ultraviolette-bikes/f77-superstreet) | **47%** | 0% | 100% | 33% | 0% | 100% | 50% | 0/0 | 3 | 1 | NO PHOTOS; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 3 colours without photo; 3 colours without OEM code |
| Ultraviolette | [X47 Venom](/ultraviolette-bikes/x-47-venom) | **47%** | 0% | 100% | 33% | 0% | 100% | 50% | 0/0 | 3 | 1 | NO PHOTOS; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 3 colours without photo; 3 colours without OEM code |
| VLF | [Mobster 135](/vlf-bikes/vlf-mobster-135) | **47%** | 0% | 100% | 33% | 0% | 100% | 50% | 0/0 | 3 | 1 | NO PHOTOS; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 3 colours without photo; 3 colours without OEM code |
| VLF | [Strada](/vlf-bikes/vlf-strada) | **43%** | 0% | 75% | 33% | 0% | 100% | 50% | 0/0 | 2 | 1 | NO PHOTOS; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); specs: battery; 2 colours without photo; 2 colours without OEM code |
| VLF | [Tennis 1500](/vlf-bikes/vlf-tennis-1500) | **39%** | 0% | 50% | 33% | 0% | 100% | 50% | 0/0 | 2 | 1 | NO PHOTOS; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); specs: battery, power; 2 colours without photo; 2 colours without OEM code |
| Vespa | [Vespa 125](/vespa-bikes/vespa-125) | **58%** | 67% | 100% | 33% | 0% | 100% | 50% | 0/0 | 5 | 3 | NO PHOTOS; 3/3 variants unverified; placeholder variant names (Base/Top/Standard); 5 colours without photo; 5 colours without OEM code |
| Vespa | [Vespa 150](/vespa-bikes/vespa-150) | **58%** | 67% | 100% | 33% | 0% | 100% | 50% | 0/0 | 5 | 3 | NO PHOTOS; 3/3 variants unverified; placeholder variant names (Base/Top/Standard); 5 colours without photo; 5 colours without OEM code |
| Vespa | [Vespa S 125](/vespa-bikes/vespa-s-125) | **56%** | 50% | 100% | 33% | 0% | 100% | 50% | 0/0 | 5 | 2 | NO PHOTOS; 2/2 variants unverified; placeholder variant names (Base/Top/Standard); 5 colours without photo; 5 colours without OEM code |
| Vespa | [Vespa S 150](/vespa-bikes/vespa-s-150) | **47%** | 0% | 100% | 33% | 0% | 100% | 50% | 0/0 | 5 | 1 | NO PHOTOS; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 5 colours without photo; 5 colours without OEM code |
| Vespa | [Vespa ZX 125](/vespa-bikes/vespa-zx-125) | **47%** | 0% | 100% | 33% | 0% | 100% | 50% | 0/0 | 5 | 1 | NO PHOTOS; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 5 colours without photo; 5 colours without OEM code |
| Vida (Hero) | [VIDA V2](/vida-hero-bikes/v2) | **64%** | 100% | 100% | 33% | 0% | 100% | 50% | 0/0 | 4 | 2 | NO PHOTOS; 2/2 variants unverified; 4 colours without photo; 4 colours without OEM code |
| Vida (Hero) | [VIDA VX2](/vida-hero-bikes/vx2) | **64%** | 100% | 100% | 33% | 0% | 100% | 50% | 0/0 | 4 | 2 | NO PHOTOS; 2/2 variants unverified; 4 colours without photo; 4 colours without OEM code |
| Yamaha | [Aerox 155](/yamaha-bikes/aerox-155) | **56%** | 50% | 100% | 33% | 0% | 100% | 50% | 0/0 | 4 | 2 | NO PHOTOS; 2/2 variants unverified; placeholder variant names (Base/Top/Standard); 4 colours without photo; 4 colours without OEM code |
| Yamaha | [EC-06](/yamaha-bikes/ec-06) | **47%** | 0% | 100% | 33% | 0% | 100% | 50% | 0/0 | 1 | 1 | NO PHOTOS; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 1 colour without photo; 1 colour without OEM code |
| Yamaha | [FZ Blue Flex](/yamaha-bikes/fz-blue-flex) | **64%** | 100% | 100% | 33% | 0% | 100% | 50% | 0/0 | 2 | 1 | NO PHOTOS; 1/1 variants unverified; 2 colours without photo; 2 colours without OEM code |
| Yamaha | [FZ Rave](/yamaha-bikes/fz-rave) | **47%** | 0% | 100% | 33% | 0% | 100% | 50% | 0/0 | 2 | 1 | NO PHOTOS; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 2 colours without photo; 2 colours without OEM code |
| Yamaha | [FZ-Fi](/yamaha-bikes/fz-fi) | **47%** | 0% | 100% | 33% | 0% | 100% | 50% | 0/0 | 2 | 1 | NO PHOTOS; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 2 colours without photo; 2 colours without OEM code |
| Yamaha | [FZ-S Fi](/yamaha-bikes/fz-s-fi) | **64%** | 100% | 100% | 33% | 0% | 100% | 50% | 0/0 | 4 | 1 | NO PHOTOS; 1/1 variants unverified; 4 colours without photo; 4 colours without OEM code |
| Yamaha | [FZ-S Fi Hybrid](/yamaha-bikes/fz-s-fi-hybrid) | **64%** | 100% | 100% | 33% | 0% | 100% | 50% | 0/0 | 2 | 1 | NO PHOTOS; 1/1 variants unverified; 2 colours without photo; 2 colours without OEM code |
| Yamaha | [FZ-X](/yamaha-bikes/fz-x) | **47%** | 0% | 100% | 33% | 0% | 100% | 50% | 0/0 | 3 | 1 | NO PHOTOS; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 3 colours without photo; 3 colours without OEM code |
| Yamaha | [FZ-X Hybrid](/yamaha-bikes/fz-x-hybrid) | **64%** | 100% | 100% | 33% | 0% | 100% | 50% | 0/0 | 3 | 1 | NO PHOTOS; 1/1 variants unverified; 3 colours without photo; 3 colours without OEM code |
| Yamaha | [Fascino 125 Fi Hybrid](/yamaha-bikes/fascino-125) | **64%** | 100% | 100% | 33% | 0% | 100% | 50% | 0/0 | 5 | 3 | NO PHOTOS; 3/3 variants unverified; 5 colours without photo; 5 colours without OEM code |
| Yamaha | [MT-03](/yamaha-bikes/mt-03) | **47%** | 0% | 100% | 33% | 0% | 100% | 50% | 0/0 | 2 | 1 | NO PHOTOS; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 2 colours without photo; 2 colours without OEM code |
| Yamaha | [MT-15 Version 2.0](/yamaha-bikes/mt-15) | **56%** | 50% | 100% | 33% | 0% | 100% | 50% | 0/0 | 5 | 2 | NO PHOTOS; 2/2 variants unverified; placeholder variant names (Base/Top/Standard); 5 colours without photo; 5 colours without OEM code |
| Yamaha | [R15 V4](/yamaha-bikes/r15-v4) | **62%** | 75% | 95% | 33% | 17% | 100% | 50% | 1/0 | 6 | 4 | 1/6 exterior photos; 4/4 variants unverified; placeholder variant names (Base/Top/Standard); specs: mileage; 6 colours without photo; 6 colours without OEM code |
| Yamaha | [R15M](/yamaha-bikes/r15m) | **62%** | 100% | 90% | 33% | 0% | 100% | 50% | 0/0 | 3 | 2 | NO PHOTOS; 2/2 variants unverified; specs: mileage; 3 colours without photo; 3 colours without OEM code |
| Yamaha | [R15S](/yamaha-bikes/r15s) | **47%** | 0% | 100% | 33% | 0% | 100% | 50% | 0/0 | 2 | 1 | NO PHOTOS; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 2 colours without photo; 2 colours without OEM code |
| Yamaha | [RayZR 125 Fi Hybrid](/yamaha-bikes/rayzr-125) | **64%** | 100% | 100% | 33% | 0% | 100% | 50% | 0/0 | 3 | 2 | NO PHOTOS; 2/2 variants unverified; 3 colours without photo; 3 colours without OEM code |
| Yamaha | [RayZR Street Rally 125 Fi Hybrid](/yamaha-bikes/rayzr-street-rally-125) | **64%** | 100% | 100% | 33% | 0% | 100% | 50% | 0/0 | 3 | 2 | NO PHOTOS; 2/2 variants unverified; 3 colours without photo; 3 colours without OEM code |
| Yamaha | [XSR 155](/yamaha-bikes/xsr-155) | **56%** | 50% | 100% | 33% | 0% | 100% | 50% | 0/0 | 5 | 2 | NO PHOTOS; 2/2 variants unverified; placeholder variant names (Base/Top/Standard); 5 colours without photo; 5 colours without OEM code |
| Yamaha | [YZF-R3](/yamaha-bikes/r3) | **47%** | 0% | 100% | 33% | 0% | 100% | 50% | 0/0 | 2 | 1 | NO PHOTOS; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 2 colours without photo; 2 colours without OEM code |
| Yezdi | [Yezdi Adventure](/yezdi-bikes/adventure) | **56%** | 50% | 100% | 33% | 0% | 100% | 50% | 0/0 | 7 | 2 | NO PHOTOS; 2/2 variants unverified; placeholder variant names (Base/Top/Standard); 7 colours without photo; 7 colours without OEM code |
| Yezdi | [Yezdi Roadster](/yezdi-bikes/roadster) | **56%** | 50% | 100% | 33% | 0% | 100% | 50% | 0/0 | 5 | 2 | NO PHOTOS; 2/2 variants unverified; placeholder variant names (Base/Top/Standard); 5 colours without photo; 5 colours without OEM code |
| Yezdi | [Yezdi Scrambler](/yezdi-bikes/scrambler) | **47%** | 0% | 100% | 33% | 0% | 100% | 50% | 0/0 | 5 | 1 | NO PHOTOS; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 5 colours without photo; 5 colours without OEM code |
| Yo | [Drift](/yo-bykes-bikes/yo-drift) | **56%** | 100% | 50% | 33% | 0% | 100% | 50% | 0/0 | 3 | 2 | NO PHOTOS; 2/2 variants unverified; specs: battery, kerb weight; 3 colours without photo; 3 colours without OEM code |
| Yo | [Edge DX](/yo-bykes-bikes/yo-edge-dx) | **39%** | 0% | 50% | 33% | 0% | 100% | 50% | 0/0 | 3 | 1 | NO PHOTOS; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); specs: battery, kerb weight; 3 colours without photo; 3 colours without OEM code |
| Yo | [Electron DX](/yo-bykes-bikes/yo-electron-dx) | **39%** | 0% | 50% | 33% | 0% | 100% | 50% | 0/0 | 3 | 1 | NO PHOTOS; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); specs: battery, kerb weight; 3 colours without photo; 3 colours without OEM code |
| Zontes | [350R](/zontes-bikes/zontes-350r) | **47%** | 0% | 100% | 33% | 0% | 100% | 50% | 0/0 | 2 | 1 | NO PHOTOS; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 2 colours without photo; 2 colours without OEM code |
| Zontes | [350T](/zontes-bikes/zontes-350t) | **47%** | 0% | 100% | 33% | 0% | 100% | 50% | 0/0 | 2 | 1 | NO PHOTOS; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 2 colours without photo; 2 colours without OEM code |
| Zontes | [350X](/zontes-bikes/zontes-350x) | **47%** | 0% | 100% | 33% | 0% | 100% | 50% | 0/0 | 2 | 1 | NO PHOTOS; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 2 colours without photo; 2 colours without OEM code |
| Zontes | [GK350](/zontes-bikes/zontes-gk350) | **47%** | 0% | 100% | 33% | 0% | 100% | 50% | 0/0 | 2 | 1 | NO PHOTOS; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); 2 colours without photo; 2 colours without OEM code |
| iVOOMi | [Jeet X](/ivoomi-bikes/ivoomi-jeet-x) | **63%** | 0% | 75% | 56% | 100% | 100% | 50% | 10/0 | 3 | 1 | 1/1 variants unverified; placeholder variant names (Base/Top/Standard); specs: battery; 1 colour without photo; 3 colours without OEM code |
| iVOOMi | [S1](/ivoomi-bikes/ivoomi-s1) | **63%** | 0% | 75% | 56% | 100% | 100% | 50% | 11/0 | 3 | 1 | 1/1 variants unverified; placeholder variant names (Base/Top/Standard); specs: battery; 1 colour without photo; 3 colours without OEM code |

## Upcoming bikes

| Brand | Bike | Score | Variants | Specs | Colours | Photos | Price | Source | Photos (ext/int) | Colours | Variants | Missing |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Brixton | [Crossfire 500 Storr](/brixton-bikes/crossfire-500-storr) | **67%** | – | – | – | 0% | 100% | 100% | 0/0 | 0 | 0 | NO PHOTOS |
| CFMoto | [450MT](/cfmoto-bikes/450mt) | **33%** | – | – | – | 0% | 0% | 100% | 0/0 | 2 | 0 | NO PHOTOS; no expected price |
| Honda | [QC3](/honda-bikes/qc3) | **67%** | – | – | – | 0% | 100% | 100% | 0/0 | 0 | 0 | NO PHOTOS |
| Honda | [Rebel 500](/honda-bikes/rebel-500) | **67%** | – | – | – | 0% | 100% | 100% | 0/0 | 0 | 0 | NO PHOTOS |
| Honda | [XR300 Rally](/honda-bikes/xr300-rally) | **33%** | – | – | – | 0% | 0% | 100% | 0/0 | 0 | 0 | NO PHOTOS; no expected price |
| Honda | [XR300L](/honda-bikes/xr300l) | **33%** | – | – | – | 0% | 0% | 100% | 0/0 | 0 | 0 | NO PHOTOS; no expected price |
| Norton | [Atlas](/norton-bikes/atlas) | **33%** | – | – | – | 0% | 0% | 100% | 0/0 | 0 | 0 | NO PHOTOS; no expected price |
| Norton | [Manx](/norton-bikes/manx) | **33%** | – | – | – | 0% | 0% | 100% | 0/0 | 0 | 0 | NO PHOTOS; no expected price |
| Ola Electric | [Gig](/ola-electric-bikes/gig) | **67%** | – | – | – | 0% | 100% | 100% | 0/0 | 0 | 1 | NO PHOTOS |
| Ola Electric | [Gig+](/ola-electric-bikes/gig-plus) | **67%** | – | – | – | 0% | 100% | 100% | 0/0 | 0 | 1 | NO PHOTOS |
| Ola Electric | [Roadster](/ola-electric-bikes/ola-roadster) | **67%** | – | – | – | 0% | 100% | 100% | 0/0 | 0 | 0 | NO PHOTOS |
| Ola Electric | [Roadster Pro](/ola-electric-bikes/ola-roadster-pro) | **67%** | – | – | – | 0% | 100% | 100% | 0/0 | 0 | 0 | NO PHOTOS |
| Royal Enfield | [Himalayan 440](/royal-enfield-bikes/himalayan-440) | **33%** | – | – | – | 0% | 0% | 100% | 0/0 | 4 | 1 | NO PHOTOS; no expected price |
| Royal Enfield | [Himalayan 750](/royal-enfield-bikes/himalayan-750) | **33%** | – | – | – | 0% | 0% | 100% | 0/0 | 2 | 2 | NO PHOTOS; no expected price |
| Ultraviolette | [Shockwave](/ultraviolette-bikes/shockwave) | **67%** | – | – | – | 0% | 100% | 100% | 0/0 | 0 | 0 | NO PHOTOS |
| Ultraviolette | [Tesseract](/ultraviolette-bikes/tesseract) | **67%** | – | – | – | 0% | 100% | 100% | 0/0 | 0 | 0 | NO PHOTOS |
| Yamaha | [Aerox E](/yamaha-bikes/aerox-e) | **67%** | – | – | – | 0% | 100% | 100% | 0/0 | 0 | 0 | NO PHOTOS |
| Yamaha | [R2](/yamaha-bikes/r2) | **67%** | – | – | – | 0% | 100% | 100% | 0/0 | 0 | 0 | NO PHOTOS |
