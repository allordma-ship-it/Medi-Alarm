import React, { useState, useEffect } from 'react';
import { 
  Cloud, 
  CloudUpload, 
  CloudDownload, 
  CheckCircle2, 
  AlertCircle, 
  X, 
  Loader2, 
  LogOut, 
  ShieldCheck, 
  HardDrive 
} from 'lucide-react';
import type { User } from 'firebase/auth';
import { googleSignIn, logout, initAuth } from '../services/auth';
import { saveBackupToDrive, downloadBackupFromDrive, findBackupFile, setSessionBackupPassword, getSessionBackupPassword, AUTH_EXPIRED, type DriveFileInfo } from '../services/googleDrive';
import { buildBackupText, isEncryptedBackup, parseBackupText } from '../services/backupFile';
import type { Medication, DoseLog, DriveBackupPayload, UserProfile, VitalReading } from '../types/medication';
import { ConfirmModal } from './ConfirmModal';
import { uiLocale } from '../i18n';

interface GoogleDriveModalProps {
  isOpen: boolean;
  onClose: () => void;
  medications: Medication[];
  doseLogs: DoseLog[];
  userProfile?: UserProfile;
  vitals?: VitalReading[];
  onRestoreData: (meds: Medication[], logs: DoseLog[], userProfile?: UserProfile, vitals?: VitalReading[]) => void;
}

