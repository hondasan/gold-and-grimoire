import React from 'react';
import { FieldBossPixelSprite } from './FieldBossPixelSprite';

interface BossArtworkProps {
  bossId?: string;
  spriteDefId?: string;
  name?: string;
  size?: 'board' | 'card' | 'cutin' | 'battle';
  className?: string;
}

const BOSS_FRAME_THEMES: Record<
  string,
  { border: string; glow: string; bg: string; dropGlow: string }
> = {
  fb_bahamut: {
    border: 'border-rose-400',
    glow: 'shadow-[0_0_24px_rgba(244,63,94,0.85)]',
    bg: 'from-rose-950 via-red-900 to-amber-950',
    dropGlow: 'drop-shadow-[0_0_12px_rgba(244,63,94,0.9)] drop-shadow-[0_6px_8px_rgba(0,0,0,0.9)]',
  },
  fb_destructor: {
    border: 'border-orange-500',
    glow: 'shadow-[0_0_24px_rgba(234,88,12,0.85)]',
    bg: 'from-stone-950 via-orange-950 to-purple-950',
    dropGlow: 'drop-shadow-[0_0_12px_rgba(249,115,22,0.9)] drop-shadow-[0_6px_8px_rgba(0,0,0,0.9)]',
  },
  fb_metal_emperor: {
    border: 'border-slate-200',
    glow: 'shadow-[0_0_24px_rgba(148,163,184,0.9)]',
    bg: 'from-slate-800 via-indigo-950 to-cyan-950',
    dropGlow: 'drop-shadow-[0_0_12px_rgba(226,232,240,0.95)] drop-shadow-[0_6px_8px_rgba(0,0,0,0.9)]',
  },
  fb_abyss_lord: {
    border: 'border-purple-400',
    glow: 'shadow-[0_0_24px_rgba(168,85,247,0.88)]',
    bg: 'from-slate-950 via-purple-950 to-rose-950',
    dropGlow: 'drop-shadow-[0_0_12px_rgba(168,85,247,0.9)] drop-shadow-[0_6px_8px_rgba(0,0,0,0.9)]',
  },
  fb_elsaria: {
    border: 'border-cyan-300',
    glow: 'shadow-[0_0_24px_rgba(34,211,238,0.88)]',
    bg: 'from-sky-950 via-cyan-900 to-indigo-950',
    dropGlow: 'drop-shadow-[0_0_12px_rgba(34,211,238,0.92)] drop-shadow-[0_6px_8px_rgba(0,0,0,0.9)]',
  },
  fb_indra: {
    border: 'border-amber-300',
    glow: 'shadow-[0_0_24px_rgba(250,204,21,0.9)]',
    bg: 'from-amber-950 via-yellow-900 to-slate-950',
    dropGlow: 'drop-shadow-[0_0_12px_rgba(250,204,21,0.95)] drop-shadow-[0_6px_8px_rgba(0,0,0,0.9)]',
  },
  fb_eldorado: {
    border: 'border-yellow-300',
    glow: 'shadow-[0_0_26px_rgba(234,179,8,0.92)]',
    bg: 'from-yellow-950 via-amber-900 to-emerald-950',
    dropGlow: 'drop-shadow-[0_0_14px_rgba(250,204,21,0.95)] drop-shadow-[0_6px_8px_rgba(0,0,0,0.9)]',
  },
  fb_leviathan: {
    border: 'border-sky-400',
    glow: 'shadow-[0_0_24px_rgba(56,189,248,0.88)]',
    bg: 'from-blue-950 via-cyan-950 to-slate-950',
    dropGlow: 'drop-shadow-[0_0_12px_rgba(56,189,248,0.92)] drop-shadow-[0_6px_8px_rgba(0,0,0,0.9)]',
  },
};

const SIZE_MAP = {
  board: { px: 88 },
  battle: { px: 148 },
  card: { box: 'w-14 h-14', px: 48, ring: 'border-2 rounded-xl' },
  cutin: { box: 'w-20 h-20 sm:w-24 sm:h-24', px: 80, ring: 'border-[3px] rounded-2xl' },
} as const;

export const BossArtwork: React.FC<BossArtworkProps> = ({
  bossId,
  name = 'フィールドボス',
  size = 'board',
  className = '',
}) => {
  const theme = (bossId && BOSS_FRAME_THEMES[bossId]) || BOSS_FRAME_THEMES.fb_bahamut;

  // 盤面と戦闘画面では四角枠を排し、他キャラ・通常モンスターと同じく透過大型ドット絵で世界観を統一
  if (size === 'board' || size === 'battle') {
    const px = SIZE_MAP[size].px;
    return (
      <div
        className={`animate-boss-float relative shrink-0 flex items-center justify-center ${
          size === 'battle' ? 'p-1' : ''
        } ${className}`}
        title={name}
      >
        <FieldBossPixelSprite
          bossId={bossId}
          size={px}
          className={theme.dropGlow}
        />
      </div>
    );
  }

  const sz = SIZE_MAP[size];
  return (
    <div
      className={`animate-boss-float relative shrink-0 overflow-hidden bg-gradient-to-b ${theme.bg} ${sz.box} ${sz.ring} ${theme.border} ${theme.glow} flex items-center justify-center ${className}`}
      title={name}
    >
      <div className="absolute inset-0 pointer-events-none ring-1 ring-inset ring-amber-200/50 rounded-[inherit]" />
      <FieldBossPixelSprite
        bossId={bossId}
        size={sz.px}
        className="drop-shadow-[0_4px_6px_rgba(0,0,0,0.85)]"
      />
      <span className="absolute top-0.5 left-0.5 px-1 rounded bg-black/80 border border-amber-300/70 text-[8px] font-dq font-black text-amber-300 leading-tight shadow">
        👑BOSS
      </span>
    </div>
  );
};
