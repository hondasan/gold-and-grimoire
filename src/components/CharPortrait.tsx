import React, { useState } from 'react';
import { CHARACTER_MAP } from '../data/characters';

interface CharPortraitProps {
  characterId: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  isDarkLord?: boolean;
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<CharPortraitProps['size']>, string> = {
  xs: 'w-8 h-8',
  sm: 'w-11 h-11',
  md: 'w-16 h-16',
  lg: 'w-24 h-28',
  xl: 'w-32 h-40',
};

export const CharPortrait: React.FC<CharPortraitProps> = ({
  characterId,
  size = 'md',
  isDarkLord = false,
  className = '',
}) => {
  const [imgError, setImgError] = useState(false);
  const preset = CHARACTER_MAP[characterId] ?? Object.values(CHARACTER_MAP)[0];
  const src = `${import.meta.env.BASE_URL}${preset.portraitPath}`;

  return (
    <div
      className={`relative overflow-hidden rounded-xl border-2 bg-slate-900 shrink-0 select-none ${
        SIZE_CLASSES[size]
      } ${isDarkLord ? 'animate-dark-aura border-purple-500' : 'border-white/70'} ${className}`}
      style={!isDarkLord ? { boxShadow: `0 4px 12px ${preset.accentColor}33` } : undefined}
    >
      {!imgError ? (
        <img
          src={src}
          alt={preset.name}
          className="w-full h-full object-cover object-top"
          onError={() => setImgError(true)}
          draggable={false}
        />
      ) : (
        <div
          className="w-full h-full flex flex-col items-center justify-center text-white font-bold"
          style={{
            background: `linear-gradient(135deg, #0f172a, ${preset.accentColor})`,
          }}
        >
          <span className="text-lg">{preset.name.slice(0, 1)}</span>
        </div>
      )}
      {isDarkLord && (
        <div className="absolute inset-0 bg-gradient-to-t from-purple-950/75 via-transparent to-red-900/20 pointer-events-none flex items-end justify-center pb-0.5">
          <span className="text-[9px] font-black tracking-wider text-purple-200 bg-purple-950/90 px-1 rounded">
            魔王
          </span>
        </div>
      )}
    </div>
  );
};
