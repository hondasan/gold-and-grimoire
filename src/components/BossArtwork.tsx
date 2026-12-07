import React, { useState } from 'react';
import { MonsterPixelSprite } from './PixelSprites';

interface BossArtworkProps {
  bossId?: string;
  spriteDefId?: string;
  name?: string;
  size?: 'board' | 'card' | 'cutin' | 'battle';
  className?: string;
}

const BOSS_FRAME_THEMES: Record<
  string,
  { border: string; glow: string; bg: string }
> = {
  fb_bahamut: {
    border: 'border-rose-400',
    glow: 'shadow-[0_0_24px_rgba(244,63,94,0.85)]',
    bg: 'from-rose-950 via-red-900 to-amber-950',
  },
  fb_destructor: {
    border: 'border-orange-500',
    glow: 'shadow-[0_0_24px_rgba(234,88,12,0.85)]',
    bg: 'from-stone-950 via-orange-950 to-purple-950',
  },
  fb_metal_emperor: {
    border: 'border-slate-200',
    glow: 'shadow-[0_0_24px_rgba(148,163,184,0.9)]',
    bg: 'from-slate-800 via-indigo-950 to-cyan-950',
  },
  fb_abyss_lord: {
    border: 'border-purple-400',
    glow: 'shadow-[0_0_24px_rgba(168,85,247,0.88)]',
    bg: 'from-slate-950 via-purple-950 to-rose-950',
  },
  fb_elsaria: {
    border: 'border-cyan-300',
    glow: 'shadow-[0_0_24px_rgba(34,211,238,0.88)]',
    bg: 'from-sky-950 via-cyan-900 to-indigo-950',
  },
  fb_indra: {
    border: 'border-amber-300',
    glow: 'shadow-[0_0_24px_rgba(250,204,21,0.9)]',
    bg: 'from-amber-950 via-yellow-900 to-slate-950',
  },
  fb_eldorado: {
    border: 'border-yellow-300',
    glow: 'shadow-[0_0_26px_rgba(234,179,8,0.92)]',
    bg: 'from-yellow-950 via-amber-900 to-emerald-950',
  },
  fb_leviathan: {
    border: 'border-sky-400',
    glow: 'shadow-[0_0_24px_rgba(56,189,248,0.88)]',
    bg: 'from-blue-950 via-cyan-950 to-slate-950',
  },
};

const SIZE_MAP = {
  board: { box: 'w-[76px] h-[76px] sm:w-[86px] sm:h-[86px]', px: 64, ring: 'border-[3px] rounded-2xl' },
  card: { box: 'w-14 h-14', px: 44, ring: 'border-2 rounded-xl' },
  cutin: { box: 'w-20 h-20 sm:w-24 sm:h-24', px: 76, ring: 'border-[3px] rounded-2xl' },
  battle: { box: 'w-36 h-36 sm:w-44 sm:h-44', px: 132, ring: 'border-4 rounded-3xl' },
} as const;

export const BossArtwork: React.FC<BossArtworkProps> = ({
  bossId,
  spriteDefId = 'm_ancient_dragon',
  name = 'フィールドボス',
  size = 'board',
  className = '',
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const theme = (bossId && BOSS_FRAME_THEMES[bossId]) || BOSS_FRAME_THEMES.fb_bahamut;
  const sz = SIZE_MAP[size];
  const imgSrc = bossId ? `${import.meta.env.BASE_URL}assets/bosses/${bossId}.jpg` : null;

  return (
    <div
      className={`animate-boss-float relative shrink-0 overflow-hidden bg-gradient-to-b ${theme.bg} ${sz.box} ${sz.ring} ${theme.border} ${theme.glow} flex items-center justify-center ${className}`}
    >
      {/* 高級感ある金の内枠＆魔力光 */}
      <div className="absolute inset-0 pointer-events-none ring-1 ring-inset ring-amber-200/60 rounded-[inherit]" />
      {imgSrc && !imgFailed ? (
        <img
          src={imgSrc}
          alt={name}
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover select-none"
          draggable={false}
        />
      ) : (
        <MonsterPixelSprite monsterId={spriteDefId} size={sz.px} />
      )}
      <div className="absolute inset-x-0 bottom-0 h-1/4 bg-gradient-to-t from-black/65 to-transparent pointer-events-none" />
      <span className="absolute top-1 left-1 px-1 py-0.2 rounded bg-black/75 border border-amber-300/70 text-[9px] font-dq font-black text-amber-300 leading-none shadow">
        👑BOSS
      </span>
    </div>
  );
};
