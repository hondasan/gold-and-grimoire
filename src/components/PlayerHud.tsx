import React from 'react';
import { CHARACTER_MAP } from '../data/characters';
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
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 px-2 py-1.5">
      {state.players.map((p) => {
        const isCurrent = p.id === currentPlayer?.id;
        const isMe = p.id === myPlayerId;
        const breakdown = calculatePlayerAssetBreakdown(state, p.id);
        const eff = getEffectiveStats(p);
        const hpPct = Math.max(0, Math.min(100, (eff.hp / Math.max(1, eff.maxHp)) * 100));
        const charPreset = CHARACTER_MAP[p.characterId];
        const titleText = p.customTitle ?? charPreset?.subtitle ?? '';

        return (
          <button
            key={p.id}
            type="button"
            onClick={() => onInspectPlayer(p.id)}
            className={`text-left rounded-2xl p-2 transition-all border-2 bg-white/95 backdrop-blur shadow-sm hover:shadow-md ${
              p.isEliminated
                ? 'opacity-45 grayscale border-slate-300'
                : isCurrent
                  ? 'border-amber-400 ring-2 ring-amber-300/60 shadow-md scale-[1.01]'
                  : 'border-white/90 hover:border-sky-300'
            } ${p.darkLordTurns > 0 ? 'bg-gradient-to-br from-purple-950 via-slate-900 to-rose-950 text-white border-purple-500' : ''}`}
          >
            <div className="flex items-center gap-2">
              <CharPortrait
                characterId={p.characterId}
                size="sm"
                isDarkLord={p.darkLordTurns > 0}
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1 flex-wrap">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: p.color }}
                  />
                  <span className="font-bold text-xs sm:text-sm truncate">{p.name}</span>
                  {isMe && (
                    <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-indigo-600 text-white font-bold">
                      YOU
                    </span>
                  )}
                  {p.isCpu && (
                    <span className="text-[10px] px-1 rounded bg-slate-200 text-slate-700 font-semibold">
                      {p.isDisconnected ? '切断代行' : 'CPU'}
                    </span>
                  )}
                  {p.downTurns > 0 && (
                    <span className="text-[10px] px-1 rounded bg-rose-100 text-rose-700 font-bold">
                      休み({p.downTurns})
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1.5 mt-0.5 text-[11px]">
                  <span
                    className={`px-1.5 rounded font-semibold truncate max-w-[100px] ${
                      p.customTitle
                        ? 'bg-pink-100 text-pink-700'
                        : p.darkLordTurns > 0
                          ? 'bg-purple-800 text-purple-100'
                          : 'bg-sky-100 text-sky-800'
                    }`}
                  >
                    {p.darkLordTurns > 0 ? `魔王(残${p.darkLordTurns})` : titleText}
                  </span>
                  <span className={p.darkLordTurns > 0 ? 'text-slate-300' : 'text-slate-500'}>
                    {JOBS[p.jobId].name} Lv.{p.level}
                  </span>
                </div>
              </div>
            </div>

            {/* HPバー & マーク */}
            <div className="mt-1.5 flex items-center gap-2">
              <div className="flex-1">
                <div className="flex justify-between text-[10px] font-semibold mb-0.5 opacity-80">
                  <span>HP {eff.hp}/{eff.maxHp}</span>
                  <span>
                    AT{eff.at} DF{eff.df} MG{eff.mg}
                  </span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-slate-200 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${
                      hpPct > 50 ? 'bg-emerald-500' : hpPct > 25 ? 'bg-amber-400' : 'bg-rose-500'
                    }`}
                    style={{ width: `${hpPct}%` }}
                  />
                </div>
              </div>

              <div className="flex items-center gap-0.5 bg-slate-100 px-1.5 py-0.5 rounded-lg">
                {MARK_BADGES.map((mb) => {
                  const has = p.marks.includes(mb.mark);
                  return (
                    <span
                      key={mb.mark}
                      className={`text-xs leading-none ${
                        has ? mb.color + ' font-black scale-110' : 'text-slate-300'
                      }`}
                    >
                      {mb.symbol}
                    </span>
                  );
                })}
              </div>
            </div>

            {/* 現金 & 総資産 */}
            <div className="mt-1.5 pt-1 border-t border-slate-200/60 flex items-baseline justify-between text-xs">
              <span className={p.darkLordTurns > 0 ? 'text-amber-300 font-bold' : 'text-slate-600 font-semibold'}>
                現金 <span className="font-bold">{p.cash.toLocaleString()}G</span>
              </span>
              <span className={`font-black ${p.darkLordTurns > 0 ? 'text-white' : 'text-indigo-700'}`}>
                総資産 {breakdown.total.toLocaleString()}G
              </span>
            </div>
          </button>
        );
      })}
    </div>
  );
};
