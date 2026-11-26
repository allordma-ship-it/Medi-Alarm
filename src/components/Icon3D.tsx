import React, { useId } from 'react';

/**
 * Glossy 3D-style icons (SVG gradients + highlights + soft shadow) in the
 * turquoise / coral / amber palette. Crisp at any size, no image files.
 */

type IconProps = { className?: string; title?: string };

const useIds = (...names: string[]) => {
  const base = useId().replace(/[^a-zA-Z0-9]/g, '');
  return Object.fromEntries(names.map(n => [n, `${n}${base}`])) as Record<string, string>;
};

const Svg: React.FC<React.PropsWithChildren<IconProps & { shadowId: string }>> = ({ className = 'w-6 h-6', title, shadowId, children }) => (
  <svg viewBox="0 0 64 64" className={className} role={title ? 'img' : undefined} aria-hidden={title ? undefined : true}>
    {title && <title>{title}</title>}
    <defs>
      <filter id={shadowId} x="-20%" y="-20%" width="140%" height="150%">
        <feDropShadow dx="0" dy="3" stdDeviation="2.2" floodColor="#00403e" floodOpacity="0.28" />
      </filter>
    </defs>
    <g filter={`url(#${shadowId})`}>{children}</g>
  </svg>
);

export const Calendar3D: React.FC<IconProps> = props => {
  const id = useIds('sh', 'body', 'top', 'gloss');
  return (
    <Svg {...props} shadowId={id.sh}>
      <defs>
        <linearGradient id={id.body} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFFFFF" />
          <stop offset="1" stopColor="#D7ECEA" />
        </linearGradient>
        <linearGradient id={id.top} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2BB3A8" />
          <stop offset="1" stopColor="#00796F" />
        </linearGradient>
      </defs>
      <rect x="8" y="12" width="48" height="44" rx="10" fill={`url(#${id.body})`} />
      <path d="M8 22a10 10 0 0 1 10-10h28a10 10 0 0 1 10 10v4H8z" fill={`url(#${id.top})`} />
      <rect x="18" y="6" width="6" height="12" rx="3" fill="#E9F5F4" stroke="#00796F" strokeWidth="1.5" />
      <rect x="40" y="6" width="6" height="12" rx="3" fill="#E9F5F4" stroke="#00796F" strokeWidth="1.5" />
      {[0, 1, 2].map(r =>
        [0, 1, 2, 3].map(c => (
          <rect key={`${r}${c}`} x={15 + c * 9} y={31 + r * 7.5} width="6" height="5" rx="1.6" fill={r === 1 && c === 2 ? '#E8704A' : '#9FD3CE'} />
        ))
      )}
      <path d="M12 16c6-3 30-3 40 0" stroke="#fff" strokeOpacity=".55" strokeWidth="2" fill="none" strokeLinecap="round" />
    </Svg>
  );
};

export const Clock3D: React.FC<IconProps> = props => {
  const id = useIds('sh', 'ring', 'face');
  return (
    <Svg {...props} shadowId={id.sh}>
      <defs>
        <linearGradient id={id.ring} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#4FD1C5" />
          <stop offset="1" stopColor="#00695F" />
        </linearGradient>
        <radialGradient id={id.face} cx="0.4" cy="0.35" r="0.75">
          <stop offset="0" stopColor="#FFFFFF" />
          <stop offset="1" stopColor="#D6EEEC" />
        </radialGradient>
      </defs>
      <circle cx="32" cy="33" r="25" fill={`url(#${id.ring})`} />
      <circle cx="32" cy="33" r="19" fill={`url(#${id.face})`} />
      {[0, 90, 180, 270].map(a => (
        <rect key={a} x="31" y="16.5" width="2" height="4" rx="1" fill="#5BAAA3" transform={`rotate(${a} 32 33)`} />
      ))}
      <path d="M32 33V21.5" stroke="#00574F" strokeWidth="3.2" strokeLinecap="round" />
      <path d="M32 33l8 5" stroke="#00574F" strokeWidth="3.2" strokeLinecap="round" />
      <circle cx="32" cy="33" r="2.6" fill="#E8704A" />
      <path d="M14 24a20 20 0 0 1 14-12" stroke="#fff" strokeOpacity=".7" strokeWidth="3" fill="none" strokeLinecap="round" />
    </Svg>
  );
};

