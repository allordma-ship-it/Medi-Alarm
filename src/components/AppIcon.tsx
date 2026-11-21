import React, { useState } from 'react';

interface AppIconProps {
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl';
  className?: string;
  withShadow?: boolean;
}

/**
 * App brand badge: heart + two capsules + ECG pulse on a navy squircle.
 * Uses the vector icon (crisp at every size); falls back to the PNG.
 */
export const AppIcon: React.FC<AppIconProps> = ({
  size = 'md',
  className = '',
  withShadow = true,
}) => {
  const [useFallback, setUseFallback] = useState(false);

  const sizeClasses = {
    xs: 'w-6 h-6',
    sm: 'w-8 h-8',
    md: 'w-10 h-10',
    lg: 'w-14 h-14',
    xl: 'w-20 h-20',
    '2xl': 'w-28 h-28',
  }[size];

  return (
    <div
      className={`relative inline-flex items-center justify-center shrink-0 select-none ${sizeClasses} ${
        withShadow ? 'drop-shadow-sm' : ''
      } ${className}`}
    >
      {/* Light mode: bright blue squircle that matches the primary colour */}
      <img
        src={useFallback ? '/assets/app_icon.png' : '/assets/app_icon_blue.svg'}
        alt="شعار تذكير الدواء"
        onError={() => setUseFallback(true)}
        className="w-full h-full object-contain dark:hidden"
        draggable={false}
      />
      {/* Night mode: navy squircle that blends with the dark surfaces */}
      <img
        src={useFallback ? '/assets/app_icon.png' : '/assets/app_icon.svg'}
        alt="شعار تذكير الدواء"
        onError={() => setUseFallback(true)}
        className="w-full h-full object-contain hidden dark:block"
        draggable={false}
      />
    </div>
  );
};
