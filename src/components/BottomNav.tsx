import React from 'react';
import { 
  Clock, 
  History, 
  ShieldAlert, 
  Pill, 
  User as UserIcon 
} from 'lucide-react';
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
      icon: Clock,
      badge: pendingDosesCount > 0 ? pendingDosesCount : null,
      badgeColor: 'bg-teal-600 text-white',
    },
    {
      id: 'history' as MainTab,
      label: 'سجل الجرعات',
      icon: History,
      badge: null,
      badgeColor: '',
    },
    {
      id: 'safety' as MainTab,
      label: 'فحص التفاعلات',
      icon: ShieldAlert,
      badge: safetyAlertsCount > 0 ? '!' : null,
      badgeColor: 'bg-red-600 text-white animate-pulse',
    },
    {
      id: 'medications' as MainTab,
      label: 'أدويتي',
      icon: Pill,
      badge: medicationsCount > 0 ? medicationsCount : null,
      badgeColor: 'bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300',
    },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200/90 dark:border-slate-800 shadow-[0_-4px_20px_rgba(0,0,0,0.06)] dark:shadow-[0_-4px_20px_rgba(0,0,0,0.35)] pt-1.5 pb-[max(0.85rem,env(safe-area-inset-bottom,0px))] transition-colors">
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
                className={`relative flex flex-col items-center justify-center flex-1 py-1.5 px-1 sm:px-3 rounded-2xl transition-all cursor-pointer group select-none ${
                  isActive
                    ? 'text-[#1E88E5] dark:text-[#64B5F6] font-black'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-100 font-medium'
                }`}
              >
                {/* Active soft background pill matching primary light (#64B5F6) */}
                {isActive && (
                  <span className="absolute inset-x-1 sm:inset-x-2 inset-y-1 bg-[#64B5F6]/15 dark:bg-[#64B5F6]/20 rounded-2xl -z-10 transition-all duration-200" />
                )}

                {/* Tab Icon */}
                <div className="relative mb-0.5">
                  <Icon
                    className={`w-5 h-5 sm:w-5.5 sm:h-5.5 transition-transform duration-200 ${
                      isActive ? 'scale-110 text-[#1E88E5] dark:text-[#64B5F6] stroke-[2.5]' : 'group-hover:scale-105 stroke-[1.8]'
                    }`}
                  />

                  {/* Badge */}
                  {tab.badge && (
                    <span
                      className={`absolute -top-1.5 -left-2.5 min-w-[16px] h-4 px-1 rounded-full text-[10px] font-bold flex items-center justify-center font-mono ${tab.badgeColor}`}
                    >
                      {tab.badge}
                    </span>
                  )}
                </div>

                {/* Label */}
                <span className="text-[11px] sm:text-xs transition-colors duration-200 whitespace-nowrap">
                  {tab.label}
                </span>

                {/* Active dot indicator */}
                {isActive && (
                  <span className="w-1.5 h-1.5 bg-[#64B5F6] rounded-full mt-0.5 shadow-xs" />
                )}
              </button>
            );
          })}
        </div>
      </div>
    </nav>
  );
};