export const Shield3D: React.FC<IconProps> = props => {
  const id = useIds('sh', 'body', 'rim');
  return (
    <Svg {...props} shadowId={id.sh}>
      <defs>
        <linearGradient id={id.body} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#4FD1C5" />
          <stop offset="1" stopColor="#00695F" />
        </linearGradient>
        <linearGradient id={id.rim} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#E6F7F5" />
          <stop offset="1" stopColor="#A7D8D3" />
        </linearGradient>
      </defs>
      <path d="M32 5l22 8v17c0 14-9.5 24-22 29C19.5 54 10 44 10 30V13z" fill={`url(#${id.rim})`} />
      <path d="M32 10l17 6.2V30c0 11-7.3 19.2-17 23.4C22.3 49.2 15 41 15 30V16.2z" fill={`url(#${id.body})`} />
      <path d="M23 31l6.5 6.5L42 25" stroke="#fff" strokeWidth="5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M19 19c4-2 9-3.5 13-4" stroke="#fff" strokeOpacity=".55" strokeWidth="2.5" fill="none" strokeLinecap="round" />
    </Svg>
  );
};

export const Capsule3D: React.FC<IconProps> = props => {
  const id = useIds('sh', 'a', 'b');
  return (
    <Svg {...props} shadowId={id.sh}>
      <defs>
        <linearGradient id={id.a} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#5ED6CB" />
          <stop offset="1" stopColor="#00796F" />
        </linearGradient>
        <linearGradient id={id.b} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFFFFF" />
          <stop offset="1" stopColor="#D3E6E5" />
        </linearGradient>
      </defs>
      <g transform="rotate(-40 32 32)">
        <path d="M32 21H19a11 11 0 0 0 0 22h13z" fill={`url(#${id.a})`} />
        <path d="M32 21h13a11 11 0 0 1 0 22H32z" fill={`url(#${id.b})`} />
        <path d="M14 26h16M34 26h14" stroke="#fff" strokeOpacity=".7" strokeWidth="2.6" strokeLinecap="round" />
        <path d="M32 21v22" stroke="#00574F" strokeOpacity=".25" strokeWidth="1.2" />
      </g>
    </Svg>
  );
};

export const Hourglass3D: React.FC<IconProps> = props => {
  const id = useIds('sh', 'cap', 'glass', 'sand');
  return (
    <Svg {...props} shadowId={id.sh}>
      <defs>
        <linearGradient id={id.cap} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#F6C36A" />
          <stop offset="1" stopColor="#C98A2E" />
        </linearGradient>
        <linearGradient id={id.glass} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#E6F7F5" stopOpacity=".95" />
          <stop offset="1" stopColor="#B9E2DE" stopOpacity=".95" />
        </linearGradient>
        <linearGradient id={id.sand} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#F2A65A" />
          <stop offset="1" stopColor="#D95D39" />
        </linearGradient>
      </defs>
      <path d="M20 12h24c0 10-8 14-8 20s8 10 8 20H20c0-10 8-14 8-20s-8-10-8-20z" fill={`url(#${id.glass})`} stroke="#7BBDB6" strokeWidth="1.5" />
      <path d="M24.5 19h15c-1.5 4-6 6.5-7.5 9.5-1.5-3-6-5.5-7.5-9.5z" fill={`url(#${id.sand})`} />
      <path d="M22 50c1-5 6-8 10-9 4 1 9 4 10 9z" fill={`url(#${id.sand})`} />
      <path d="M32 31v9" stroke="#D95D39" strokeWidth="1.5" strokeDasharray="1.5 2" />
      <rect x="15" y="7" width="34" height="6" rx="3" fill={`url(#${id.cap})`} />
      <rect x="15" y="51" width="34" height="6" rx="3" fill={`url(#${id.cap})`} />
      <path d="M23 16c1 4 3 6 5 8" stroke="#fff" strokeOpacity=".8" strokeWidth="2" fill="none" strokeLinecap="round" />
    </Svg>
  );
};

