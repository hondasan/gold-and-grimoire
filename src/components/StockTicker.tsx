import React from 'react';
import { Pin, TrendingDown, TrendingUp, X } from 'lucide-react';
import { GameState } from '../types/game';

interface StockTickerProps {
  state: GameState;
  highlightedAreaId: string | null;
  pinnedAreaId: string | null;
  onHoverArea: (areaId: string | null) => void;
  onTogglePinArea: (areaId: string) => void;
  onOpenStockBoard: () => void;
  onClose: () => void;
}

export const StockTicker: React.FC<StockTickerProps> = ({
  state,
  highlightedAreaId,
  pinnedAreaId,
  onHoverArea,
  onTogglePinArea,
  onOpenStockBoard,
  onClose,
}) => {
  return (
    <div className="h-[46px] w-full bg-[#0b1120]/96 border-b-2 border-[#d4af37]/75 px-2.5 flex items-center gap-2 text-[#f8fafc] shadow-[0_6px_18px_rgba(0,0,0,0.7)]">
      <button
        type="button"
        onClick={onOpenStockBoard}
        className="shrink-0 h-[34px] px-3 rounded-lg bg-gradient-to-r from-amber-400 to-yellow-300 hover:brightness-110 text-slate-950 text-xs font-black shadow-sm transition border border-amber-100 flex items-center gap-1 cursor-pointer"
        title="全エリア株価＆連動店舗一覧を開く"
      >
        <TrendingUp className="w-4 h-4" />
        <span>株価一覧</span>
      </button>

      <div className="flex-1 flex items-center gap-1.5 overflow-x-auto no-scrollbar h-full">
        {state.areaOrder.map((aid, idx) => {
          const area = state.areas[aid];
          const tag = String.fromCharCode(65 + idx);
          const diff = area.stockPrice - area.prevStockPrice;
          const cursedCount = area.tileIds.filter(
            (tid) => (state.tiles[tid]?.cursedTurns ?? 0) > 0,
          ).length;
          const isHighlighted = highlightedAreaId === aid;
          const isPinned = pinnedAreaId === aid;

          return (
            <button
              key={aid}
              type="button"
              onMouseEnter={() => onHoverArea(aid)}
              onMouseLeave={() => onHoverArea(null)}
              onClick={() => onTogglePinArea(aid)}
              className={`shrink-0 h-[34px] flex items-center gap-1.5 px-2.5 rounded-lg border text-xs transition cursor-pointer ${
                isHighlighted
                  ? 'bg-amber-400/20 border-[#d4af37] text-[#fde68a]'
                  : 'border-slate-700 bg-[#131c31] hover:border-[#d4af37]/70 text-slate-200'
              }`}
              title="タップで盤面エリアをピン留め＆フォーカス"
            >
              <span className="px-1.5 py-0.5 rounded bg-slate-900 border border-[#d4af37]/50 text-[#fde68a] font-bold text-xs">
                {tag}
              </span>
              <span className="font-bold truncate max-w-[96px]">{area.name}</span>
              <span className="font-bold text-[#fde68a] tabular-nums min-w-[38px] text-right">
                {area.stockPrice}G
              </span>
              {diff > 0 && (
                <span className="text-emerald-400 flex items-center text-xs font-bold tabular-nums">
                  <TrendingUp className="w-3.5 h-3.5 mr-0.5" />+{diff}
                </span>
              )}
              {diff < 0 && (
                <span className="text-rose-400 flex items-center text-xs font-bold tabular-nums">
                  <TrendingDown className="w-3.5 h-3.5 mr-0.5" />
                  {diff}
                </span>
              )}
              {cursedCount > 0 && (
                <span className="px-1.5 py-0.5 rounded bg-purple-900/90 border border-purple-400/60 text-purple-200 text-xs font-bold">
                  呪い
                </span>
              )}
              {isPinned && <Pin className="w-3.5 h-3.5 text-amber-300 fill-amber-300 shrink-0" />}
            </button>
          );
        })}
      </div>

      <button
        type="button"
        onClick={onClose}
        className="shrink-0 h-[34px] w-[34px] flex items-center justify-center rounded-lg bg-[#131c31] hover:bg-slate-800 border border-slate-700 text-slate-300 hover:text-white cursor-pointer"
        title="株価バーを閉じる"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
};
