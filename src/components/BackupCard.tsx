import React, { useRef, useState } from 'react';
import { Download, Lock, Upload } from 'lucide-react';
import type { DoseLog, Medication, UserProfile, VitalReading } from '../types/medication';
import { buildBackupText, isEncryptedBackup, parseBackupText, saveBackupFile } from '../services/backupFile';
import { toLocalDateStr } from '../utils/date';

interface BackupCardProps {
  medications: Medication[];
  doseLogs: DoseLog[];
  userProfile?: UserProfile;
  vitals?: VitalReading[];
  onRestore: (medications: Medication[], doseLogs: DoseLog[], userProfile?: UserProfile, vitals?: VitalReading[]) => void;
}

/**
 * Backup without a Google account: export everything to a file (optionally
 * password-protected) and send it anywhere; import it again on any phone.
 */
export const BackupCard: React.FC<BackupCardProps> = ({ medications, doseLogs, userProfile, vitals, onRestore }) => {
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [pendingFile, setPendingFile] = useState<string | null>(null); // encrypted file waiting for its password
  const [importPassword, setImportPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const noEnterSubmit = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') e.preventDefault();
  };

  const handleExport = async () => {
    setBusy(true);
    setMessage(null);
    try {
      const text = await buildBackupText(medications, doseLogs, password || undefined, userProfile, vitals);
      await saveBackupFile(text, `medication-alarm-backup-${toLocalDateStr()}.json`);
      setMessage({ ok: true, text: password ? 'تم إنشاء نسخة احتياطية محمية بكلمة مرور.' : 'تم إنشاء النسخة الاحتياطية.' });
    } catch (e) {
      // Closing the share sheet without choosing an app is not an error
      if (!String((e as Error)?.message || '').toLowerCase().includes('cancel')) {
        setMessage({ ok: false, text: 'تعذر إنشاء ملف النسخة الاحتياطية.' });
      }
    } finally {
      setBusy(false);
    }
  };

  const restoreFrom = async (text: string, pw?: string) => {
    try {
      const data = await parseBackupText(text, pw);
      const ok = window.confirm(
        `سيتم استبدال البيانات الحالية بالنسخة الاحتياطية (${data.medications.length} دواء و ${data.doseLogs.length} سجل جرعات). متابعة؟`
      );
      if (!ok) return;
      onRestore(data.medications, data.doseLogs, data.userProfile, data.vitals);
      setPendingFile(null);
      setImportPassword('');
      setMessage({ ok: true, text: 'تمت استعادة البيانات بنجاح.' });
    } catch (e) {
      const code = (e as Error).message;
      setMessage({ ok: false, text: code === 'WRONG_PASSWORD' ? 'كلمة المرور غير صحيحة.' : 'هذا الملف ليس نسخة احتياطية صالحة.' });
    }
  };

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setMessage(null);
    const text = await file.text();
    if (fileRef.current) fileRef.current.value = '';
    if (isEncryptedBackup(text)) {
      setPendingFile(text);
      return;
    }
    await restoreFrom(text);
  };

  return (
    <div className="bg-surface rounded-3xl p-5 sm:p-7 border border-line shadow-xs space-y-4">
      <div>
        <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <Download className="w-5 h-5 text-teal-600" />
          <span>النسخ الاحتياطي</span>
        </h3>
        <p className="text-xs text-muted mt-1 leading-relaxed">
          احفظ أدويتك وسجل الجرعات في ملف وأرسله إلى Google Drive أو البريد أو واتساب. يمكنك استعادته لاحقاً على أي هاتف.
        </p>
      </div>

      <div className="space-y-2">
        <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">كلمة مرور للملف (اختياري)</label>
        <div className="flex gap-2">
          <input
            type="password"
            value={password}
            onChange={e => setPassword(e.target.value)}
            onKeyDown={noEnterSubmit}
            autoComplete="new-password"
            placeholder="بدون كلمة مرور"
            className="flex-1 min-w-0 px-3 py-2.5 bg-chip border border-line rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
          />
          <button
            type="button"
            disabled={busy}
            onClick={handleExport}
            className="px-4 py-2.5 bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 cursor-pointer disabled:opacity-50 shrink-0"
          >
            <Download className="w-4 h-4" />
            <span>تصدير</span>
          </button>
        </div>
        <p className="text-[11px] text-muted">مع كلمة مرور يُشفَّر الملف (AES-256). لا يمكن استعادته بدونها.</p>
      </div>

      <div className="pt-3 border-t border-line space-y-2">
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          className="w-full py-2.5 border border-line text-chip-fg hover:bg-chip text-xs font-bold rounded-xl flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <Upload className="w-4 h-4" />
          <span>استيراد نسخة احتياطية</span>
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          className="hidden"
          onChange={e => handleFile(e.target.files?.[0])}
        />

        {pendingFile && (
          <div className="flex gap-2">
            <div className="relative flex-1 min-w-0">
              <Lock className="w-4 h-4 text-muted absolute top-3 start-3" />
              <input
                type="password"
                value={importPassword}
                onChange={e => setImportPassword(e.target.value)}
                onKeyDown={noEnterSubmit}
                autoFocus
                placeholder="كلمة مرور الملف"
                className="w-full ps-9 pe-3 py-2.5 bg-chip border border-line rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>
            <button
              type="button"
              onClick={() => restoreFrom(pendingFile, importPassword)}
              className="px-4 py-2.5 bg-teal-600 text-white text-xs font-bold rounded-xl cursor-pointer shrink-0"
            >
              فتح
            </button>
          </div>
        )}
      </div>

      {message && (
        <p className={`text-xs font-bold ${message.ok ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-600'}`}>{message.text}</p>
      )}
    </div>
  );
};
