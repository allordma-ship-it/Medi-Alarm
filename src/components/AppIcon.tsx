import React, { useState } from 'react';

interface AppIconProps {
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl';
  className?: string;
  withShadow?: boolean;
}

export const AppIcon: React.FC<AppIconProps> = ({
  size = 'md',
  className = '',
  withShadow = true,
}) => {
  const [imgError, setImgError] = useState(false);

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
        withShadow ? 'drop-shadow-md' : ''
      } ${className}`}
    >
      {!imgError ? (
        <img
          src="/assets/app_icon_clean.png"
          alt="شعار تذكير الدواء"
          onError={() => setImgError(true)}
          className="w-full h-full object-contain filter drop-shadow-xs"
        />
      ) : (
        /* Vector fallback matching the exact squircle (#11827e) and two-tone capsule (#58d1c2 & #ffffff) */
        <svg
          viewBox="0 0 100 100"
          className="w-full h-full"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          {/* Samsung One UI Green Squircle */}
          <rect
            x="2"
            y="2"
            width="96"
            height="96"
            rx="30"
            fill="#11827e"
          />
          {/* Diagonal 45-degree capsule */}
          <g transform="rotate(-45 50 50)">
            {/* White bottom-left half */}
            <path
              d="M34 36 C34 27.2 41.2 20 50 20 C58.8 20 66 27.2 66 36 L66 50 L34 50 Z"
              fill="#ffffff"
            />
            {/* Mint top-right half (#58d1c2) */}
            <path
              d="M34 50 L66 50 L66 64 C66 72.8 58.8 80 50 80 C41.2 80 34 72.8 34 64 Z"
              fill="#58d1c2"
            />
            {/* Fine divider line between halves */}
            <line
              x1="34"
              y1="50"
              x2="66"
              y2="50"
              stroke="#0f6f6b"
              strokeWidth="0.8"
              opacity="0.3"
            />
          </g>
        </svg>
      )}
    </div>
  );
};