export const GoogleDriveModal: React.FC<GoogleDriveModalProps> = ({
  isOpen,
  onClose,
  medications,
  doseLogs,
  userProfile,
  vitals,
  onRestoreData,
}) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isAuthLoading, setIsAuthLoading] = useState(false);
  const [isDriveBusy, setIsDriveBusy] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [cloudFileInfo, setCloudFileInfo] = useState<DriveFileInfo | null>(null);
  const [showRestoreConfirm, setShowRestoreConfirm] = useState(false);
  const [pendingRestorePayload, setPendingRestorePayload] = useState<DriveBackupPayload | null>(null);
  // Drive backups are always encrypted with this password (kept in memory for the session)
  const [backupPassword, setBackupPassword] = useState(getSessionBackupPassword());
  const passwordOk = backupPassword.length >= 6;

  const handleDriveError = (err: any, fallback: string) => {
    if (err?.message === AUTH_EXPIRED) {
      setToken(null);
      setStatusMessage({ type: 'error', text: 'انتهت صلاحية تسجيل الدخول إلى Google. سجّل الدخول من جديد.' });
      return;
    }
    setStatusMessage({ type: 'error', text: err?.message || fallback });
  };

  const checkDriveFile = async () => {
    try {
      const file = await findBackupFile();
      setCloudFileInfo(file);
    } catch (e) {
      console.warn('Could not check drive file', e);
    }
  };

  useEffect(() => {
    const unsubscribe = initAuth(
      (currentUser, currentToken) => {
        setUser(currentUser);
        setToken(currentToken);
        checkDriveFile();
      },
      () => {
        setUser(null);
        setToken(null);
        setCloudFileInfo(null);
      }
    );
    return () => unsubscribe();
  }, []);


  if (!isOpen) return null;

  const handleSignIn = async () => {
    setIsAuthLoading(true);
    setStatusMessage(null);
    try {
      const res = await googleSignIn();
      if (res) {
        setUser(res.user);
        setToken(res.accessToken);
        setStatusMessage({ type: 'success', text: `أهلاً بك، تم تسجيل الدخول بنجاح باسم ${res.user.displayName || res.user.email}` });
        const file = await findBackupFile();
        setCloudFileInfo(file);
      }
    } catch (err: any) {
      if (
        err?.code === 'auth/popup-closed-by-user' ||
        err?.code === 'auth/cancelled-popup-request' ||
        err?.message?.includes('popup-closed-by-user')
      ) {
        // User simply closed the popup, no error needed
        return;
      }
      if (err?.code === 'auth/popup-blocked') {
        setStatusMessage({ type: 'error', text: 'تم حظر النافذة المنبثقة من قبل المتصفح. يرجى السماح بالنوافذ المنبثقة للموقع والمحاولة مجدداً.' });
      } else {
        setStatusMessage({ type: 'error', text: err?.message || 'تعذر تسجيل الدخول بحساب Google. يرجى المحاولة لاحقاً.' });
      }
    } finally {
      setIsAuthLoading(false);
    }
  };

  const handleSignOut = async () => {
    try {
      await logout();
      setUser(null);
      setToken(null);
      setCloudFileInfo(null);
      setStatusMessage({ type: 'success', text: 'تم تسجيل الخروج بنجاح.' });
    } catch (e: any) {
      setStatusMessage({ type: 'error', text: e.message || 'حدث خطأ أثناء تسجيل الخروج.' });
    }
  };

  const handleBackupNow = async () => {
    if (!user || !token) {
      setStatusMessage({ type: 'error', text: 'يرجى تسجيل الدخول بحساب Google أولاً.' });
      return;
    }

    setIsDriveBusy(true);
    setStatusMessage(null);
    try {
      if (!passwordOk) {
        setStatusMessage({ type: 'error', text: 'أدخل كلمة مرور للنسخة الاحتياطية (6 أحرف على الأقل).' });
        return;
      }
      // Encrypted on this device (AES-256-GCM) before upload
      const file = await saveBackupToDrive(await buildBackupText(medications, doseLogs, backupPassword, userProfile, vitals));
      setSessionBackupPassword(backupPassword);
      setCloudFileInfo(file);
      setStatusMessage({
        type: 'success',
        text: `تم حفظ النسخة الاحتياطية بنجاح على Google Drive (${medications.length} أدوية و ${doseLogs.length} سجل جرعة).`,
      });
    } catch (err: any) {
      console.error(err);
      handleDriveError(err, 'تعذر حفظ البيانات على Google Drive.');
    } finally {
      setIsDriveBusy(false);
    }
  };

  const handlePrepareRestore = async () => {
    if (!cloudFileInfo) {
      setStatusMessage({ type: 'error', text: 'لا توجد نسخة احتياطية محفوظة على Google Drive حتى الآن.' });
      return;
    }

    setIsDriveBusy(true);
    setStatusMessage(null);
    try {
      const text = await downloadBackupFromDrive(cloudFileInfo.id);
      if (isEncryptedBackup(text) && !backupPassword) {
        setStatusMessage({ type: 'error', text: 'هذه النسخة مشفّرة: أدخل كلمة مرورها أولاً.' });
        return;
      }
      const payload = await parseBackupText(text, backupPassword || undefined);
      setPendingRestorePayload(payload);
      setShowRestoreConfirm(true);
      if (isEncryptedBackup(text)) setSessionBackupPassword(backupPassword);
    } catch (err: any) {
      if (err?.message === 'WRONG_PASSWORD') {
        setStatusMessage({ type: 'error', text: 'كلمة المرور غير صحيحة أو الملف تالف.' });
      } else if (err?.message === 'INVALID_FILE') {
        setStatusMessage({ type: 'error', text: 'صيغة ملف النسخة الاحتياطية غير صالحة' });
      } else {
        handleDriveError(err, 'تعذر قراءة النسخة الاحتياطية من Google Drive.');
      }
    } finally {
      setIsDriveBusy(false);
    }
  };

  const executeRestore = () => {
    if (!pendingRestorePayload) return;
    onRestoreData(
      pendingRestorePayload.medications || [],
      pendingRestorePayload.doseLogs || [],
      pendingRestorePayload.userProfile,
      pendingRestorePayload.vitals
    );
    setShowRestoreConfirm(false);
    setStatusMessage({
      type: 'success',
      text: `تمت استعادة البيانات بنجاح: ${pendingRestorePayload.medications.length} دواء و ${pendingRestorePayload.doseLogs.length} سجل جرعات.`,
    });
    setPendingRestorePayload(null);
  };

  return (
    <>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-in fade-in duration-200">
        <div className="w-full max-w-lg bg-white rounded-3xl shadow-2xl border border-slate-100 overflow-hidden relative">
          {/* Header */}
          <div className="bg-gradient-to-r from-teal-600 to-cyan-600 p-6 text-white relative">
            <button
              onClick={onClose}
              className="absolute top-5 left-5 p-1.5 rounded-full bg-white/10 hover:bg-white/20 transition-colors text-white"
            >
              <X className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-3">
              <div className="p-3 bg-white/15 backdrop-blur-md rounded-2xl border border-white/20">
                <Cloud className="w-7 h-7 text-white" />
              </div>
              <div>
                <h3 className="text-xl font-bold">المزامنة مع Google Drive</h3>
                <p className="text-teal-50 text-xs mt-0.5">
                  حفظ احتياطي آمن لمواعيد أدويتك وسجل الجرعات
                </p>
              </div>
            </div>
          </div>

          <div className="p-6 space-y-6">
            {/* Status alerts */}
            {statusMessage && (
              <div
                className={`p-4 rounded-2xl flex items-start gap-3 text-sm leading-relaxed ${
                  statusMessage.type === 'success'
                    ? 'bg-emerald-50 text-emerald-800 border border-emerald-100'
                    : 'bg-red-50 text-red-800 border border-red-100'
                }`}
              >
                {statusMessage.type === 'success' ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
                )}
                <span>{statusMessage.text}</span>
              </div>
            )}

            {/* Auth Section */}
            {!user ? (
              <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-5 text-center">
                <div className="w-12 h-12 bg-white rounded-full shadow-xs mx-auto mb-3 flex items-center justify-center text-teal-600 border border-slate-100">
                  <ShieldCheck className="w-6 h-6" />
                </div>
                <h4 className="font-bold text-slate-800 text-base mb-1">
                  اربط حساب Google للنسخ الاحتياطي
                </h4>
                <p className="text-xs text-slate-600 mb-5 max-w-sm mx-auto leading-relaxed">
                  يتم حفظ ملفات النسخ الاحتياطي بأمان في مساحتك الخاصة على Google Drive لتتمكن من استعادتها في أي وقت ومن أي جهاز.
                </p>

                {/* Standard Google Sign-In Button */}
                <div className="flex justify-center">
                  <button
                    type="button"
                    onClick={handleSignIn}
                    disabled={isAuthLoading}
                    className="flex items-center justify-center gap-3 bg-white hover:bg-slate-50 text-slate-700 font-semibold px-5 py-2.5 rounded-full border border-slate-300 shadow-xs hover:shadow-md transition-all cursor-pointer disabled:opacity-60"
                  >
                    {isAuthLoading ? (
                      <Loader2 className="w-5 h-5 animate-spin text-teal-600" />
                    ) : (
                      <svg className="w-5 h-5" viewBox="0 0 48 48">
                        <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
                        <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
                        <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
                        <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
                      </svg>
                    )}
                    <span className="text-sm">تسجيل الدخول عبر Google</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-5">
                {/* User card */}
                <div className="flex items-center justify-between p-3.5 bg-slate-50 rounded-2xl border border-slate-200/80">
                  <div className="flex items-center gap-3">
                    {user.photoURL ? (
                      <img src={user.photoURL} alt="" className="w-10 h-10 rounded-full border border-teal-500" />
                    ) : (
                      <div className="w-10 h-10 rounded-full bg-teal-600 text-white font-bold flex items-center justify-center text-sm">
                        {user.displayName?.[0] || user.email?.[0] || 'U'}
                      </div>
                    )}
                    <div>
                      <p className="text-sm font-bold text-slate-800">{user.displayName || 'مستخدم Google'}</p>
                      <p className="text-xs text-slate-500 font-mono">{user.email}</p>
                    </div>
                  </div>
                  <button
                    onClick={handleSignOut}
                    className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-xl transition-colors cursor-pointer"
                    title="تسجيل الخروج"
                  >
                    <LogOut className="w-4 h-4" />
                  </button>
                </div>

                {/* Drive File Status */}
                <div className="p-4 rounded-2xl bg-teal-50/60 border border-teal-100 flex items-start gap-3">
                  <HardDrive className="w-5 h-5 text-teal-600 shrink-0 mt-0.5" />
                  <div className="text-xs text-slate-700 leading-relaxed flex-1">
                    <p className="font-semibold text-teal-900 mb-0.5">حالة ملف النسخة الاحتياطية على Google Drive:</p>
                    {cloudFileInfo ? (
                      <p className="text-slate-600">
                        تم العثور على النسخة الأخيرة: {cloudFileInfo.name} — آخر تحديث:{' '}
                        <span className="font-medium text-slate-900">
                          {new Date(cloudFileInfo.modifiedTime).toLocaleDateString(uiLocale(), {
                            year: 'numeric',
                            month: 'short',
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </p>
                    ) : (
                      <p className="text-slate-500">لم يتم حفظ أي نسخة احتياطية على حسابك بعد. اضغط أدناه لإنشاء أول نسخة.</p>
                    )}
                  </div>
                </div>

                {/* Backup password: Drive backups are encrypted with it */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-slate-700">كلمة مرور النسخة الاحتياطية</label>
                  <input
                    type="password"
                    value={backupPassword}
                    onChange={e => setBackupPassword(e.target.value)}
                    autoComplete="new-password"
                    placeholder="6 أحرف على الأقل"
                    className="w-full px-3 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                  <p className="text-[11px] text-slate-500">احفظها جيداً: بدونها لا يمكن استعادة النسخة. التطبيق لا يحفظها.</p>
                </div>

                {/* Actions Grid */}
                <div className="grid grid-cols-2 gap-3 pt-1">
                  <button
                    type="button"
                    onClick={handleBackupNow}
                    disabled={isDriveBusy || !passwordOk}
                    className="flex items-center justify-center gap-2 p-3.5 bg-teal-600 hover:bg-teal-700 active:scale-[0.98] text-white rounded-2xl font-semibold text-sm shadow-md shadow-teal-600/20 transition-all cursor-pointer disabled:opacity-60"
                  >
                    {isDriveBusy ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <CloudUpload className="w-4 h-4" />
                    )}
                    <span>حفظ نسخة احتياطية</span>
                  </button>

                  <button
                    type="button"
                    onClick={handlePrepareRestore}
                    disabled={isDriveBusy || !cloudFileInfo}
                    className="flex items-center justify-center gap-2 p-3.5 bg-white hover:bg-slate-50 active:scale-[0.98] text-slate-700 border border-slate-300 rounded-2xl font-semibold text-sm shadow-xs transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {isDriveBusy ? (
                      <Loader2 className="w-4 h-4 animate-spin text-teal-600" />
                    ) : (
                      <CloudDownload className="w-4 h-4 text-teal-600" />
                    )}
                    <span>استعادة النسخة السحابية</span>
                  </button>
                </div>
              </div>
            )}

            <div className="p-3 bg-slate-50 rounded-xl text-center">
              <p className="text-[11px] text-slate-400">
                🔒 تُشفَّر النسخة على جهازك (AES-256) قبل رفعها، ولا تُفتح إلا بكلمة المرور. النسخ القديمة غير المشفّرة ما زالت قابلة للاستعادة.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Explicit User Confirmation for Restore (Mandatory per Google Workspace Integration guidelines) */}
      <ConfirmModal
        isOpen={showRestoreConfirm}
        variant="warning"
        title="تأكيد استعادة النسخة الاحتياطية من Google Drive"
        description={`هل أنت متأكد من رغبتك في استعادة النسخة الاحتياطية؟ سيؤدي هذا الإجراء إلى استبدال البيانات الحالية على هذا الجهاز ببيانات النسخة السحابية (${pendingRestorePayload?.medications.length || 0} دواء و ${pendingRestorePayload?.doseLogs.length || 0} سجل جرعات) المحفوظة بتاريخ ${pendingRestorePayload?.exportedAt ? new Date(pendingRestorePayload.exportedAt).toLocaleDateString(uiLocale()) : ''}.`}
        confirmLabel="نعم، استعد البيانات الآن"
        cancelLabel="إلغاء الأمر"
        onConfirm={executeRestore}
        onCancel={() => {
          setShowRestoreConfirm(false);
          setPendingRestorePayload(null);
        }}
      />
    </>
  );
};
