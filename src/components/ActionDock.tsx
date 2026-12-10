import React, { useEffect, useState } from 'react';
import {
  ChevronUp,
  Dices,
  Flame,
  Footprints,
  Handshake,
  Menu,
  Navigation,
  Sparkles,
  TrendingDown,
  UserCheck,
  X,
} from 'lucide-react';
import { GameState, StampMessage } from '../types/game';
import { StampBar } from './StampBar';

interface ActionDockProps {
  state: GameState;
  isMyTurn: boolean;
  myPlayerId: string | null;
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
  onRollDice,
  onOpenStockSell,
  onOpenMagicItems,
  onOpenNegotiation,
  onOpenStatus,
  onSendStamp,
  recentStamps,
}) => {
  const [commandMenuOpen, setCommandMenuOpen] = useState(false);

  const current = state.players[state.currentPlayerIndex];
  const me = state.players.find((p) => p.id === (myPlayerId ?? current?.id));
  const magicItemCount = (me?.fieldSpells.length ?? 0) + (me?.items.length ?? 0);
  const canUsePreRollCommands = isMyTurn && state.phase === 'PRE_ROLL';
  const diceCountLabel =
    current?.darkLordTurns > 0
      ? '魔王2個'
      : (current?.diceBoostCount ?? 1) > 1
        ? `${current.diceBoostCount}個`
        : null;

  useEffect(() => {
    if (!canUsePreRollCommands) {
      setCommandMenuOpen(false);
    }
  }, [canUsePreRollCommands]);

  return (
    <footer className="h-[68px] shrink-0 bg-[#0b1120] text-[#f8fafc] border-t-2 border-[#d4af37]/80 px-2.5 sm:px-4 flex items-center justify-between gap-2 sm:gap-3 z-20 shadow-[0_-4px_20px_rgba(0,0,0,0.65)] relative">
      {/* 左側：コマンド集約ボタン（iPad誤タップ防止）＋ 控えめなターン表示 */}
      <div className="flex items-center gap-2 shrink-0">
        {canUsePreRollCommands ? (
          <div className="relative">
            <button
              type="button"
              onClick={() => setCommandMenuOpen((v) => !v)}
              className={`min-h-[48px] px-3 sm:px-4 rounded-xl font-bold text-xs sm:text-sm flex items-center gap-1.5 border transition cursor-pointer ${
                commandMenuOpen
                  ? 'bg-amber-400 text-slate-950 border-white'
                  : 'bg-[#131c31] hover:bg-slate-800 text-[#fde68a] border-[#d4af37]/60'
              }`}
            >
              {commandMenuOpen ? <X className="w-4 h-4 shrink-0" /> : <Menu className="w-4 h-4 shrink-0" />}
              <span>コマンド</span>
              {magicItemCount > 0 && (
                <span
                  className={`px-1.5 py-0.5 rounded-full text-xs font-black tabular-nums ${
                    commandMenuOpen ? 'bg-slate-950/20 text-slate-950' : 'bg-purple-500/30 text-purple-200'
                  }`}
                >
                  {magicItemCount}
                </span>
              )}
              {!commandMenuOpen && <ChevronUp className="w-3.5 h-3.5 opacity-80 hidden sm:inline" />}
            </button>

            {commandMenuOpen && (
              <>
                <div
                  className="fixed inset-0 z-20"
                  onClick={() => setCommandMenuOpen(false)}
                />
                <div className="dq-window-gold fixed bottom-[76px] left-2.5 sm:left-4 z-30 w-64 rounded-2xl p-2 space-y-1.5 shadow-2xl">
                  <button
                    type="button"
                    onClick={() => {
                      setCommandMenuOpen(false);
                      onOpenMagicItems();
                    }}
                    className="w-full min-h-[48px] px-3.5 rounded-xl bg-[#131c31] hover:bg-slate-800 border border-purple-400/50 text-purple-100 font-bold text-sm flex items-center justify-between gap-2 cursor-pointer"
                  >
                    <span className="inline-flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-purple-300 shrink-0" />
                      <span>じゅもん・どうぐ</span>
                    </span>
                    <span className="text-xs font-black text-[#fde68a] tabular-nums">
                      {magicItemCount}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setCommandMenuOpen(false);
                      onOpenStockSell();
                    }}
                    className="w-full min-h-[48px] px-3.5 rounded-xl bg-[#131c31] hover:bg-slate-800 border border-emerald-400/50 text-emerald-100 font-bold text-sm flex items-center gap-2 cursor-pointer"
                  >
                    <TrendingDown className="w-4 h-4 text-emerald-300 shrink-0" />
                    <span>保有株を売却</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setCommandMenuOpen(false);
                      onOpenNegotiation();
                    }}
                    className="w-full min-h-[48px] px-3.5 rounded-xl bg-[#131c31] hover:bg-slate-800 border border-sky-400/50 text-sky-100 font-bold text-sm flex items-center gap-2 cursor-pointer"
                  >
                    <Handshake className="w-4 h-4 text-sky-300 shrink-0" />
                    <span>プレイヤーと交渉</span>
                  </button>
                </div>
              </>
            )}
          </div>
        ) : (
          <div className="hidden lg:flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#131c31] border border-[#d4af37]/40 text-xs">
            <span className="font-dq text-sm font-black text-[#fde68a] tabular-nums min-w-[2.8rem]">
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
        )}
      </div>

      {/* 中央：メインCTA（大きいサイコロボタン or わかりやすい状況表示） */}
      <div className="flex-1 flex items-center justify-center min-w-0 px-1">
        {canUsePreRollCommands ? (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onRollDice}
              className="min-h-[52px] px-5 sm:px-7 rounded-xl bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-500 hover:brightness-110 text-slate-950 font-black shadow-[0_0_20px_rgba(212,175,55,0.45)] flex items-center gap-2 border-2 border-amber-100 transition transform active:scale-95 cursor-pointer whitespace-nowrap"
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
              <span className="hidden xl:inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-orange-950/90 border border-orange-400 text-orange-200 text-xs font-bold tabular-nums shrink-0">
                <Flame className="w-3.5 h-3.5 text-orange-300" />
                闘気 {current.attackBuffTurns}T
              </span>
            )}
          </div>
        ) : isMyTurn && state.phase === 'MOVING' && state.stepMove?.awaitingBranchChoice ? (
          <div className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-amber-500/15 border border-[#d4af37]/70 text-[#fde68a] text-xs sm:text-sm font-bold truncate">
            <Navigation className="w-4 h-4 shrink-0 text-amber-300" />
            <span className="truncate">
              あと{' '}
              <span className="font-dq text-sm sm:text-base tabular-nums">
                {state.stepMove.remainingSteps}
              </span>{' '}
              歩：進みたい矢印か止まりたいマスの吹き出しをタップ
            </span>
          </div>
        ) : state.phase === 'MOVING' ? (
          <div className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-[#131c31] border border-slate-700 text-amber-200 text-xs sm:text-sm font-bold truncate">
            <Footprints className="w-4 h-4 shrink-0 text-amber-300" />
            <span className="truncate">
              {current?.name} 移動中（残り{' '}
              <span className="font-dq text-sm tabular-nums">
                {state.stepMove?.remainingSteps ?? 0}
              </span>{' '}
              歩）
            </span>
          </div>
        ) : (
          <div className="px-3.5 py-2.5 rounded-xl bg-[#131c31] border border-slate-700/80 text-slate-300 text-xs sm:text-sm font-bold truncate">
            {current?.isCpu
              ? `${current.name} (CPU) が行動中…`
              : `${current?.name ?? ''} の行動を待っています…`}
          </div>
        )}
      </div>

      {/* 右側：つよさ・装備 ＋ スタンプ */}
      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={onOpenStatus}
          className="min-h-[48px] px-3 sm:px-3.5 rounded-xl bg-[#131c31] hover:bg-slate-800 text-[#fde68a] border border-[#d4af37]/50 font-bold text-xs sm:text-sm flex items-center gap-1.5 transition cursor-pointer"
        >
          <UserCheck className="w-4 h-4 text-amber-300 shrink-0" />
          <span className="hidden sm:inline">つよさ・装備</span>
        </button>

        <StampBar onSendStamp={onSendStamp} recentStamps={recentStamps} />
      </div>
    </footer>
  );
};
