# Hyundai: dry-run report (no database changes made)

Researched 2026-12-18 for the 13 live Hyundai cars. Nothing has been written to any database. Development database only once approved.

## How the sources worked out

| Source | What it gave | What it did not give |
|---|---|---|
| **Official price pages** `hyundai.com/in/en/find-a-car/<model>/price` | Creta: the **full 38-row price table**. Ioniq 5: one price. Every other car: a "starts at" price only. The other tables load by script and came back empty. | Variant prices for 11 of the 13 cars |
| **Official brochures** `hyundai.com/content/dam/hyundai/in/en/data/brochure/<model>.pdf` (text extracted locally) | Engine size, power, torque, gearbox, dimensions, official colour names, trim names | Prices, mileage, seating (mostly), ground clearance, paint codes. Ioniq 5 brochure was too large to download. |
| **Official specification pages** | Creta Electric and Ioniq 5 full EV tables. i20 wheelbase and ground clearance. Exter ground clearance and boot space. | Most other spec tables (script-rendered) |
| **CarDekho** (secondary) | Variant lists, mileage, seating, boot space | Ex-showroom prices per variant (its tables are on-road) |

**Paint codes:** no source published any. All `oemCode` values stay empty.
**Mileage:** no official source gave mileage for any petrol or diesel car. The only figures are CarDekho's, shown in section 3 for you to accept or reject.
**Schema:** `Variant` has `lastVerifiedAt` but no source field, so variant source URLs live in this report and in each model's `dataSource`.

Confidence key: **H** official value read directly. **M** official, but matching depends on a judgement (explained). **S** secondary source only.

## 1. Variant names and prices

### Creta: price corrections and 28 new variants (H)

Source: https://www.hyundai.com/in/en/find-a-car/creta/price (table read 2026-12-18). The table prices are about ₹5,000 above what is stored, which fits a recent price rise.

Existing variants, matched to the official row by trim, engine and gearbox:

| Existing name | Stored ₹ | Official row | Official ₹ | Change |
|---|---|---|---|---|
| E 1.5L MPi Petrol MT | 10,90,700 | 1.5 MPi Petrol MT E | 10,95,700 | price +5,000 |
| EX 1.5L MPi Petrol MT | 12,06,700 | 1.5 MPi Petrol MT EX | 12,11,700 | price +5,000 |
| E 1.5L CRDi Diesel MT | 12,61,000 | 1.5 CRDi Diesel MT DSL E | 12,69,000 | price +8,000 |
| S(O) 1.5L MPi Petrol MT | 14,20,700 | 1.5 MPi Petrol MT S(O) | 14,25,700 | price +5,000 |
| SX 1.5L MPi Petrol MT | 15,04,400 | 1.5 MPi Petrol MT SX | 15,09,400 | price +5,000 |
| S(O) 1.5L MPi Petrol IVT | 15,65,700 | 1.5 MPi Petrol IVT S(O) | 15,70,700 | price +5,000 |
| S(O) 1.5L CRDi Diesel MT | 15,91,700 | 1.5 CRDi Diesel MT DSL S(O) | 15,99,700 | price +8,000 |
| S(O) 1.5L CRDi Diesel AT | 17,36,700 | 1.5 CRDi Diesel AT DSL S(O) | 17,44,700 | price +8,000 |
| SX(O) 1.5L MPi Petrol IVT | 17,78,700 | **not in the current table** | – | no change; flag as possibly discontinued |
| King 1.5L Turbo GDi DCT | 19,91,300 | 1.5 Turbo Petrol DCT King | 19,91,300 | none (matches) |
| King Lounge 1.5L CRDi Diesel AT | 20,30,700 | 1.5 CRDi Diesel AT DSL King Lounge | 20,33,200 | price +2,500 |

Existing names are kept: they are already real names. Price changes are logged in `PriceHistory`.

New variants (official names and prices from the same table):

