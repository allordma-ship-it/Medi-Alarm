import { Capacitor } from '@capacitor/core';
import React from 'react';
import { Cloud, Volume2, VolumeX, Settings } from 'lucide-react';
import type { UserProfile } from '../types/medication';
import { AppIcon } from './AppIcon';
import { Cloud3D, Gear3D, Speaker3D } from './Icon3D';

interface TopHeaderProps {
  userProfile: UserProfile;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onOpenDriveModal: () => void;
  isDriveConnected: boolean;
  onOpenImagePreview?: () => void;
  onOpenSettings?: () => void;
}

export const TopHeader: React.FC<TopHeaderProps> = ({
  userProfile,
  soundEnabled,
  onToggleSound,
  onOpenDriveModal,
  isDriveConnected,
  onOpenImagePreview,
  onOpenSettings,
}) => {
  return (
    <header className="sticky top-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200/90 dark:border-slate-800 px-4 sm:px-8 pt-[max(0.75rem,env(safe-area-inset-top,0px))] pb-3 text-slate-800 dark:text-slate-100 shadow-xs transition-colors">
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-3">
        {/* App Title & App Icon */}
        <div className="flex items-center gap-3">
          {/* App Official Icon */}
          <AppIcon size="md" />

          <h1 className="text-base sm:text-lg font-black text-slate-900 dark:text-white tracking-tight">
            منبه الأدوية
          </h1>
        </div>

        {/* Quick Tools */}
        <div className="flex items-center gap-2">
          {/* Google Drive Status Button (web only; the Android app backs up to a file in settings) */}
          {!Capacitor.isNativePlatform() && (
          <button
            type="button"
            onClick={onOpenDriveModal}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
              isDriveConnected
                ? 'bg-[#3DB8AE]/15 dark:bg-[#3DB8AE]/20 text-chip-fg border-[#3DB8AE]/30 hover:bg-[#3DB8AE]/25'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-200'
            }`}
            title="مزامنة Google Drive"
          >
            <Cloud3D className="w-5 h-5" />
            <span className="hidden sm:inline">
              {isDriveConnected ? 'Drive متصل' : 'نسخ احتياطي'}
            </span>
          </button>
          )}

          {/* Sound Toggle Button */}
          <button
            type="button"
            onClick={onToggleSound}
            className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 transition-colors cursor-pointer"
            title={soundEnabled ? 'كتم التنبيهات الصوتية' : 'تفعيل التنبيهات الصوتية'}
          >
            {soundEnabled ? (
              <Speaker3D className="w-6 h-6" />
            ) : (
              <Speaker3D muted className="w-6 h-6" />
            )}
          </button>

          {/* Settings Button to open Account */}
          {onOpenSettings && (
            <button
              type="button"
              onClick={onOpenSettings}
              className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 transition-all cursor-pointer hover:rotate-45"
              title="إعدادات الحساب"
            >
              <Gear3D className="w-6 h-6" />
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
