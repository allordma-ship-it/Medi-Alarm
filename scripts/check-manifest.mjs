// Fails if the Android manifest exposes components or requests permissions
// that were not reviewed (see docs/SECURITY.md).
import { readFileSync } from 'node:fs';

const xml = readFileSync(new URL('../android/app/src/main/AndroidManifest.xml', import.meta.url), 'utf8');
const errors = [];

const ALLOWED_PERMISSIONS = new Set([
  'android.permission.INTERNET',
  'android.permission.USE_EXACT_ALARM',
  'android.permission.SCHEDULE_EXACT_ALARM',
  'android.permission.USE_FULL_SCREEN_INTENT',
  'android.permission.POST_NOTIFICATIONS',
  'android.permission.RECEIVE_BOOT_COMPLETED',
  'android.permission.VIBRATE',
  'android.permission.WAKE_LOCK',
  'android.permission.FOREGROUND_SERVICE',
  'android.permission.FOREGROUND_SERVICE_MEDIA_PLAYBACK',
  'android.permission.MODIFY_AUDIO_SETTINGS',
]);
const EXPORTED_ALLOWED = new Set(['.MainActivity']);

for (const m of xml.matchAll(/<uses-permission[^>]*android:name="([^"]+)"/g)) {
  if (!ALLOWED_PERMISSIONS.has(m[1])) errors.push(`Unreviewed permission: ${m[1]}`);
}
for (const m of xml.matchAll(/<(activity|service|receiver|provider)\b([^>]*)>/g)) {
  const name = /android:name="([^"]+)"/.exec(m[2])?.[1];
  const exported = /android:exported="true"/.test(m[2]);
  if (exported && !EXPORTED_ALLOWED.has(name)) errors.push(`Exported ${m[1]} not allowed: ${name}`);
  if (!/android:exported=/.test(m[2])) errors.push(`${m[1]} ${name} must declare android:exported`);
}
if (!/android:allowBackup="false"/.test(xml)) errors.push('android:allowBackup must be false (health data)');
if (!/android:dataExtractionRules="@xml\/data_extraction_rules"/.test(xml)) errors.push('dataExtractionRules missing');
const paths = readFileSync(new URL('../android/app/src/main/res/xml/file_paths.xml', import.meta.url), 'utf8');
if (/external-path|root-path/.test(paths)) errors.push('FileProvider must not expose external or root paths');

if (errors.length) {
  for (const e of errors) console.log(`::error::${e}`);
  process.exit(1);
}
console.log('Manifest check: OK');