| Petrol | ₹ | Diesel | ₹ |
|---|---|---|---|
| 1.5 MPi Petrol MT EX(O) | 13,19,200 | 1.5 CRDi Diesel MT DSL EX | 13,81,000 |
| 1.5 MPi Petrol MT S(O) Knight Edition | 14,44,200 | 1.5 CRDi Diesel MT DSL EX(O) | 14,88,200 |
| 1.5 MPi Petrol IVT EX(O) | 14,54,700 | 1.5 CRDi Diesel MT DSL S(O) Knight Edition | 16,18,200 |
| 1.5 MPi Petrol MT SX DT | 15,24,400 | 1.5 CRDi Diesel AT DSL EX(O) | 16,23,200 |
| 1.5 MPi Petrol MT SX Premium | 16,39,200 | 1.5 CRDi Diesel MT DSL SX Premium | 18,07,700 |
| 1.5 MPi Petrol MT SX Premium DT | 16,54,200 | 1.5 CRDi Diesel MT DSL SX Premium DT | 18,22,700 |
| 1.5 MPi Petrol MT King | 17,27,800 | 1.5 CRDi Diesel MT DSL King | 18,95,300 |
| 1.5 MPi Petrol MT King DT | 17,42,800 | 1.5 CRDi Diesel MT DSL King DT | 19,10,300 |
| 1.5 MPi Petrol IVT SX Premium | 17,83,700 | 1.5 CRDi Diesel AT DSL King | 19,83,300 |
| 1.5 MPi Petrol IVT SX Premium DT | 17,98,700 | 1.5 CRDi Diesel AT DSL King DT | 19,98,300 |
| 1.5 MPi Petrol IVT King | 18,68,800 | 1.5 CRDi Diesel AT DSL King Knight Edition | 20,16,800 |
| 1.5 MPi Petrol IVT King Knight Edition | 18,83,300 | 1.5 CRDi Diesel AT DSL King Lounge DT | 20,48,200 |
| 1.5 MPi Petrol IVT King DT | 18,83,800 | | |
| 1.5 MPi Petrol IVT King Lounge | 19,21,700 | | |
| 1.5 MPi Petrol IVT King Lounge DT | 19,36,700 | | |
| 1.5 Turbo Petrol DCT King DT | 20,06,300 | | |

New variants get engine size, power and torque from the brochure. Their mileage, kerb weight and ground clearance are copied from the existing Creta variant with the same engine and gearbox, and that copy is flagged in the change log. "DT" is not explained by Hyundai; it is kept as written.

### Ioniq 5 (H for price, name unresolved)

