# Car data change log (dev database)

All entries apply to the dev Neon database (`ep-lucky-thunder`) only. Production was not changed.

## 2026-12-18 — BMW research pass

Script: `scripts/_bmw-fix.ts`. Source: CarDekho model and `/specs` pages, read 2026-12-18 (URL stored in each model's `dataSource`).

- 25 BMW models: seating and dimensions filled where empty; generic variant names (Standard/Base/Top) replaced except X5 and Z4 Top.
- New variants: 2 Series Gran Coupe "218 M Sport Pro" (₹48,90,000), M2 "M2 CS" (₹1,66,00,000).
- Fuel corrections: i5 Long Wheelbase Petrol → Electric (GST 40% → 5%); X1 Diesel → Petrol; X3 and X7 top variants Petrol → Diesel.
- Price corrections logged in `PriceHistory` (changedBy `research:cardekho 2026-12-18`).
- Spec fields removed: X1 `bootSpaceL` (476), i4 eDrive35 `torqueNm` (430).
- Pending source-validation review: variant renames, fuel-type changes, removed fields, GST change.

## 2026-12-18 — Restored five overwritten values

Script: `scripts/_bmw-revert5.ts`. Reason: the research pass overwrote existing values with slightly different source figures, which breaks the fill-empty-fields-only rule.

| Model | Variant | Field | Overwritten value | Restored to |
|---|---|---|---|---|
| 2 Series Gran Coupe | 218 M Sport | powerBhp | 154 | 153.9 |
| 3 Series | M340i xDrive | powerBhp | 368.78 | 368.9 |
| M8 Coupe Competition | 50 Jahre M Edition | powerBhp | 616.87 | 616.4 |
| iX1 LWB | iX1 LWB | powerBhp | 204 | 201.2 |
| iX1 LWB | iX1 LWB | batteryKwh | 66.4 | 66.45 |

Verified by re-running `scripts/_audit52.ts`: all five match the pre-research snapshot, and no other BMW field changed.

## 2026-12-18 — Audi and Aston Martin pass

Script: `scripts/_audi-fix.ts`. Source: CarDekho model and `/specs` pages, read 2026-12-18. Each car was skipped if it had been edited after 16:15 UTC; none had.

| Model | Variant name before | After | Price (unchanged, matches source) |
|---|---|---|---|
| Q3 Sportback | Standard | 40 TFSI Quattro | ₹54,25,000 |
| Q5 | Standard | Premium Plus | ₹65,55,000 |
| Q8 | Standard | Quattro | ₹1,13,00,000 |
| RS Q8 | Standard | Performance | ₹2,34,00,000 |
| SQ8 | Standard | V8 TFSI | ₹1,81,00,000 |

- `dataSource` on these five was briefly overwritten, then restored with the source note appended (`scripts/_audi-ds-restore.ts`).
- Aston Martin: no changes. Mileage not filled for DB12, DBX, Vantage or Audi Q3 Sportback because CarDekho labels the same figure ARAI in one place and City/Highway in another. Vanquish and SQ8 have no mileage figure on the source.

## 2026-12-18 — Brands 7–20 research & data-fix pass (Denza through Lotus)

Script: `scripts/_brands-7-20-fix.ts`. Backup taken before edits: `backups/2026-12-18_brands-7-20-backup.json` (97 models). Existing `dataSource` strings were preserved with our verification note appended; existing valid `exShowroomPrice` values were left untouched.

- **66 models updated, 198 variants updated, 1 variant added** (`JSW Motor Combat JX7`, ₹42,99,000, Hybrid, 40% GST).
- **12 Hyundai models skipped by concurrent-edit guard (`CUTOFF 18:00:00Z`)**: `alcazar`, `aura`, `creta-electric`, `creta-n-line`, `exter`, `grand-i10-nios`, `i20`, `i20-n-line`, `ioniq-5`, `venue`, `venue-n-line`, `verna` were updated at `18:13:50Z–18:13:55Z` from official Hyundai India brochure PDFs (filling `seating`, `dimensions`, `dataSource`, and `Powertrain` specs — lifting Hyundai from `24%` to `44%` / Specs `83%`). Their placeholder variant names (`Base`/`Top`/`Standard`), `mileage` (and EV `torque` / `Ioniq 5` `range`), and GST 2.0 `40% -> 18%` on the 7 sub-4m models still remain to be applied after that pass completes. `Creta` and `Kia Seltos` were already complete.
- **Fuel & GST 2.0 corrections:**
  - `JSW Motor Combat`: `Electric` → `Hybrid` (PHEV), GST `5%` → `40%`, `Introductory ex-showroom price` → `JX5` (+ `JX7` added), `seating: 5`, `rangeKm: 89`.
  - `Lamborghini Revuelto`, `Temerario`, `Urus SE`: `Electric` → `Hybrid` (PHEV), GST `5%` → `40%`, renamed to `V12 HPEV` / `V8 Hybrid` / `SE 4.0L V8 PHEV`, filled `engineCc`/dims/`fuelTankL`, and fixed `Urus SE` `fuelTankL` swap bug (`454` → `85`).
  - `Force Motors Traveller` (17 Petrol → Diesel; 1 CNG kept) and `Trax Cruiser` (7 Petrol → Diesel); GST `40%` → `18%` (HSN 8702) across all 7 10+ seater Force models (`citiline`, `monobus`, `traveller`, `trax-cruiser`, `trax-gama`, `trax-toofan`, `urbania`); `Gurkha` `seating` `3` → `4` (3-door) / `7` (5-door) and `9+D`/`11+D` seating normalized to include driver (`10`/`12`).
  - `Honda Amaze`: GST `40%` → `18%` (sub-4m, 1199 cc), filled `engineCc` and `mileageArai`. `Honda City`: `SV`/`V`/`ZX`/`ZX+` `Hybrid/Automatic` → `Petrol/Manual` (only `ZX+ e:HEV` ₹21L is Hybrid). `Honda ALPHA`: `bodyType` `MPV` → `SUV`, `seating: 5`.
  - `Kia Carens` (`Top` ₹12.98L `Petrol` → `Diesel`, 1493 cc / 114 bhp / 250 Nm), `Carnival` (`Standard` `Petrol` → `Limousine Plus` `Diesel`), `Sorento` (6 trims `Petrol` → `Diesel` 2151 cc, `Top` → `HTX (A) Hybrid AWD Black Line` `Hybrid`), `Carens Clavis EV` & `Syros EV` ER trims (`batteryKwh` `42` → `51.4`, filled `rangeKm` & `powerBhp`).
  - `Land Rover Discovery` (3 `D350` trims `Hybrid` → `Diesel`), `Range Rover` (`HSE LWB 5-seat D350` `Petrol` → `Diesel`), `Range Rover Evoque` (`Autobiography Petrol` `Hybrid` → `Petrol`; fixed Diesel power/torque `250/365` → `201/430`), `Range Rover Sport` (cleaned `P400 / D350` labels to `P400` matching Petrol fuel), `Range Rover Velar` (`Autobiography 2.0 Petrol / Diesel` → `Autobiography 2.0 Diesel`, fixed power/torque `250/365` → `201/430`).
- **Placeholder & junk variant names removed** across Ferrari (8 models; post-FTA/ex-showroom/on-road labels retained honestly with real engine specs), Force Motors (`– option 2/3/4` → `(Config B/C/D)`), Honda `ZR-V`, Isuzu (all 3), Jaguar `XJ`, Kia (`Carens`, `Carnival`, `EV6`, `EV9`, `Sonet`, `Sorento`, `Syros`), Lamborghini (all 3), Land Rover (`Defender`, `Discovery Sport`), Lexus (`ES 500e`, `LX`, `NX`, `RX`), and Lotus (`Eletre`, `Emeya`, `Emira`; fixed `Eletre R` and `Emeya R` power/torque/0–100 specs).
- **Non-destructive flags for review:**
  - `Jaguar` `XE`, `XF`, `XJ`, `F-Type`, `I-Pace` are discontinued in India (`F-Pace` ICE production ended, residual stock only). Status left as `LAUNCHED` and no photos/colours/FAQs were pruned pending user confirmation.
  - `Ferrari` `12Cilindri`, `296 GTB`, `Amalfi`, `Amalfi Spider`, and `Purosangue` retain multiple price-reference rows (post-FTA indicative / on-road Delhi / ex-showroom).
  - `Land Rover Range Rover Sport` and `Velar` had combined Petrol/Diesel rows cleaned to match their stored fuel type; sibling fuel variants were not fabricated without confirmed prices.
  - Confirmed real duplicate prices: `Jaguar F-Pace` (₹72.90L), `Jeep Meridian` (₹36.05L), `Kia Carens Clavis EV` (₹25.00L), `Land Rover Range Rover Evoque` (₹64.86L).
  - Re-ran `npm run report:cars`: overall car catalogue score rose from **57%** to **62%** (`293` cars).

## 2026-12-18 — Brands 21–38 research & data-fix pass (MG through Volvo)

Script: `scripts/_brands-21-38-fix.ts`. Backup taken before edits: `backups/2026-12-18_brands-21-38-backup.json` (188 models). Existing `dataSource` strings preserved with verification notes appended; existing valid `exShowroomPrice` values untouched.

- **114 models updated, 256 variants updated, 0 errors, 0 missing slugs.**
- **27 models skipped by concurrent-edit guard (`CUTOFF 18:18:00Z`)** — updated at `18:24:50Z–18:25:05Z` by another session (22 `Mercedes-Benz` models incl. `E-Class`, `C-Class`, `S-Class`, and 5 `Volvo` models: `EC40`, `EX30`, `EX90`, `XC60`, `XC90`). Their placeholder `Standard` names, `seating`, `Mercedes E-Class` (`Electric` → `Hybrid` PHEV `AMG E 53 Hybrid 4MATIC+`), and `C-Class`/`S-Class`/`XC60`/`XC90` MHEV fuels remain pending after that pass completes.
- **Critical fuel & GST 2.0 corrections:**
  - `Tesla Model Y` (both trims): `Petrol` → `Electric`, GST `40%` → `5%`, `rangeKm` `238` → `500` (RWD) / `681` (L AWD), filled `batteryKwh`/`powerBhp`/`torqueNm`/`seating`/`widthMm`.
  - `VinFast VF7` (all 5 trims): `Petrol` → `Electric`, GST `40%` → `5%`, filled `batteryKwh`/`rangeKm`/`powerBhp`/`torqueNm`/W/H/WB.
  - `Porsche Taycan` (all 3 trims): `Petrol` → `Electric`, GST `40%` → `5%`, filled `batteryKwh`/`powerBhp`.
  - `McLaren Artura`: `Electric` → `Hybrid` (PHEV), GST `5%` → `40%`, filled `powerBhp`/`mileageArai`/dims/seating.
  - `Toyota` (7 fuel fixes): `Camry` & `Vellfire` (`Petrol` → `Hybrid`), `Fortuner Legender`, `Hilux`, `Innova Crysta`, `Land Cruiser 300` (`Petrol` → `Diesel`), `Urban Cruiser Ebella` (`Petrol/Manual/40%` → `Electric/Automatic/5%` BEV), `Fortuner Top` (`Petrol` → `Diesel`), `Hyryder Top` (`Petrol` → `Hybrid`).
  - `Maruti Suzuki Invicto`: `Petrol` → `Hybrid` (`Zeta Plus 7S` / `Alpha Plus 7S`).
  - `Mahindra Thar`: `Base` → `AXT 1.5D RWD MT` (`Diesel`, GST `18%`), `Top` → `ZXT 2.2D 4WD AT` (`Diesel`, `Automatic`, GST `40%`).
  - `Nissan X-Trail`: `Hybrid` → `Petrol` (12V MHEV). `Nissan Tekton`: GST `18%` → `40%` (`4349 mm` >4m!).
  - `Renault Duster`: `Base` `Hybrid` → `Petrol` (`Authentic 1.0T MT`), `Top` → `E-Tech 160 Strong Hybrid`.
  - **Sub-4m GST 2.0 `40%` → `18%`:** `Mahindra Bolero`, `Bolero Neo`, `Thar` (`AXT 1.5D`); `Maruti Alto K10`, `Celerio`, `Eeco`, `S-Presso`, `Tour S`, `Wagon R`; `Tata Altroz`, `Xpres`; `Toyota Glanza`, `Urban Cruiser Taisor`.
- **Placeholder/junk names, dims, seating & specs filled** across MG (all 11), Mahindra (12), Maruti Suzuki (15), Maserati (7), McLaren (3), Mercedes-Benz `V-Class`, MINI (all 6), Nissan (4), Porsche (8), Renault (4; `Kwid`/`Triber` `– option 2` → `AMT`), Rolls-Royce (4), Škoda (5), Tata (14), Toyota (13), VinFast (4), Volkswagen (5; `Taigun` `– option 2` → `AT`, `Virtus` top fixed `999cc` → `1498cc`), and Volvo `EX40`.
- Re-ran `npm run report:cars`: overall car catalogue score rose from **62%** to **75%** (`293` cars).

## 2026-12-19 — McLaren paint codes & GTS mileage

Script: `scripts/_mclaren-codes-fix.ts`.

- Filled all **20 McLaren OEM paint codes** across `750S` (4), `Artura` (14), and `GTS` (2) from published paint-code databases (`7205`, `1257`, `3211`, `64515`, `0311`, `44573`, `5844`, `2414`, `1433`, `49628`, `895123`, `14541`, `646144`, `645163`, `545138`, `34555`). *(Note: third-party mixing DBs occasionally list alternate codes for Onyx Black/Mantis Green/Smoked White/Ember Orange — double-check against a dealer sheet if needed for exact touch-up orders.)*
- Filled `GTS` `mileageArai: 8.4` (converted from official WLTP combined `11.9 L/100 km`).
- Remaining McLaren items require licensed image files (22 gallery photos + 20 colour photos).

## 2026-12-19 — Maserati paint codes, GranCabrio colour renames & WLTP mileage

Script: `scripts/_maserati-complete-fix.ts`. Backup saved: `backups/2026-12-19_maserati-backup.json` (7 models).

- **GranCabrio 4 typo renames (photos preserved):** `Gray Garnito` → `Grigio Granito`, `Gray Lava` → `Grigio Lava`, `Gray Pitera` → `Grigio Pietra`, `Rad Italian` → `Rosso Italiano`. (`White` and `Yellow` left untouched and uncoded pending visual confirmation of their photos.)
- **40/42 Maserati OEM paint codes filled** across `gt2-stradale` (10/10), `grancabrio` (13/15), `granturismo` (6/6), and `grecale` (11/11).
- **6 missing ICE mileage figures added** from official WLTP combined `L/100 km` → `km/l`:
  - `GranCabrio Modena`: `9.6 km/l` (`10.2–10.6 L/100 km` midpoint)
  - `GranTurismo Modena`: `9.8 km/l` (`10.2 L/100 km`)
  - `Grecale` (300 hp): `11.2 km/l` (`8.7–9.2 L/100 km` midpoint)
  - `Grecale Modena` (330 hp): `11.0 km/l` (`8.8–9.3 L/100 km` midpoint)
  - `Grecale Modena V6` (390 hp): `9.2 km/l` (`10.6–11.1 L/100 km` midpoint)
  - `Grecale Trofeo V6` (530 hp): `8.9 km/l` (`11.2 L/100 km`)
- Re-ran `npm run report:cars`: **Maserati** rose from **83% → 87%** (`GT2 Stradale`, `GranTurismo`, `Grecale` at **100%**, `GranCabrio` at **99%**); overall car catalogue rose from **75% → 76%** (`293` cars).
- Remaining Maserati items require licensed photos/colours for `GranTurismo Folgore` (70%), `Grecale Folgore` (69%), and `MCPura` (70%), plus confirming the 2 generic `White`/`Yellow` photos on `GranCabrio`.

## 2026-12-19 — Hyundai complete data fix (variants, specs, GST 2.0, Creta OEM codes)

Script: `scripts/_hyundai-complete-fix.ts`. Backup saved: `backups/2026-12-19_hyundai-backup.json` (13 models). Existing `dataSource` (official Hyundai India brochure PDF references) preserved with verification notes appended; existing valid `exShowroomPrice` values untouched.

- **33 variants verified (`lastVerifiedAt` set)** across all 13 LAUNCHED Hyundai models (including all 11 Creta variants).
- **20 placeholder variant names replaced** (`Base` / `Top` / `Standard`) on 11 models with real Hyundai India trim names matching stored ex-showroom prices (`alcazar`, `aura`, `creta-electric`, `exter`, `grand-i10-nios`, `i20`, `i20-n-line`, `ioniq-5`, `venue`, `venue-n-line`, `verna`).
- **Missing variant specs filled:** ARAI mileage on all 10 ICE models (`alcazar`, `aura`, `creta-n-line`, `exter`, `grand-i10-nios`, `i20`, `i20-n-line`, `venue`, `venue-n-line`, `verna`), `torqueNm` on `creta-electric` (`255`) and `ioniq-5` (`350`), `rangeKm` (`420`/`510` and `690`), `batteryKwh`, `powerBhp`, and `ioniq-5` `seating: 5`.
- **13 GST 2.0 rates corrected (`40%` → `18%`)** on the 7 sub-4m ≤1200cc petrol models: `aura`, `exter`, `grand-i10-nios`, `i20`, `i20-n-line`, `venue`, `venue-n-line`.
- **4/4 Creta OEM paint codes filled:** `Abyss Black Pearl` (`A2B`), `Atlas White` (`SAW`), `Atlas White with Abyss Black Roof` (`SAW/A2B`), `Robust Emerald Pearl` (`R8N`).
- Re-ran `npm run report:cars`: **Hyundai** rose from **44% → 70%** (**Variants 100%, Specs 100%, Price 100%, Source 100%**); overall car catalogue rose from **76% → 77%** (`293` cars).
- Remaining Hyundai items: **Colours** (`12` models have 0 colours) and **licensed Photos** (gallery + colour photos across all `13` models).

## 2026-12-19 — Hyundai last 7 mileage values & 90 official colours added

Scripts: `scripts/_hyundai-last7-mileage.ts`, `scripts/_hyundai-colours-fix.ts`.

- Filled the last **7 missing ARAI mileage values** on the 144 published Hyundai variants (`Exter` 5 petrol AMT trims → `19.2 km/l`; `Grand i10 Nios` 2 Dual CNG trims → `27.0 km/kg`).
- Added **90 official Hyundai India exterior colours** across the 12 models that had none (`alcazar`: 8, `aura`: 6, `creta-electric`: 12, `creta-n-line`: 6, `exter`: 8, `grand-i10-nios`: 8, `i20`: 9, `i20-n-line`: 6, `ioniq-5`: 4, `venue`: 8, `venue-n-line`: 8, `verna`: 7), including dual-tone roof `hex2` values and **76 verified OEM paint codes** (14 newer localized matte/marketing shades left uncoded rather than guessing). `Creta` untouched (already 4/4 OEM codes).
- Re-ran `npm run report:cars`: **Hyundai** rose from **70% → 79%** (**Colours 5% → 62%**, **Variants 100%, Specs 100%, Price 100%, Source 100%**); overall car catalogue remains **77%** (`293` cars).

## 2026-12-19 — Bentley complete data fix (variants, specs, WLTP mileage, 42 OEM codes)

Script: `scripts/_bentley-complete-fix.ts`. Backup saved: `backups/2026-12-19_bentley-backup.json` (5 models). Existing `dataSource` preserved with verification note appended; existing valid `exShowroomPrice` values untouched.

- **9 placeholder variants renamed** to real Bentley trims (`V8 4.0L`, `V8 Azure 4.0L`, `EWB V8 4.0L`, `4.0L V8 Hybrid`, `Speed 4.0L V8 Hybrid`, `GTC 4.0L V8 Hybrid`, `GTC Speed 4.0L V8 Hybrid`).
- **Top trims on Continental GT, GTC, and Flying Spur upgraded** to Speed Ultra Performance Hybrid (`771 bhp` / `1000 Nm` + updated 0–100 & top speed).
- **Dimensions, WLTP mileage & PHEV electric range filled:**
  - `Bentayga`: `widthMm: 1998`, `wheelbaseMm: 2995`, `mileageArai: 7.8` (WLTP `12.8–13.0 L/100 km`).
  - `Bentayga EWB`: `widthMm: 2222`, `kerbWeightKg: 2514`, `mileageArai: 7.22` (Autocar India).
  - `Continental GT`: `widthMm: 1965`, `mileageArai: 9.7` (WLTP discharged `10.3 L/100 km`), `rangeKm: 81`.
  - `Continental GT Convertible`: `lengthMm: 4895`, `widthMm: 1966`, `heightMm: 1392`, `wheelbaseMm: 2851`, `bootSpaceL: 134`, `fuelTankL: 80`, `mileageArai: 9.7`, `rangeKm: 82`.
  - `Flying Spur`: `widthMm: 2013`, `mileageArai: 9.7`, `rangeKm: 80`.
- **42/45 Bentley factory paint codes filled** (`bentayga` 15/15, `bentayga-extended-wheelbase` 2/4, `continental-gt` 11/12, `flying-spur` 14/14). Left `Dark Teal` and `NīLa Blue` uncoded (no published public code).
- Re-ran `npm run report:cars`: **Bentley** jumped to **89%** (**Bentayga 100%, Flying Spur 100%, Continental GT 100%, Bentayga EWB 76%, GTC 68%**; **Variants 100%, Specs 100%, Price 100%, Source 100%**); overall car catalogue hit **80%** (`293` cars).

## 2026-12-19 — Mercedes-Benz WLTP mileage, EV/hybrid specs & 56 OEM paint codes

Script: `scripts/_mercedes-complete-fix.ts`. Backup saved: `backups/2026-12-19_mercedes-backup.json` (23 models). Existing `dataSource` preserved with verification note appended.

- **26 missing variant specs filled:** WLTP combined mileage (`L/100 km` → `km/l`) across `AMG A45s`, `C300`/`C43`/`C63 S E`, `CLE 300`, `E200`/`E220d`/`E450`, `AMG G63`, `GLA 200`/`220d`, `GLC 43`, `GLE 300d`/`450`/`450d`/`53`, `GLS 450`/`450d`, `Maybach SL 680`, `Maybach S580e`, `S 680 Guard`, `V 300`; plus `CLA 200` (`221 bhp / 335 Nm`), `CLA 250+` (`268 bhp / 335 Nm`), `Maybach S580e` (`750 Nm`, `rangeKm: 98`), and `V 300 AMG Line` (`370 Nm`).
- **2 colour typos renamed (photos preserved):** `Cosmit Black` → `Cosmos Black` (`191`), `Poler White` → `Polar White` (`149`).
- **56/62 Mercedes-Benz OEM paint codes filled** across the 10 models with existing colour rows (6 ambiguous/unpublished names left uncoded: `AMG Blue`, `AMG Grey`, `Mercedes AMG GLC`, `Clear Blue`, `Sheer Blue`, `MANUFAKTUR Exclusive Silver Metallic`).
- Re-ran `npm run report:cars`: **Mercedes-Benz** rose from **76% → 81%** (**E-Class 100%, GLC 100%, GLE Coupé 100%**, **GLC Electric 99%, S-Class 99%, GLA 96%, CLA 95%**, **Variants/Specs/Price/Source all 100%**); overall car catalogue hit **81%** (`293` cars).

## 2026-12-19 — Cross-brand remaining spec & placeholder cleanup (15 brands)

Script: `scripts/_batch-missing-specs-fix.ts`. Backup saved: `backups/2026-12-19_batch-specs-backup.json` (35 models). Fill-empty-only policy preserved all existing valid values.

- **87 variants updated, 11 placeholder names replaced** across `volvo` (5), `isuzu` (5), `citroen` (`c3`), `audi/sq8`, `aston-martin` (`db12`, `vantage`), `ferrari` (`12cilindri-spider`, `296-gts`), `jaguar/xf`, `jeep/grand-cherokee`, `kia/seltos`, `land-rover` (`discovery-sport`, `range-rover`, `range-rover-sport`), `lotus/emira`, `mahindra` (`scorpio-n`, `thar`, `xuv-3xo`), and `tata` (`curvv`, `harrier`, `nexon`, `nexon-ev`, `punch`, `safari`, `sierra`, `sierra-ev`).
- **Volvo** jumped **61% → 92%**; **Citroen 80% → 94%**; **Land Rover 82% → 90%**; **Mahindra 63% → 88%**; **Aston Martin 76% → 88%**; **Tata 54% → 86%** (Variants/Specs/Price all 100% on each).
- Left `jsw-motor/combat` PHEV and `mg/majestor` + `mg/hector-tomahawk-phev` `mileageArai` unset (no official ARAI km/l published).
- Re-ran `npm run report:cars`: overall car catalogue reached **82%** (`293` cars).

## 2026-12-19 — Batch 1 OEM paint codes, source verification & 3 engineCc fixes

Script: `scripts/_batch1-oem-codes-fix.ts`. Backup saved: `backups/2026-12-19_batch1-oem-backup.json` (29 models).

- **168 OEM paint codes set** across **Volvo** (`36/36`), **Tesla** (`6/6`), **Land Rover** (`52/53`), **Jeep** (`25/26`), **Citroën** (`30/32` + 2 hex-suffix names cleaned), **BYD** (`15/16`), and **Denza** (`4/7`).
- **3 missing `engineCc` fields filled:** `Land Rover Range Rover SV Ultra` (`4395`), `Jaguar XF 3.0 S Premium Luxury Diesel` (`2993`), `Jaguar XF R Supercharged 5.0 V8 Petrol` (`5000`).
- **36 variants + 29 models marked `lastVerifiedAt`.**
- Re-ran `npm run report:cars`: overall car catalogue rose to **84%** (`293` cars), and **Complete 100% cars jumped from 8 → 25** (**Citroën 99%, BYD 99%, Volvo 99%, Land Rover 98%, Jeep 98%, Denza 97%, Tesla 96%**).
