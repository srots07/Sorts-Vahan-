# Auto catalogue: completeness report

Generated 2026-12-20 from the database by `npm run report:catalogue` ([scripts/vehicle-completeness-report.ts](../scripts/vehicle-completeness-report.ts)). Summary of all types: [catalogue-quality.md](catalogue-quality.md).

Live autos: 12. Upcoming autos: 2. Published variants: 22.

**Overall quality score: 65%** (live 64%, upcoming 67%).

## How the score works

Each auto is scored only on fields that apply to it, then the categories are averaged:

| Category | Live auto | Upcoming auto |
|---|---|---|
| Variants | share of variants with real names (not Base/Top/Standard) | – |
| Specs | share of filled spec fields across variants. Fuel engine: engine cc, power, torque, mileage, seating or payload. EV: battery, range, power, seating or payload | – |
| Colours | not scored | – |
| Photos | exterior photos (target 4) | at least 1 exterior photo |
| Price | share of variants with an ex-showroom price | expected price set |
| Source | average of: model has source + verified date, share of variants verified | model has source + verified date |

## Category scores

| Category | Score |
|---|---|
| variants | 92% |
| specs | 100% |
| photos | 32% |
| price | 100% |
| source | 7% |

## Live autos: gaps

| Gap | Autos |
|---|---|
| fewer than 4 exterior photos | 12 |
| not fully source-verified | 12 |
| only 1 variant (check if more are sold) | 4 |
| NO PHOTOS | 2 |
| placeholder variant names (Base/Top/Standard) | 1 |
| variants without price | 0 |
| missing spec: engine cc | 0 |
| missing spec: power | 0 |
| missing spec: torque | 0 |
| missing spec: mileage | 0 |
| missing spec: seating or payload | 0 |
| missing spec: battery | 0 |
| missing spec: range | 0 |

## Brands

| Brand | Autos | Score | Variants | Specs | Photos | Price | Source |
|---|---|---|---|---|---|---|---|
| Greaves Electric Mobility | 2 | **60%** | 50% | 100% | 0% | 100% | 50% |
| Euler Motors | 1 | **65%** | 100% | 100% | 25% | 100% | 0% |
| Piaggio Ape | 3 | **65%** | 100% | 100% | 25% | 100% | 0% |
| TVS King | 1 | **65%** | 100% | 100% | 25% | 100% | 0% |
| Bajaj Auto Commercial | 4 | **65%** | 100% | 100% | 44% | 100% | 0% |
| Mahindra Last Mile | 3 | **66%** | 100% | 100% | 50% | 100% | 0% |

## Complete autos (100%)

None yet.

## Live autos

| Brand | Auto | Score | Variants | Specs | Photos | Price | Source | Photos (ext/int) | Colours | Variants | Missing |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Bajaj Auto Commercial | [Maxima C](/bajaj-autos/bajaj-maxima-c) | **65%** | 100% | 100% | 25% | 100% | 0% | 1/0 | 0 | 2 | 1/4 exterior photos; not verified; 2/2 variants unverified |
| Bajaj Auto Commercial | [RE Compact](/bajaj-autos/re-compact) | **65%** | 100% | 100% | 25% | 100% | 0% | 1/0 | 0 | 3 | 1/4 exterior photos; not verified; 3/3 variants unverified |
| Bajaj Auto Commercial | [RE E-Tec 9.0](/bajaj-autos/bajaj-re-e-tec-9) | **65%** | 100% | 100% | 25% | 100% | 0% | 1/0 | 0 | 1 | 1/4 exterior photos; not verified; 1/1 variants unverified |
| Euler Motors | [HiLoad EV](/euler-motors-autos/euler-hiload-ev) | **65%** | 100% | 100% | 25% | 100% | 0% | 1/0 | 0 | 1 | 1/4 exterior photos; not verified; 1/1 variants unverified |
| Greaves Electric Mobility | [Eltra Cargo](/greaves-electric-autos/eltra-cargo) | **70%** | 100% | 100% | 0% | 100% | 50% | 0/0 | 0 | 3 | NO PHOTOS; 3/3 variants unverified |
| Greaves Electric Mobility | [Eltra City Xtra](/greaves-electric-autos/eltra-city-xtra) | **50%** | 0% | 100% | 0% | 100% | 50% | 0/0 | 0 | 1 | NO PHOTOS; 1/1 variants unverified; placeholder variant names (Base/Top/Standard) |
| Mahindra Last Mile | [Alfa Load](/mahindra-autos/mahindra-alfa-load) | **65%** | 100% | 100% | 25% | 100% | 0% | 1/0 | 0 | 2 | 1/4 exterior photos; not verified; 2/2 variants unverified |
| Mahindra Last Mile | [Treo](/mahindra-autos/mahindra-treo) | **65%** | 100% | 100% | 25% | 100% | 0% | 1/0 | 0 | 2 | 1/4 exterior photos; not verified; 2/2 variants unverified |
| Piaggio Ape | [Ape City+](/piaggio-autos/ape-city-plus) | **65%** | 100% | 100% | 25% | 100% | 0% | 1/0 | 0 | 2 | 1/4 exterior photos; not verified; 2/2 variants unverified |
| Piaggio Ape | [Ape E-City FX Max](/piaggio-autos/ape-e-city-fx-max) | **65%** | 100% | 100% | 25% | 100% | 0% | 1/0 | 0 | 1 | 1/4 exterior photos; not verified; 1/1 variants unverified |
| Piaggio Ape | [Ape Xtra LDX](/piaggio-autos/ape-xtra-ldx) | **65%** | 100% | 100% | 25% | 100% | 0% | 1/0 | 0 | 2 | 1/4 exterior photos; not verified; 2/2 variants unverified |
| TVS King | [King Deluxe](/tvs-autos/tvs-king-deluxe) | **65%** | 100% | 100% | 25% | 100% | 0% | 1/0 | 0 | 2 | 1/4 exterior photos; not verified; 2/2 variants unverified |

## Upcoming autos

| Brand | Auto | Score | Variants | Specs | Photos | Price | Source | Photos (ext/int) | Colours | Variants | Missing |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Bajaj Auto Commercial | [Maxima XL Cargo E-Tec](/bajaj-autos/bajaj-maxima-xl-cargo-e-tec) | **67%** | – | – | 100% | 100% | 0% | 1/0 | 0 | 0 | not verified |
| Mahindra Last Mile | [Treo Zor Grand](/mahindra-autos/mahindra-treo-zor-grand) | **67%** | – | – | 100% | 100% | 0% | 1/0 | 0 | 0 | not verified |
