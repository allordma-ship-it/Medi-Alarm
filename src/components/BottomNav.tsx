import React from 'react';
import { Calendar3D, Capsule3D, Clock3D, Shield3D } from './Icon3D';
import type { UserProfile } from '../types/medication';

export type MainTab = 'today' | 'history' | 'safety' | 'medications' | 'account';

interface BottomNavProps {
  activeTab: MainTab;
  onChangeTab: (tab: MainTab) => void;
  pendingDosesCount: number;
  safetyAlertsCount: number;
  medicationsCount: number;
  userProfile: UserProfile;
}

export const BottomNav: React.FC<BottomNavProps> = ({
  activeTab,
  onChangeTab,
  pendingDosesCount,
  safetyAlertsCount,
  medicationsCount,
  userProfile,
}) => {
  const tabs = [
    {
      id: 'today' as MainTab,
      label: 'جدول اليوم',
      icon: Calendar3D,
      badge: pendingDosesCount > 0 ? pendingDosesCount : null,
      badgeColor: 'bg-teal-600 text-white',
    },
    {
      id: 'history' as MainTab,
      label: 'سجل الجرعات',
      icon: Clock3D,
      badge: null,
      badgeColor: '',
    },
    {
      id: 'safety' as MainTab,
      label: 'فحص التفاعلات',
      icon: Shield3D,
      badge: safetyAlertsCount > 0 ? '!' : null,
      badgeColor: 'bg-red-600 text-white',
    },
    {
      id: 'medications' as MainTab,
      label: 'أدويتي',
      icon: Capsule3D,
      badge: medicationsCount > 0 ? medicationsCount : null,
      badgeColor: 'bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300',
    },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md rounded-t-3xl border-t border-white dark:border-slate-800 shadow-[0_-6px_24px_rgba(0,80,78,0.12)] dark:shadow-[0_-4px_20px_rgba(0,0,0,0.35)] pt-1.5 pb-[max(0.85rem,env(safe-area-inset-bottom,0px))] transition-colors">
      <div className="max-w-3xl mx-auto px-2 sm:px-4">
        <div className="flex items-center justify-around h-16 sm:h-18">
          {tabs.map(tab => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;

            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onChangeTab(tab.id)}
                className={`relative flex flex-col items-center justify-center flex-1 mx-0.5 py-1.5 px-1 sm:px-3 rounded-2xl transition-all duration-200 cursor-pointer group select-none ${
                  isActive
                    ? 'nav-3d-active text-white font-black'
                    : 'text-slate-600 dark:text-slate-300 font-semibold hover:bg-chip'
                }`}
              >
                {/* 3D icon */}
                <div className="relative mb-0.5">
                  <Icon className={`w-7 h-7 transition-transform duration-200 ${isActive ? 'scale-110' : 'group-hover:scale-105'}`} />

                  {tab.badge && (
                    <span
                      className={`absolute -top-1.5 -left-2.5 min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-bold flex items-center justify-center font-mono ring-2 ring-white dark:ring-slate-900 shadow-sm ${tab.badgeColor}`}
                    >
                      {tab.badge}
                    </span>
                  )}
                </div>

                <span className="text-[11px] sm:text-xs whitespace-nowrap">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </nav>
  );
};
