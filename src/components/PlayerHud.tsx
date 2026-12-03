import React, { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { JOBS } from '../data/jobs';
import { calculatePlayerAssetBreakdown } from '../engine/economy';
import { calculateCombatPower, getEffectiveStats, getPowerRank } from '../engine/rpg';
import { GameState, SuitMark } from '../types/game';
import { CharPortrait } from './CharPortrait';

interface PlayerHudProps {
  state: GameState;
  myPlayerId: string | null;
  onInspectPlayer: (playerId: string) => void;
}

const MARK_BADGES: { mark: SuitMark; symbol: string; color: string }[] = [
  { mark: 'SPADE', symbol: '♠', color: 'text-slate-100' },
  { mark: 'HEART', symbol: '♥', color: 'text-rose-400' },
  { mark: 'DIAMOND', symbol: '♦', color: 'text-sky-400' },
  { mark: 'CLUB', symbol: '♣', color: 'text-emerald-400' },
];

const RANK_MEDAL = ['🥇1位', '🥈2位', '🥉3位', '4位'];
const RANK_SHORT = ['🥇', '🥈', '🥉', '4'];

export const PlayerHud: React.FC<PlayerHudProps> = ({
  state,
  myPlayerId,
  onInspectPlayer,
}) => {
  const [mobileExpanded, setMobileExpanded] = useState(false);

  const currentPlayer = state.players[state.currentPlayerIndex];
  const refPlayerId = myPlayerId ?? state.players[0]?.id;

  const netWorths = Object.fromEntries(
    state.players.map((p) => [p.id, calculatePlayerAssetBreakdown(state, p.id).total]),
  );
  const sortedIds = [...state.players]
    .sort((a, b) => netWorths[b.id] - netWorths[a.id])
    .map((p) => p.id);
  const topWorth = netWorths[sortedIds[0]] ?? 0;

  const myPlayer = state.players.find((p) => p.id === refPlayerId);
  const myPower = myPlayer ? calculateCombatPower(myPlayer) : 0;

  return (
    <div className="bg-[#070b14] border-b-2 border-white/80 shrink-0">
      {/* スマホ用 超スリム1行4人バー（Lv・強さを一目で確認） */}
      {!mobileExpanded && (
        <div className="sm:hidden px-1.5 py-1 flex items-center gap-1">
          <div className="flex-1 grid grid-cols-4 gap-1 min-w-0">
            {state.players.map((p) => {
              const isCurrent = p.id === currentPlayer?.id;
              const isMe = p.id === myPlayerId;
              const worth = netWorths[p.id] ?? 0;
              const rankIdx = sortedIds.indexOf(p.id);
              const power = calculateCombatPower(p);
              return (
                <button
                  key={`mini_${p.id}`}
                  type="button"
                  onClick={() => onInspectPlayer(p.id)}
                  className={`rounded-lg px-1 py-0.5 text-left border-2 transition flex flex-col justify-center min-w-0 ${
                    p.isEliminated
                      ? 'opacity-40 bg-slate-900 border-slate-700'
                      : isCurrent
                        ? 'bg-slate-900 border-amber-400 ring-1 ring-amber-300'
                        : 'bg-[#070b14] border-white/55'
                  }`}
                >
                  <div className="flex items-center justify-between gap-0.5 leading-none">
                    <span className="flex items-center gap-0.5 text-[10px] font-black text-white min-w-0">
                      <span>{RANK_SHORT[rankIdx] ?? '4'}</span>
                      <span
                        className="w-2 h-2 rounded-full inline-block border border-white/80 shrink-0"
                        style={{ backgroundColor: p.color }}
                      />
                      <span className="truncate font-dq text-[9px]">
                        {isMe ? 'あなた' : p.name.replace('(CPU)', '').slice(0, 3)}
                      </span>
                    </span>
                    <span className="font-dq text-[9px] font-black text-amber-300 shrink-0">
                      Lv{p.level}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-0.5 leading-tight mt-0.5">
                    <span className="font-dq text-[9px] font-black text-sky-300 shrink-0">
                      ⚔{power}
                    </span>
                    <span className="font-dq text-[9px] font-black text-amber-200 truncate">
                      {worth.toLocaleString()}G
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
          <button
            type="button"
            onClick={() => setMobileExpanded(true)}
            className="shrink-0 px-1.5 py-1.5 rounded-lg bg-[#070b14] border-2 border-white/80 text-amber-300 text-[10px] font-black flex items-center"
            title="4人詳細ステータスを展開"
          >
            <ChevronDown className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* フル4人カード（PC常時 / スマホ展開時：ドラクエ風パーティ窓） */}
      <div
        className={`${
          mobileExpanded ? 'grid' : 'hidden sm:grid'
        } grid-cols-2 lg:grid-cols-4 gap-1.5 px-2 py-1.5`}
      >
        {state.players.map((p) => {
          const isCurrent = p.id === currentPlayer?.id;
          const isMe = p.id === myPlayerId;
          const worth = netWorths[p.id] ?? 0;
          const rankIdx = sortedIds.indexOf(p.id);
          const diffFromTop = worth - topWorth;
          const eff = getEffectiveStats(p);
          const hpPct = Math.max(0, Math.min(100, (eff.hp / Math.max(1, eff.maxHp)) * 100));
          const power = calculateCombatPower(p);
          const { rank: pRank, badgeClass } = getPowerRank(power);

          let matchupBadge: { label: string; cls: string } | null = null;
          if (p.id !== refPlayerId && !p.isEliminated) {
            if (myPower >= power * 1.15) {
              matchupBadge = {
                label: '有利',
                cls: 'bg-emerald-600/35 text-emerald-200 border-emerald-400',
              };
            } else if (power >= myPower * 1.15) {
              matchupBadge = {
                label: '強敵',
                cls: 'bg-rose-600/35 text-rose-200 border-rose-400',
              };
            } else {
              matchupBadge = {
                label: '互角',
                cls: 'bg-amber-500/25 text-amber-200 border-amber-400/70',
              };
            }
          }

          return (
            <button
              key={p.id}
              type="button"
              onClick={() => onInspectPlayer(p.id)}
              className={`text-left rounded-xl px-2 py-1.5 transition-all text-white hover:brightness-110 ${
                p.isEliminated
                  ? 'dq-window opacity-45 grayscale border-slate-600'
                  : isCurrent
                    ? 'dq-window-gold shadow-[0_0_16px_rgba(251,191,36,0.45)]'
                    : 'dq-window'
              } ${p.darkLordTurns > 0 ? 'border-purple-400' : ''}`}
            >
              <div className="flex items-center gap-2">
                <div className="relative shrink-0">
                  <CharPortrait
                    characterId={p.characterId}
                    jobId={p.jobId}
                    playerColor={p.color}
                    size="sm"
                    isDarkLord={p.darkLordTurns > 0}
                    className="rounded-lg border-2"
                  />
                  <span
                    className={`font-dq absolute -top-1.5 -left-1.5 px-1.5 py-0.2 rounded text-[10px] font-black shadow border ${
                      rankIdx === 0
                        ? 'bg-amber-400 text-slate-950 border-white'
                        : 'bg-slate-900 text-slate-100 border-white/70'
                    }`}
                  >
                    {RANK_MEDAL[rankIdx] ?? '4位'}
                  </span>
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-1">
                    <div className="flex items-center gap-1 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0 border border-white/80"
                        style={{ backgroundColor: p.color }}
                      />
                      <span className="font-dq font-black text-[11px] sm:text-xs truncate">{p.name}</span>
                      {isMe && (
                        <span className="font-dq text-[9px] px-1 rounded bg-amber-400 text-slate-950 font-black shrink-0">
                          あなた
                        </span>
                      )}
                      {isCurrent && (
                        <span className="font-dq text-[9px] px-1 rounded bg-emerald-500 text-slate-950 font-black shrink-0 animate-pulse">
                          ▶手番
                        </span>
                      )}
                      {p.downTurns > 0 && (
                        <span className="font-dq text-[9px] px-1 rounded bg-rose-600 text-white font-bold shrink-0">
                          休
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-0.5 shrink-0 bg-slate-900 px-1 py-0.5 rounded border border-white/25">
                      {MARK_BADGES.map((mb) => (
                        <span
                          key={mb.mark}
                          className={`text-[10px] leading-none ${
                            p.marks.includes(mb.mark)
                              ? mb.color + ' font-black'
                              : 'text-slate-700'
                          }`}
                        >
                          {mb.symbol}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* レベル・強さ（一目でわかる大きめ表示）・HPゲージ */}
                  <div className="flex items-center gap-1 mt-1">
                    <span className="font-dq px-1.5 py-0.2 rounded bg-amber-400/20 border border-amber-300/70 text-[10px] font-black text-amber-200 shrink-0">
                      {JOBS[p.jobId].name} Lv.{p.level}
                    </span>
                    <span
                      className={`font-dq px-1.5 py-0.2 rounded text-[10px] font-black shrink-0 ${badgeClass}`}
                      title={`総合強さスコア: ${power}`}
                    >
                      ⚔強さ{power}[{pRank}]
                    </span>
                    {matchupBadge && (
                      <span
                        className={`font-dq px-1 rounded text-[9px] font-black border shrink-0 ${matchupBadge.cls}`}
                      >
                        {matchupBadge.label}
                      </span>
                    )}
                    <div className="h-1.5 flex-1 rounded-full bg-slate-800 overflow-hidden hidden sm:block">
                      <div
                        className={`h-full rounded-full ${
                          hpPct > 50
                            ? 'bg-emerald-400'
                            : hpPct > 25
                              ? 'bg-amber-400'
                              : 'bg-rose-500'
                        }`}
                        style={{ width: `${hpPct}%` }}
                      />
                    </div>
                  </div>

                  {/* 現金・総資産・1位差額 */}
                  <div className="flex items-baseline justify-between text-[10px] mt-1 leading-none">
                    <span className="font-dq text-slate-300">G {p.cash.toLocaleString()}</span>
                    <div className="flex items-baseline gap-1">
                      <span className="font-dq font-black text-amber-300">
                        総資産 {worth.toLocaleString()}G
                      </span>
                      <span className="text-[9px] text-slate-400 hidden sm:inline">
                        {rankIdx === 0 ? '(TOP)' : `(${diffFromTop.toLocaleString()})`}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </button>
          );
        })}

        {mobileExpanded && (
          <button
            type="button"
            onClick={() => setMobileExpanded(false)}
            className="dq-window sm:hidden col-span-2 py-1 rounded-lg text-amber-300 text-[10px] font-dq font-black flex items-center justify-center gap-1"
          >
            <ChevronUp className="w-3.5 h-3.5" />
            <span>スリム表示に折りたたむ（盤面を広く見る）</span>
          </button>
        )}
      </div>
    </div>
  );
};
