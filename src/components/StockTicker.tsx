import React from 'react';
import { TrendingDown, TrendingUp } from 'lucide-react';
import { GameState } from '../types/game';

interface StockTickerProps {
  state: GameState;
  onOpenStockBoard: () => void;
}

export const StockTicker: React.FC<StockTickerProps> = ({ state, onOpenStockBoard }) => {
  return (
    <div className="bg-white/90 backdrop-blur border-b border-sky-200 px-2 py-1 flex items-center gap-2 overflow-x-auto">
      <button
        type="button"
        onClick={onOpenStockBoard}
        className="shrink-0 px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-sm transition"
      >
        📈 株価ボード
      </button>
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
        {state.areaOrder.map((aid) => {
          const area = state.areas[aid];
          const diff = area.stockPrice - area.prevStockPrice;
          const cursedCount = area.tileIds.filter(
            (tid) => (state.tiles[tid]?.cursedTurns ?? 0) > 0,
          ).length;

          return (
            <button
              key={aid}
              type="button"
              onClick={onOpenStockBoard}
              className="shrink-0 flex items-center gap-1.5 px-2 py-1 rounded-lg border border-slate-200 bg-slate-50 hover:bg-sky-50 text-xs transition"
            >
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0"
                style={{ backgroundColor: area.color }}
              />
              <span className="font-bold text-slate-700">{area.name}</span>
              <span className="font-black text-slate-900">{area.stockPrice}G</span>
              {diff > 0 && (
                <span className="text-emerald-600 flex items-center text-[10px] font-bold">
                  <TrendingUp className="w-3 h-3" />+{diff}
                </span>
              )}
              {diff < 0 && (
                <span className="text-rose-600 flex items-center text-[10px] font-bold">
                  <TrendingDown className="w-3 h-3" />
                  {diff}
                </span>
              )}
              {cursedCount > 0 && (
                <span className="px-1 rounded bg-purple-100 text-purple-700 text-[10px] font-bold">
                  呪い下落
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};
