# Truck catalogue: completeness report

Generated 2026-12-18 from the database by `npm run report:catalogue` ([scripts/vehicle-completeness-report.ts](../scripts/vehicle-completeness-report.ts)). Summary of all types: [catalogue-quality.md](catalogue-quality.md).

Live trucks: 25. Upcoming trucks: 2. Published variants: 44.

**Overall quality score: 59%** (live 58%, upcoming 67%).

## How the score works

Each truck is scored only on fields that apply to it, then the categories are averaged:

| Category | Live truck | Upcoming truck |
|---|---|---|
| Variants | share of variants with real names (not Base/Top/Standard) | – |
| Specs | share of filled spec fields across variants. Fuel engine: engine cc, power, torque, mileage, GVW, payload. EV: battery, range, power, GVW, payload | – |
| Colours | not scored | – |
| Photos | exterior photos (target 4) | at least 1 exterior photo |
| Price | share of variants with an ex-showroom price | expected price set |
| Source | average of: model has source + verified date, share of variants verified | model has source + verified date |

## Category scores

| Category | Score |
|---|---|
| variants | 76% |
| specs | 85% |
| photos | 38% |
| price | 96% |
| source | 0% |

## Live trucks: gaps

| Gap | Trucks |
|---|---|
| not fully source-verified | 25 |
| fewer than 4 exterior photos | 23 |
| placeholder variant names (Base/Top/Standard) | 5 |
| only 1 variant (check if more are sold) | 5 |
| missing spec: mileage | 5 |
| missing spec: GVW | 5 |
| missing spec: payload | 5 |
| variants without price | 1 |
| missing spec: engine cc | 1 |
| NO PHOTOS | 0 |
| missing spec: power | 0 |
| missing spec: torque | 0 |
| missing spec: battery | 0 |
| missing spec: range | 0 |

## Brands

| Brand | Trucks | Score | Variants | Specs | Photos | Price | Source |
|---|---|---|---|---|---|---|---|
| Isuzu | 3 | **35%** | 0% | 50% | 25% | 100% | 0% |
| Tata | 8 | **54%** | 71% | 76% | 38% | 88% | 0% |
| Mahindra | 4 | **63%** | 75% | 88% | 50% | 100% | 0% |
| BharatBenz | 4 | **65%** | 100% | 100% | 25% | 100% | 0% |
| Eicher | 2 | **65%** | 100% | 100% | 25% | 100% | 0% |
| Ashok Leyland | 5 | **65%** | 100% | 100% | 40% | 100% | 0% |
| Maruti Suzuki | 1 | **80%** | 100% | 100% | 100% | 100% | 0% |

## Complete trucks (100%)

None yet.

## Live trucks

