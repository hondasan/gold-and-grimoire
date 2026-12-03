import React from 'react';
import { Sparkles } from 'lucide-react';
import { LevelUpBannerInfo } from '../types/game';
import { CharPortrait } from './CharPortrait';

interface LevelUpBannerProps {
  info: LevelUpBannerInfo;
}

export const LevelUpBanner: React.FC<LevelUpBannerProps> = ({ info }) => {
  const chips: [string, number][] = [
    ['HP', info.dHp],
    ['AT', info.dAt],
    ['DF', info.dDf],
    ['MG', info.dMg],
    ['SP', info.dSp],
  ];

  return (
    <div className="fixed inset-x-0 top-24 sm:top-28 z-[65] pointer-events-none flex justify-center px-3">
      <div className="dq-window-gold animate-level-up relative max-w-xl w-full rounded-xl px-5 py-4 flex items-center gap-4 overflow-hidden">
        {/* ゴールド放射フラッシュ背景 */}
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_50%,rgba(251,191,36,0.22),transparent_65%)] pointer-events-none" />

        <div
          className="relative shrink-0 rounded-xl p-1 ring-2 ring-amber-300 shadow-lg"
          style={{ backgroundColor: info.playerColor }}
        >
          <CharPortrait
            characterId={info.characterId}
            playerColor={info.playerColor}
            size="md"
            animated
            className="rounded-lg"
          />
        </div>

        <div className="relative min-w-0 flex-1 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 font-dq font-black text-base sm:text-lg tracking-wider text-amber-300 drop-shadow">
              <Sparkles className="w-4 h-4 text-amber-300 animate-spin" />
              {info.playerName} は レベルが あがった！
            </span>
            <span className="font-dq px-2.5 py-0.5 rounded bg-amber-400 text-slate-950 font-black text-xs shadow">
              Lv.{info.oldLevel} → Lv.{info.newLevel}
            </span>
            {info.awakenedStat && (
              <span className="font-dq px-2 py-0.5 rounded bg-gradient-to-r from-rose-500 to-amber-500 text-white font-black text-[11px] shadow">
                ⚡かいしん成長 ({info.awakenedStat})
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-black">
            {chips
              .filter(([, v]) => v > 0)
              .map(([label, v]) => (
                <span
                  key={label}
                  className="font-dq px-1.5 py-0.5 rounded bg-slate-900 border border-amber-400/50 text-emerald-300"
                >
                  {label}+{v}
                </span>
              ))}
            {info.powerDelta > 0 && (
              <span className="font-dq px-2 py-0.5 rounded bg-amber-500/20 border border-amber-400 text-amber-200">
                ⚔強さ +{info.powerDelta}
              </span>
            )}
          </div>

          {info.unlockedJobNames.length > 0 && (
            <div className="font-dq text-[11px] font-black text-sky-300 bg-sky-500/15 border border-sky-400/50 rounded px-2 py-0.5 inline-block">
              🎖 新しい職業「{info.unlockedJobNames.join(' / ')}」に転職できるようになった！
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
