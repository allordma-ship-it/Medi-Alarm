# Clinical rules — sources, assumptions, limitations

**Status: requires review by a licensed clinician.** Rules were compiled from standard references (product information / SmPC, BNF, standard interaction compendia such as Stockley's Drug Interactions) and reviewed for plausibility on **2026-11-27** by the development assistant — *not* by an independent clinical reviewer. Exact reference editions were not verified against a licensed copy.

## Scope
- Educational warnings for adults. **Not** a clinical decision-support system.
- No patient-specific adjustment: age, weight, renal / hepatic function, pregnancy, indication and route are **not** considered. A personal limit can be entered per medication (`maxDailyDose`, in the medication's own unit) and then replaces the general one.
- Unknown drugs produce no warning — absence of a warning is not evidence of safety.
- AI (Gemini) suggestions are shown separately, labelled as unvalidated, and never override these rules.

## How the daily-dose check works (`checkOverdose`)
- Daily total = number of times × strength × units per intake, on a scheduled day.
- **Not calculated** for: *as needed* (PRN) medications, missing strength or times.
- Built-in limits apply **only to tablets / capsules with strength in mg, g or mcg** (converted to mg). Syrups / drops (ml), inhalers (puffs), IU, creams: no conversion (concentration unknown) → no calculation; only a user-entered limit applies.
- Same active ingredient in several products: amounts are **summed** and checked against the limit (`kind: combined`).
- Duplicate active ingredient / identical name: informational notice (`checkDuplicates`).
- More than 4 units per intake: plausibility notice.
- Severity: *high* above 1.5 × limit, otherwise *moderate*. Exactly at the limit is not flagged.

## Maximum daily doses (adults, oral solid forms)

| Ingredient | Max mg/day | Source | Known limitations |
|---|---|---|---|
| paracetamol | 4000 | SmPC paracetamol 500 mg tablets (adults ≥ 50 kg): max 4 g/24 h; BNF | Lower in < 50 kg, hepatic impairment, alcohol use (often 2–3 g) |
| ibuprofen | 2400 | SmPC ibuprofen (prescription use, adults): max 2.4 g/day; BNF | Patient factors not considered |
| aspirin | 4000 | BNF – aspirin as analgesic: max 4 g/day (note: some national SmPCs, e.g. German ASS 500, state 3 g/day) | Patient factors not considered |
| metformin | 3000 | EU SmPC Glucophage (metformin IR): max 3 g/day (US label: 2.55 g/day) | Contraindicated / reduced with eGFR < 30–45 |
| lisinopril | 80 | SmPC lisinopril: max 80 mg/day | Patient factors not considered |
| ciprofloxacin | 1500 | SmPC ciprofloxacin oral: max 750 mg twice daily (1.5 g/day) | Patient factors not considered |
| clopidogrel | 75 | SmPC clopidogrel: 75 mg/day maintenance (loading dose on day 1 not modelled) | Patient factors not considered |
| sildenafil | 100 | SmPC sildenafil (erectile dysfunction): max 100 mg/day; PAH regimen (20 mg × 3) stays below | Patient factors not considered |
| tramadol | 400 | SmPC tramadol: max 400 mg/day (lower in elderly / renal / hepatic impairment) | Lower in elderly / renal / hepatic impairment |
| atorvastatin | 80 | SmPC atorvastatin: max 80 mg/day | Patient factors not considered |
| clarithromycin | 1000 | SmPC clarithromycin: max 500 mg twice daily (1 g/day) | Patient factors not considered |
| cetirizine | 10 | SmPC cetirizine: 10 mg/day | Patient factors not considered |

### Removed thresholds (2026-11-27)

| Ingredient | Former value | Reason |
|---|---|---|
| warfarin | 10 mg | No fixed maximum: dose is individual and INR-guided (SmPC). |
| amoxicillin | 3000 mg | Indication-dependent; severe infections up to 6 g/day (SmPC) → false warnings. |
| omeprazole | 40 mg | Up to 120 mg/day in Zollinger-Ellison syndrome (SmPC) → false warnings. |
| potassium | 4000 mg | Dosed in mmol, product- and indication-dependent; no single mg limit. |

## Drug–drug interactions (`checkInteractions`)

Source basis for all entries: SmPC section 4.5 of the products involved and standard interaction compendia (Stockley's, BNF Appendix 1). Matching is by brand / generic name keywords (`identifyDrugKey`); vague category words were removed to avoid wrong matches.

| Drug A | Drug B | Severity | Rule |
|---|---|---|---|
| ibuprofen | aspirin | high | تداخل بين الإيبوبروفين والأسبرين |
| ibuprofen | warfarin | high | خطر نزيف حاد: مسيلات الدم ومضادات الالتهاب |
| aspirin | warfarin | high | تداخل عالي الخطورة: الأسبرين والوارفارين |
| nitrates | sildenafil | high | تحذير حرج: هبوط حاد وشديد في ضغط الدم |
| lisinopril | potassium | high | خطر ارتفاع البوتاسيوم في الدم (Hyperkalemia) |
| omeprazole | clopidogrel | moderate | انخفاض فاعلية مسيل الدم (بلافيكس) |
| ciprofloxacin | antacid_calcium | moderate | فشل امتصاص المضاد الحيوي مع مضادات الحموضة/الكالسيوم |
| ssri | tramadol | high | خطر متلازمة السيروتونين (Serotonin Syndrome) |
| atorvastatin | clarithromycin | high | خطر تسمم دواء الكولسترول واعتلال العضلات |
| paracetamol | warfarin | low | مراقبة الجرعات العالية المستمرة من الباراسيتامول مع مسيل الدم |
| ciprofloxacin | theophylline | high | خطر تسمم الثيوفيلين مع سيبروفلوكساسين |
| clarithromycin | theophylline | moderate | ارتفاع مستوى الثيوفيلين مع كلاريثروميسين |
| amiodarone | warfarin | high | ارتفاع شديد في سيولة الدم: أميودارون والوارفارين |
| amiodarone | digoxin | high | تسمم الديجوكسين مع الأميودارون |
| clarithromycin | simvastatin | high | ممنوع الجمع: كلاريثروميسين وسيمفاستاتين |
| lisinopril | spironolactone | high | خطر ارتفاع البوتاسيوم: مثبطات ACE والسبيرونولاكتون |
| methotrexate | trimethoprim | high | خطر تثبيط نقي العظم: ميثوتريكسات وتريميثوبريم |
| fluconazole | warfarin | high | ارتفاع سيولة الدم: فلوكونازول والوارفارين |
| lithium | ibuprofen | high | تسمم الليثيوم مع مضادات الالتهاب |
| lithium | lisinopril | high | تسمم الليثيوم مع مثبطات ACE |
| allopurinol | azathioprine | high | تسمم الأزاثيوبرين مع الألوبيورينول |
| ssri | ibuprofen | moderate | زيادة خطر نزيف المعدة: مضادات الاكتئاب SSRI ومضادات الالتهاب |
| ssri | aspirin | moderate | زيادة خطر النزيف: مضادات الاكتئاب SSRI والأسبرين |
| ssri | warfarin | moderate | زيادة خطر النزيف: مضادات الاكتئاب SSRI والوارفارين |
| corticosteroid | ibuprofen | moderate | زيادة خطر قرحة المعدة: الكورتيزون ومضادات الالتهاب |
| rifampicin | warfarin | high | ضعف تأثير الوارفارين مع ريفامبيسين |

## Known limitations
- Small catalogue (selected common interactions); many relevant interactions are missing.
- Keyword matching can miss unusual brand names or match a substring.
- One active ingredient per medication is recognised; combination products are only partly covered.
- Timing (e.g. spacing antacids) and dose-dependence of interactions are described in text, not computed.

## Change policy
Do not add or change thresholds or interactions without a cited source and clinical review; update this file and the tests (`src/__tests__/safetyEngine.test.ts`, `drugSafety.test.ts`) together.
