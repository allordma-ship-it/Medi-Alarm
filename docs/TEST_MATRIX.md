# Test matrix

Legend: **Auto** = runs in CI on every push · **Manual** = must be done on a physical phone before a release.

## Automated (CI: `.github/workflows/android-apk.yml`)

| Area | What is checked | Where |
|---|---|---|
| Types + lint | `tsc --noEmit`, oxlint (hooks rules = error) | `npm run lint` |
| Web unit tests | 59 tests: dates, schedules, safety engine (limits, combined doses, duplicates, PRN), backup encryption, Drive auth expiry, server input validation | `npm test` (Vitest) |
| Native unit tests | 10 tests: local time → epoch across time zones, DST spring/fall, midnight, malformed input; alarm volume plans | `./gradlew testDebugUnitTest` (`AlarmMathTest`) |
| Dependencies | No high/critical vulnerabilities in production deps | `npm audit --omit=dev --audit-level=high` |
| Secrets | No key/env files, private keys or tokens committed; no Gemini key in `dist` | `scripts/check-secrets.sh` |
| Manifest | Only `MainActivity` exported, permission allowlist, `allowBackup=false`, data-extraction rules, no external FileProvider paths | `scripts/check-manifest.mjs` |
| Signing | APK signature verified; release must carry the fixed certificate (SHA-1 `D7:10:F7:…:4D:62`); release on `main` fails without secrets | `apksigner verify` step |

## Manual — physical device (required before each release)

Test on at least one Samsung (One UI) and one Pixel/AOSP-like phone, Android 13+ and Android 14/15.

| # | Scenario | Steps | Expected |
|---|---|---|---|
| D1 | App closed | Add dose 2 min ahead, swipe app away | Alarm rings with the chosen tone + volume |
| D2 | Screen locked | Lock phone, wait for dose | Screen turns on, alarm screen above lock screen; Take / Snooze / Skip work without unlocking |
| D3 | Reboot | Schedule dose, restart phone, do not open app | Alarm still rings |
| D4 | Doze | `adb shell dumpsys deviceidle force-idle`, wait | Alarm rings on time (setAlarmClock) |
| D5 | Time zone | Change zone in settings after scheduling | Alarm rings at the same local wall-clock time |
| D6 | Manual time change | Move clock forward past a dose | Missed alarm is not duplicated; next one is correct |
| D7 | Volume restore | Phone alarm volume 2/15, app volume 80 % | Alarm loud; afterwards system alarm volume back to 2 |
| D8 | Exact alarms off | Revoke "Alarms & reminders" | Reliability card shows the problem and "إصلاح" opens settings |
| D9 | Battery restricted (Samsung) | Put app in "Deep sleeping apps" | Card warns; after fixing, D1 passes |
| D10 | Notifications denied | Deny permission | Card warns; fix button opens settings |
| D11 | Snooze | Snooze 5 min | Rings again after 5 min, once |
| D12 | Update install | Install new CI APK over old one | Data kept, no reinstall needed (same signature) |
| D13 | Widget | Add home widget | Shows next dose; updates after taking it |
| D14 | Backups | Encrypted file export + import; Drive save + restore with password | Data restored; wrong password rejected |
| D15 | Language | Switch to English and back | All screens translated, layout direction correct |

## Clinical review (not a test, a sign-off)

`docs/CLINICAL_RULES.md` — dose limits and interaction rules must be reviewed by a pharmacist/physician before the safety screen is relied on.
