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
    <div className="bg-white/95 backdrop-blur border-t border-sky-200 px-3 py-2 flex flex-wrap items-center justify-between gap-2 z-30 shadow-lg shrink-0">
      <div className="flex items-center gap-2 flex-wrap flex-1 min-w-0">
        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-sky-50 border border-sky-200 text-xs">
          <span className="font-bold text-sky-700">Turn {state.turn}</span>
          <span className="text-slate-400">|</span>
          <span
            className="w-2.5 h-2.5 rounded-full"
            style={{ backgroundColor: current?.color }}
          />
          <span className="font-black text-slate-800 truncate max-w-[90px]">
            {current?.name}
          </span>
        </div>

        {isMyTurn && state.phase === 'PRE_ROLL' && (
          <>
            <button
              type="button"
              onClick={onRollDice}
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-sky-500 hover:from-indigo-700 hover:to-sky-600 text-white font-black text-sm shadow-md flex items-center gap-1.5 transition active:scale-95"
            >
              <Dices className="w-4 h-4" />
              サイコロを振る！
              {current.darkLordTurns > 0
                ? ' (魔王3個)'
                : current.diceBoostCount > 1
                  ? ` (${current.diceBoostCount}個)`
                  : ''}
            </button>

            <button
              type="button"
              onClick={onOpenMagicItems}
              className="px-3 py-2 rounded-xl bg-purple-100 hover:bg-purple-200 text-purple-900 font-bold text-xs flex items-center gap-1 border border-purple-300 transition"
            >
              <Sparkles className="w-4 h-4" />
              魔法・道具 ({magicItemCount})
            </button>

            <button
              type="button"
              onClick={onOpenStockSell}
              className="px-3 py-2 rounded-xl bg-emerald-100 hover:bg-emerald-200 text-emerald-900 font-bold text-xs flex items-center gap-1 border border-emerald-300 transition"
            >
              <TrendingDown className="w-4 h-4" />
              株売却
            </button>

            <button
              type="button"
              onClick={onOpenNegotiation}
              className="px-3 py-2 rounded-xl bg-sky-100 hover:bg-sky-200 text-sky-900 font-bold text-xs flex items-center gap-1 border border-sky-300 transition"
            >
              <Handshake className="w-4 h-4" />
              交渉
            </button>
          </>
        )}

        {isMyTurn && state.phase === 'MOVING' && state.stepMove?.awaitingBranchChoice && (
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-xs font-black text-amber-800 bg-amber-100 px-2.5 py-1 rounded-lg flex items-center gap-1">
              <Navigation className="w-3.5 h-3.5" />
              分岐点（残り{state.stepMove.remainingSteps}歩）進行先を選択：
            </span>
            {state.stepMove.validNextTileIds.map((nextId) => (
              <button
                key={nextId}
                type="button"
                onClick={() => onSelectBranchDirection(nextId)}
                className="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-black text-xs shadow-sm transition active:scale-95"
              >
                ➡ {state.tiles[nextId]?.name} 方面
              </button>
            ))}
          </div>
        )}

        {state.phase === 'MOVING' && !state.stepMove?.awaitingBranchChoice && (
          <span className="text-xs font-black text-indigo-700 animate-pulse px-2">
            🏃 {current?.name} 移動中…（残り {state.stepMove?.remainingSteps ?? 0} 歩）
          </span>
        )}

        {!isMyTurn && state.phase !== 'MOVING' && state.phase !== 'GAME_OVER' && (
          <span className="text-xs font-bold text-slate-500 px-2">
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
          className="px-2.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs flex items-center gap-1 transition"
        >
          <UserCheck className="w-4 h-4" />
          <span className="hidden sm:inline">装備・職業</span>
        </button>

        <button
          type="button"
          onClick={onToggleLogs}
          className="px-2.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs flex items-center gap-1 transition"
        >
          <ScrollText className="w-4 h-4" />
          <span className="hidden sm:inline">履歴</span>
        </button>

        <StampBar onSendStamp={onSendStamp} recentStamps={recentStamps} />

        <button
          type="button"
          onClick={onToggleMute}
          className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition"
          title={muted ? '効果音ON' : '効果音OFF'}
        >
          {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
        </button>
      </div>
    </div>
  );
};
