# Security notes

Reviewed 2026-11-27. Scope: the Android app (Capacitor), the web build and `server.ts`.

## Data on the device
| Data | Where | Protection |
|---|---|---|
| Medications, dose log, settings | WebView `localStorage` (app sandbox) | Android app sandbox + file-based encryption of the device. **Not** additionally encrypted by the app (would need an async storage layer; see "Not implemented"). Excluded from Google cloud auto-backup. |
| User's Gemini API key (APK) | `SecureStore` → SharedPreferences ciphertext | AES-256-GCM with a key generated inside the Android Keystore (non-exportable), random IV per write. Migrated once from the old plain `localStorage` value. Excluded from backup and device transfer. |
| Dose alarms, done-list, settings for the native alarm | SharedPreferences `dose_alarms` | App sandbox; contains medication names for the alarm screen. Excluded from cloud backup. |
| Google OAuth access token | Memory only | Never persisted; lost on restart (the app does **not** assume a restored Firebase session restores Drive access). |

## Backups
- **File backup** (export/import) and **Google Drive backup**: AES-256-GCM, key from the user's password via PBKDF2-SHA-256 (250,000 iterations), random 16-byte salt and 12-byte IV per file. Drive uploads are always encrypted; old unencrypted backups can still be restored. Wrong password / damaged file → clear message, existing data untouched.
- Automatic Drive backup runs only while the backup password is known in the current session (memory only).
- Android: `allowBackup="false"`; `data_extraction_rules.xml` excludes all data from cloud backup and the Keystore secrets from device transfer.

## Authentication / APIs
- Google Drive: expired or revoked token → HTTP 401/403 → token dropped, user asked to sign in again (`AUTH_EXPIRED`).
- Firebase: only Authentication is used (no Firestore / Storage → no security rules to maintain). The Firebase web API key in `firebase-applet-config.json` is public by design; **recommended:** restrict it in Google Cloud Console (HTTP referrers of the web app, Android package + SHA-1 `D7:10:F7:05:FA:B8:3A:C1:F9:E6:D2:EC:A9:3C:79:EC:4F:6E:4D:62`).
- Gemini: never in the frontend bundle (CI checks this). Web → `server.ts` proxy with the key in `GEMINI_API_KEY`; APK → the user's own key from `SecureStore`.
- `server.ts` / `POST /api/ai-safety`: input validated and reduced to the needed fields (`server/validate.ts`, no notes/ids forwarded), body ≤ 64 kB, per-IP rate limit (`AI_RATE_LIMIT_PER_HOUR`, default 20), no request data in logs. **No user authentication** — intended for a personal deployment; put it behind Cloud Run IAM / an API gateway before exposing it publicly.

## Android components
- Only `MainActivity` is exported (launcher). Receivers, services, providers and `AlarmActivity` are `exported="false"`; CI checks this.
- FileProvider limited to the app cache.

## Not implemented
- App-level encryption of the medication data in `localStorage` (requires moving all storage calls to an async native store; risk of data loss during migration — planned separately).
- Server-side user authentication for `/api/ai-safety`.
