import React from 'react';
import { 
  Pill, 
  Clock, 
  History, 
  ShieldAlert, 
  Layers, 
  Cloud, 
  Volume2, 
  VolumeX, 
  Plus,
  Bell
} from 'lucide-react';

export type ActiveTab = 'today' | 'history' | 'safety' | 'medications';

interface NavbarProps {
  activeTab: ActiveTab;
  onChangeTab: (tab: ActiveTab) => void;
  pendingDosesCount: number;
  safetyAlertsCount: number;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onOpenDriveModal: () => void;
  onOpenAddModal: () => void;
  isDriveConnected: boolean;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  onChangeTab,
  pendingDosesCount,
  safetyAlertsCount,
  soundEnabled,
  onToggleSound,
  onOpenDriveModal,
  onOpenAddModal,
  isDriveConnected,
}) => {
  return (
    <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-slate-200/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 sm:h-20 gap-4">
          {/* Logo & Brand */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 sm:w-12 sm:h-12 bg-gradient-to-tr from-teal-600 to-emerald-500 rounded-2xl flex items-center justify-center text-white shadow-md shadow-teal-600/20">
              <Pill className="w-5 h-5 sm:w-6 sm:h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base sm:text-lg font-black text-slate-900 tracking-tight">
                  تذكير الدواء الذكي
                </h1>
                <span className="hidden sm:inline-block text-[10px] font-bold px-2 py-0.5 rounded-full bg-teal-100 text-teal-800 font-sans">
                  MediRemind
                </span>
              </div>
              <p className="text-[11px] text-slate-500 hidden sm:block">
                مواعيد الجرعات • تتبع السجل • فحص التفاعلات • Google Drive
              </p>
            </div>
          </div>

          {/* Desktop Navigation Tabs */}
          <nav className="hidden md:flex items-center gap-1 p-1 bg-slate-100 rounded-2xl">
            <button
              onClick={() => onChangeTab('today')}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer relative ${
                activeTab === 'today'
                  ? 'bg-white text-teal-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Clock className="w-4 h-4 text-teal-600" />
              <span>جدول اليوم</span>
              {pendingDosesCount > 0 && (
                <span className="w-5 h-5 rounded-full bg-teal-600 text-white text-[10px] flex items-center justify-center font-mono font-bold">
                  {pendingDosesCount}
                </span>
              )}
            </button>

            <button
              onClick={() => onChangeTab('history')}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'history'
                  ? 'bg-white text-teal-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <History className="w-4 h-4 text-teal-600" />
              <span>سجل الجرعات</span>
            </button>

            <button
              onClick={() => onChangeTab('safety')}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer relative ${
                activeTab === 'safety'
                  ? 'bg-white text-teal-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <ShieldAlert className="w-4 h-4 text-amber-500" />
              <span>فحص التفاعلات</span>
              {safetyAlertsCount > 0 && (
                <span className="w-2 h-2 rounded-full bg-red-500 animate-ping absolute top-2 left-2" />
              )}
            </button>

            <button
              onClick={() => onChangeTab('medications')}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'medications'
                  ? 'bg-white text-teal-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Layers className="w-4 h-4 text-teal-600" />
              <span>خزانة الأدوية</span>
            </button>
          </nav>

          {/* Action buttons (Drive, Sound, Add) */}
          <div className="flex items-center gap-2">
            {/* Google Drive Status Button */}
            <button
              type="button"
              onClick={onOpenDriveModal}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                isDriveConnected
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
              title="مزامنة Google Drive"
            >
              <Cloud className={`w-4 h-4 ${isDriveConnected ? 'text-emerald-600' : 'text-slate-400'}`} />
              <span className="hidden sm:inline">
                {isDriveConnected ? 'Drive متصل' : 'Google Drive'}
              </span>
            </button>

            {/* Sound Toggle */}
            <button
              type="button"
              onClick={onToggleSound}
              className="p-2 rounded-xl text-slate-500 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
              title={soundEnabled ? 'كتم التنبيهات الصوتية' : 'تفعيل التنبيهات الصوتية'}
            >
              {soundEnabled ? (
                <Volume2 className="w-4 h-4 text-teal-600" />
              ) : (
                <VolumeX className="w-4 h-4 text-slate-400" />
              )}
            </button>

            {/* Add Medication Quick Button */}
            <button
              type="button"
              onClick={onOpenAddModal}
              className="flex items-center gap-1.5 px-3.5 py-2 bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold rounded-xl shadow-md shadow-teal-600/20 active:scale-[0.98] transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span className="hidden sm:inline">إضافة دواء</span>
            </button>
          </div>
        </div>

        {/* Mobile Navigation Tabs */}
        <div className="flex md:hidden items-center justify-around py-2 border-t border-slate-100 overflow-x-auto text-[11px]">
          <button
            onClick={() => onChangeTab('today')}
            className={`flex flex-col items-center gap-1 py-1 px-3 rounded-lg font-bold ${
              activeTab === 'today' ? 'text-teal-600' : 'text-slate-500'
            }`}
          >
            <Clock className="w-4 h-4" />
            <span>جدول اليوم</span>
          </button>
          <button
            onClick={() => onChangeTab('history')}
            className={`flex flex-col items-center gap-1 py-1 px-3 rounded-lg font-bold ${
              activeTab === 'history' ? 'text-teal-600' : 'text-slate-500'
            }`}
          >
            <History className="w-4 h-4" />
            <span>السجل</span>
          </button>
          <button
            onClick={() => onChangeTab('safety')}
            className={`flex flex-col items-center gap-1 py-1 px-3 rounded-lg font-bold ${
              activeTab === 'safety' ? 'text-teal-600' : 'text-slate-500'
            }`}
          >
            <ShieldAlert className="w-4 h-4" />
            <span>التفاعلات</span>
          </button>
          <button
            onClick={() => onChangeTab('medications')}
            className={`flex flex-col items-center gap-1 py-1 px-3 rounded-lg font-bold ${
              activeTab === 'medications' ? 'text-teal-600' : 'text-slate-500'
            }`}
          >
            <Layers className="w-4 h-4" />
            <span>الأدوية</span>
          </button>
        </div>
      </div>
    </header>
  );
};
