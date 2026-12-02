import React, { useState } from 'react';
import { ChevronDown, ChevronUp, TrendingDown, TrendingUp } from 'lucide-react';
import { GameState } from '../types/game';

interface StockTickerProps {
  state: GameState;
  onOpenStockBoard: () => void;
}

export const StockTicker: React.FC<StockTickerProps> = ({ state, onOpenStockBoard }) => {
  const [collapsed, setCollapsed] = useState(false);

  return (
    <div className="bg-white/90 backdrop-blur border-b border-sky-200 px-2 py-0.5 flex items-center gap-1.5 shrink-0">
      <button
        type="button"
        onClick={onOpenStockBoard}
        className="shrink-0 px-2 py-0.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-black shadow-sm transition"
      >
        📈 株価
      </button>

      {!collapsed && (
        <div className="flex-1 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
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
                className="shrink-0 flex items-center gap-1 px-1.5 py-0.5 rounded-md border border-slate-200 bg-slate-50 hover:bg-sky-50 text-[11px] transition"
              >
                <span
                  className="w-2 h-2 rounded-full shrink-0"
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
                  <span className="px-1 rounded bg-purple-100 text-purple-700 text-[9px] font-black">
                    呪い
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}

      {collapsed && (
        <div className="flex-1 text-[11px] text-slate-500 font-bold truncate">
          株価ティッカー（折りたたみ中・タップで展開）
        </div>
      )}

      <button
        type="button"
        onClick={() => setCollapsed((v) => !v)}
        className="shrink-0 p-1 rounded hover:bg-slate-100 text-slate-500"
        title={collapsed ? '株価バーを展開' : '株価バーを折りたたむ'}
      >
        {collapsed ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
      </button>
    </div>
  );
};
