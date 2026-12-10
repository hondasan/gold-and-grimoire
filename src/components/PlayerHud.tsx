import React, { useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Crown,
  Heart,
  Skull,
  Swords,
} from 'lucide-react';
import { JOBS } from '../data/jobs';
import { calculatePlayerAssetBreakdown } from '../engine/economy';
import {
  calculateCombatPower,
  getEffectiveStats,
  getPlayerJobLevel,
  getPowerRank,
} from '../engine/rpg';
import { GameState, SuitMark } from '../types/game';
import { CharPortrait } from './CharPortrait';
import { CoffinPixelSprite } from './PixelSprites';

export interface PlayerImpactBadge {
  id: string;
  playerId: string;
  text: string;
  color: string;
}

interface PlayerHudProps {
  state: GameState;
  myPlayerId: string | null;
  playerImpacts?: PlayerImpactBadge[];
  onInspectPlayer: (playerId: string) => void;
}

const MARK_BADGES: { mark: SuitMark; symbol: string; color: string }[] = [
  { mark: 'SPADE', symbol: '♠', color: 'text-slate-100' },
  { mark: 'HEART', symbol: '♥', color: 'text-rose-400' },
  { mark: 'DIAMOND', symbol: '♦', color: 'text-sky-400' },
  { mark: 'CLUB', symbol: '♣', color: 'text-emerald-400' },
];