| Existing | Stored ₹ | Official | Change |
|---|---|---|---|
| Standard | 55,70,000 | "IONIQ 5", ₹55,70,600 (https://www.hyundai.com/in/en/find-a-car/ioniq-5/price) | price +600. **Name stays "Standard"**: Hyundai gives no variant name. |

### The other 11 cars: only "Base" can be checked, and only against a starting price

For these cars the official page gives one "starts at" price and no table. The brochure gives the trim names in order, so the cheapest trim is known. "Base" is renamed only where its stored price is within ₹1,000 of the official starting price **and** the stored gearbox is manual. All renames are **M** confidence.

| Car | Stored "Base" ₹ | Official starting ₹ (price page) | Lowest trim (brochure) | Proposal |
|---|---|---|---|---|
| i20 | 6,00,000 | **5,99,000, named "Era"** by the page | Era | rename → **Era**, price → 5,99,000 (**H**) |
| Grand i10 Nios | 5,60,000 | 5,59,700 | Era | rename → **Era**, price → 5,59,700 |
| Exter | 5,81,000 | 5,80,600 | EX (price page) / HX 2 (FAQ) | **no change**: the official page uses two naming schemes |
| Venue N Line | 10,66,000 | 10,66,100 | N6 (MT) | rename → **N6**, price → 10,66,100 |
| Verna | 10,99,000 | 10,99,200 | HX 2 | rename → **HX 2**, price → 10,99,200 |
| Alcazar | 14,51,000 | 14,50,700 | Executive 7S (petrol MT) | rename → **Executive 7S**, price → 14,50,700 |
| Creta Electric | 18,03,000 | 18,02,800 | Executive (42 kWh) | rename → **Executive**, price → 18,02,800 |
| Venue | 7,90,000 | **7,99,900** | HX 2 | **no change**: price is ₹9,900 off |
| Aura | 6,49,000 | **5,99,990** | E | **no change**: price is ₹49,010 off |
| i20 N Line | 9,32,000 | **9,27,200** | N6 | **no change**: price is ₹4,800 off |
| Creta N Line | N8 ₹16,82,000 / N10 DCT DT ₹20,45,000 | **19,03,300** | brochure shows N10 only | **no change**, flag: the stored N8 price is below the official starting price |

**"Top" variants (10 cars) and Ioniq 5's "Standard": no change.** No official top-variant price exists. CarDekho has top-variant prices for Aura, i20 and i20 N Line, but per your rule, third-party figures aren't used to name variants.

**No new variants for these 11 cars.** The brochures list them (e.g. Venue: HX 2 to HX 10 across three engines; Verna: 22 rows on CarDekho), but there are no official prices, and `exShowroomPrice` is required.

## 2. Specifications to fill (empty fields only)

All values below are from the official brochure for that car (**H**) unless marked. Power is stored in bhp like the rest of the catalogue: PS × 0.9863, rounded to one decimal; the PS figure goes in the change log.

| Car | Engine (cc / PS / Nm) | Dimensions L × W × H, wheelbase (mm) | Other |
|---|---|---|---|
| Alcazar | 1.5 Turbo GDi petrol 1482 / 160 / 253; 1.5 CRDi diesel 1493 / 116 / 250 | 4560 × 1800 × 1710 (roof rails), 2760 | seating 6 or 7 (official; Lounge is 5); stored variants are petrol |
| Aura | 1.2 petrol 1197 / 83 / 113.8; CNG 1197 / 69 / 95.2 | 3995 × 1680 × 1520, 2450 | |
| Creta Electric | EV: 99 kW (135 PS) 42 kWh; 126 kW (171 PS) 51.4 kWh | 4340 × 1790 × 1655 (roof rails), 2610 | range 420 / 510 km, DC 39 min, AC 6 h / 7 h 15 min (spec page); torque not official |
| Creta N Line | 1.5 Turbo GDi petrol 1482 / 160 / 253 | 4330 × 1790 × 1635 (roof rails), 2610 | |
| Exter | 1.2 petrol 1197 / 83 / 113.8 | 3830 × 1723 × 1643 (roof rails), 2450 | ground clearance 185 mm, boot 391 L (spec page) |
| Grand i10 Nios | 1.2 petrol 1197 / 83 / 113.8 | 3815 × 1680 × 1520, 2450 | |
| i20 | 1.2 petrol 1197 / 83 MT, 88 IVT / torque not readable (**S** 114.7) | 3995 × 1775 × 1505, 2580 | ground clearance 170 mm (spec page) |
| i20 N Line | 1.0 Turbo GDi 998 / 120 / 172 | 3995 × 1775 × 1505, 2580 | |
| Ioniq 5 | EV: 168 kW (228.5 PS), 84 kWh | 4655 × 1890 × 1625, 3000 (spec page) | range 690 km (ARAI, price page); DC 18 min, AC 7 h 35 min; torque not official |
| Venue | 1.2 petrol 1197 / 83 / 114.7 (stored variants are petrol MT and AT; see note) | 3995 × 1800 × 1665 (R16 + roof rails), 2520 | |
| Venue N Line | 1.0 Turbo GDi 998 / 120 / 172 | 3995 × 1800 × 1665 (roof rails), 2520 | |
| Verna | 1.5 MPi petrol 1497 / 115 / 143.8 | 4565 × 1765 × 1475, 2670 | Top (automatic) gets the same engine unless you want it left empty |
| Creta | already complete | – | |

Note on Venue: the stored "Top" (₹15.83L, petrol automatic) can only be the 1.0 Turbo DCT, since the 1.2 has no automatic. That is an inference, so Venue Top gets **no** engine values unless you approve it.

## 3. Values only CarDekho has (not applied unless you approve)

| Car | Seating | Mileage (CarDekho label) | Boot |
|---|---|---|---|
| Aura | 5 | CNG 22 km/kg (ARAI) | 402 L |
| Grand i10 Nios | 5 | 16 kmpl (ARAI) | 260 L |
| Exter | 5 | – | (official 391 L) |
| i20 | 5 | IVT 20 kmpl (ARAI) | 311 L |
| i20 N Line | 5 | DCT 20 kmpl (ARAI) | 311 L |
| Venue / Venue N Line | 5 | MT 18.5 / Turbo DCT 20 (no label) | 375 L ("Hyundai claims") |
| Verna | 5 | 17.69 (no label) | 528 L |
| Creta N Line | 5 | 18.2 (ARAI) | 433 L |
| Creta Electric | 5 | – | 433 L |
| Alcazar | – (official 6/7) | diesel 18.1 (ARAI) | 180 L |
| Ioniq 5 | 5 | – | – |

## 4. Colours (official brochure names; paint codes empty)

| Car | Colours |
|---|---|
| Alcazar | Starry night, Titanium black matte, Titanium black, Robust emerald, Atlas white, Atlas white with black roof, Golden bronze |
| Aura | Typhoon silver, Starry night, Atlas white, Titan grey |
| Creta (has 4) | add: Robust emerald pearl, Ecotronic grey, Ecotronic grey matte, Starry night, Titanium black matte, Golden bronze, Atlas white with black roof, plus any of Titanium black / Atlas white not already stored |
| Creta Electric | Atlas white, Fiery red, Starry night, Titanium black, Ecotronic grey, Titanium black matte, Atlas white with black roof, Golden bronze |
| Creta N Line | Ecotronic grey matte, Titanium black, Atlas white, Titanium black matte, Atlas white with black roof |
| Exter | Golden bronze, Titanium black matte, Starry night, Ecotronic grey, Ecotronic grey matte, Titanium black, Atlas white, Ranger khaki, Ranger khaki with black roof |
| Grand i10 Nios | Titan grey matte, Titanium black, Fiery red, Typhoon silver, Aqua teal, Atlas white, Titan grey |
| i20 | Fiery red, Atlas white, Titan grey, Titanium black, Titan grey matte, Starry night, Atlas white with black roof |
| i20 N Line | Thunder blue with black roof, Atlas white with black roof, Titanium black, Atlas white, Starry night, Titan grey |
| Venue | Mystic sapphire, Mystic sapphire matte, Hazel blue, Hazel blue matte, Dragon red, Atlas white, Titan grey, Titanium black, Hazel blue with black roof, Atlas white with black roof |
| Venue N Line | Atlas white, Dragon red, Hazel blue, Titan grey, Titanium black, Atlas white with black roof, Dragon red with black roof, Hazel blue with black roof |
| Verna | Titanium black, Atlas white, Titan grey, Atlas white with black roof, Starry night, Titan grey matte, Classy blue |
| Ioniq 5 | none found (brochure not downloadable) |

`Colour.hex` is a required field. Hyundai publishes no hex values, so a hex has to be chosen for each swatch. **This needs your decision**: either approve approximate display hex values, flagged as approximate in the change log, or skip colours until official swatches are available.

## 5. Not available from any source

- Per-variant official prices for 11 cars, and so all "Top" names and all missing variants for those cars.
- Official mileage for every petrol, diesel and CNG car.
- OEM paint codes for every car.
- EV motor torque (Creta Electric, Ioniq 5).
- Ground clearance except Exter, i20 and Creta (stored).
- Ioniq 5 variant name and colours.
- Photos: separate track; nothing copied.

## 6. Expected scores (report formula)

| Car | Now | After (official values only) | After (+ section 3 values) |
|---|---|---|---|
| Creta | 65% | ~85% (OEM codes and photos still missing) | ~85% |
| i20, Grand i10 Nios, Verna, Venue N Line, Alcazar, Creta Electric | 17–24% | ~50–55% | ~60% |
| Venue, Aura, i20 N Line, Exter, Creta N Line | 17–33% | ~40–45% | ~50% |
| Ioniq 5 | 17% | ~40% | ~45% |
| **Hyundai overall** | **24%** | **~50%** | **~57%** |

Score gains mostly come from specs, colour names and source dates. Variant names stay below 50% for most cars because "Top" can't be verified, and paint codes and photos stay at 0%.

## 7. Rules that will apply when approved

- Development database only, with the dev-endpoint check before any write.
- Each car is skipped if it was edited after this research (2026-12-18).
- Fill empty fields only; no deletions; renames only as listed above.
- `Variant.lastVerifiedAt` is set only on variants whose name **and** price were checked against an official source.
- `Model.dataSource`: the existing text is kept and the source note is added after it.
- Price changes logged in `PriceHistory`; everything else in `docs/car-data-changelog.md`.
- `npm run report:cars` before and after, with a per-car comparison.
