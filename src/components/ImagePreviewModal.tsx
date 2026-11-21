import React from 'react';
import { X, User } from 'lucide-react';

interface ImagePreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  imageUrl?: string;
  userName: string;
}

export const ImagePreviewModal: React.FC<ImagePreviewModalProps> = ({
  isOpen,
  onClose,
  imageUrl,
  userName,
}) => {
  if (!isOpen) return null;

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div 
        className="relative max-w-lg w-full bg-slate-900 rounded-3xl p-4 shadow-2xl border border-white/10 flex flex-col items-center"
        onClick={e => e.stopPropagation()}
      >
        <div className="w-full flex items-center justify-between pb-3 px-2 border-b border-white/10 text-white">
          <span className="font-bold text-sm">صورة الملف الشخصي{userName ? ` - ${userName}` : ''}</span>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full bg-white/10 hover:bg-white/20 transition-colors text-white cursor-pointer"
            title="إغلاق"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="py-6 flex items-center justify-center w-full">
          {imageUrl ? (
            <img
              src={imageUrl}
              alt={userName}
              className="max-h-[70vh] w-auto max-w-full rounded-2xl object-contain shadow-2xl border border-white/20"
            />
          ) : (
            <div className="w-48 h-48 rounded-full bg-emerald-700 text-white flex flex-col items-center justify-center text-4xl font-black border-4 border-emerald-500 shadow-xl">
              <span>{userName ? userName.charAt(0) : '؟'}</span>
              <span className="text-xs font-normal mt-2 text-emerald-200">لا توجد صورة شخصية</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
