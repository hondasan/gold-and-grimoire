import React, { useState } from 'react';
import { Store } from 'lucide-react';
import {
  getAreaChainCount,
  getMaxInvestAmount,
  getShopPurchaseCost,
} from '../../engine/economy';
import { GameAction, GameState, PlayerState } from '../../types/game';
import { InvestShopPanel } from './economyShared';

export const ShopActionModal: React.FC<{
  state: GameState;
  current: PlayerState;
  isMyTurn: boolean;
  actionHint?: string | null;
  onDispatch: (action: GameAction) => void;
}> = ({ state, current, isMyTurn, actionHint = null, onDispatch }) => {
  const ctx = state.pendingShop;
  const [selectedInvestTileId, setSelectedInvestTileId] = useState<string | null>(null);
  const [investAmount, setInvestAmount] = useState(100);

  if (!ctx) return null;
  if (!isMyTurn && current.isCpu) return null;

  const landedTile = state.tiles[ctx.tileId];
  const price = getShopPurchaseCost(landedTile, current);
  const baseShopPrice = landedTile.basePrice ?? 250;

  const sameAreaOwnShops =
    ctx.mode === 'INVEST_OWN' && landedTile.areaId
      ? state.areas[landedTile.areaId].tileIds
          .map((id) => state.tiles[id])
          .filter(
            (t) =>
              t &&
              t.ownerId === current.id &&
              getMaxInvestAmount(state, t, current.id) > 0,
          )
      : [landedTile];

  const targetTile =
    selectedInvestTileId && sameAreaOwnShops.some((s) => s.id === selectedInvestTileId)
      ? state.tiles[selectedInvestTileId]
      : landedTile;
  const maxInvForTarget = getMaxInvestAmount(state, targetTile, current.id);

  return (
    <div className="fixed inset-0 z-40 bg-slate-950/80 flex items-center justify-center p-3">
      <div className="dq-window rounded-2xl max-w-lg w-full p-5 space-y-4 bg-[#0b1120] max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between gap-3 border-b border-white/25 pb-2.5">
          <h2 className="font-dq font-black text-lg sm:text-xl text-[#fde68a] flex items-center gap-2 truncate">
            <Store className="w-5 h-5 text-[#d4af37] shrink-0" />
            <span className="truncate">{landedTile.name}</span>
          </h2>
          <span className="font-dq font-black text-sm text-white tabular-nums shrink-0">
            所持金 {current.cash.toLocaleString()}G
          </span>
        </div>

        {!isMyTurn ? (
          <div className="py-6 text-center text-sm font-bold text-slate-300">
            {current.name} が店舗について判断しています…
          </div>
        ) : (
          <>
            {actionHint && (
              <div className="text-xs font-bold text-[#fde68a] px-2.5 py-1.5 rounded-lg bg-[#131c31] border border-white/25">
                {actionHint}
              </div>
            )}

            {ctx.mode === 'BUY_EMPTY' && (
              <div className="space-y-4">
                <div className="text-center space-y-1.5 py-1">
                  <div className="font-dq text-3xl font-black text-[#fde68a] tabular-nums">
                    {price.toLocaleString()}G
                  </div>
                  {price < baseShopPrice && (
                    <div className="text-xs text-[#fde68a] tabular-nums">
                      割引適用（元値 {baseShopPrice.toLocaleString()}G）
                    </div>
                  )}
                  {landedTile.areaId && (
                    <div className="text-xs font-bold text-slate-200 tabular-nums">
                      [{String.fromCharCode(65 + state.areaOrder.indexOf(landedTile.areaId))}]{' '}
                      {state.areas[landedTile.areaId].name}（現在所有{' '}
                      {getAreaChainCount(state, landedTile.areaId, current.id)}軒）
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    disabled={current.cash < price}
                    onClick={() =>
                      onDispatch({
                        type: 'BUY_SHOP',
                        playerId: current.id,
                        tileId: landedTile.id,
                      })
                    }
                    className="dq-cmd py-3 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-40 text-slate-950 border-2 border-[#d4af37] font-black text-sm shadow tabular-nums min-h-[48px] cursor-pointer"
                  >
                    購入する ({price.toLocaleString()}G)
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onDispatch({ type: 'SKIP_SHOP_ACTION', playerId: current.id })
                    }
                    className="dq-cmd py-3 rounded-xl bg-[#131c31] hover:bg-slate-800 border-2 border-white/75 text-white font-bold text-sm min-h-[48px] cursor-pointer"
                  >
                    見送る
                  </button>
                </div>
              </div>
            )}

            {ctx.mode === 'INVEST_OWN' && (
              <div className="space-y-3">
                {sameAreaOwnShops.length > 1 && (
                  <div className="space-y-1.5">
                    <div className="text-xs font-bold text-slate-300">
                      同エリアの自店も選択可能:
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {sameAreaOwnShops.map((s) => (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => setSelectedInvestTileId(s.id)}
                          className={`px-3 py-1.5 rounded-xl text-xs font-bold border-2 tabular-nums cursor-pointer ${
                            s.id === targetTile.id
                              ? 'bg-[#131c31] text-[#fde68a] border-[#d4af37]'
                              : 'bg-[#131c31] border-white/35 text-slate-200 hover:border-white/75'
                          }`}
                        >
                          {s.name} ({(s.shopValue ?? s.basePrice ?? 0).toLocaleString()}G)
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {maxInvForTarget > 0 ? (
                  <InvestShopPanel
                    state={state}
                    current={current}
                    targetTile={targetTile}
                    maxInvest={maxInvForTarget}
                    amount={investAmount}
                    onChangeAmount={setInvestAmount}
                    onInvest={(amount) =>
                      onDispatch({
                        type: 'INVEST_SHOP',
                        playerId: current.id,
                        tileId: targetTile.id,
                        amount,
                      })
                    }
                  />
                ) : (
                  <div className="py-4 text-center text-xs text-slate-400 font-bold">
                    この店舗は増資上限に達しています。
                  </div>
                )}

                <button
                  type="button"
                  onClick={() =>
                    onDispatch({ type: 'SKIP_SHOP_ACTION', playerId: current.id })
                  }
                  className="w-full py-2.5 rounded-xl bg-[#131c31] hover:bg-slate-800 border-2 border-white/75 text-white font-bold text-xs min-h-[44px] cursor-pointer"
                >
                  増資しない
                </button>
              </div>
            )}

            {ctx.mode === 'PAID_FEE_BUYOUT_OPTION' && (
              <div className="space-y-4">
                <div className="p-3.5 rounded-xl bg-[#131c31] border border-white/40 space-y-1.5">
                  <div className="text-xs text-slate-200">
                    買い物料{' '}
                    <span className="font-black text-rose-400 tabular-nums">
                      {ctx.feePaid.toLocaleString()}G
                    </span>{' '}
                    を支払いました。
                  </div>
                  <div className="font-dq font-black text-lg text-[#fde68a] tabular-nums">
                    5倍買い費用: {ctx.buyoutCost.toLocaleString()}G
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    disabled={current.cash < ctx.buyoutCost}
                    onClick={() =>
                      onDispatch({
                        type: 'BUYOUT_SHOP_5X',
                        playerId: current.id,
                        tileId: landedTile.id,
                      })
                    }
                    className="dq-cmd py-3 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-40 text-slate-950 border-2 border-[#d4af37] font-black text-sm shadow min-h-[48px] cursor-pointer"
                  >
                    5倍買いする
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onDispatch({ type: 'SKIP_SHOP_ACTION', playerId: current.id })
                    }
                    className="dq-cmd py-3 rounded-xl bg-[#131c31] hover:bg-slate-800 border-2 border-white/75 text-white font-bold text-sm min-h-[48px] cursor-pointer"
                  >
                    見送る
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};
