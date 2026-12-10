import React, { useEffect } from 'react';
import { JobId, LevelUpBannerInfo } from '../types/game';

interface LevelUpBannerProps {
  info: LevelUpBannerInfo;
  jobId?: JobId;
  isHumanPlayer: boolean;
  onDismiss: () => void;
}

export const LevelUpBanner: React.FC<LevelUpBannerProps> = ({
  info,
  isHumanPlayer,
  onDismiss,
}) => {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.code === 'Space' || e.code === 'Enter' || e.code === 'Escape') {
        e.preventDefault();
        onDismiss();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onDismiss]);

  const statGains = [
    info.dHp > 0 ? `HP +${info.dHp}` : null,
    info.dAt > 0 ? `ちから +${info.dAt}` : null,
    info.dDf > 0 ? `まもり +${info.dDf}` : null,
    info.dMg > 0 ? `まりょく +${info.dMg}` : null,
    info.dSp > 0 ? `すばやさ +${info.dSp}` : null,
  ].filter((s): s is string => Boolean(s));

  return (
    <div
      data-dq-overlay="levelup"
      className="fixed inset-x-0 bottom-20 sm:bottom-24 z-60 flex justify-center px-3 pointer-events-none"
    >
      <div
        role="button"
        tabIndex={0}
        onClick={onDismiss}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') {
            e.preventDefault();
            onDismiss();
          }
        }}
        className={`pointer-events-auto ${
          isHumanPlayer ? 'dq-window-gold' : 'dq-window'
        } animate-pop-bounce max-w-lg w-full rounded-xl px-4 py-3.5 font-dq text-sm sm:text-base leading-relaxed space-y-1.5 cursor-pointer shadow-2xl`}
      >
        <div className="font-black text-[#fde68a] tabular-nums">
          ▶ {info.playerName} は レベル {info.newLevel} に あがった！
        </div>
        {statGains.length > 0 && (
          <div className="text-slate-100 font-bold text-xs sm:text-sm tabular-nums pl-4">
            {statGains.join(' / ')}
          </div>
        )}
        {info.unlockedJobNames.length > 0 && (
          <div className="text-[#fde68a] font-bold text-xs sm:text-sm">
            ▶ 「{info.unlockedJobNames.join('・')}」に てんしょく できるようになった！
          </div>
        )}
      </div>
    </div>
  );
};
