import React from 'react';
import { Sparkles, Star } from 'lucide-react';
import { JobId, LevelUpBannerInfo } from '../types/game';
import { CharPortrait } from './CharPortrait';
import { CharacterPixelSprite } from './PixelSprites';

interface LevelUpBannerProps {
  info: LevelUpBannerInfo;
  jobId?: JobId;
  isHumanPlayer: boolean;
  onDismiss: () => void;
}

const CONFETTI_PARTICLES: { tx: string; ty: string; color: string; delay: string; symbol: string }[] = [
  { tx: '-180px', ty: '-120px', color: '#fde047', delay: '0ms', symbol: '★' },
  { tx: '175px', ty: '-130px', color: '#38bdf8', delay: '30ms', symbol: '✦' },
  { tx: '-210px', ty: '20px', color: '#fb7185', delay: '60ms', symbol: '◆' },
  { tx: '215px', ty: '10px', color: '#4ade80', delay: '40ms', symbol: '★' },
  { tx: '-130px', ty: '-170px', color: '#facc15', delay: '80ms', symbol: '✧' },
  { tx: '125px', ty: '-165px', color: '#c084fc', delay: '20ms', symbol: '★' },
  { tx: '-90px', ty: '120px', color: '#fbbf24', delay: '90ms', symbol: '✦' },
  { tx: '95px', ty: '115px', color: '#f472b6', delay: '70ms', symbol: '◆' },
  { tx: '-240px', ty: '-60px', color: '#fde047', delay: '110ms', symbol: '✧' },
  { tx: '240px', ty: '-55px', color: '#60a5fa', delay: '100ms', symbol: '★' },
  { tx: '0px', ty: '-185px', color: '#fef08a', delay: '50ms', symbol: '✦' },
  { tx: '-160px', ty: '95px', color: '#34d399', delay: '120ms', symbol: '★' },
  { tx: '160px', ty: '95px', color: '#fb923c', delay: '130ms', symbol: '✧' },
  { tx: '-55px', ty: '-150px', color: '#f87171', delay: '60ms', symbol: '◆' },
  { tx: '60px', ty: '-155px', color: '#fde047', delay: '75ms', symbol: '★' },
  { tx: '-200px', ty: '-150px', color: '#38bdf8', delay: '140ms', symbol: '✦' },
];

