import React from 'react';

interface AppIconProps {
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl';
  className?: string;
  withShadow?: boolean;
}

/**
 * App brand badge: 3D white heart with a pulse line and a waving hand,
 * full-bleed on turquoise (same artwork as the launcher icon).
 */
export const AppIcon: React.FC<AppIconProps> = ({
  size = 'md',
  className = '',
  withShadow = true,
}) => {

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
      <img
        src="/assets/app_icon.png"
        alt="شعار منبه الأدوية"
        className="w-full h-full object-cover rounded-[24%]"
        draggable={false}
      />
    </div>
  );
};
