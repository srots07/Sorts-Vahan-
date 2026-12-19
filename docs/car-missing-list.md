# Car catalogue: completeness report

Generated 2026-12-19 from the database by `npm run report:catalogue` ([scripts/vehicle-completeness-report.ts](../scripts/vehicle-completeness-report.ts)). Summary of all types: [catalogue-quality.md](catalogue-quality.md).

Live cars: 287. Upcoming cars: 6. Published variants: 849.

**Overall quality score: 84%** (live 84%, upcoming 61%).

## How the score works

Each car is scored only on fields that apply to it, then the categories are averaged:

| Category | Live car | Upcoming car |
|---|---|---|
| Variants | share of variants with real names (not Base/Top/Standard) | – |
| Specs | share of filled spec fields across variants. Fuel engine: engine cc, power, torque, mileage, seating, dimensions. EV: battery, range, power, torque, seating, dimensions | – |
| Colours | average of: has colours, share with OEM code, share with a photo | – |
| Photos | average of exterior (target 8) and interior (target 4) coverage | at least 1 exterior photo |
| Price | share of variants with an ex-showroom price | expected price set |
| Source | average of: model has source + verified date, share of variants verified | model has source + verified date |

## Category scores

| Category | Score |
|---|---|
| variants | 99% |
| specs | 99% |
| colours | 63% |
| photos | 77% |
| price | 100% |
| source | 67% |

## Live cars: gaps

| Gap | Cars |
|---|---|
| colours without OEM code | 229 |
| not fully source-verified | 179 |
| fewer than 4 interior photos | 125 |
| only 1 variant (check if more are sold) | 96 |
| fewer than 8 exterior photos | 68 |
| colours without photo | 64 |
| no colours | 15 |
| missing spec: mileage | 14 |
| NO PHOTOS | 8 |
| missing spec: dimensions | 7 |
| missing spec: seating | 3 |
| placeholder variant names (Base/Top/Standard) | 2 |
| missing spec: power | 1 |
| missing spec: torque | 1 |
| variants without price | 0 |
| missing spec: engine cc | 0 |
| missing spec: battery | 0 |
| missing spec: range | 0 |

## Brands

| Brand | Cars | Score | Variants | Specs | Colours | Photos | Price | Source |
|---|---|---|---|---|---|---|---|---|
| JSW Motor | 3 | **54%** | 100% | 83% | 0% | 79% | 67% | 17% |
| Force Motors | 8 | **64%** | 100% | 77% | 17% | 40% | 100% | 50% |
| Isuzu | 3 | **65%** | 100% | 100% | 33% | 6% | 100% | 50% |
| Genesis | 1 | **67%** | 0% | 0% | 0% | 100% | 100% | 0% |
| Leapmotor | 2 | **67%** | 0% | 0% | 0% | 100% | 100% | 0% |
| Honda | 5 | **73%** | 100% | 100% | 39% | 48% | 100% | 50% |
| Jaguar | 6 | **78%** | 100% | 100% | 50% | 67% | 100% | 53% |
| Hyundai | 13 | **79%** | 100% | 100% | 62% | 14% | 100% | 100% |
| Mini | 6 | **80%** | 100% | 100% | 50% | 81% | 100% | 50% |
| Ferrari | 8 | **80%** | 100% | 100% | 46% | 61% | 100% | 75% |
| Skoda | 6 | **81%** | 100% | 100% | 60% | 92% | 100% | 42% |
| Lotus | 3 | **82%** | 100% | 100% | 56% | 69% | 100% | 67% |
| BMW | 25 | **82%** | 94% | 92% | 67% | 91% | 100% | 50% |
| McLaren | 3 | **82%** | 100% | 100% | 67% | 27% | 100% | 100% |
| Audi | 9 | **83%** | 100% | 100% | 63% | 94% | 100% | 39% |
| Mercedes-Benz | 23 | **83%** | 100% | 100% | 56% | 42% | 100% | 100% |
| Nissan | 4 | **84%** | 100% | 100% | 67% | 84% | 100% | 50% |
| Porsche | 8 | **84%** | 100% | 100% | 67% | 84% | 100% | 50% |
| Maruti Suzuki | 20 | **84%** | 100% | 100% | 62% | 84% | 100% | 55% |
| VinFast | 4 | **84%** | 100% | 100% | 67% | 88% | 100% | 50% |
| Toyota | 13 | **85%** | 100% | 100% | 62% | 96% | 100% | 50% |
| Volkswagen | 5 | **85%** | 100% | 100% | 67% | 93% | 100% | 50% |
| Rolls-Royce | 4 | **85%** | 100% | 100% | 67% | 94% | 100% | 50% |
| Lexus | 6 | **85%** | 100% | 100% | 67% | 85% | 100% | 58% |
| Kia | 11 | **86%** | 100% | 100% | 64% | 94% | 100% | 56% |
| MG | 11 | **86%** | 100% | 98% | 64% | 98% | 100% | 55% |
| Tata | 17 | **86%** | 100% | 100% | 58% | 87% | 100% | 74% |
| Renault | 4 | **87%** | 100% | 100% | 67% | 97% | 100% | 56% |
| Lamborghini | 3 | **87%** | 100% | 100% | 67% | 88% | 100% | 67% |
| Aston Martin | 4 | **88%** | 100% | 100% | 58% | 67% | 100% | 100% |
| Maserati | 7 | **88%** | 100% | 100% | 61% | 64% | 100% | 100% |
| Mahindra | 14 | **88%** | 100% | 100% | 66% | 99% | 100% | 61% |
| Bentley | 5 | **89%** | 100% | 100% | 69% | 63% | 100% | 100% |
| Tesla | 1 | **96%** | 100% | 100% | 100% | 75% | 100% | 100% |
| Denza | 2 | **97%** | 100% | 100% | 85% | 100% | 100% | 100% |
| Jeep | 4 | **98%** | 100% | 100% | 99% | 91% | 100% | 100% |
| Land Rover | 7 | **98%** | 100% | 100% | 100% | 91% | 100% | 100% |
| Volvo | 6 | **99%** | 100% | 100% | 100% | 92% | 100% | 100% |
| BYD | 4 | **99%** | 100% | 100% | 98% | 95% | 100% | 100% |
| Citroen | 5 | **99%** | 100% | 100% | 99% | 98% | 100% | 100% |

## Complete cars (100%)

BYD Seal, BYD eMax 7, Bentley Bentayga, Bentley Flying Spur, Citroen Basalt, Citroen C3, Citroen C5 Aircross, Citroen eC3, Jeep Grand Cherokee, Jeep Meridian, Land Rover Defender, Land Rover Discovery, Land Rover Range Rover Evoque, Land Rover Range Rover Sport, Land Rover Range Rover Velar, Maserati GT2 Stradale, Maserati GranTurismo, Maserati Grecale, Mercedes-Benz E-Class, Mercedes-Benz GLC, Mercedes-Benz GLE Coupé, Volvo EC40, Volvo EX30, Volvo EX40, Volvo EX90

## Live cars

