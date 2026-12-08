import React, { useState } from 'react';
import { Coins, Crown, Store } from 'lucide-react';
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
      <div className="dq-window-gold rounded-2xl max-w-lg w-full p-5 space-y-4 bg-[var(--bg-surface)] max-h-[90vh] overflow-y-auto">
        <div className="text-center border-b border-white/20 pb-2.5">
          <h2 className="font-dq font-black text-xl text-[var(--text-gold)] flex items-center justify-center gap-2">
            <Store className="w-5 h-5 text-[var(--text-gold)]" />
            <span>{landedTile.name}</span>
          </h2>
          <p className="text-xs text-slate-300 mt-1 tabular-nums">
            所持金:{' '}
            <span className="font-dq font-black text-[var(--text-gold)] text-sm">
              {current.cash.toLocaleString()}G
            </span>
          </p>
        </div>

        {!isMyTurn ? (
          <div className="py-6 text-center text-sm font-bold text-slate-300">
            {current.name} が店舗について判断しています…
          </div>
        ) : (
          <>
            {actionHint && (
              <div className="text-xs font-bold bg-indigo-950/70 border border-sky-400/50 text-sky-200 px-3 py-2 rounded-xl">
                {actionHint}
              </div>
            )}

            {ctx.mode === 'BUY_EMPTY' && (
              <div className="space-y-3">
                <div className="p-4 rounded-xl bg-[var(--bg-elevated)] border border-slate-700 text-center space-y-1.5">
                  <div className="text-xs text-slate-300 font-bold">
                    購入価格（購入で +20EXP）
                  </div>
                  <div className="font-dq text-3xl font-black text-[var(--text-gold)] tabular-nums">
                    {price.toLocaleString()}G
                    {price < baseShopPrice && (
                      <span className="ml-2 text-xs font-sans text-emerald-300">
                        (商人10%OFF / 元値 {baseShopPrice.toLocaleString()}G)
                      </span>
                    )}
                  </div>
                  {landedTile.areaId && (
                    <div className="text-xs font-bold text-sky-300 tabular-nums">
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
                    className="dq-cmd py-3 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-500 hover:brightness-110 disabled:opacity-40 text-slate-950 border-2 border-white font-black text-sm shadow tabular-nums min-h-[48px]"
                  >
                    購入する ({price.toLocaleString()}G)
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onDispatch({ type: 'SKIP_SHOP_ACTION', playerId: current.id })
                    }
                    className="dq-cmd py-3 rounded-xl bg-[var(--bg-elevated)] hover:bg-slate-800 border border-slate-600 text-white font-bold text-sm min-h-[48px]"
                  >
                    見送る
                  </button>
                </div>
              </div>
            )}

            {ctx.mode === 'INVEST_OWN' && (
              <div className="space-y-3">
                {sameAreaOwnShops.length > 1 && (
                  <div className="space-y-1">
                    <div className="text-xs font-bold text-slate-300">
                      同エリアの自店も選択可能:
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {sameAreaOwnShops.map((s) => (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => setSelectedInvestTileId(s.id)}
                          className={`px-3 py-1.5 rounded-xl text-xs font-bold border tabular-nums ${
                            s.id === targetTile.id
                              ? 'bg-emerald-500 text-white border-emerald-300'
                              : 'bg-[var(--bg-elevated)] border-slate-700 text-slate-300 hover:bg-slate-800'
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
                  className="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-white font-bold text-xs min-h-[44px]"
                >
                  増資しない
                </button>
              </div>
            )}

            {ctx.mode === 'PAID_FEE_BUYOUT_OPTION' && (
              <div className="space-y-3">
                <div className="p-4 rounded-xl bg-amber-950/35 border border-[var(--border-gold)]/60 space-y-2">
                  <div className="text-xs text-slate-200 flex items-center gap-1.5">
                    <Coins className="w-4 h-4 text-rose-300" />
                    <span>
                      買い物料{' '}
                      <span className="font-black text-rose-300 tabular-nums">
                        {ctx.feePaid.toLocaleString()}G
                      </span>{' '}
                      を支払いました。
                    </span>
                  </div>
                  <div className="font-dq font-black text-lg text-[var(--text-gold)] flex items-center gap-1.5 tabular-nums">
                    <Crown className="w-5 h-5 text-amber-300" />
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
                    className="py-3 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-500 hover:brightness-110 disabled:opacity-40 text-slate-950 font-black text-sm shadow min-h-[48px]"
                  >
                    5倍買いする
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onDispatch({ type: 'SKIP_SHOP_ACTION', playerId: current.id })
                    }
                    className="py-3 rounded-xl bg-[var(--bg-elevated)] hover:bg-slate-800 border border-slate-600 text-white font-bold text-sm min-h-[48px]"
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
