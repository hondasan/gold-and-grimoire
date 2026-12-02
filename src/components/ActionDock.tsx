import React from 'react';
import {
  Dices,
  Handshake,
  Navigation,
  ScrollText,
  Sparkles,
  TrendingDown,
  UserCheck,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { GameState, StampMessage } from '../types/game';
import { StampBar } from './StampBar';

interface ActionDockProps {
  state: GameState;
  isMyTurn: boolean;
  myPlayerId: string | null;
  muted: boolean;
  onToggleMute: () => void;
  onRollDice: () => void;
  onSelectBranchDirection: (nextTileId: string) => void;
  onOpenStockSell: () => void;
  onOpenMagicItems: () => void;
  onOpenNegotiation: () => void;
  onOpenStatus: () => void;
  onToggleLogs: () => void;
  onSendStamp: (stampId: string, text: string) => void;
  recentStamps: StampMessage[];
}

export const ActionDock: React.FC<ActionDockProps> = ({
  state,
  isMyTurn,
  myPlayerId,
  muted,
  onToggleMute,
  onRollDice,
  onSelectBranchDirection,
  onOpenStockSell,
  onOpenMagicItems,
  onOpenNegotiation,
  onOpenStatus,
  onToggleLogs,
  onSendStamp,
  recentStamps,
}) => {
  const current = state.players[state.currentPlayerIndex];
  const me = state.players.find((p) => p.id === (myPlayerId ?? current?.id));
  const magicItemCount = (me?.fieldSpells.length ?? 0) + (me?.items.length ?? 0);

  return (
    <div className="bg-gradient-to-r from-slate-950 via-indigo-950 to-slate-950 text-white border-t-2 border-amber-500/40 px-3 py-2 flex flex-wrap items-center justify-between gap-2 z-30 shadow-lg shrink-0">
      <div className="flex items-center gap-2 flex-wrap flex-1 min-w-0">
        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-slate-900 border border-amber-400/40 text-xs">
          <span className="font-bold text-amber-300">Turn {state.turn}</span>
          <span className="text-slate-500">|</span>
          <span
            className="w-2.5 h-2.5 rounded-full"
            style={{ backgroundColor: current?.color }}
          />
          <span className="font-black text-white truncate max-w-[90px]">
            {current?.name}
          </span>
        </div>

        {isMyTurn && state.phase === 'PRE_ROLL' && (
          <>
            <button
              type="button"
              onClick={onRollDice}
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-400 hover:brightness-110 text-slate-950 font-black text-sm shadow-md flex items-center gap-1.5 transition active:scale-95"
            >
              <Dices className="w-4 h-4" />
              サイコロ (Space)
              {current.darkLordTurns > 0
                ? ' (魔王3個)'
                : current.diceBoostCount > 1
                  ? ` (${current.diceBoostCount}個)`
                  : ''}
            </button>

            <button
              type="button"
              onClick={onOpenMagicItems}
              className="px-3 py-2 rounded-xl bg-purple-900/70 hover:bg-purple-800 text-purple-100 font-bold text-xs flex items-center gap-1 border border-purple-400/50 transition"
            >
              <Sparkles className="w-4 h-4 text-purple-300" />
              魔法・道具 ({magicItemCount})
            </button>

            <button
              type="button"
              onClick={onOpenStockSell}
              className="px-3 py-2 rounded-xl bg-emerald-900/70 hover:bg-emerald-800 text-emerald-100 font-bold text-xs flex items-center gap-1 border border-emerald-400/50 transition"
            >
              <TrendingDown className="w-4 h-4 text-emerald-300" />
              株売却
            </button>

            <button
              type="button"
              onClick={onOpenNegotiation}
              className="px-3 py-2 rounded-xl bg-sky-900/70 hover:bg-sky-800 text-sky-100 font-bold text-xs flex items-center gap-1 border border-sky-400/50 transition"
            >
              <Handshake className="w-4 h-4 text-sky-300" />
              交渉
            </button>
          </>
        )}

        {isMyTurn && state.phase === 'MOVING' && state.stepMove?.awaitingBranchChoice && (
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-xs font-black text-amber-300 bg-amber-500/20 border border-amber-400/40 px-2.5 py-1 rounded-lg flex items-center gap-1">
              <Navigation className="w-3.5 h-3.5" />
              分岐点（残り{state.stepMove.remainingSteps}歩）進行先を選択：
            </span>
            {state.stepMove.validNextTileIds.map((nextId) => (
              <button
                key={nextId}
                type="button"
                onClick={() => onSelectBranchDirection(nextId)}
                className="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs shadow-sm transition active:scale-95"
              >
                ➡ {state.tiles[nextId]?.name} 方面
              </button>
            ))}
          </div>
        )}

        {state.phase === 'MOVING' && !state.stepMove?.awaitingBranchChoice && (
          <span className="text-xs font-black text-amber-300 animate-pulse px-2">
            🏃 {current?.name} 移動中…（残り {state.stepMove?.remainingSteps ?? 0} 歩）
          </span>
        )}

        {!isMyTurn && state.phase !== 'MOVING' && state.phase !== 'GAME_OVER' && (
          <span className="text-xs font-bold text-slate-300 px-2">
            {current?.isCpu
              ? `${current.name} (CPU) が行動中…`
              : `${current?.name} の行動を待っています…`}
          </span>
        )}
      </div>

      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={onOpenStatus}
          className="px-2.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-600 font-bold text-xs flex items-center gap-1 transition"
        >
          <UserCheck className="w-4 h-4 text-sky-300" />
          <span className="hidden sm:inline">装備・職業</span>
        </button>

        <button
          type="button"
          onClick={onToggleLogs}
          className="px-2.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-600 font-bold text-xs flex items-center gap-1 transition"
        >
          <ScrollText className="w-4 h-4 text-amber-300" />
          <span className="hidden sm:inline">履歴</span>
        </button>

        <StampBar onSendStamp={onSendStamp} recentStamps={recentStamps} />

        <button
          type="button"
          onClick={onToggleMute}
          className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-600 transition"
          title={muted ? '効果音ON' : '効果音OFF'}
        >
          {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
        </button>
      </div>
    </div>
  );
};
