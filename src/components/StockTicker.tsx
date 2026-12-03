import React, { useState } from 'react';
import { ChevronDown, ChevronUp, Pin, TrendingDown, TrendingUp } from 'lucide-react';
import { GameState } from '../types/game';

interface StockTickerProps {
  state: GameState;
  highlightedAreaId: string | null;
  pinnedAreaId: string | null;
  onHoverArea: (areaId: string | null) => void;
  onTogglePinArea: (areaId: string) => void;
  onOpenStockBoard: () => void;
}

export const StockTicker: React.FC<StockTickerProps> = ({
  state,
  highlightedAreaId,
  pinnedAreaId,
  onHoverArea,
  onTogglePinArea,
  onOpenStockBoard,
}) => {
  const [collapsed, setCollapsed] = useState(false);

  return (
    <div className="bg-[#070b14] border-b-2 border-white/60 px-2 py-1 flex items-center gap-1.5 shrink-0 text-white">
      <button
        type="button"
        onClick={onOpenStockBoard}
        className="font-dq dq-cmd shrink-0 px-2.5 py-0.5 rounded bg-gradient-to-r from-amber-500 to-yellow-400 hover:brightness-110 text-slate-950 text-[11px] font-black shadow-sm transition border border-white/70"
        title="全エリア株価＆連動店舗一覧を開く"
      >
        📈 株価ボード
      </button>

      {!collapsed && (
        <div className="flex-1 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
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
                className={`shrink-0 flex items-center gap-1 px-2 py-0.5 rounded border text-[11px] transition cursor-pointer ${
                  isHighlighted
                    ? 'bg-amber-400/20 border-amber-400 text-amber-100 shadow-[0_0_10px_rgba(251,191,36,0.35)]'
                    : 'border-white/35 bg-slate-900 hover:border-amber-400/80 text-slate-200'
                }`}
                title="ホバー／クリックで盤面の連動店舗をハイライト表示"
              >
                <span className="font-dq px-1 rounded bg-slate-800 border border-amber-400/60 text-amber-300 font-black text-[10px]">
                  {tag}
                </span>
                <span className="font-bold truncate max-w-[92px]">{area.name}</span>
                <span className="font-dq font-black text-amber-300">{area.stockPrice}G</span>
                {diff > 0 && (
                  <span className="text-emerald-400 flex items-center text-[10px] font-bold">
                    <TrendingUp className="w-3 h-3" />+{diff}
                  </span>
                )}
                {diff < 0 && (
                  <span className="text-rose-400 flex items-center text-[10px] font-bold">
                    <TrendingDown className="w-3 h-3" />
                    {diff}
                  </span>
                )}
                {cursedCount > 0 && (
                  <span className="px-1 rounded bg-purple-900/90 border border-purple-400/50 text-purple-200 text-[9px] font-black">
                    呪い
                  </span>
                )}
                {isPinned && <Pin className="w-2.5 h-2.5 text-amber-300 fill-amber-300" />}
              </button>
            );
          })}
        </div>
      )}

      {collapsed && (
        <div className="flex-1 text-[11px] text-slate-400 font-bold truncate">
          株価バー（折りたたみ中・タップで展開）
        </div>
      )}

      <button
        type="button"
        onClick={() => setCollapsed((v) => !v)}
        className="shrink-0 p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-white"
        title={collapsed ? '株価バーを展開' : '株価バーを折りたたむ'}
      >
        {collapsed ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
      </button>
    </div>
  );
};