export const AlarmClock3D: React.FC<IconProps> = props => {
  const id = useIds('sh', 'ring', 'face', 'bell');
  return (
    <Svg {...props} shadowId={id.sh}>
      <defs>
        <linearGradient id={id.ring} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#6EE0D3" />
          <stop offset="1" stopColor="#00796F" />
        </linearGradient>
        <radialGradient id={id.face} cx="0.4" cy="0.35" r="0.75">
          <stop offset="0" stopColor="#FFFFFF" />
          <stop offset="1" stopColor="#E0F2F0" />
        </radialGradient>
        <linearGradient id={id.bell} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#7FE3D7" />
          <stop offset="1" stopColor="#1B9A8E" />
        </linearGradient>
      </defs>
      <circle cx="17" cy="13" r="8" fill={`url(#${id.bell})`} />
      <circle cx="47" cy="13" r="8" fill={`url(#${id.bell})`} />
      <path d="M17 54l-4 5M47 54l4 5" stroke="#00695F" strokeWidth="4" strokeLinecap="round" />
      <circle cx="32" cy="35" r="22" fill={`url(#${id.ring})`} />
      <circle cx="32" cy="35" r="16.5" fill={`url(#${id.face})`} />
      <path d="M32 35V24.5M32 35l7 4" stroke="#00574F" strokeWidth="3" strokeLinecap="round" />
      <circle cx="32" cy="35" r="2.4" fill="#E8704A" />
      <path d="M16 28a17 17 0 0 1 11-10" stroke="#fff" strokeOpacity=".7" strokeWidth="2.6" fill="none" strokeLinecap="round" />
    </Svg>
  );
};

export const Gear3D: React.FC<IconProps> = props => {
  const id = useIds('sh', 'body', 'hub');
  const teeth = Array.from({ length: 8 }, (_, i) => i * 45);
  return (
    <Svg {...props} shadowId={id.sh}>
      <defs>
        <linearGradient id={id.body} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#5ED6CB" />
          <stop offset="1" stopColor="#00695F" />
        </linearGradient>
        <radialGradient id={id.hub} cx="0.4" cy="0.35" r="0.8">
          <stop offset="0" stopColor="#FFFFFF" />
          <stop offset="1" stopColor="#CFE9E6" />
        </radialGradient>
      </defs>
      {teeth.map(a => (
        <rect key={a} x="27" y="6" width="10" height="12" rx="3" fill={`url(#${id.body})`} transform={`rotate(${a} 32 32)`} />
      ))}
      <circle cx="32" cy="32" r="19" fill={`url(#${id.body})`} />
      <circle cx="32" cy="32" r="8.5" fill={`url(#${id.hub})`} />
      <path d="M18 24a16 16 0 0 1 10-9" stroke="#fff" strokeOpacity=".6" strokeWidth="2.6" fill="none" strokeLinecap="round" />
    </Svg>
  );
};

export const Speaker3D: React.FC<IconProps & { muted?: boolean }> = ({ muted, ...props }) => {
  const id = useIds('sh', 'body', 'cone');
  return (
    <Svg {...props} shadowId={id.sh}>
      <defs>
        <linearGradient id={id.body} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#5ED6CB" />
          <stop offset="1" stopColor="#00695F" />
        </linearGradient>
        <linearGradient id={id.cone} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFFFFF" />
          <stop offset="1" stopColor="#CFE9E6" />
        </linearGradient>
      </defs>
      <path d="M8 25a4 4 0 0 1 4-4h8l13-10v42L20 43h-8a4 4 0 0 1-4-4z" fill={`url(#${id.body})`} />
      <path d="M12 25h7v14h-7z" fill={`url(#${id.cone})`} opacity=".9" />
      {muted ? (
        <path d="M41 24l14 16M55 24L41 40" stroke="#E8704A" strokeWidth="5" strokeLinecap="round" />
      ) : (
        <>
          <path d="M40 23a13 13 0 0 1 0 18" stroke={`url(#${id.body})`} strokeWidth="5" fill="none" strokeLinecap="round" />
          <path d="M46 16a22 22 0 0 1 0 32" stroke={`url(#${id.body})`} strokeWidth="5" fill="none" strokeLinecap="round" />
        </>
      )}
      <path d="M22 18l7-5" stroke="#fff" strokeOpacity=".6" strokeWidth="2.4" strokeLinecap="round" />
    </Svg>
  );
};