export const PlayerHud: React.FC<PlayerHudProps> = ({
  state,
  myPlayerId,
  playerImpacts = [],
  onInspectPlayer,
}) => {
  const [mobileExpanded, setMobileExpanded] = useState(false);
  const [desktopExpanded, setDesktopExpanded] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1280 : true,
  );

  const currentPlayer = state.players[state.currentPlayerIndex];
  const refPlayerId =
    myPlayerId ?? state.players.find((p) => !p.isCpu)?.id ?? state.players[0]?.id;

  const netWorths = Object.fromEntries(
    state.players.map((p) => [p.id, calculatePlayerAssetBreakdown(state, p.id).total]),
  );
  const sortedIds = [...state.players]
    .sort((a, b) => netWorths[b.id] - netWorths[a.id])
    .map((p) => p.id);

  const myPlayer = state.players.find((p) => p.id === refPlayerId) ?? state.players[0];
  const myPower = myPlayer ? calculateCombatPower(myPlayer) : 0;

  return (
    <>
      {/* スマホ縦画面専用：固定高さ h-[52px] コンパクトバー（全員展開はオーバーレイ） */}
      <div className="sm:hidden relative h-[52px] shrink-0 bg-[#0b1120] border-b border-[#d4af37]/60 px-2 flex items-center gap-1.5 z-20">
        {myPlayer && (() => {
          const myWorth = netWorths[myPlayer.id] ?? 0;
          const myRank = sortedIds.indexOf(myPlayer.id) + 1;
          const myRankInfo = getPowerRank(myPower);
          const isMyCur = myPlayer.id === currentPlayer?.id;
          return (
            <>
              <button
                type="button"
                onClick={() => onInspectPlayer(myPlayer.id)}
                className={`flex-1 h-[40px] rounded-lg overflow-hidden border flex items-center justify-between px-2 gap-2 text-left bg-[#131c31] ${
                  isMyCur ? 'border-[#d4af37] ring-1 ring-[#d4af37]/70' : 'border-slate-700'
                }`}
              >
                <div className="flex items-center gap-1.5 min-w-0">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0 border border-white/80"
                    style={{ backgroundColor: myPlayer.color }}
                  />
                  <span className="text-xs font-bold text-white truncate max-w-[74px]">
                    {myPlayer.name}
                  </span>
                  <span className="px-1.5 py-0.5 rounded bg-slate-900 border border-[#d4af37]/50 text-[#fde68a] text-[11px] font-bold tabular-nums shrink-0">
                    Lv{myPlayer.level}
                  </span>
                  <span className={`px-1.5 py-0.5 rounded text-[11px] font-bold tabular-nums shrink-0 ${myRankInfo.badgeClass}`}>
                    {myRank}位
                  </span>
                </div>
                <div className="flex items-baseline gap-2 shrink-0 tabular-nums">
                  <span className="font-dq text-sm font-black text-white min-w-[54px] text-right">
                    {myPlayer.cash.toLocaleString()}G
                  </span>
                  <span className="font-dq text-sm font-black text-[#fde68a] min-w-[60px] text-right">
                    総{myWorth.toLocaleString()}
                  </span>
                </div>
              </button>
              <button
                type="button"
                onClick={() => setMobileExpanded((v) => !v)}
                className="shrink-0 h-[40px] px-2.5 rounded-lg bg-[#131c31] border border-[#d4af37]/60 text-[#fde68a] text-xs font-bold flex items-center gap-1 cursor-pointer"
                title="全員のステータスを表示"
              >
                <span>全員</span>
                {mobileExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </button>
            </>
          );
        })()}

        {/* スマホ展開時：盤面上オーバーレイ（盤面高さを一切変えない） */}
        {mobileExpanded && (
          <div className="absolute top-full left-1.5 right-1.5 mt-1 z-30 dq-window-gold rounded-xl p-2 grid grid-cols-2 gap-1.5 shadow-2xl">
            {state.players.map((p) => {
              const worth = netWorths[p.id] ?? 0;
              const power = calculateCombatPower(p);
              const eff = getEffectiveStats(p);
              const rankNum = sortedIds.indexOf(p.id) + 1;
              const isCur = p.id === currentPlayer?.id;
              return (
                <button
                  key={`mexp_${p.id}`}
                  type="button"
                  onClick={() => {
                    onInspectPlayer(p.id);
                    setMobileExpanded(false);
                  }}
                  className={`rounded-lg overflow-hidden border text-left bg-[#131c31] p-1.5 space-y-1 ${
                    p.isEliminated ? 'opacity-45' : ''
                  } ${isCur ? 'border-[#d4af37]' : 'border-slate-700'}`}
                >
                  <div className="flex items-center justify-between gap-1 text-xs font-bold text-white">
                    <span className="flex items-center gap-1 truncate">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: p.color }}
                      />
                      <span className="truncate">{p.name}</span>
                    </span>
                    <span className="text-[11px] text-[#fde68a] tabular-nums shrink-0">
                      {rankNum}位
                    </span>
                  </div>
                  <div className="flex items-baseline justify-between font-dq text-sm font-black tabular-nums">
                    <span className="text-white">{p.cash.toLocaleString()}G</span>
                    <span className="text-[#fde68a]">{worth.toLocaleString()}G</span>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-slate-300 tabular-nums">
                    <span>Lv{p.level} / 戦{power}</span>
                    <span className="text-emerald-300">HP {eff.hp}/{eff.maxHp}</span>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* PC・iPad：スリム折りたたみ対応HUD（z-20、iPad幅では初期コンパクト） */}
      {!desktopExpanded ? (
        <div className="hidden sm:flex items-center gap-1.5 absolute bottom-3 right-3 z-20 pointer-events-auto">
          {myPlayer && (
            <button
              type="button"
              onClick={() => onInspectPlayer(myPlayer.id)}
              className="dq-window-gold min-h-[44px] rounded-xl px-3 py-1.5 flex items-center gap-2.5 text-left cursor-pointer hover:brightness-110 transition"
              title="クリックして詳細ステータスを表示"
            >
              <span
                className="w-3 h-3 rounded-full shrink-0 border border-white/80"
                style={{ backgroundColor: myPlayer.color }}
              />
              <div className="flex items-center gap-2 text-xs font-bold text-white">
                <span className="truncate max-w-[80px]">{myPlayer.name}</span>
                <span className="px-1.5 py-0.5 rounded bg-slate-900 border border-[#d4af37]/50 text-[#fde68a] tabular-nums">
                  {sortedIds.indexOf(myPlayer.id) + 1}位
                </span>
                <span className="font-dq text-sm text-[#fde68a] font-black tabular-nums">
                  総{(netWorths[myPlayer.id] ?? 0).toLocaleString()}G
                </span>
              </div>
            </button>
          )}
          <button
            type="button"
            onClick={() => setDesktopExpanded(true)}
            className="dq-window-gold min-h-[44px] px-3 rounded-xl text-xs font-bold text-[#fde68a] flex items-center gap-1 cursor-pointer hover:brightness-110 transition"
            title="全員のステータスを展開"
          >
            <span>全員</span>
            <ChevronUp className="w-4 h-4" />
          </button>
        </div>
      ) : (
        <div className="hidden sm:flex flex-col gap-1.5 absolute bottom-3 right-3 z-20 w-[252px] pointer-events-auto">
          <div className="flex items-center justify-between px-1">
            <span className="px-2 py-0.5 rounded bg-[#0b1120]/90 border border-[#d4af37]/40 text-xs font-bold text-[#fde68a]">
              プレイヤー状況
            </span>
            <button
              type="button"
              onClick={() => setDesktopExpanded(false)}
              className="min-h-[32px] px-2.5 rounded-lg bg-[#0b1120]/95 hover:bg-slate-800 border border-[#d4af37]/50 text-xs font-bold text-slate-200 flex items-center gap-1 cursor-pointer"
              title="プレイヤーカードをたたむ"
            >
              <span>たたむ</span>
              <ChevronDown className="w-3.5 h-3.5" />
            </button>
          </div>
          {state.players.map((p) => {
          const isCurrent = p.id === currentPlayer?.id;
          const isMe = p.id === myPlayerId;
          const worth = netWorths[p.id] ?? 0;
          const rankIdx = sortedIds.indexOf(p.id);
          const power = calculateCombatPower(p);
          const eff = getEffectiveStats(p);
          const hpRatio = Math.max(0, Math.min(100, Math.round((eff.hp / Math.max(1, eff.maxHp)) * 100)));
          const { rank: pRank, badgeClass } = getPowerRank(power);
          const activeImpacts = playerImpacts.filter((imp) => imp.playerId === p.id);
          const isDown = !p.isEliminated && (p.downTurns > 0 || p.stats.hp <= 0);

          return (
            <div key={p.id} className="relative flex items-center">
              {/* プレイヤー別イベント影響バッジ（穏やかな表示） */}
              {activeImpacts.length > 0 && (
                <div className="absolute -top-3.5 right-1 z-30 flex items-center gap-1 pointer-events-none">
                  {activeImpacts.slice(-2).map((imp) => (
                    <span
                      key={imp.id}
                      style={{ borderColor: imp.color, color: imp.color }}
                      className="px-2 py-0.5 rounded-full bg-[#0b1120] border text-[11px] font-bold whitespace-nowrap shadow-lg tabular-nums"
                    >
                      {imp.text}
                    </span>
                  ))}
                </div>
              )}

              <button
                type="button"
                onClick={() => onInspectPlayer(p.id)}
                className={`w-full text-left transition-transform duration-150 ease-out hover:-translate-x-1 cursor-pointer ${
                  p.isEliminated ? 'opacity-45 grayscale' : ''
                }`}
              >
                <div
                  className={`rounded-xl overflow-hidden border-2 bg-[#0b1120] shadow-[0_6px_18px_rgba(0,0,0,0.72)] ${
                    isCurrent
                      ? 'border-[#d4af37] ring-2 ring-amber-400/50'
                      : 'border-[#d4af37]/45 hover:border-[#d4af37]'
                  }`}
                >
                  {/* 1層目：順位・顔・名前・4マーク・手番 */}
                  <div className="bg-[#131c31] px-2 py-1 flex items-center justify-between gap-1.5 border-b border-[#d4af37]/30">
                    <div className="flex items-center gap-1.5 min-w-0">
                      {isCurrent && (
                        <ChevronRight className="w-4 h-4 text-amber-300 shrink-0 -ml-0.5" />
                      )}
                      <span
                        className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[11px] font-bold shrink-0 tabular-nums ${
                          rankIdx === 0
                            ? 'bg-amber-400 text-slate-950'
                            : 'bg-slate-800 text-slate-200'
                        }`}
                      >
                        {rankIdx === 0 && <Crown className="w-3 h-3" />}
                        {rankIdx + 1}位
                      </span>
                      {isDown ? (
                        <div
                          className="w-6 h-6 rounded border border-rose-400/80 bg-slate-950 flex items-center justify-center shrink-0"
                          title="棺桶（休み）"
                        >
                          <CoffinPixelSprite size={18} ribbonColor={p.color} floatingSoul={false} />
                        </div>
                      ) : (
                        <CharPortrait
                          characterId={p.characterId}
                          jobId={p.jobId}
                          playerColor={p.color}
                          isDarkLord={p.darkLordTurns > 0}
                          size="xs"
                          className="!w-6 !h-6 rounded border border-[#d4af37]/70 shrink-0"
                        />
                      )}
                      <span className="text-xs font-bold text-white truncate">
                        {p.name}
                      </span>
                      {isMe && (
                        <span className="px-1 rounded bg-amber-400 text-slate-950 text-[11px] font-black shrink-0">
                          YOU
                        </span>
                      )}
                      {p.darkLordTurns > 0 && (
                        <span title="魔王降臨中" className="shrink-0">
                          <Skull className="w-3.5 h-3.5 text-fuchsia-300" />
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-0.5 shrink-0 bg-slate-950/80 px-1.5 py-0.5 rounded border border-[#d4af37]/35">
                      {MARK_BADGES.map((mb) => (
                        <span
                          key={mb.mark}
                          className={`text-xs leading-none ${
                            p.marks.includes(mb.mark) ? mb.color + ' font-black' : 'text-slate-700'
                          }`}
                        >
                          {mb.symbol}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* 2層目：現金・総資産（大文字） */}
                  <div
                    style={{ backgroundColor: `${p.color}dd` }}
                    className="px-2.5 py-1 flex items-baseline justify-between font-dq font-black text-white itadaki-num-shadow tabular-nums"
                  >
                    <div className="flex items-baseline gap-1 min-w-[88px]">
                      <span className="font-sans text-[11px] text-white/90 font-bold">現金</span>
                      <span className="text-sm sm:text-base tracking-tight">
                        {p.cash.toLocaleString()}
                      </span>
                    </div>
                    <div className="flex items-baseline gap-1 min-w-[96px] justify-end">
                      <span className="font-sans text-[11px] text-amber-100 font-bold">総資産</span>
                      <span className="text-sm sm:text-base text-[#fde68a] tracking-tight">
                        {worth.toLocaleString()}
                      </span>
                    </div>
                  </div>

                  {/* 3層目：職Lv・戦闘力ランク・HPプログレスバー */}
                  <div className="bg-[#0b1120] px-2 py-1 flex items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-1.5 min-w-0">
                      {p.masteredJobs.includes(p.jobId) ? (
                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-amber-400/20 border border-amber-400/50 text-amber-200 font-bold truncate max-w-[120px]">
                          <span className="truncate">★{JOBS[p.jobId].name}</span>
                          <span className="tabular-nums shrink-0 text-amber-300">Lv{p.level}</span>
                        </span>
                      ) : (
                        <span className="text-slate-200 font-bold truncate max-w-[120px]">
                          {JOBS[p.jobId].name}{' '}
                          <span className="text-amber-300 tabular-nums">
                            JLv{getPlayerJobLevel(p)}
                          </span>{' '}
                          <span className="text-slate-400 tabular-nums">Lv{p.level}</span>
                        </span>
                      )}
                      <span
                        className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[11px] font-bold tabular-nums shrink-0 ${badgeClass}`}
                      >
                        <Swords className="w-3 h-3" />
                        {power}[{pRank}]
                      </span>
                    </div>

                    <div className="flex items-center gap-1 shrink-0 w-[84px]">
                      <Heart className="w-3 h-3 text-emerald-400 shrink-0" />
                      <div className="flex-1 h-2 bg-slate-800 rounded-full overflow-hidden border border-slate-700">
                        <div
                          className={`h-full transition-[width] duration-200 ${
                            hpRatio <= 30 ? 'bg-rose-500' : 'bg-emerald-400'
                          }`}
                          style={{ width: `${hpRatio}%` }}
                        />
                      </div>
                      <span className="text-[11px] font-bold text-emerald-300 tabular-nums min-w-[24px] text-right">
                        {eff.hp}
                      </span>
                    </div>
                  </div>
                </div>
              </button>
            </div>
          );
        })}
        </div>
      )}
    </>
  );
};
