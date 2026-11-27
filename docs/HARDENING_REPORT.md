# Production hardening report — منبه الأدوية

Branch `ccr-400a4633-lksenn`, commits 67891f7 (Phase 1) → 782dace (Phase 6). No rewrite; Capacitor, UI and all features kept; no new runtime dependencies (dev only: oxlint).

## 1. Implemented and verified (automated evidence)

| Phase | Change | Evidence |
|---|---|---|
| 1 | Alarms keep local wall-clock time across time-zone / clock / DST changes | `AlarmMathTest` (10 JUnit) on CI |
| 1 | Volume plan: app gain only when below phone volume; restore of raised volume persisted | `AlarmMathTest` volume cases |
| 2 | Gemini key in Android Keystore (AES-GCM) with one-time migration | Compiles on CI; key not in bundle (secret scan) |
| 2 | Drive backups encrypted (AES-256-GCM, PBKDF2 250k); token expiry handled | `googleDrive.test.ts`, backup tests |
| 2 | Cloud backup disabled, FileProvider limited to cache | `check-manifest.mjs` on CI |
| 3 | Dose limits with sources; combined-ingredient totals; duplicates; PRN / incomplete data skipped | `safetyEngine.test.ts` (17) |
| 4 | Server input whitelist, size limits, validation before key check, no request data in logs | `serverValidate.test.ts` + manual curl (400 / 413 / 503) |
| 5 | Lint, `npm audit` (0 prod vulns), secret scan, manifest check, apksigner certificate check | CI run 40 steps; negative tests fail as expected |
| 6 | Lazy-loaded secondary screens: start chunk 649 → 549 KB | Vite build output; Playwright smoke test, no errors |

## 2. Implemented, not verified on a device

- Recompute of alarms on `TIMEZONE_CHANGED` / `TIME_SET` (logic unit-tested, receiver not)
- Volume restore after process death / reboot
- Alarm reliability card and its "fix" buttons (Samsung battery page differs by One UI version)
- Keystore migration of an existing Gemini key

## 3. Not implemented (deliberately, with reason)

- Encryption of medication data in WebView `localStorage` — needs a storage migration; higher risk to existing data. Recommended next step.
- Server authentication (the AI proxy is open, protected only by rate limits and validation).
- Firebase API key restriction — must be done in Google Cloud console (Android package + SHA-1).
- Migration from oxlint to ESLint — blocked until typescript-eslint supports TypeScript 7.

## 4. Requires clinical review

`docs/CLINICAL_RULES.md`: 12 maximum daily doses and 26 interaction rules. They are general adult values (no renal / hepatic / weight / age adjustment) and must be signed off by a physician or pharmacist.

## 5. Requires physical-device testing

Scenarios D1–D15 in `docs/TEST_MATRIX.md`, in particular: closed app, lock screen, reboot, Doze, time-zone change, volume restore, Samsung battery restrictions, update install over the old version.