export const Chart3D: React.FC<IconProps> = props => {
  const id = useIds('sh', 'a', 'b', 'base');
  return (
    <Svg {...props} shadowId={id.sh}>
      <defs>
        <linearGradient id={id.a} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#5ED6CB" />
          <stop offset="1" stopColor="#00796F" />
        </linearGradient>
        <linearGradient id={id.b} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#F7A486" />
          <stop offset="1" stopColor="#D95D39" />
        </linearGradient>
        <linearGradient id={id.base} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFFFFF" />
          <stop offset="1" stopColor="#CFE9E6" />
        </linearGradient>
      </defs>
      <rect x="6" y="48" width="52" height="8" rx="4" fill={`url(#${id.base})`} />
      <rect x="11" y="32" width="10" height="17" rx="3" fill={`url(#${id.a})`} />
      <rect x="27" y="22" width="10" height="27" rx="3" fill={`url(#${id.a})`} />
      <rect x="43" y="12" width="10" height="37" rx="3" fill={`url(#${id.b})`} />
      <path d="M13 34v6M29 24v10M45 14v12" stroke="#fff" strokeOpacity=".55" strokeWidth="2.2" strokeLinecap="round" />
    </Svg>
  );
};

export const Funnel3D: React.FC<IconProps> = props => {
  const id = useIds('sh', 'body');
  return (
    <Svg {...props} shadowId={id.sh}>
      <defs>
        <linearGradient id={id.body} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#5ED6CB" />
          <stop offset="1" stopColor="#00695F" />
        </linearGradient>
      </defs>
      <path d="M8 12a4 4 0 0 1 4-4h40a4 4 0 0 1 3 6.6L38 34v16a3 3 0 0 1-1.6 2.6l-8 4A3 3 0 0 1 24 54V34L5 14.6A4 4 0 0 1 8 12z" fill={`url(#${id.body})`} />
      <path d="M13 13h36" stroke="#fff" strokeOpacity=".6" strokeWidth="2.6" strokeLinecap="round" />
    </Svg>
  );
};

export const Bell3D: React.FC<IconProps> = props => {
  const id = useIds('sh', 'body', 'clap');
  return (
    <Svg {...props} shadowId={id.sh}>
      <defs>
        <linearGradient id={id.body} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#F6C36A" />
          <stop offset="1" stopColor="#C98A2E" />
        </linearGradient>
        <linearGradient id={id.clap} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#5ED6CB" />
          <stop offset="1" stopColor="#00796F" />
        </linearGradient>
      </defs>
      <circle cx="32" cy="53" r="6" fill={`url(#${id.clap})`} />
      <path d="M32 7a4 4 0 0 1 4 4v1.5c8 2 13 9 13 17.5v10l5 6v3H10v-3l5-6V30c0-8.5 5-15.5 13-17.5V11a4 4 0 0 1 4-4z" fill={`url(#${id.body})`} />
      <path d="M20 30c0-6 3-11 8-13" stroke="#fff" strokeOpacity=".65" strokeWidth="2.8" fill="none" strokeLinecap="round" />
    </Svg>
  );
};

export const Cloud3D: React.FC<IconProps> = props => {
  const id = useIds('sh', 'body');
  return (
    <Svg {...props} shadowId={id.sh}>
      <defs>
        <linearGradient id={id.body} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFFFFF" />
          <stop offset="1" stopColor="#B9E2DE" />
        </linearGradient>
      </defs>
      <path d="M18 50a12 12 0 0 1-1.5-23.9A16 16 0 0 1 47 22a13 13 0 0 1-1 28z" fill={`url(#${id.body})`} stroke="#5BAAA3" strokeWidth="1.5" />
      <path d="M22 30a10 10 0 0 1 9-8" stroke="#fff" strokeWidth="3" fill="none" strokeLinecap="round" />
    </Svg>
  );
};

export const Warning3D: React.FC<IconProps> = props => {
  const id = useIds('sh', 'body');
  return (
    <Svg {...props} shadowId={id.sh}>
      <defs>
        <linearGradient id={id.body} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#F7A486" />
          <stop offset="1" stopColor="#D95D39" />
        </linearGradient>
      </defs>
      <path d="M28.5 9.5a4 4 0 0 1 7 0l22 39a4 4 0 0 1-3.5 6H10a4 4 0 0 1-3.5-6z" fill={`url(#${id.body})`} />
      <path d="M32 24v14" stroke="#fff" strokeWidth="5.5" strokeLinecap="round" />
      <circle cx="32" cy="46" r="3.4" fill="#fff" />
      <path d="M25 17l4-7" stroke="#fff" strokeOpacity=".6" strokeWidth="2.4" strokeLinecap="round" />
    </Svg>
  );
};
