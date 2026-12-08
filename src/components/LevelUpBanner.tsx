import React from 'react';
import { Award, Sparkles, Star, Swords, Zap } from 'lucide-react';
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

  // CPUは画面上部にコンパクト表示（クリックで即スキップ可）
  if (!isHumanPlayer) {
    return (
      <div className="fixed inset-x-0 top-20 z-60 flex justify-center px-3 pointer-events-none">
        <div
          role="button"
          tabIndex={0}
          onClick={onDismiss}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') onDismiss();
          }}
          className="pointer-events-auto dq-window-gold animate-level-up relative max-w-md w-full rounded-xl px-4 py-2.5 flex items-center gap-3 overflow-hidden cursor-pointer"
        >
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_25%_50%,rgba(212,175,55,0.22),transparent_65%)] pointer-events-none" />
          <div
            className="relative shrink-0 rounded-lg p-0.5 ring-2 ring-[#d4af37]"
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
              <Sparkles className="w-4 h-4 text-amber-300 shrink-0" />
              <span className="font-dq font-black text-sm text-[#fde68a] tabular-nums">
                {info.playerName} Lv.{info.oldLevel} → Lv.{info.newLevel}
              </span>
              {info.powerDelta > 0 && (
                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-amber-400 text-slate-950 font-black text-[11px] tabular-nums">
                  <Swords className="w-3 h-3" />+{info.powerDelta}
                </span>
              )}
            </div>
            <div className="flex flex-wrap gap-1 text-xs">
              {chips
                .filter(([, , v]) => v > 0)
                .map(([label, , v]) => (
                  <span
                    key={label}
                    className="px-1.5 py-0.5 rounded bg-[#0b1120] border border-[#d4af37]/40 text-emerald-300 font-bold text-[11px] tabular-nums"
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

  // 人間プレイヤー時：白フラッシュを廃止し穏やかな暗幕＋ゴールド祝賀ウィンドウ（クリック／Spaceで即時スキップ可）
  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onDismiss}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') onDismiss();
      }}
      className="fixed inset-0 z-60 bg-slate-950/75 flex items-center justify-center p-3 cursor-pointer"
    >
      {/* 回転する黄金サンバースト後光 */}
      <div
        className="fixed left-1/2 top-1/2 w-[560px] h-[560px] sm:w-[760px] sm:h-[760px] rounded-full pointer-events-none animate-dq-sunburst opacity-75"
        style={{
          background:
            'repeating-conic-gradient(from 0deg, rgba(212,175,55,0.24) 0deg 14deg, transparent 14deg 28deg)',
          maskImage: 'radial-gradient(circle, black 20%, transparent 72%)',
          WebkitMaskImage: 'radial-gradient(circle, black 20%, transparent 72%)',
        }}
      />

      {/* 星＆紙吹雪バースト */}
      <div className="fixed left-1/2 top-1/2 pointer-events-none">
        {CONFETTI_PARTICLES.map((p, idx) => (
          <span
            key={idx}
            className="absolute font-black text-xl sm:text-2xl animate-dq-confetti"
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

      {/* メイン祝賀ウィンドウ */}
      <div className="dq-window-gold animate-pop-bounce relative max-w-lg w-full rounded-2xl px-5 py-6 text-center space-y-4 overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_20%,rgba(212,175,55,0.24),transparent_68%)] pointer-events-none" />

        <div className="relative flex flex-col items-center gap-2">
          <div className="inline-flex items-center gap-2 px-4 py-1 rounded-full bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-500 text-slate-950 font-dq font-black text-sm shadow-lg">
            <Sparkles className="w-4 h-4" />
            <span>LEVEL UP</span>
            <Sparkles className="w-4 h-4" />
          </div>

          <div className="relative my-1">
            <div
              className="w-24 h-24 rounded-2xl border-2 border-[#d4af37] shadow-[0_0_24px_rgba(212,175,55,0.55)] flex items-center justify-center animate-dq-hero-jump"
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
            <Star className="w-6 h-6 text-yellow-300 fill-yellow-300 absolute -top-2 -right-2" />
          </div>

          <h2 className="font-dq font-black text-xl sm:text-2xl text-[#fde68a] itadaki-num-shadow">
            {info.playerName} は レベルが あがった！
          </h2>

          <div className="flex flex-wrap items-center justify-center gap-2">
            <span className="font-dq px-3.5 py-1 rounded-lg bg-amber-400 text-slate-950 font-black text-base shadow tabular-nums">
              Lv.{info.oldLevel} → Lv.{info.newLevel}
            </span>
            {info.powerDelta > 0 && (
              <span className="inline-flex items-center gap-1 font-dq px-3 py-1 rounded-lg bg-[#0b1120] border-2 border-[#d4af37] text-[#fde68a] font-black text-sm tabular-nums">
                <Swords className="w-4 h-4" />
                強さ +{info.powerDelta}
              </span>
            )}
            {info.awakenedStat && (
              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-gradient-to-r from-rose-600 to-amber-500 text-white font-bold text-xs shadow">
                <Zap className="w-3.5 h-3.5" />
                かいしんの成長 ({info.awakenedStat})
              </span>
            )}
          </div>
        </div>

        {/* ステータス成長チップ */}
        <div className="relative grid grid-cols-2 sm:grid-cols-5 gap-2">
          {chips
            .filter(([, , v]) => v > 0)
            .map(([label, jp, v, cls], idx) => (
              <div
                key={label}
                className={`animate-dq-stat-pop rounded-xl bg-[#0b1120] border px-2 py-2 ${cls}`}
                style={{ animationDelay: `${80 + idx * 80}ms` }}
              >
                <div className="text-xs text-slate-300 font-bold">{jp}</div>
                <div className="font-dq font-black text-lg tabular-nums">
                  {label} +{v}
                </div>
              </div>
            ))}
        </div>

        {info.unlockedJobNames.length > 0 && (
          <div className="relative dq-window rounded-xl p-3 border-sky-400 bg-sky-950/60 space-y-1">
            <div className="inline-flex items-center gap-1.5 text-xs text-sky-300 font-bold">
              <Award className="w-4 h-4" />
              あらたな転職先がひらかれた！
            </div>
            <div className="font-dq text-base font-black text-white">
              「{info.unlockedJobNames.join(' / ')}」に転職可能！
            </div>
          </div>
        )}

        <div className="relative text-xs text-[#fde68a]/90 font-bold pt-1">
          クリック・タップ・Space でとじる
        </div>
      </div>
    </div>
  );
};
