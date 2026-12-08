import React from 'react';
import {
  Dices,
  Flame,
  Footprints,
  Handshake,
  Navigation,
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
  onOpenStockSell: () => void;
  onOpenMagicItems: () => void;
  onOpenNegotiation: () => void;
  onOpenStatus: () => void;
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
  onOpenStockSell,
  onOpenMagicItems,
  onOpenNegotiation,
  onOpenStatus,
  onSendStamp,
  recentStamps,
}) => {
  const current = state.players[state.currentPlayerIndex];
  const me = state.players.find((p) => p.id === (myPlayerId ?? current?.id));
  const magicItemCount = (me?.fieldSpells.length ?? 0) + (me?.items.length ?? 0);
  const diceCountLabel =
    current?.darkLordTurns > 0
      ? '魔王2個'
      : (current?.diceBoostCount ?? 1) > 1
        ? `${current.diceBoostCount}個`
        : null;

  return (
    <footer className="h-[64px] shrink-0 bg-[#0b1120] text-[#f8fafc] border-t-2 border-[#d4af37]/80 px-2 sm:px-3 flex items-center justify-between gap-2 z-20 shadow-[0_-4px_20px_rgba(0,0,0,0.65)] overflow-x-auto no-scrollbar">
      {/* 左側：ターン情報＆サブコマンド */}
      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
        <div className="hidden md:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#131c31] border border-[#d4af37]/40 text-xs">
          <span className="font-dq text-sm font-black text-[#fde68a] tabular-nums min-w-[3.2rem]">
            T{state.turn}
          </span>
          <span
            className="w-2.5 h-2.5 rounded-full border border-white/70 shrink-0"
            style={{ backgroundColor: current?.color }}
          />
          <span className="font-bold text-slate-100 truncate max-w-[84px]">
            {current?.name}
          </span>
        </div>

        {isMyTurn && state.phase === 'PRE_ROLL' && (
          <>
            <button
              type="button"
              onClick={onOpenMagicItems}
              className="min-h-[48px] px-2.5 sm:px-3 rounded-lg bg-[#131c31] hover:bg-slate-800 text-purple-200 font-bold text-xs flex items-center gap-1.5 border border-[#d4af37]/45 transition cursor-pointer shrink-0"
            >
              <Sparkles className="w-4 h-4 text-purple-300 shrink-0" />
              <span className="hidden sm:inline">じゅもん・どうぐ</span>
              <span className="tabular-nums text-[#fde68a]">({magicItemCount})</span>
            </button>

            <button
              type="button"
              onClick={onOpenStockSell}
              className="min-h-[48px] px-2.5 sm:px-3 rounded-lg bg-[#131c31] hover:bg-slate-800 text-emerald-200 font-bold text-xs flex items-center gap-1.5 border border-[#d4af37]/45 transition cursor-pointer shrink-0"
            >
              <TrendingDown className="w-4 h-4 text-emerald-300 shrink-0" />
              <span>株売却</span>
            </button>

            <button
              type="button"
              onClick={onOpenNegotiation}
              className="min-h-[48px] px-2.5 sm:px-3 rounded-lg bg-[#131c31] hover:bg-slate-800 text-sky-200 font-bold text-xs flex items-center gap-1.5 border border-[#d4af37]/45 transition cursor-pointer shrink-0"
            >
              <Handshake className="w-4 h-4 text-sky-300 shrink-0" />
              <span className="hidden sm:inline">交渉</span>
            </button>
          </>
        )}
      </div>

      {/* 中央：メインCTA（統合サイコロボタン or 進行ステータス） */}
      <div className="flex-1 flex items-center justify-center min-w-0 px-1">
        {isMyTurn && state.phase === 'PRE_ROLL' ? (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onRollDice}
              className="min-h-[48px] px-4 sm:px-6 rounded-xl bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-500 hover:brightness-110 text-slate-950 font-black shadow-[0_0_20px_rgba(212,175,55,0.45)] flex items-center gap-2 border-2 border-amber-100 transition transform active:scale-95 cursor-pointer whitespace-nowrap"
            >
              <Dices className="w-5 h-5 shrink-0" />
              <span className="font-dq text-sm sm:text-base">サイコロを振る</span>
              {diceCountLabel && (
                <span className="px-2 py-0.5 rounded-full bg-slate-950/20 text-xs font-black tabular-nums">
                  {diceCountLabel}
                </span>
              )}
              <span className="hidden lg:inline px-2 py-0.5 rounded bg-slate-950/15 text-xs font-bold">
                Space
              </span>
            </button>

            {(current?.attackBuffTurns ?? 0) > 0 && (
              <span className="hidden lg:inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-orange-950/90 border border-orange-400 text-orange-200 text-xs font-bold tabular-nums shrink-0">
                <Flame className="w-3.5 h-3.5 text-orange-300" />
                闘気 {current.attackBuffTurns}T
              </span>
            )}
          </div>
        ) : isMyTurn && state.phase === 'MOVING' && state.stepMove?.awaitingBranchChoice ? (
          <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-amber-500/15 border border-[#d4af37]/60 text-[#fde68a] text-xs sm:text-sm font-bold truncate">
            <Navigation className="w-4 h-4 shrink-0 text-amber-300" />
            <span className="truncate">
              分岐点（残り{' '}
              <span className="font-dq text-sm tabular-nums">
                {state.stepMove.remainingSteps}
              </span>
              {' '}歩）：盤面の矢印または進路カードを選択
            </span>
          </div>
        ) : state.phase === 'MOVING' ? (
          <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-[#131c31] border border-slate-700 text-amber-200 text-xs sm:text-sm font-bold truncate">
            <Footprints className="w-4 h-4 shrink-0 text-amber-300" />
            <span className="truncate">
              {current?.name} 移動中（残り{' '}
              <span className="font-dq text-sm tabular-nums">
                {state.stepMove?.remainingSteps ?? 0}
              </span>
              {' '}歩）
            </span>
          </div>
        ) : (
          <div className="px-3 py-2 rounded-lg bg-[#131c31] border border-slate-700/80 text-slate-300 text-xs sm:text-sm font-bold truncate">
            {current?.isCpu
              ? `${current.name} (CPU) が行動中…`
              : `${current?.name ?? ''} の行動を待っています…`}
          </div>
        )}
      </div>

      {/* 右側：つよさ・スタンプ・ミュート */}
      <div className="flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          onClick={onOpenStatus}
          className="min-h-[48px] px-2.5 sm:px-3 rounded-lg bg-[#131c31] hover:bg-slate-800 text-[#fde68a] border border-[#d4af37]/50 font-bold text-xs flex items-center gap-1.5 transition cursor-pointer"
        >
          <UserCheck className="w-4 h-4 text-amber-300 shrink-0" />
          <span className="hidden sm:inline">つよさ・装備</span>
        </button>

        <StampBar onSendStamp={onSendStamp} recentStamps={recentStamps} />

        <button
          type="button"
          onClick={onToggleMute}
          className="min-h-[48px] min-w-[44px] flex items-center justify-center rounded-lg bg-[#131c31] hover:bg-slate-800 text-slate-200 border border-[#d4af37]/40 transition cursor-pointer"
          title={muted ? '効果音ON' : '効果音OFF'}
        >
          {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
        </button>
      </div>
    </footer>
  );
};
