import React from 'react';
import { JOBS } from '../data/jobs';
import { calculatePlayerAssetBreakdown } from '../engine/economy';
import { getEffectiveStats } from '../engine/rpg';
import { GameState, SuitMark } from '../types/game';
import { CharPortrait } from './CharPortrait';

interface PlayerHudProps {
  state: GameState;
  myPlayerId: string | null;
  onInspectPlayer: (playerId: string) => void;
}

const MARK_BADGES: { mark: SuitMark; symbol: string; color: string }[] = [
  { mark: 'SPADE', symbol: '♠', color: 'text-slate-800' },
  { mark: 'HEART', symbol: '♥', color: 'text-rose-500' },
  { mark: 'DIAMOND', symbol: '♦', color: 'text-sky-500' },
  { mark: 'CLUB', symbol: '♣', color: 'text-emerald-600' },
];

export const PlayerHud: React.FC<PlayerHudProps> = ({
  state,
  myPlayerId,
  onInspectPlayer,
}) => {
  const currentPlayer = state.players[state.currentPlayerIndex];

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-1.5 px-2 py-1 bg-sky-100/70 backdrop-blur border-b border-sky-200/80 shrink-0">
      {state.players.map((p) => {
        const isCurrent = p.id === currentPlayer?.id;
        const isMe = p.id === myPlayerId;
        const breakdown = calculatePlayerAssetBreakdown(state, p.id);
        const eff = getEffectiveStats(p);
        const hpPct = Math.max(0, Math.min(100, (eff.hp / Math.max(1, eff.maxHp)) * 100));

        return (
          <button
            key={p.id}
            type="button"
            onClick={() => onInspectPlayer(p.id)}
            className={`text-left rounded-xl px-2 py-1.5 transition-all border-2 bg-white/95 shadow-sm hover:shadow ${
              p.isEliminated
                ? 'opacity-45 grayscale border-slate-300'
                : isCurrent
                  ? 'border-amber-400 ring-2 ring-amber-300/60 shadow-md'
                  : 'border-white hover:border-sky-300'
            } ${p.darkLordTurns > 0 ? 'bg-gradient-to-r from-purple-950 to-rose-950 text-white border-purple-400' : ''}`}
          >
            <div className="flex items-center gap-1.5">
              <CharPortrait
                characterId={p.characterId}
                size="xs"
                isDarkLord={p.darkLordTurns > 0}
                className="rounded-lg"
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-1">
                  <div className="flex items-center gap-1 min-w-0">
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: p.color }}
                    />
                    <span className="font-black text-[11px] sm:text-xs truncate">{p.name}</span>
                    {isMe && (
                      <span className="text-[9px] px-1 rounded bg-indigo-600 text-white font-bold">
                        YOU
                      </span>
                    )}
                    {p.downTurns > 0 && (
                      <span className="text-[9px] px-1 rounded bg-rose-100 text-rose-700 font-bold">
                        休
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-0.5 shrink-0">
                    {MARK_BADGES.map((mb) => (
                      <span
                        key={mb.mark}
                        className={`text-[10px] leading-none ${
                          p.marks.includes(mb.mark) ? mb.color + ' font-black' : 'text-slate-300'
                        }`}
                      >
                        {mb.symbol}
                      </span>
                    ))}
                  </div>
                </div>

                {/* HPバーと職業 */}
                <div className="flex items-center gap-1.5 mt-0.5">
                  <span className="text-[10px] font-bold opacity-75 shrink-0">
                    {JOBS[p.jobId].name}Lv{p.level}
                  </span>
                  <div className="h-1.5 flex-1 rounded-full bg-slate-200 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        hpPct > 50 ? 'bg-emerald-500' : hpPct > 25 ? 'bg-amber-400' : 'bg-rose-500'
                      }`}
                      style={{ width: `${hpPct}%` }}
                    />
                  </div>
                </div>

                {/* 現金・総資産 */}
                <div className="flex items-baseline justify-between text-[10px] mt-0.5 leading-none">
                  <span className="opacity-80">現金 {p.cash.toLocaleString()}G</span>
                  <span
                    className={`font-black ${
                      p.darkLordTurns > 0 ? 'text-amber-300' : 'text-indigo-700'
                    }`}
                  >
                    総 {breakdown.total.toLocaleString()}G
                  </span>
                </div>
              </div>
            </div>
          </button>
        );
      })}
    </div>
  );
};