export const LevelUpBanner: React.FC<LevelUpBannerProps> = ({
  info,
  jobId = 'WARRIOR',
  isHumanPlayer,
  onDismiss,
}) => {
  const chips: [string, string, number, string][] = [
    ['HP', 'さいだいHP', info.dHp, 'text-emerald-300 border-emerald-400/70'],
    ['AT', 'こうげき力', info.dAt, 'text-rose-300 border-rose-400/70'],
    ['DF', 'しゅび力', info.dDf, 'text-sky-300 border-sky-400/70'],
    ['MG', 'まりょく', info.dMg, 'text-purple-300 border-purple-400/70'],
    ['SP', 'すばやさ', info.dSp, 'text-amber-300 border-amber-400/70'],
  ];

  // CPUはテンポを重視し画面上部にコンパクト表示
  if (!isHumanPlayer) {
    return (
      <div className="fixed inset-x-0 top-20 z-[65] pointer-events-none flex justify-center px-3">
        <div className="dq-window-gold animate-level-up relative max-w-md w-full rounded-xl px-4 py-2.5 flex items-center gap-3 overflow-hidden">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_25%_50%,rgba(251,191,36,0.22),transparent_65%)] pointer-events-none" />
          <div
            className="relative shrink-0 rounded-lg p-0.5 ring-2 ring-amber-300"
            style={{ backgroundColor: info.playerColor }}
          >
            <CharPortrait
              characterId={info.characterId}
              jobId={jobId}
              playerColor={info.playerColor}
              size="sm"
              animated
              className="rounded"
            />
          </div>
          <div className="relative min-w-0 flex-1 space-y-1">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="font-dq font-black text-xs sm:text-sm text-amber-300">
                ✨ {info.playerName} Lv.{info.oldLevel} → Lv.{info.newLevel}
              </span>
              {info.powerDelta > 0 && (
                <span className="font-dq px-1.5 py-0.5 rounded bg-amber-400 text-slate-950 font-black text-[10px]">
                  ⚔強さ+{info.powerDelta}
                </span>
              )}
            </div>
            <div className="flex flex-wrap gap-1 text-[10px]">
              {chips
                .filter(([, , v]) => v > 0)
                .map(([label, , v]) => (
                  <span
                    key={label}
                    className="font-dq px-1 rounded bg-slate-900 border border-white/30 text-emerald-300 font-black"
                  >
                    {label}+{v}
                  </span>
                ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // 人間プレイヤー時は中央で黄金サンバースト＋紙吹雪＋数値連続ポップの超派手フル演出！
  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onDismiss}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') onDismiss();
      }}
      className="fixed inset-0 z-[75] bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-3 cursor-pointer"
    >
      {/* 一瞬の白い画面フラッシュ */}
      <div className="fixed inset-0 bg-amber-100 pointer-events-none animate-dq-flash" />

      {/* 回転する黄金サンバースト後光 */}
      <div
        className="fixed left-1/2 top-1/2 w-[560px] h-[560px] sm:w-[760px] sm:h-[760px] rounded-full pointer-events-none animate-dq-sunburst opacity-80"
        style={{
          background:
            'repeating-conic-gradient(from 0deg, rgba(251,191,36,0.28) 0deg 14deg, transparent 14deg 28deg)',
          maskImage: 'radial-gradient(circle, black 20%, transparent 72%)',
          WebkitMaskImage: 'radial-gradient(circle, black 20%, transparent 72%)',
        }}
      />

      {/* 星＆紙吹雪バーストパーティクル */}
      <div className="fixed left-1/2 top-1/2 pointer-events-none">
        {CONFETTI_PARTICLES.map((p, idx) => (
          <span
            key={idx}
            className="absolute font-black text-xl sm:text-2xl animate-dq-confetti drop-shadow-[0_0_8px_rgba(255,255,255,0.8)]"
            style={
              {
                color: p.color,
                animationDelay: p.delay,
                '--tx': p.tx,
                '--ty': p.ty,
              } as React.CSSProperties
            }
          >
            {p.symbol}
          </span>
        ))}
      </div>

      {/* メインのドラクエ風ゴールド祝賀ウィンドウ */}
      <div className="dq-window-gold animate-pop-bounce relative max-w-lg w-full rounded-2xl px-5 py-6 text-center space-y-4 overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_20%,rgba(251,191,36,0.28),transparent_68%)] pointer-events-none" />

        <div className="relative flex flex-col items-center gap-2">
          <div className="inline-flex items-center gap-2 px-4 py-1 rounded-full bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-500 text-slate-950 font-dq font-black text-xs sm:text-sm shadow-lg">
            <Sparkles className="w-4 h-4 animate-spin" />
            <span>LEVEL UP !!</span>
            <Sparkles className="w-4 h-4 animate-spin" />
          </div>

          <div className="relative my-1">
            <div
              className="w-24 h-24 rounded-2xl border-2 border-amber-300 shadow-[0_0_28px_rgba(251,191,36,0.75)] flex items-center justify-center animate-dq-hero-jump"
              style={{ backgroundColor: `${info.playerColor}33` }}
            >
              <CharacterPixelSprite
                characterId={info.characterId}
                jobId={jobId}
                playerColor={info.playerColor}
                animated
                size={74}
              />
            </div>
            <Star className="w-6 h-6 text-yellow-300 fill-yellow-300 absolute -top-2 -right-2 animate-bounce" />
          </div>

          <h2 className="font-dq font-black text-xl sm:text-2xl text-amber-200 itadaki-num-shadow">
            {info.playerName} は レベルが あがった！
          </h2>

          <div className="flex flex-wrap items-center justify-center gap-2">
            <span className="font-dq px-3.5 py-1 rounded-lg bg-amber-400 text-slate-950 font-black text-base shadow">
              Lv.{info.oldLevel} → Lv.{info.newLevel}
            </span>
            {info.powerDelta > 0 && (
              <span className="font-dq px-3 py-1 rounded-lg bg-slate-900 border-2 border-amber-400 text-amber-200 font-black text-sm">
                ⚔ 強さ +{info.powerDelta}
              </span>
            )}
            {info.awakenedStat && (
              <span className="font-dq px-3 py-1 rounded-lg bg-gradient-to-r from-rose-600 to-amber-500 text-white font-black text-xs shadow animate-pulse">
                ⚡ かいしんの成長 ({info.awakenedStat})！
              </span>
            )}
          </div>
        </div>

        {/* 順番にポンポン弾け上がるステータス成長チップ */}
        <div className="relative grid grid-cols-2 sm:grid-cols-5 gap-2">
          {chips
            .filter(([, , v]) => v > 0)
            .map(([label, jp, v, cls], idx) => (
              <div
                key={label}
                className={`animate-dq-stat-pop rounded-xl bg-slate-900/95 border px-2 py-2 ${cls}`}
                style={{ animationDelay: `${120 + idx * 110}ms` }}
              >
                <div className="font-dq text-[10px] text-slate-300">{jp}</div>
                <div className="font-dq font-black text-base sm:text-lg">
                  {label} +{v}
                </div>
              </div>
            ))}
        </div>

        {info.unlockedJobNames.length > 0 && (
          <div className="relative dq-window rounded-xl p-3 border-sky-400 bg-sky-950/60 space-y-1 animate-pop-bounce">
            <div className="font-dq text-xs text-sky-300 font-black">
              🎖 あらたな 転職先が ひらかれた！
            </div>
            <div className="font-dq text-sm sm:text-base font-black text-white">
              「{info.unlockedJobNames.join(' / ')}」に 転職できるぞ！
            </div>
          </div>
        )}

        <div className="relative font-dq text-xs text-amber-300/90 animate-pulse pt-1">
          ▼ クリック または タップで とじる
        </div>
      </div>
    </div>
  );
};