| Brand | Car | Score | Variants | Specs | Colours | Photos | Price | Source | Photos (ext/int) | Colours | Variants | Missing |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Aston Martin | [DB12](/aston-martin-cars/db12) | **88%** | 100% | 100% | 67% | 63% | 100% | 100% | 21/1 | 17 | 2 | 1/4 interior photos; 17 colours without OEM code |
| Aston Martin | [DBX](/aston-martin-cars/dbx707) | **94%** | 100% | 100% | 67% | 100% | 100% | 100% | 18/4 | 15 | 1 | 15 colours without OEM code |
| Aston Martin | [Vanquish](/aston-martin-cars/vanquish) | **90%** | 100% | 100% | 67% | 75% | 100% | 100% | 17/2 | 11 | 2 | 2/4 interior photos; 11 colours without OEM code |
| Aston Martin | [Vantage](/aston-martin-cars/vantage) | **77%** | 100% | 100% | 33% | 31% | 100% | 100% | 5/0 | 20 | 2 | 5/8 exterior photos; no interior photos; 20 colours without photo; 20 colours without OEM code |
| Audi | [A4](/audi-cars/a4) | **78%** | 100% | 100% | 67% | 100% | 100% | 0% | 10/4 | 5 | 3 | not verified; 3/3 variants unverified; 5 colours without OEM code |
| Audi | [A6](/audi-cars/a6) | **78%** | 100% | 100% | 67% | 100% | 100% | 0% | 9/4 | 5 | 2 | not verified; 2/2 variants unverified; 5 colours without OEM code |
| Audi | [Q3](/audi-cars/q3) | **78%** | 100% | 100% | 67% | 100% | 100% | 0% | 15/5 | 5 | 2 | not verified; 2/2 variants unverified; 5 colours without OEM code |
| Audi | [Q3 Sportback](/audi-cars/q3-sportback) | **94%** | 100% | 100% | 67% | 100% | 100% | 100% | 12/6 | 5 | 1 | 5 colours without OEM code |
| Audi | [Q5](/audi-cars/q5) | **80%** | 100% | 100% | 33% | 94% | 100% | 50% | 7/8 | 7 | 2 | 7/8 exterior photos; 2/2 variants unverified; 7 colours without photo; 7 colours without OEM code |
| Audi | [Q7](/audi-cars/q7) | **78%** | 100% | 100% | 67% | 100% | 100% | 0% | 12/9 | 5 | 2 | not verified; 2/2 variants unverified; 5 colours without OEM code |
| Audi | [Q8](/audi-cars/q8) | **86%** | 100% | 100% | 67% | 100% | 100% | 50% | 17/5 | 8 | 1 | 1/1 variants unverified; 8 colours without OEM code |
| Audi | [RS Q8](/audi-cars/rs-q8) | **78%** | 100% | 100% | 67% | 50% | 100% | 50% | 12/0 | 8 | 1 | no interior photos; 1/1 variants unverified; 8 colours without OEM code |
| Audi | [SQ8](/audi-cars/sq8) | **94%** | 100% | 100% | 67% | 100% | 100% | 100% | 13/5 | 8 | 1 | 8 colours without OEM code |
| BMW | [2 Series Gran Coupe](/bmw-cars/2-series-gran-coupe) | **86%** | 100% | 100% | 67% | 100% | 100% | 50% | 12/4 | 4 | 2 | 2/2 variants unverified; 4 colours without OEM code |
| BMW | [3 Series](/bmw-cars/3-series) | **86%** | 100% | 100% | 67% | 100% | 100% | 50% | 13/4 | 5 | 1 | 1/1 variants unverified; 5 colours without OEM code |
| BMW | [3 Series LWB](/bmw-cars/3-series-lwb) | **83%** | 100% | 83% | 67% | 100% | 100% | 50% | 9/8 | 4 | 1 | 1/1 variants unverified; specs: dimensions; 4 colours without OEM code |
| BMW | [4 Series Convertible (M440i)](/bmw-cars/4-series-convertible) | **83%** | 100% | 83% | 67% | 100% | 100% | 50% | 16/5 | 7 | 1 | 1/1 variants unverified; specs: mileage; 7 colours without OEM code |
| BMW | [5 Series Long Wheelbase](/bmw-cars/5-series-long-wheelbase) | **86%** | 100% | 100% | 67% | 100% | 100% | 50% | 8/5 | 4 | 1 | 1/1 variants unverified; 4 colours without OEM code |
| BMW | [7 Series](/bmw-cars/7-series) | **81%** | 100% | 67% | 67% | 100% | 100% | 50% | 16/7 | 5 | 1 | 1/1 variants unverified; specs: mileage, dimensions; 5 colours without OEM code |
| BMW | [M2](/bmw-cars/m2) | **86%** | 100% | 100% | 67% | 100% | 100% | 50% | 16/5 | 8 | 2 | 2/2 variants unverified; 8 colours without OEM code |
| BMW | [M4 CS](/bmw-cars/m4-cs) | **84%** | 100% | 100% | 67% | 88% | 100% | 50% | 10/3 | 4 | 1 | 3/4 interior photos; 1/1 variants unverified; 4 colours without OEM code |
| BMW | [M4 Competition](/bmw-cars/m4-competition) | **86%** | 100% | 100% | 67% | 100% | 100% | 50% | 14/4 | 10 | 1 | 1/1 variants unverified; 10 colours without OEM code |
| BMW | [M5](/bmw-cars/m5) | **83%** | 100% | 83% | 67% | 100% | 100% | 50% | 17/5 | 10 | 1 | 1/1 variants unverified; specs: dimensions; 10 colours without OEM code |
| BMW | [M8 Coupe Competition](/bmw-cars/m8-coupe-competition) | **82%** | 100% | 100% | 67% | 75% | 100% | 50% | 14/2 | 9 | 1 | 2/4 interior photos; 1/1 variants unverified; 9 colours without OEM code |
| BMW | [X1](/bmw-cars/x1) | **86%** | 100% | 100% | 67% | 100% | 100% | 50% | 16/4 | 5 | 1 | 1/1 variants unverified; 5 colours without OEM code |
| BMW | [X1 Long Wheelbase](/bmw-cars/x1-long-wheelbase) | **86%** | 100% | 100% | 67% | 100% | 100% | 50% | 10/6 | 4 | 1 | 1/1 variants unverified; 4 colours without OEM code |
| BMW | [X3](/bmw-cars/x3) | **82%** | 100% | 75% | 67% | 100% | 100% | 50% | 11/4 | 4 | 2 | 2/2 variants unverified; specs: power, dimensions; 4 colours without OEM code |
| BMW | [X5](/bmw-cars/x5) | **65%** | 0% | 83% | 67% | 88% | 100% | 50% | 13/3 | 7 | 2 | 3/4 interior photos; 2/2 variants unverified; placeholder variant names (Base/Top/Standard); specs: mileage; 7 colours without OEM code |
| BMW | [X6](/bmw-cars/x6) | **77%** | 100% | 83% | 67% | 63% | 100% | 50% | 13/1 | 6 | 1 | 1/4 interior photos; 1/1 variants unverified; specs: dimensions; 6 colours without OEM code |
| BMW | [X7](/bmw-cars/x7) | **86%** | 100% | 100% | 67% | 100% | 100% | 50% | 14/7 | 4 | 2 | 2/2 variants unverified; 4 colours without OEM code |
| BMW | [XM](/bmw-cars/xm) | **81%** | 100% | 83% | 67% | 88% | 100% | 50% | 14/3 | 7 | 1 | 3/4 interior photos; 1/1 variants unverified; specs: mileage; 7 colours without OEM code |
| BMW | [Z4](/bmw-cars/z4) | **76%** | 50% | 92% | 67% | 100% | 100% | 50% | 15/4 | 5 | 2 | 2/2 variants unverified; placeholder variant names (Base/Top/Standard); specs: mileage; 5 colours without OEM code |
| BMW | [i4](/bmw-cars/i4) | **83%** | 100% | 92% | 67% | 88% | 100% | 50% | 10/3 | 4 | 2 | 3/4 interior photos; 2/2 variants unverified; specs: torque; 4 colours without OEM code |
| BMW | [i5](/bmw-cars/i5) | **82%** | 100% | 100% | 67% | 75% | 100% | 50% | 13/2 | 12 | 1 | 2/4 interior photos; 1/1 variants unverified; 12 colours without OEM code |
| BMW | [i5 Long Wheelbase](/bmw-cars/i5-long-wheelbase) | **80%** | 100% | 100% | 67% | 63% | 100% | 50% | 15/1 | 4 | 1 | 1/4 interior photos; 1/1 variants unverified; 4 colours without OEM code |
| BMW | [i7](/bmw-cars/i7) | **75%** | 100% | 83% | 67% | 50% | 100% | 50% | 9/0 | 5 | 2 | no interior photos; 2/2 variants unverified; specs: dimensions; 5 colours without OEM code |
| BMW | [iX](/bmw-cars/ix) | **86%** | 100% | 100% | 67% | 100% | 100% | 50% | 14/5 | 7 | 1 | 1/1 variants unverified; 7 colours without OEM code |
| BMW | [iX1 LWB](/bmw-cars/ix1-lwb) | **84%** | 100% | 100% | 67% | 88% | 100% | 50% | 10/3 | 5 | 1 | 3/4 interior photos; 1/1 variants unverified; 5 colours without OEM code |
| BYD | [Atto 3](/byd-cars/atto-3) | **98%** | 100% | 100% | 100% | 88% | 100% | 100% | 10/3 | 4 | 3 | 3/4 interior photos |
| BYD | [Seal](/byd-cars/seal) | **100%** | 100% | 100% | 100% | 100% | 100% | 100% | 12/9 | 4 | 3 | – |
| BYD | [Sealion 7](/byd-cars/sealion-7) | **98%** | 100% | 100% | 92% | 94% | 100% | 100% | 7/4 | 4 | 4 | 7/8 exterior photos; 1 colour without OEM code |
| BYD | [eMax 7](/byd-cars/emax-7) | **100%** | 100% | 100% | 100% | 100% | 100% | 100% | 11/9 | 4 | 6 | – |
| Bentley | [Bentayga](/bentley-cars/bentayga) | **100%** | 100% | 100% | 100% | 100% | 100% | 100% | 19/4 | 15 | 2 | – |
| Bentley | [Bentayga Extended Wheelbase (EWB)](/bentley-cars/bentayga-extended-wheelbase) | **76%** | 100% | 100% | 50% | 6% | 100% | 100% | 1/0 | 4 | 1 | 1/8 exterior photos; no interior photos; 4 colours without photo; 2 colours without OEM code |
| Bentley | [Continental GT](/bentley-cars/continental-gt) | **100%** | 100% | 100% | 97% | 100% | 100% | 100% | 20/5 | 12 | 2 | 1 colour without OEM code |
| Bentley | [Continental GT Convertible](/bentley-cars/continental-gt-convertible) | **68%** | 100% | 100% | 0% | 6% | 100% | 100% | 1/0 | 0 | 2 | 1/8 exterior photos; no interior photos; no colours |
| Bentley | [Flying Spur](/bentley-cars/flying-spur) | **100%** | 100% | 100% | 100% | 100% | 100% | 100% | 20/6 | 14 | 2 | – |
| Citroen | [Aircross](/citroen-cars/aircross) | **97%** | 100% | 100% | 93% | 88% | 100% | 100% | 16/3 | 10 | 4 | 3/4 interior photos; 2 colours without OEM code |
| Citroen | [Basalt](/citroen-cars/basalt) | **100%** | 100% | 100% | 100% | 100% | 100% | 100% | 17/8 | 7 | 3 | – |
| Citroen | [C3](/citroen-cars/c3) | **100%** | 100% | 100% | 100% | 100% | 100% | 100% | 16/6 | 5 | 1 | – |
| Citroen | [C5 Aircross](/citroen-cars/c5-aircross) | **100%** | 100% | 100% | 100% | 100% | 100% | 100% | 16/4 | 7 | 1 | – |
| Citroen | [eC3](/citroen-cars/ec3) | **100%** | 100% | 100% | 100% | 100% | 100% | 100% | 10/4 | 3 | 3 | – |
| Denza | [D9](/denza-cars/d9) | **99%** | 100% | 100% | 92% | 100% | 100% | 100% | 11/7 | 4 | 1 | 1 colour without OEM code |
| Denza | [Z9 GT](/denza-cars/z9-gt) | **96%** | 100% | 100% | 78% | 100% | 100% | 100% | 9/7 | 3 | 1 | 2 colours without OEM code |
| Ferrari | [12Cilindri](/ferrari-cars/12cilindri) | **64%** | 100% | 100% | 33% | 0% | 100% | 50% | 0/0 | 12 | 2 | NO PHOTOS; 2/2 variants unverified; 12 colours without photo; 12 colours without OEM code |
| Ferrari | [12Cilindri Spider](/ferrari-cars/12cilindri-spider) | **94%** | 100% | 100% | 67% | 100% | 100% | 100% | 13/6 | 7 | 1 | 7 colours without OEM code |
| Ferrari | [296 GTB](/ferrari-cars/296-gtb) | **84%** | 100% | 100% | 67% | 88% | 100% | 50% | 37/3 | 28 | 2 | 3/4 interior photos; 2/2 variants unverified; 28 colours without OEM code |
| Ferrari | [296 GTS](/ferrari-cars/296-gts) | **73%** | 100% | 100% | 33% | 6% | 100% | 100% | 1/0 | 9 | 1 | 1/8 exterior photos; no interior photos; 9 colours without photo; 9 colours without OEM code |
| Ferrari | [849 Testarossa](/ferrari-cars/849-testarossa) | **92%** | 100% | 100% | 67% | 88% | 100% | 100% | 15/3 | 8 | 1 | 3/4 interior photos; 8 colours without OEM code |
| Ferrari | [Amalfi](/ferrari-cars/amalfi) | **81%** | 100% | 100% | 33% | 100% | 100% | 50% | 10/6 | 13 | 2 | 2/2 variants unverified; 13 colours without photo; 13 colours without OEM code |
| Ferrari | [Amalfi Spider](/ferrari-cars/amalfi-spider) | **74%** | 100% | 100% | 33% | 13% | 100% | 100% | 2/0 | 8 | 2 | 2/8 exterior photos; no interior photos; 8 colours without photo; 8 colours without OEM code |
| Ferrari | [Purosangue](/ferrari-cars/purosangue) | **80%** | 100% | 100% | 33% | 94% | 100% | 50% | 7/9 | 12 | 3 | 7/8 exterior photos; 3/3 variants unverified; 12 colours without photo; 12 colours without OEM code |
| Force Motors | [Citiline](/force-motors-cars/citiline) | **59%** | 100% | 83% | 0% | 19% | 100% | 50% | 3/0 | 0 | 1 | 3/8 exterior photos; no interior photos; 1/1 variants unverified; specs: mileage; no colours |
| Force Motors | [Gurkha](/force-motors-cars/gurkha) | **83%** | 100% | 83% | 67% | 100% | 100% | 50% | 15/7 | 4 | 2 | 2/2 variants unverified; specs: mileage; 4 colours without OEM code |
| Force Motors | [Monobus](/force-motors-cars/monobus) | **56%** | 100% | 67% | 0% | 19% | 100% | 50% | 3/0 | 0 | 10 | 3/8 exterior photos; no interior photos; 10/10 variants unverified; specs: mileage, seating; no colours |
| Force Motors | [Traveller](/force-motors-cars/traveller) | **54%** | 100% | 50% | 0% | 25% | 100% | 50% | 4/0 | 0 | 18 | 4/8 exterior photos; no interior photos; 18/18 variants unverified; specs: mileage, seating, dimensions; no colours |
| Force Motors | [Trax Cruiser](/force-motors-cars/trax-cruiser) | **59%** | 100% | 83% | 0% | 19% | 100% | 50% | 3/0 | 0 | 7 | 3/8 exterior photos; no interior photos; 7/7 variants unverified; specs: mileage; no colours |
| Force Motors | [Trax Gama](/force-motors-cars/trax-gama) | **59%** | 100% | 83% | 0% | 19% | 100% | 50% | 3/0 | 0 | 2 | 3/8 exterior photos; no interior photos; 2/2 variants unverified; specs: mileage; no colours |
| Force Motors | [Trax Toofan](/force-motors-cars/trax-toofan) | **59%** | 100% | 83% | 0% | 19% | 100% | 50% | 3/0 | 0 | 2 | 3/8 exterior photos; no interior photos; 2/2 variants unverified; specs: mileage; no colours |
| Force Motors | [Urbania](/force-motors-cars/urbania) | **83%** | 100% | 83% | 67% | 100% | 100% | 50% | 10/4 | 2 | 6 | 6/6 variants unverified; specs: seating; 2 colours without OEM code |
| Honda | [ALPHA](/honda-cars/alpha) | **67%** | 100% | 100% | 33% | 19% | 100% | 50% | 3/0 | 7 | 3 | 3/8 exterior photos; no interior photos; 3/3 variants unverified; 7 colours without photo; 7 colours without OEM code |
| Honda | [Amaze](/honda-cars/amaze) | **81%** | 100% | 100% | 63% | 75% | 100% | 50% | 27/2 | 8 | 6 | 2/4 interior photos; 6/6 variants unverified; 1 colour without photo; 8 colours without OEM code |
| Honda | [City](/honda-cars/city) | **72%** | 100% | 100% | 33% | 50% | 100% | 50% | 9/0 | 6 | 4 | no interior photos; 4/4 variants unverified; 6 colours without photo; 6 colours without OEM code |
| Honda | [Elevate](/honda-cars/elevate) | **72%** | 100% | 100% | 33% | 50% | 100% | 50% | 9/0 | 7 | 6 | no interior photos; 6/6 variants unverified; 7 colours without photo; 7 colours without OEM code |
| Honda | [ZR-V](/honda-cars/zr-v) | **71%** | 100% | 100% | 33% | 44% | 100% | 50% | 7/0 | 4 | 1 | 7/8 exterior photos; no interior photos; 1/1 variants unverified; 4 colours without photo; 4 colours without OEM code |
| Hyundai | [Alcazar](/hyundai-cars/alcazar) | **76%** | 100% | 100% | 54% | 0% | 100% | 100% | 0/0 | 8 | 15 | NO PHOTOS; 8 colours without photo; 3 colours without OEM code |
| Hyundai | [Aura](/hyundai-cars/aura) | **83%** | 100% | 100% | 67% | 31% | 100% | 100% | 5/0 | 6 | 8 | 5/8 exterior photos; no interior photos; 6 colours without photo |
| Hyundai | [Creta](/hyundai-cars/creta) | **79%** | 100% | 100% | 67% | 6% | 100% | 100% | 1/0 | 4 | 25 | 1/8 exterior photos; no interior photos; 4 colours without photo |
| Hyundai | [Creta Electric](/hyundai-cars/creta-electric) | **76%** | 100% | 100% | 56% | 0% | 100% | 100% | 0/0 | 12 | 10 | NO PHOTOS; 12 colours without photo; 4 colours without OEM code |
| Hyundai | [Creta N Line](/hyundai-cars/creta-n-line) | **76%** | 100% | 100% | 56% | 0% | 100% | 100% | 0/0 | 6 | 2 | NO PHOTOS; 6 colours without photo; 2 colours without OEM code |
| Hyundai | [Exter](/hyundai-cars/exter) | **78%** | 100% | 100% | 58% | 13% | 100% | 100% | 2/0 | 8 | 15 | 2/8 exterior photos; no interior photos; 8 colours without photo; 2 colours without OEM code |
| Hyundai | [Grand i10 Nios](/hyundai-cars/grand-i10-nios) | **81%** | 100% | 100% | 67% | 19% | 100% | 100% | 1/1 | 8 | 15 | 1/8 exterior photos; 1/4 interior photos; 8 colours without photo |
| Hyundai | [Ioniq 5](/hyundai-cars/ioniq-5) | **78%** | 100% | 100% | 67% | 0% | 100% | 100% | 0/0 | 4 | 1 | NO PHOTOS; 4 colours without photo |
| Hyundai | [Venue](/hyundai-cars/venue) | **84%** | 100% | 100% | 63% | 44% | 100% | 100% | 5/1 | 8 | 23 | 5/8 exterior photos; 1/4 interior photos; 8 colours without photo; 1 colour without OEM code |
| Hyundai | [Venue N Line](/hyundai-cars/venue-n-line) | **85%** | 100% | 100% | 67% | 44% | 100% | 100% | 5/1 | 8 | 3 | 5/8 exterior photos; 1/4 interior photos; 8 colours without photo |
| Hyundai | [Verna](/hyundai-cars/verna) | **76%** | 100% | 100% | 57% | 0% | 100% | 100% | 0/0 | 7 | 12 | NO PHOTOS; 7 colours without photo; 2 colours without OEM code |
| Hyundai | [i20](/hyundai-cars/i20) | **83%** | 100% | 100% | 67% | 31% | 100% | 100% | 5/0 | 9 | 12 | 5/8 exterior photos; no interior photos; 9 colours without photo |
| Hyundai | [i20 N Line](/hyundai-cars/i20-n-line) | **78%** | 100% | 100% | 67% | 0% | 100% | 100% | 0/0 | 6 | 3 | NO PHOTOS; 6 colours without photo |
| Isuzu | [D-Max V-Cross](/isuzu-cars/d-max-v-cross) | **65%** | 100% | 100% | 33% | 6% | 100% | 50% | 1/0 | 7 | 2 | 1/8 exterior photos; no interior photos; 2/2 variants unverified; 7 colours without photo; 7 colours without OEM code |
| Isuzu | [Hi-Lander](/isuzu-cars/hi-lander) | **65%** | 100% | 100% | 33% | 6% | 100% | 50% | 1/0 | 6 | 2 | 1/8 exterior photos; no interior photos; 2/2 variants unverified; 6 colours without photo; 6 colours without OEM code |
| Isuzu | [MU-X](/isuzu-cars/mu-x) | **65%** | 100% | 100% | 33% | 6% | 100% | 50% | 1/0 | 6 | 2 | 1/8 exterior photos; no interior photos; 2/2 variants unverified; 6 colours without photo; 6 colours without OEM code |
| JSW Motor | [Combat](/jsw-motor-cars/combat) | **62%** | 100% | 83% | 0% | 38% | 100% | 50% | 6/0 | 0 | 2 | 6/8 exterior photos; no interior photos; 2/2 variants unverified; specs: mileage; no colours |
| Jaguar | [F-Pace](/jaguar-cars/f-pace) | **86%** | 100% | 100% | 67% | 100% | 100% | 50% | 8/4 | 4 | 2 | 2/2 variants unverified; 4 colours without OEM code |
| Jaguar | [F-Type](/jaguar-cars/f-type) | **72%** | 100% | 100% | 33% | 50% | 100% | 50% | 11/0 | 10 | 7 | no interior photos; 7/7 variants unverified; 10 colours without photo; 10 colours without OEM code |
| Jaguar | [I-Pace](/jaguar-cars/i-pace) | **80%** | 100% | 100% | 67% | 63% | 100% | 50% | 13/1 | 9 | 2 | 1/4 interior photos; 2/2 variants unverified; 9 colours without OEM code |
| Jaguar | [XE](/jaguar-cars/xe) | **83%** | 100% | 100% | 67% | 81% | 100% | 50% | 7/3 | 6 | 4 | 7/8 exterior photos; 3/4 interior photos; 4/4 variants unverified; 6 colours without OEM code |
| Jaguar | [XF](/jaguar-cars/xf) | **89%** | 100% | 100% | 67% | 100% | 100% | 65% | 29/5 | 12 | 13 | 9/13 variants unverified; 12 colours without OEM code |
| Jaguar | [XJ](/jaguar-cars/xj) | **59%** | 100% | 100% | 0% | 6% | 100% | 50% | 1/0 | 0 | 1 | 1/8 exterior photos; no interior photos; 1/1 variants unverified; no colours |
| Jeep | [Compass](/jeep-cars/compass) | **94%** | 100% | 100% | 100% | 63% | 100% | 100% | 16/1 | 8 | 2 | 1/4 interior photos |
| Jeep | [Grand Cherokee](/jeep-cars/grand-cherokee) | **100%** | 100% | 100% | 100% | 100% | 100% | 100% | 13/4 | 4 | 1 | – |
| Jeep | [Meridian](/jeep-cars/meridian) | **100%** | 100% | 100% | 100% | 100% | 100% | 100% | 18/6 | 8 | 5 | – |
| Jeep | [Wrangler](/jeep-cars/wrangler) | **99%** | 100% | 100% | 94% | 100% | 100% | 100% | 18/4 | 6 | 3 | 1 colour without OEM code |
| Kia | [Carens](/kia-cars/carens) | **86%** | 100% | 100% | 67% | 100% | 100% | 50% | 16/4 | 6 | 2 | 2/2 variants unverified; 6 colours without OEM code |
| Kia | [Carens Clavis](/kia-cars/carens-clavis) | **86%** | 100% | 100% | 67% | 100% | 100% | 50% | 22/6 | 8 | 2 | 2/2 variants unverified; 8 colours without OEM code |
| Kia | [Carens Clavis EV](/kia-cars/carens-clavis-ev) | **86%** | 100% | 100% | 67% | 100% | 100% | 50% | 20/4 | 7 | 9 | 9/9 variants unverified; 7 colours without OEM code |
| Kia | [Carnival](/kia-cars/carnival) | **86%** | 100% | 100% | 67% | 100% | 100% | 50% | 12/6 | 2 | 1 | 1/1 variants unverified; 2 colours without OEM code |
| Kia | [EV6](/kia-cars/ev6) | **86%** | 100% | 100% | 67% | 100% | 100% | 50% | 19/5 | 4 | 1 | 1/1 variants unverified; 4 colours without OEM code |
| Kia | [EV9](/kia-cars/ev9) | **86%** | 100% | 100% | 67% | 100% | 100% | 50% | 14/4 | 5 | 1 | 1/1 variants unverified; 5 colours without OEM code |
| Kia | [Seltos](/kia-cars/seltos) | **77%** | 100% | 100% | 33% | 31% | 100% | 100% | 5/0 | 9 | 6 | 5/8 exterior photos; no interior photos; 9 colours without photo; 9 colours without OEM code |
| Kia | [Sonet](/kia-cars/sonet) | **86%** | 100% | 100% | 67% | 100% | 100% | 50% | 21/5 | 9 | 2 | 2/2 variants unverified; 9 colours without OEM code |
| Kia | [Sorento](/kia-cars/sorento) | **86%** | 100% | 100% | 67% | 100% | 100% | 50% | 19/9 | 8 | 7 | 7/7 variants unverified; 8 colours without OEM code |
| Kia | [Syros](/kia-cars/syros) | **86%** | 100% | 100% | 67% | 100% | 100% | 50% | 14/4 | 9 | 2 | 2/2 variants unverified; 9 colours without OEM code |
| Kia | [Syros EV](/kia-cars/syros-ev) | **90%** | 100% | 100% | 67% | 100% | 100% | 71% | 22/4 | 9 | 7 | 4/7 variants unverified; 9 colours without OEM code |
| Lamborghini | [Revuelto](/lamborghini-cars/revuelto) | **86%** | 100% | 100% | 67% | 100% | 100% | 50% | 24/4 | 13 | 1 | 1/1 variants unverified; 13 colours without OEM code |
| Lamborghini | [Temerario](/lamborghini-cars/temerario) | **90%** | 100% | 100% | 67% | 75% | 100% | 100% | 23/2 | 14 | 1 | 2/4 interior photos; 14 colours without OEM code |
| Lamborghini | [Urus SE](/lamborghini-cars/urus-se) | **84%** | 100% | 100% | 67% | 88% | 100% | 50% | 33/3 | 16 | 1 | 3/4 interior photos; 1/1 variants unverified; 16 colours without OEM code |
| Land Rover | [Defender](/land-rover-cars/defender) | **100%** | 100% | 100% | 100% | 100% | 100% | 100% | 23/12 | 9 | 1 | – |
| Land Rover | [Discovery](/land-rover-cars/discovery) | **100%** | 100% | 100% | 100% | 100% | 100% | 100% | 18/4 | 8 | 3 | – |
| Land Rover | [Discovery Sport](/land-rover-cars/discovery-sport) | **92%** | 100% | 100% | 100% | 50% | 100% | 100% | 6/1 | 5 | 1 | 6/8 exterior photos; 1/4 interior photos |
| Land Rover | [Range Rover](/land-rover-cars/range-rover) | **98%** | 100% | 100% | 98% | 88% | 100% | 100% | 29/3 | 19 | 5 | 3/4 interior photos; 1 colour without OEM code |
| Land Rover | [Range Rover Evoque](/land-rover-cars/range-rover-evoque) | **100%** | 100% | 100% | 100% | 100% | 100% | 100% | 9/7 | 4 | 2 | – |
| Land Rover | [Range Rover Sport](/land-rover-cars/range-rover-sport) | **100%** | 100% | 100% | 100% | 100% | 100% | 100% | 10/8 | 6 | 5 | – |
| Land Rover | [Range Rover Velar](/land-rover-cars/range-rover-velar) | **100%** | 100% | 100% | 100% | 100% | 100% | 100% | 12/4 | 2 | 2 | – |
| Lexus | [ES 350h](/lexus-cars/es-350h) | **84%** | 100% | 100% | 67% | 88% | 100% | 50% | 11/3 | 5 | 2 | 3/4 interior photos; 2/2 variants unverified; 5 colours without OEM code |
| Lexus | [ES 500e (Electric)](/lexus-cars/es-500e) | **86%** | 100% | 100% | 67% | 100% | 100% | 50% | 10/6 | 5 | 1 | 1/1 variants unverified; 5 colours without OEM code |
| Lexus | [LM](/lexus-cars/lm) | **80%** | 100% | 100% | 67% | 63% | 100% | 50% | 14/1 | 4 | 2 | 1/4 interior photos; 2/2 variants unverified; 4 colours without OEM code |
| Lexus | [LX](/lexus-cars/lx) | **86%** | 100% | 100% | 67% | 100% | 100% | 50% | 9/5 | 4 | 2 | 2/2 variants unverified; 4 colours without OEM code |
| Lexus | [NX](/lexus-cars/nx) | **86%** | 100% | 100% | 67% | 100% | 100% | 50% | 19/6 | 11 | 2 | 2/2 variants unverified; 11 colours without OEM code |
| Lexus | [RX](/lexus-cars/rx) | **88%** | 100% | 100% | 67% | 63% | 100% | 100% | 19/1 | 10 | 1 | 1/4 interior photos; 10 colours without OEM code |
| Lotus | [Eletre](/lotus-cars/eletre) | **75%** | 100% | 100% | 33% | 69% | 100% | 50% | 7/2 | 7 | 2 | 7/8 exterior photos; 2/4 interior photos; 2/2 variants unverified; 7 colours without photo; 7 colours without OEM code |
| Lotus | [Emeya](/lotus-cars/emeya) | **82%** | 100% | 100% | 67% | 75% | 100% | 50% | 9/2 | 6 | 2 | 2/4 interior photos; 2/2 variants unverified; 6 colours without OEM code |
| Lotus | [Emira](/lotus-cars/emira) | **88%** | 100% | 100% | 67% | 63% | 100% | 100% | 20/1 | 12 | 1 | 1/4 interior photos; 12 colours without OEM code |
| MG | [Astor](/mg-cars/astor) | **86%** | 100% | 100% | 67% | 100% | 100% | 50% | 11/4 | 6 | 5 | 5/5 variants unverified; 6 colours without OEM code |
| MG | [Comet EV](/mg-cars/comet-ev) | **86%** | 100% | 100% | 67% | 100% | 100% | 50% | 10/4 | 5 | 5 | 5/5 variants unverified; 5 colours without OEM code |
| MG | [Cyberster](/mg-cars/cyberster) | **86%** | 100% | 100% | 67% | 100% | 100% | 50% | 16/4 | 5 | 1 | 1/1 variants unverified; 5 colours without OEM code |
| MG | [Hector](/mg-cars/hector) | **86%** | 100% | 100% | 67% | 100% | 100% | 50% | 10/5 | 5 | 1 | 1/1 variants unverified; 5 colours without OEM code |
| MG | [Hector Plus](/mg-cars/hector-plus) | **84%** | 100% | 100% | 67% | 88% | 100% | 50% | 15/3 | 7 | 4 | 3/4 interior photos; 4/4 variants unverified; 7 colours without OEM code |
| MG | [Hector Tomahawk EV](/mg-cars/hector-tomahawk-ev) | **84%** | 100% | 100% | 67% | 88% | 100% | 50% | 18/3 | 8 | 4 | 3/4 interior photos; 4/4 variants unverified; 8 colours without OEM code |
| MG | [Hector Tomahawk PHEV](/mg-cars/hector-tomahawk-phev) | **94%** | 100% | 100% | 67% | 100% | 100% | 100% | 16/4 | 8 | 2 | 8 colours without OEM code |
| MG | [M9](/mg-cars/m9) | **81%** | 100% | 100% | 33% | 100% | 100% | 50% | 10/7 | 3 | 1 | 1/1 variants unverified; 3 colours without photo; 3 colours without OEM code |
| MG | [Majestor](/mg-cars/majestor) | **83%** | 100% | 83% | 67% | 100% | 100% | 50% | 12/6 | 4 | 2 | 2/2 variants unverified; specs: mileage; 4 colours without OEM code |
| MG | [Windsor EV](/mg-cars/windsor-ev) | **86%** | 100% | 100% | 67% | 100% | 100% | 50% | 14/5 | 6 | 5 | 5/5 variants unverified; 6 colours without OEM code |
| MG | [ZS EV](/mg-cars/zs-ev) | **86%** | 100% | 100% | 67% | 100% | 100% | 50% | 9/6 | 4 | 6 | 6/6 variants unverified; 4 colours without OEM code |
| Mahindra | [BE 6](/mahindra-cars/be-6) | **86%** | 100% | 100% | 67% | 100% | 100% | 50% | 20/5 | 10 | 2 | 2/2 variants unverified; 10 colours without OEM code |
| Mahindra | [Bolero](/mahindra-cars/bolero) | **86%** | 100% | 100% | 67% | 100% | 100% | 50% | 13/5 | 4 | 2 | 2/2 variants unverified; 4 colours without OEM code |
| Mahindra | [Bolero Neo](/mahindra-cars/bolero-neo) | **86%** | 100% | 100% | 67% | 100% | 100% | 50% | 17/9 | 6 | 2 | 2/2 variants unverified; 6 colours without OEM code |
| Mahindra | [Bolero Neo Plus](/mahindra-cars/bolero-neo-plus) | **84%** | 100% | 100% | 67% | 88% | 100% | 50% | 6/4 | 2 | 2 | 6/8 exterior photos; 2/2 variants unverified; 2 colours without OEM code |
| Mahindra | [Scorpio Classic](/mahindra-cars/scorpio-classic) | **86%** | 100% | 100% | 67% | 100% | 100% | 50% | 12/4 | 4 | 2 | 2/2 variants unverified; 4 colours without OEM code |
| Mahindra | [Scorpio-N](/mahindra-cars/scorpio-n) | **94%** | 100% | 100% | 61% | 100% | 100% | 100% | 14/7 | 6 | 5 | 1 colour without photo; 6 colours without OEM code |
| Mahindra | [Thar](/mahindra-cars/thar) | **94%** | 100% | 100% | 67% | 100% | 100% | 100% | 18/8 | 7 | 2 | 7 colours without OEM code |
| Mahindra | [Thar Roxx](/mahindra-cars/thar-roxx) | **86%** | 100% | 100% | 67% | 100% | 100% | 50% | 16/6 | 8 | 2 | 2/2 variants unverified; 8 colours without OEM code |
| Mahindra | [XEV 9S](/mahindra-cars/xev-9s) | **86%** | 100% | 100% | 67% | 100% | 100% | 50% | 15/7 | 6 | 2 | 2/2 variants unverified; 6 colours without OEM code |
| Mahindra | [XEV 9e](/mahindra-cars/xev-9e) | **86%** | 100% | 100% | 67% | 100% | 100% | 50% | 20/6 | 9 | 1 | 1/1 variants unverified; 9 colours without OEM code |
| Mahindra | [XUV 3XO](/mahindra-cars/xuv-3xo) | **94%** | 100% | 100% | 63% | 100% | 100% | 100% | 26/6 | 19 | 5 | 2 colours without photo; 19 colours without OEM code |
| Mahindra | [XUV 3XO EV](/mahindra-cars/xuv-3xo-ev) | **86%** | 100% | 100% | 67% | 100% | 100% | 50% | 13/5 | 6 | 2 | 2/2 variants unverified; 6 colours without OEM code |
| Mahindra | [XUV 7XO](/mahindra-cars/xuv-7xo) | **86%** | 100% | 100% | 67% | 100% | 100% | 50% | 20/8 | 11 | 2 | 2/2 variants unverified; 11 colours without OEM code |
| Mahindra | [XUV400 EV](/mahindra-cars/xuv400-ev) | **86%** | 100% | 100% | 67% | 100% | 100% | 50% | 13/6 | 4 | 2 | 2/2 variants unverified; 4 colours without OEM code |
| Maruti Suzuki | [Alto K10](/maruti-suzuki-cars/alto-k10) | **94%** | 100% | 100% | 67% | 100% | 100% | 100% | 12/4 | 7 | 8 | 7 colours without OEM code |
| Maruti Suzuki | [Baleno](/maruti-suzuki-cars/baleno) | **86%** | 100% | 100% | 67% | 100% | 100% | 50% | 15/5 | 7 | 9 | 9/9 variants unverified; 7 colours without OEM code |
| Maruti Suzuki | [Brezza](/maruti-suzuki-cars/brezza) | **85%** | 100% | 100% | 58% | 100% | 100% | 50% | 21/5 | 12 | 6 | 6/6 variants unverified; 3 colours without photo; 12 colours without OEM code |
| Maruti Suzuki | [Celerio](/maruti-suzuki-cars/celerio) | **86%** | 100% | 100% | 67% | 100% | 100% | 50% | 11/4 | 7 | 2 | 2/2 variants unverified; 7 colours without OEM code |
| Maruti Suzuki | [Dzire](/maruti-suzuki-cars/dzire) | **82%** | 100% | 100% | 67% | 75% | 100% | 50% | 14/2 | 6 | 9 | 2/4 interior photos; 9/9 variants unverified; 6 colours without OEM code |
| Maruti Suzuki | [Eeco](/maruti-suzuki-cars/eeco) | **82%** | 100% | 100% | 67% | 75% | 100% | 50% | 9/2 | 5 | 2 | 2/4 interior photos; 2/2 variants unverified; 5 colours without OEM code |
| Maruti Suzuki | [Ertiga](/maruti-suzuki-cars/ertiga) | **86%** | 100% | 100% | 67% | 100% | 100% | 50% | 17/7 | 7 | 2 | 2/2 variants unverified; 7 colours without OEM code |
| Maruti Suzuki | [Fronx](/maruti-suzuki-cars/fronx) | **86%** | 100% | 100% | 64% | 100% | 100% | 50% | 21/5 | 11 | 10 | 10/10 variants unverified; 1 colour without photo; 11 colours without OEM code |
| Maruti Suzuki | [Grand Vitara](/maruti-suzuki-cars/grand-vitara) | **85%** | 100% | 100% | 61% | 100% | 100% | 50% | 19/7 | 12 | 6 | 6/6 variants unverified; 2 colours without photo; 12 colours without OEM code |
| Maruti Suzuki | [Invicto](/maruti-suzuki-cars/invicto) | **86%** | 100% | 100% | 67% | 100% | 100% | 50% | 10/7 | 5 | 2 | 2/2 variants unverified; 5 colours without OEM code |
| Maruti Suzuki | [Jimny](/maruti-suzuki-cars/jimny) | **86%** | 100% | 100% | 67% | 100% | 100% | 50% | 19/7 | 7 | 2 | 2/2 variants unverified; 7 colours without OEM code |
| Maruti Suzuki | [S-Presso](/maruti-suzuki-cars/s-presso) | **73%** | 100% | 100% | 33% | 6% | 100% | 100% | 1/0 | 5 | 8 | 1/8 exterior photos; no interior photos; 5 colours without photo; 5 colours without OEM code |
| Maruti Suzuki | [Swift](/maruti-suzuki-cars/swift) | **86%** | 100% | 100% | 64% | 100% | 100% | 50% | 19/5 | 11 | 11 | 11/11 variants unverified; 1 colour without photo; 11 colours without OEM code |
| Maruti Suzuki | [Tour H1](/maruti-suzuki-cars/tour-h1) | **75%** | 100% | 100% | 67% | 31% | 100% | 50% | 5/0 | 1 | 1 | 5/8 exterior photos; no interior photos; 1/1 variants unverified; 1 colour without OEM code |
| Maruti Suzuki | [Tour M](/maruti-suzuki-cars/tour-m) | **82%** | 100% | 100% | 67% | 75% | 100% | 50% | 9/2 | 2 | 1 | 2/4 interior photos; 1/1 variants unverified; 2 colours without OEM code |
| Maruti Suzuki | [Tour S](/maruti-suzuki-cars/tour-s) | **78%** | 100% | 100% | 67% | 50% | 100% | 50% | 6/1 | 3 | 1 | 6/8 exterior photos; 1/4 interior photos; 1/1 variants unverified; 3 colours without OEM code |
| Maruti Suzuki | [Victoris](/maruti-suzuki-cars/victoris) | **81%** | 100% | 100% | 33% | 100% | 100% | 50% | 14/6 | 9 | 2 | 2/2 variants unverified; 9 colours without photo; 9 colours without OEM code |
| Maruti Suzuki | [Wagon R](/maruti-suzuki-cars/wagon-r) | **82%** | 100% | 100% | 67% | 75% | 100% | 50% | 15/2 | 8 | 2 | 2/4 interior photos; 2/2 variants unverified; 8 colours without OEM code |
| Maruti Suzuki | [XL6](/maruti-suzuki-cars/xl6) | **86%** | 100% | 100% | 67% | 100% | 100% | 50% | 21/5 | 10 | 2 | 2/2 variants unverified; 10 colours without OEM code |
| Maruti Suzuki | [e Vitara](/maruti-suzuki-cars/e-vitara) | **86%** | 100% | 100% | 67% | 100% | 100% | 50% | 21/12 | 8 | 2 | 2/2 variants unverified; 8 colours without OEM code |
| Maserati | [GT2 Stradale](/maserati-cars/gt2-stradale) | **100%** | 100% | 100% | 100% | 100% | 100% | 100% | 22/4 | 10 | 1 | – |
| Maserati | [GranCabrio](/maserati-cars/grancabrio) | **99%** | 100% | 100% | 96% | 100% | 100% | 100% | 23/4 | 15 | 1 | 2 colours without OEM code |
| Maserati | [GranTurismo](/maserati-cars/granturismo) | **100%** | 100% | 100% | 100% | 100% | 100% | 100% | 19/8 | 6 | 1 | – |
| Maserati | [GranTurismo Folgore](/maserati-cars/granturismo-folgore) | **70%** | 100% | 100% | 0% | 19% | 100% | 100% | 3/0 | 0 | 1 | 3/8 exterior photos; no interior photos; no colours |
| Maserati | [Grecale](/maserati-cars/grecale) | **100%** | 100% | 100% | 100% | 100% | 100% | 100% | 20/4 | 11 | 4 | – |
| Maserati | [Grecale Folgore](/maserati-cars/grecale-folgore) | **69%** | 100% | 100% | 0% | 13% | 100% | 100% | 2/0 | 0 | 1 | 2/8 exterior photos; no interior photos; no colours |
| Maserati | [MCPura](/maserati-cars/mcpura) | **75%** | 100% | 100% | 33% | 19% | 100% | 100% | 3/0 | 10 | 1 | 3/8 exterior photos; no interior photos; 10 colours without photo; 10 colours without OEM code |
| McLaren | [750S](/mclaren-cars/750s) | **83%** | 100% | 100% | 67% | 31% | 100% | 100% | 5/0 | 4 | 1 | 5/8 exterior photos; no interior photos; 4 colours without photo |
| McLaren | [Artura](/mclaren-cars/artura) | **83%** | 100% | 100% | 67% | 31% | 100% | 100% | 5/0 | 14 | 1 | 5/8 exterior photos; no interior photos; 14 colours without photo |
| McLaren | [GTS](/mclaren-cars/gts) | **81%** | 100% | 100% | 67% | 19% | 100% | 100% | 3/0 | 2 | 1 | 3/8 exterior photos; no interior photos; 2 colours without photo |
| Mercedes-Benz | [A-Class Hatchback](/mercedes-benz-cars/a-class-hatchback) | **82%** | 100% | 100% | 33% | 56% | 100% | 100% | 5/2 | 3 | 1 | 5/8 exterior photos; 2/4 interior photos; 3 colours without photo; 3 colours without OEM code |
| Mercedes-Benz | [AMG GT Coupé](/mercedes-benz-cars/amg-gt-coupe) | **73%** | 100% | 100% | 33% | 6% | 100% | 100% | 1/0 | 8 | 2 | 1/8 exterior photos; no interior photos; 8 colours without photo; 8 colours without OEM code |
| Mercedes-Benz | [C-Class](/mercedes-benz-cars/c-class) | **90%** | 100% | 100% | 100% | 38% | 100% | 100% | 6/0 | 5 | 5 | 6/8 exterior photos; no interior photos |
| Mercedes-Benz | [CLA](/mercedes-benz-cars/cla) | **95%** | 100% | 100% | 96% | 75% | 100% | 100% | 9/2 | 8 | 2 | 2/4 interior photos; 1 colour without OEM code |
| Mercedes-Benz | [CLE Cabriolet](/mercedes-benz-cars/cle-cabriolet) | **73%** | 100% | 100% | 33% | 6% | 100% | 100% | 1/0 | 4 | 1 | 1/8 exterior photos; no interior photos; 4 colours without photo; 4 colours without OEM code |
| Mercedes-Benz | [CLE Coupé](/mercedes-benz-cars/cle-coupe) | **73%** | 100% | 100% | 33% | 6% | 100% | 100% | 1/0 | 6 | 1 | 1/8 exterior photos; no interior photos; 6 colours without photo; 6 colours without OEM code |
| Mercedes-Benz | [E-Class](/mercedes-benz-cars/e-class) | **100%** | 100% | 100% | 100% | 100% | 100% | 100% | 18/5 | 6 | 3 | – |
| Mercedes-Benz | [EQS](/mercedes-benz-cars/eqs) | **73%** | 100% | 100% | 33% | 6% | 100% | 100% | 1/0 | 3 | 1 | 1/8 exterior photos; no interior photos; 3 colours without photo; 3 colours without OEM code |
| Mercedes-Benz | [G-Class](/mercedes-benz-cars/g-class) | **73%** | 100% | 100% | 33% | 6% | 100% | 100% | 1/0 | 8 | 3 | 1/8 exterior photos; no interior photos; 8 colours without photo; 8 colours without OEM code |
| Mercedes-Benz | [G-Class Electric](/mercedes-benz-cars/g-class-electric) | **73%** | 100% | 100% | 33% | 6% | 100% | 100% | 1/0 | 5 | 1 | 1/8 exterior photos; no interior photos; 5 colours without photo; 5 colours without OEM code |
| Mercedes-Benz | [GLA](/mercedes-benz-cars/gla) | **96%** | 100% | 100% | 100% | 75% | 100% | 100% | 9/2 | 4 | 3 | 2/4 interior photos |
| Mercedes-Benz | [GLC](/mercedes-benz-cars/glc) | **100%** | 100% | 100% | 100% | 100% | 100% | 100% | 10/6 | 5 | 2 | – |
| Mercedes-Benz | [GLC Coupé](/mercedes-benz-cars/glc-coupe) | **93%** | 100% | 100% | 95% | 63% | 100% | 100% | 12/1 | 7 | 1 | 1/4 interior photos; 1 colour without OEM code |
| Mercedes-Benz | [GLC Electric](/mercedes-benz-cars/glc-electric) | **99%** | 100% | 100% | 94% | 100% | 100% | 100% | 13/4 | 6 | 1 | 1 colour without OEM code |
| Mercedes-Benz | [GLE](/mercedes-benz-cars/gle) | **94%** | 100% | 100% | 78% | 88% | 100% | 100% | 9/3 | 3 | 3 | 3/4 interior photos; 2 colours without OEM code |
| Mercedes-Benz | [GLE Coupé](/mercedes-benz-cars/gle-coupe) | **100%** | 100% | 100% | 100% | 100% | 100% | 100% | 15/5 | 9 | 1 | – |
| Mercedes-Benz | [GLS](/mercedes-benz-cars/gls) | **74%** | 100% | 100% | 33% | 13% | 100% | 100% | 2/0 | 5 | 2 | 2/8 exterior photos; no interior photos; 5 colours without photo; 5 colours without OEM code |
| Mercedes-Benz | [Maybach EQS SUV](/mercedes-benz-cars/maybach-eqs-suv) | **68%** | 100% | 100% | 0% | 6% | 100% | 100% | 1/0 | 0 | 1 | 1/8 exterior photos; no interior photos; no colours |
| Mercedes-Benz | [Maybach GLS](/mercedes-benz-cars/mercedes-benz-maybach-gls) | **68%** | 100% | 100% | 0% | 6% | 100% | 100% | 1/0 | 0 | 1 | 1/8 exterior photos; no interior photos; no colours |
| Mercedes-Benz | [Maybach S-Class](/mercedes-benz-cars/mercedes-benz-maybach-s-class) | **68%** | 100% | 100% | 0% | 6% | 100% | 100% | 1/0 | 0 | 1 | 1/8 exterior photos; no interior photos; no colours |
| Mercedes-Benz | [Maybach SL Monogram Series](/mercedes-benz-cars/maybach-sl-monogram-series) | **73%** | 100% | 100% | 33% | 6% | 100% | 100% | 1/0 | 2 | 1 | 1/8 exterior photos; no interior photos; 2 colours without photo; 2 colours without OEM code |
| Mercedes-Benz | [S-Class](/mercedes-benz-cars/s-class) | **99%** | 100% | 100% | 96% | 100% | 100% | 100% | 18/7 | 9 | 3 | 1 colour without OEM code |
| Mercedes-Benz | [V-Class](/mercedes-benz-cars/v-class) | **73%** | 100% | 100% | 33% | 6% | 100% | 100% | 1/0 | 5 | 1 | 1/8 exterior photos; no interior photos; 5 colours without photo; 5 colours without OEM code |
| Mini | [Cooper Convertible](/mini-cars/cooper-convertible) | **81%** | 100% | 100% | 33% | 100% | 100% | 50% | 9/5 | 8 | 1 | 1/1 variants unverified; 8 colours without photo; 8 colours without OEM code |
| Mini | [Cooper S](/mini-cars/cooper-s) | **82%** | 100% | 100% | 67% | 75% | 100% | 50% | 17/2 | 10 | 2 | 2/4 interior photos; 2/2 variants unverified; 10 colours without OEM code |
| Mini | [Cooper SE (new gen)](/mini-cars/cooper-se-new-gen) | **86%** | 100% | 100% | 67% | 100% | 100% | 50% | 9/4 | 1 | 1 | 1/1 variants unverified; 1 colour without OEM code |
| Mini | [Countryman C](/mini-cars/countryman-c) | **84%** | 100% | 100% | 67% | 88% | 100% | 50% | 18/3 | 5 | 1 | 3/4 interior photos; 1/1 variants unverified; 5 colours without OEM code |
| Mini | [Countryman Electric](/mini-cars/countryman-electric) | **86%** | 100% | 100% | 67% | 100% | 100% | 50% | 13/5 | 1 | 2 | 2/2 variants unverified; 1 colour without OEM code |
| Mini | [John Cooper Works Countryman ALL4](/mini-cars/john-cooper-works-countryman-all4) | **63%** | 100% | 100% | 0% | 25% | 100% | 50% | 2/1 | 0 | 1 | 2/8 exterior photos; 1/4 interior photos; 1/1 variants unverified; no colours |
| Nissan | [Gravite](/nissan-cars/gravite) | **80%** | 100% | 100% | 67% | 63% | 100% | 50% | 17/1 | 5 | 2 | 1/4 interior photos; 2/2 variants unverified; 5 colours without OEM code |
| Nissan | [Magnite](/nissan-cars/magnite) | **82%** | 100% | 100% | 67% | 75% | 100% | 50% | 32/2 | 12 | 2 | 2/4 interior photos; 2/2 variants unverified; 12 colours without OEM code |
| Nissan | [Tekton](/nissan-cars/tekton) | **86%** | 100% | 100% | 67% | 100% | 100% | 50% | 34/4 | 10 | 2 | 2/2 variants unverified; 10 colours without OEM code |
| Nissan | [X-Trail](/nissan-cars/x-trail) | **86%** | 100% | 100% | 67% | 100% | 100% | 50% | 16/4 | 3 | 1 | 1/1 variants unverified; 3 colours without OEM code |
| Porsche | [911](/porsche-cars/911) | **86%** | 100% | 100% | 67% | 100% | 100% | 50% | 19/4 | 12 | 4 | 4/4 variants unverified; 12 colours without OEM code |
| Porsche | [Cayenne](/porsche-cars/cayenne) | **78%** | 100% | 100% | 67% | 50% | 100% | 50% | 23/0 | 11 | 3 | no interior photos; 3/3 variants unverified; 11 colours without OEM code |
| Porsche | [Cayenne Coupe](/porsche-cars/cayenne-coupe) | **86%** | 100% | 100% | 67% | 100% | 100% | 50% | 18/5 | 11 | 3 | 3/3 variants unverified; 11 colours without OEM code |
| Porsche | [Cayenne Electric](/porsche-cars/cayenne-electric) | **86%** | 100% | 100% | 67% | 100% | 100% | 50% | 19/6 | 10 | 2 | 2/2 variants unverified; 10 colours without OEM code |
| Porsche | [Macan](/porsche-cars/macan) | **82%** | 100% | 100% | 67% | 75% | 100% | 50% | 17/2 | 12 | 1 | 2/4 interior photos; 1/1 variants unverified; 12 colours without OEM code |
| Porsche | [Macan Electric](/porsche-cars/macan-electric) | **86%** | 100% | 100% | 67% | 100% | 100% | 50% | 25/4 | 13 | 3 | 3/3 variants unverified; 13 colours without OEM code |
| Porsche | [Panamera](/porsche-cars/panamera) | **82%** | 100% | 100% | 67% | 75% | 100% | 50% | 19/2 | 13 | 1 | 2/4 interior photos; 1/1 variants unverified; 13 colours without OEM code |
| Porsche | [Taycan](/porsche-cars/taycan) | **82%** | 100% | 100% | 67% | 75% | 100% | 50% | 21/2 | 13 | 3 | 2/4 interior photos; 3/3 variants unverified; 13 colours without OEM code |
| Renault | [Duster](/renault-cars/duster) | **88%** | 100% | 100% | 67% | 88% | 100% | 75% | 21/3 | 10 | 2 | 3/4 interior photos; 1/2 variants unverified; 10 colours without OEM code |
| Renault | [Kiger](/renault-cars/kiger) | **86%** | 100% | 100% | 67% | 100% | 100% | 50% | 17/8 | 10 | 2 | 2/2 variants unverified; 10 colours without OEM code |
| Renault | [Kwid](/renault-cars/kwid) | **86%** | 100% | 100% | 67% | 100% | 100% | 50% | 16/4 | 8 | 4 | 4/4 variants unverified; 8 colours without OEM code |
| Renault | [Triber](/renault-cars/triber) | **86%** | 100% | 100% | 67% | 100% | 100% | 50% | 17/8 | 9 | 8 | 8/8 variants unverified; 9 colours without OEM code |
| Rolls-Royce | [Cullinan](/rolls-royce-cars/cullinan) | **86%** | 100% | 100% | 67% | 100% | 100% | 50% | 24/5 | 14 | 2 | 2/2 variants unverified; 14 colours without OEM code |
| Rolls-Royce | [Ghost](/rolls-royce-cars/ghost) | **84%** | 100% | 100% | 67% | 88% | 100% | 50% | 24/3 | 13 | 3 | 3/4 interior photos; 3/3 variants unverified; 13 colours without OEM code |
| Rolls-Royce | [Phantom](/rolls-royce-cars/phantom) | **86%** | 100% | 100% | 67% | 100% | 100% | 50% | 24/8 | 14 | 2 | 2/2 variants unverified; 14 colours without OEM code |
| Rolls-Royce | [Spectre](/rolls-royce-cars/spectre) | **84%** | 100% | 100% | 67% | 88% | 100% | 50% | 25/3 | 12 | 2 | 3/4 interior photos; 2/2 variants unverified; 12 colours without OEM code |
| Skoda | [Kodiaq](/skoda-cars/kodiaq) | **86%** | 100% | 100% | 67% | 100% | 100% | 50% | 18/5 | 5 | 3 | 3/3 variants unverified; 5 colours without OEM code |
| Skoda | [Kushaq](/skoda-cars/kushaq) | **86%** | 100% | 100% | 67% | 100% | 100% | 50% | 17/6 | 9 | 5 | 5/5 variants unverified; 9 colours without OEM code |
| Skoda | [Kylaq](/skoda-cars/kylaq) | **86%** | 100% | 100% | 67% | 100% | 100% | 50% | 18/10 | 7 | 7 | 7/7 variants unverified; 7 colours without OEM code |
| Skoda | [Octavia RS](/skoda-cars/octavia-rs) | **86%** | 100% | 100% | 67% | 100% | 100% | 50% | 16/7 | 3 | 1 | 1/1 variants unverified; 3 colours without OEM code |
| Skoda | [Slavia](/skoda-cars/slavia) | **72%** | 100% | 100% | 33% | 50% | 100% | 50% | 15/0 | 9 | 2 | no interior photos; 2/2 variants unverified; 9 colours without photo; 9 colours without OEM code |
| Tata | [Altroz](/tata-cars/altroz) | **86%** | 100% | 100% | 67% | 100% | 100% | 50% | 8/4 | 5 | 2 | 2/2 variants unverified; 5 colours without OEM code |
| Tata | [Curvv](/tata-cars/curvv) | **72%** | 100% | 100% | 33% | 0% | 100% | 100% | 0/0 | 7 | 2 | NO PHOTOS; 7 colours without photo; 7 colours without OEM code |
| Tata | [Curvv EV](/tata-cars/curvv-ev) | **86%** | 100% | 100% | 67% | 100% | 100% | 50% | 10/6 | 6 | 2 | 2/2 variants unverified; 6 colours without OEM code |
| Tata | [Harrier](/tata-cars/harrier) | **94%** | 100% | 100% | 67% | 100% | 100% | 100% | 26/4 | 15 | 2 | 15 colours without OEM code |
| Tata | [Harrier EV](/tata-cars/harrier-ev) | **86%** | 100% | 100% | 67% | 100% | 100% | 50% | 20/5 | 6 | 2 | 2/2 variants unverified; 6 colours without OEM code |
| Tata | [Nexon](/tata-cars/nexon) | **85%** | 100% | 100% | 33% | 75% | 100% | 100% | 26/2 | 9 | 9 | 2/4 interior photos; 9 colours without photo; 9 colours without OEM code |
| Tata | [Nexon EV](/tata-cars/nexon-ev) | **93%** | 100% | 100% | 59% | 100% | 100% | 100% | 13/5 | 9 | 5 | 2 colours without photo; 9 colours without OEM code |
| Tata | [Punch](/tata-cars/punch) | **89%** | 100% | 100% | 33% | 100% | 100% | 100% | 19/9 | 6 | 6 | 6 colours without photo; 6 colours without OEM code |
| Tata | [Punch EV](/tata-cars/punch-ev) | **86%** | 100% | 100% | 67% | 100% | 100% | 50% | 18/4 | 8 | 2 | 2/2 variants unverified; 8 colours without OEM code |
| Tata | [Safari](/tata-cars/safari) | **94%** | 100% | 100% | 67% | 100% | 100% | 100% | 21/5 | 9 | 2 | 9 colours without OEM code |
| Tata | [Sierra](/tata-cars/sierra) | **94%** | 100% | 100% | 67% | 100% | 100% | 100% | 12/4 | 7 | 2 | 7 colours without OEM code |
| Tata | [Sierra EV](/tata-cars/sierra-ev) | **86%** | 100% | 100% | 67% | 50% | 100% | 100% | 12/0 | 7 | 2 | no interior photos; 7 colours without OEM code |
| Tata | [Tiago](/tata-cars/tiago) | **81%** | 100% | 100% | 33% | 100% | 100% | 50% | 15/4 | 6 | 2 | 2/2 variants unverified; 6 colours without photo; 6 colours without OEM code |
| Tata | [Tiago EV](/tata-cars/tiago-ev) | **86%** | 100% | 100% | 67% | 100% | 100% | 50% | 19/5 | 11 | 2 | 2/2 variants unverified; 11 colours without OEM code |
| Tata | [Tigor EV](/tata-cars/tigor-ev) | **86%** | 100% | 100% | 67% | 100% | 100% | 50% | 8/5 | 3 | 4 | 4/4 variants unverified; 3 colours without OEM code |
| Tata | [Xpres](/tata-cars/xpres) | **81%** | 100% | 100% | 67% | 69% | 100% | 50% | 3/6 | 1 | 1 | 3/8 exterior photos; 1/1 variants unverified; 1 colour without OEM code |
| Tata | [Xpres-T EV](/tata-cars/xpres-t-ev) | **83%** | 100% | 100% | 67% | 81% | 100% | 50% | 5/4 | 1 | 1 | 5/8 exterior photos; 1/1 variants unverified; 1 colour without OEM code |
| Tesla | [Model Y](/tesla-cars/model-y) | **96%** | 100% | 100% | 100% | 75% | 100% | 100% | 14/2 | 6 | 2 | 2/4 interior photos |
| Toyota | [Camry](/toyota-cars/camry) | **86%** | 100% | 100% | 67% | 100% | 100% | 50% | 17/7 | 6 | 1 | 1/1 variants unverified; 6 colours without OEM code |
| Toyota | [Fortuner](/toyota-cars/fortuner) | **81%** | 100% | 100% | 33% | 100% | 100% | 50% | 8/7 | 7 | 2 | 2/2 variants unverified; 7 colours without photo; 7 colours without OEM code |
| Toyota | [Fortuner Legender](/toyota-cars/fortuner-legender) | **82%** | 100% | 100% | 67% | 75% | 100% | 50% | 6/3 | 1 | 2 | 6/8 exterior photos; 3/4 interior photos; 2/2 variants unverified; 1 colour without OEM code |
| Toyota | [Glanza](/toyota-cars/glanza) | **84%** | 100% | 100% | 67% | 88% | 100% | 50% | 15/3 | 7 | 2 | 3/4 interior photos; 2/2 variants unverified; 7 colours without OEM code |
| Toyota | [Hilux](/toyota-cars/hilux) | **86%** | 100% | 100% | 67% | 100% | 100% | 50% | 11/4 | 6 | 2 | 2/2 variants unverified; 6 colours without OEM code |
| Toyota | [Innova Crysta](/toyota-cars/innova-crysta) | **86%** | 100% | 100% | 67% | 100% | 100% | 50% | 10/4 | 5 | 2 | 2/2 variants unverified; 5 colours without OEM code |
| Toyota | [Innova Hycross](/toyota-cars/innova-hycross) | **86%** | 100% | 100% | 67% | 100% | 100% | 50% | 10/5 | 5 | 2 | 2/2 variants unverified; 5 colours without OEM code |
| Toyota | [Land Cruiser 300](/toyota-cars/land-cruiser-300) | **86%** | 100% | 100% | 67% | 100% | 100% | 50% | 12/12 | 2 | 2 | 2/2 variants unverified; 2 colours without OEM code |
| Toyota | [Rumion](/toyota-cars/rumion) | **86%** | 100% | 100% | 67% | 100% | 100% | 50% | 14/5 | 5 | 2 | 2/2 variants unverified; 5 colours without OEM code |
| Toyota | [Urban Cruiser Ebella](/toyota-cars/urban-cruiser-ebella) | **86%** | 100% | 100% | 67% | 100% | 100% | 50% | 17/9 | 9 | 2 | 2/2 variants unverified; 9 colours without OEM code |
| Toyota | [Urban Cruiser Hyryder](/toyota-cars/urban-cruiser-hyryder) | **78%** | 100% | 100% | 33% | 88% | 100% | 50% | 16/3 | 7 | 2 | 3/4 interior photos; 2/2 variants unverified; 7 colours without photo; 7 colours without OEM code |
| Toyota | [Urban Cruiser Taisor](/toyota-cars/urban-cruiser-taisor) | **86%** | 100% | 100% | 67% | 100% | 100% | 50% | 14/4 | 8 | 2 | 2/2 variants unverified; 8 colours without OEM code |
| Toyota | [Vellfire](/toyota-cars/vellfire) | **86%** | 100% | 100% | 67% | 100% | 100% | 50% | 9/4 | 3 | 2 | 2/2 variants unverified; 3 colours without OEM code |
| VinFast | [Limo Green](/vinfast-cars/limo-green) | **82%** | 100% | 100% | 67% | 75% | 100% | 50% | 12/2 | 4 | 1 | 2/4 interior photos; 1/1 variants unverified; 4 colours without OEM code |
| VinFast | [VF MPV 7](/vinfast-cars/vf-mpv-7) | **86%** | 100% | 100% | 67% | 100% | 100% | 50% | 17/4 | 6 | 1 | 1/1 variants unverified; 6 colours without OEM code |
| VinFast | [VF6](/vinfast-cars/vf6) | **86%** | 100% | 100% | 67% | 100% | 100% | 50% | 19/7 | 7 | 3 | 3/3 variants unverified; 7 colours without OEM code |
| VinFast | [VF7](/vinfast-cars/vf7) | **82%** | 100% | 100% | 67% | 75% | 100% | 50% | 15/2 | 7 | 5 | 2/4 interior photos; 5/5 variants unverified; 7 colours without OEM code |
| Volkswagen | [Golf GTI](/volkswagen-cars/golf-gti) | **86%** | 100% | 100% | 67% | 100% | 100% | 50% | 18/7 | 4 | 1 | 1/1 variants unverified; 4 colours without OEM code |
| Volkswagen | [Taigun](/volkswagen-cars/taigun) | **86%** | 100% | 100% | 67% | 100% | 100% | 50% | 19/9 | 9 | 11 | 11/11 variants unverified; 9 colours without OEM code |
| Volkswagen | [Tayron](/volkswagen-cars/tayron) | **86%** | 100% | 100% | 67% | 100% | 100% | 50% | 19/11 | 7 | 2 | 2/2 variants unverified; 7 colours without OEM code |
| Volkswagen | [Tiguan R-Line](/volkswagen-cars/tiguan-r-line) | **80%** | 100% | 100% | 67% | 63% | 100% | 50% | 11/1 | 7 | 1 | 1/4 interior photos; 1/1 variants unverified; 7 colours without OEM code |
| Volkswagen | [Virtus](/volkswagen-cars/virtus) | **86%** | 100% | 100% | 67% | 100% | 100% | 50% | 17/5 | 7 | 2 | 2/2 variants unverified; 7 colours without OEM code |
| Volvo | [EC40](/volvo-cars/ec40) | **100%** | 100% | 100% | 100% | 100% | 100% | 100% | 17/5 | 8 | 1 | – |
| Volvo | [EX30](/volvo-cars/ex30) | **100%** | 100% | 100% | 100% | 100% | 100% | 100% | 14/9 | 5 | 1 | – |
| Volvo | [EX40](/volvo-cars/ex40) | **100%** | 100% | 100% | 100% | 100% | 100% | 100% | 16/5 | 5 | 1 | – |
| Volvo | [EX90](/volvo-cars/ex90) | **100%** | 100% | 100% | 100% | 100% | 100% | 100% | 15/5 | 5 | 1 | – |
| Volvo | [XC60](/volvo-cars/xc60) | **94%** | 100% | 100% | 100% | 63% | 100% | 100% | 22/1 | 7 | 1 | 1/4 interior photos |
| Volvo | [XC90](/volvo-cars/xc90) | **98%** | 100% | 100% | 100% | 88% | 100% | 100% | 17/3 | 6 | 1 | 3/4 interior photos |

## Upcoming cars

| Brand | Car | Score | Variants | Specs | Colours | Photos | Price | Source | Photos (ext/int) | Colours | Variants | Missing |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Genesis | [GV80](/genesis-cars/gv80) | **67%** | – | – | – | 100% | 100% | 0% | 3/4 | 0 | 0 | not verified |
| JSW Motor | [Jaecoo J5](/jsw-motor-cars/jaecoo-j5) | **33%** | – | – | – | 100% | 0% | 0% | 5/1 | 0 | 0 | no expected price; not verified |
| JSW Motor | [iCar V23](/jsw-motor-cars/icar-v23) | **67%** | – | – | – | 100% | 100% | 0% | 1/0 | 0 | 2 | not verified |
| Leapmotor | [C10](/leapmotor-cars/c10) | **67%** | – | – | – | 100% | 100% | 0% | 1/0 | 5 | 2 | not verified |
| Leapmotor | [T03](/leapmotor-cars/t03) | **67%** | – | – | – | 100% | 100% | 0% | 1/0 | 4 | 2 | not verified |
| Skoda | [Superb](/skoda-cars/superb) | **67%** | – | – | – | 100% | 100% | 0% | 9/3 | 3 | 1 | not verified |
