import React from 'react';
import { CHARACTER_MAP } from '../data/characters';
import { JobId } from '../types/game';
import { CharacterPixelSprite } from './PixelSprites';

interface CharPortraitProps {
  characterId: string;
  jobId?: JobId;
  playerColor?: string;
  animated?: boolean;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  isDarkLord?: boolean;
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<CharPortraitProps['size']>, string> = {
  xs: 'w-8 h-8',
  sm: 'w-11 h-11',
  md: 'w-16 h-16',
  lg: 'w-24 h-24',
  xl: 'w-32 h-32',
};

const SPRITE_PX: Record<NonNullable<CharPortraitProps['size']>, number> = {
  xs: 26,
  sm: 36,
  md: 54,
  lg: 80,
  xl: 108,
};

export const CharPortrait: React.FC<CharPortraitProps> = ({
  characterId,
  jobId = 'WARRIOR',
  playerColor,
  animated = false,
  size = 'md',
  isDarkLord = false,
  className = '',
}) => {
  const preset = CHARACTER_MAP[characterId] ?? Object.values(CHARACTER_MAP)[0];
  const color = playerColor ?? preset.accentColor;

  return (
    <div
      className={`relative overflow-hidden rounded-xl border-2 bg-slate-950 shrink-0 select-none flex items-center justify-center ${
        SIZE_CLASSES[size]
      } ${isDarkLord ? 'animate-dark-aura border-purple-400' : 'border-white/85'} ${className}`}
      style={
        !isDarkLord
          ? {
              boxShadow: `inset 0 0 0 1px rgba(255,255,255,0.2), 0 4px 12px ${color}44`,
              background: `radial-gradient(circle at 50% 35%, ${color}33, #070b14 78%)`,
            }
          : undefined
      }
    >
      <CharacterPixelSprite
        characterId={preset.id}
        jobId={jobId}
        playerColor={color}
        isDarkLord={isDarkLord}
        animated={animated}
        size={SPRITE_PX[size]}
      />
      {isDarkLord && (
        <div className="absolute inset-x-0 bottom-0 bg-purple-950/90 pointer-events-none flex items-center justify-center py-0.5">
          <span className="font-dq text-[11px] font-black tracking-wider text-amber-300 leading-none">
            魔王
          </span>
        </div>
      )}
    </div>
  );
};