| Brand | Truck | Score | Variants | Specs | Photos | Price | Source | Photos (ext/int) | Colours | Variants | Missing |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Ashok Leyland | [AVTR 2820](/ashok-leyland-trucks/avtr-2820) | **65%** | 100% | 100% | 25% | 100% | 0% | 1/0 | 0 | 1 | 1/4 exterior photos; not verified; 1/1 variants unverified |
| Ashok Leyland | [AVTR 5525](/ashok-leyland-trucks/avtr-5525) | **65%** | 100% | 100% | 25% | 100% | 0% | 1/0 | 0 | 2 | 1/4 exterior photos; not verified; 2/2 variants unverified |
| Ashok Leyland | [Dost+](/ashok-leyland-trucks/dost-plus) | **65%** | 100% | 100% | 25% | 100% | 0% | 1/0 | 2 | 2 | 1/4 exterior photos; not verified; 2/2 variants unverified |
| Ashok Leyland | [Ecomet 1615 HE](/ashok-leyland-trucks/ecomet-1615-he) | **65%** | 100% | 100% | 25% | 100% | 0% | 1/0 | 1 | 1 | 1/4 exterior photos; not verified; 1/1 variants unverified |
| BharatBenz | [1617R](/bharatbenz-trucks/1617r) | **65%** | 100% | 100% | 25% | 100% | 0% | 1/0 | 1 | 2 | 1/4 exterior photos; not verified; 2/2 variants unverified |
| BharatBenz | [2826C](/bharatbenz-trucks/bharatbenz-2826c) | **65%** | 100% | 100% | 25% | 100% | 0% | 1/0 | 0 | 1 | 1/4 exterior photos; not verified; 1/1 variants unverified |
| BharatBenz | [3528C](/bharatbenz-trucks/3528c) | **65%** | 100% | 100% | 25% | 100% | 0% | 1/0 | 1 | 2 | 1/4 exterior photos; not verified; 2/2 variants unverified |
| BharatBenz | [5528TT](/bharatbenz-trucks/bharatbenz-5528tt) | **65%** | 100% | 100% | 25% | 100% | 0% | 1/0 | 0 | 1 | 1/4 exterior photos; not verified; 1/1 variants unverified |
| Eicher | [Pro 2049](/eicher-trucks/pro-2049) | **65%** | 100% | 100% | 25% | 100% | 0% | 1/0 | 1 | 2 | 1/4 exterior photos; not verified; 2/2 variants unverified |
| Eicher | [Pro 3015](/eicher-trucks/pro-3015) | **65%** | 100% | 100% | 25% | 100% | 0% | 1/0 | 1 | 2 | 1/4 exterior photos; not verified; 2/2 variants unverified |
| Isuzu | [D-MAX](/isuzu-trucks/d-max) | **35%** | 0% | 50% | 25% | 100% | 0% | 1/0 | 0 | 2 | 1/4 exterior photos; not verified; 2/2 variants unverified; placeholder variant names (Base/Top/Standard); specs: mileage, GVW, payload |
| Isuzu | [S-CAB](/isuzu-trucks/s-cab) | **35%** | 0% | 50% | 25% | 100% | 0% | 1/0 | 4 | 2 | 1/4 exterior photos; not verified; 2/2 variants unverified; placeholder variant names (Base/Top/Standard); specs: mileage, GVW, payload |
| Isuzu | [S-CAB Z](/isuzu-trucks/s-cab-z) | **35%** | 0% | 50% | 25% | 100% | 0% | 1/0 | 4 | 1 | 1/4 exterior photos; not verified; 1/1 variants unverified; placeholder variant names (Base/Top/Standard); specs: mileage, GVW, payload |
| Mahindra | [Bolero Camper](/mahindra-trucks/bolero-camper) | **40%** | 0% | 50% | 50% | 100% | 0% | 2/0 | 0 | 2 | 2/4 exterior photos; not verified; 2/2 variants unverified; placeholder variant names (Base/Top/Standard); specs: mileage, GVW, payload |
| Mahindra | [Bolero Pik-Up](/mahindra-trucks/bolero-pik-up) | **80%** | 100% | 100% | 100% | 100% | 0% | 8/3 | 2 | 2 | not verified; 2/2 variants unverified |
| Mahindra | [Jeeto](/mahindra-trucks/jeeto) | **65%** | 100% | 100% | 25% | 100% | 0% | 1/0 | 1 | 2 | 1/4 exterior photos; not verified; 2/2 variants unverified |
| Mahindra | [Veero](/mahindra-trucks/veero) | **65%** | 100% | 100% | 25% | 100% | 0% | 1/0 | 1 | 2 | 1/4 exterior photos; not verified; 2/2 variants unverified |
| Maruti Suzuki | [Super Carry](/maruti-trucks/super-carry) | **80%** | 100% | 100% | 100% | 100% | 0% | 9/2 | 3 | 2 | not verified; 2/2 variants unverified |
| Tata | [1512 LPT](/tata-trucks/1512-lpt) | **65%** | 100% | 100% | 25% | 100% | 0% | 1/0 | 1 | 2 | 1/4 exterior photos; not verified; 2/2 variants unverified |
| Tata | [407 Gold SFC](/tata-trucks/407-gold-sfc) | **65%** | 100% | 100% | 25% | 100% | 0% | 1/0 | 1 | 2 | 1/4 exterior photos; not verified; 2/2 variants unverified |
| Tata | [709g LPT](/tata-trucks/709g-lpt) | **65%** | 100% | 100% | 25% | 100% | 0% | 1/0 | 1 | 2 | 1/4 exterior photos; not verified; 2/2 variants unverified |
| Tata | [Ace Gold](/tata-trucks/ace-gold) | **65%** | 100% | 100% | 25% | 100% | 0% | 1/0 | 2 | 3 | 1/4 exterior photos; not verified; 3/3 variants unverified |
| Tata | [Intra V30](/tata-trucks/intra-v30) | **65%** | 100% | 100% | 25% | 100% | 0% | 1/0 | 1 | 2 | 1/4 exterior photos; not verified; 2/2 variants unverified |
| Tata | [Prima 5530.S](/tata-trucks/prima-5530-s) | **5%** | 0% | 0% | 25% | 0% | 0% | 1/0 | 0 | 0 | 1/4 exterior photos; not verified; NO VARIANTS |
| Tata | [Yodha Pickup](/tata-trucks/yodha-pickup) | **37%** | 0% | 33% | 50% | 100% | 0% | 2/0 | 0 | 2 | 2/4 exterior photos; not verified; 2/2 variants unverified; placeholder variant names (Base/Top/Standard); specs: engine cc, mileage, GVW, payload |

## Upcoming trucks

| Brand | Truck | Score | Variants | Specs | Photos | Price | Source | Photos (ext/int) | Colours | Variants | Missing |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Ashok Leyland | [Boss 1920 Electric](/ashok-leyland-trucks/boss-1920-electric) | **67%** | – | – | 100% | 100% | 0% | 1/0 | 0 | 0 | not verified |
| Tata | [Ace EV 1000](/tata-trucks/tata-ace-ev-1000) | **67%** | – | – | 100% | 100% | 0% | 1/0 | 0 | 0 | not verified |
