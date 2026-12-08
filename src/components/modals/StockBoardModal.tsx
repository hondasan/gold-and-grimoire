import React from 'react';
import { AlertTriangle, TrendingUp, X } from 'lucide-react';
import { GameState } from '../../types/game';
import { LinkedShopChips } from './economyShared';

interface StockBoardModalProps {
  state: GameState;
  onClose: () => void;
}

export const StockBoardModal: React.FC<StockBoardModalProps> = ({
  state,
  onClose,
}) => {
  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-40 bg-slate-950/80 flex items-center justify-center p-3"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="dq-window-gold rounded-2xl max-w-2xl w-full p-5 space-y-3 max-h-[86vh] flex flex-col bg-[var(--bg-surface)]"
      >
        <div className="shrink-0 flex items-center justify-between gap-2 border-b border-white/20 pb-2.5">
          <div>
            <h2 className="font-dq font-black text-base sm:text-lg text-[var(--text-gold)] flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-[var(--text-gold)] shrink-0" />
              <span>全エリア株価 ＆ 連動店舗マップ</span>
            </h2>
            <p className="text-xs text-slate-300 mt-0.5">
              連動店舗が増資・連鎖するほど株価が上昇し、買い物料の最大25%（保有株数比）が株主に配当されます。
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="dq-cmd shrink-0 whitespace-nowrap px-3.5 py-1.5 rounded-lg bg-[var(--bg-elevated)] hover:bg-slate-800 border border-[var(--border-gold)]/70 font-bold text-xs inline-flex items-center gap-1.5 min-h-[36px]"
          >
            <X className="w-4 h-4" />
            とじる
          </button>
        </div>

        <div className="overflow-y-auto space-y-2.5 pr-1">
          {state.areaOrder.map((aid, idx) => {
            const area = state.areas[aid];
            const tag = String.fromCharCode(65 + idx);
            const cursed = area.tileIds.filter(
              (id) => (state.tiles[id]?.cursedTurns ?? 0) > 0,
            ).length;
            return (
              <div
                key={aid}
                className="p-3.5 rounded-xl border border-slate-700/80 bg-[var(--bg-elevated)] space-y-1.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="font-dq px-2 py-0.5 rounded bg-[var(--bg-surface)] border border-[var(--border-gold)]/70 text-[var(--text-gold)] font-black text-xs">
                      {tag}
                    </span>
                    <div>
                      <div className="font-dq font-black text-sm text-white flex items-center gap-2 flex-wrap">
                        <span>{area.name}</span>
                        {cursed > 0 && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-purple-950 border border-purple-400/50 text-purple-200 text-[11px] font-sans font-bold">
                            <AlertTriangle className="w-3 h-3" />
                            呪い下落中 ({cursed}軒)
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-slate-300 tabular-nums">
                        現在株価{' '}
                        <span className="font-dq font-black text-[var(--text-gold)] text-sm">
                          {area.stockPrice.toLocaleString()}G
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-1.5 text-xs">
                    {state.players.map((p) => (
                      <div
                        key={p.id}
                        className="px-2.5 py-1 rounded-lg bg-[var(--bg-surface)] border border-slate-700 font-bold tabular-nums"
                      >
                        <span style={{ color: p.color }}>
                          {p.name.replace('(CPU)', '').slice(0, 4)}
                        </span>
                        :{' '}
                        <span className="font-dq text-white">
                          {(p.stocks[aid] ?? 0).toLocaleString()}株
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
                <LinkedShopChips state={state} areaId={aid} />
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
