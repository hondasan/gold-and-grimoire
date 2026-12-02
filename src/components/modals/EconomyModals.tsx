import React, { useState } from 'react';
import {
  ARMORS,
  ATTACK_SPELLS,
  DEFENSE_SPELLS,
  FIELD_ITEMS,
  FIELD_SPELLS,
  getFieldItem,
  getFieldSpell,
  ITEM_BY_ID,
  WEAPONS,
} from '../../data/items';
import { ALL_JOB_IDS, isJobUnlocked, JOBS } from '../../data/jobs';
import {
  getAreaChainCount,
  getMaxInvestAmount,
  getStockBuyUnitPrice,
  getVacantFacilityCost,
  getVacantFacilityName,
  previewInvestImpact,
} from '../../engine/economy';
import { getEffectiveStats } from '../../engine/rpg';
import { GameAction, GameState, VacantFacilityType } from '../../types/game';

interface EconomyModalsProps {
  state: GameState;
  controlledPlayerIds: string[];
  showStockBoard: boolean;
  showStockSellModal: boolean;
  showMagicItemModal: boolean;
  inspectedPlayerId: string | null;
  onCloseStockBoard: () => void;
  onCloseStockSellModal: () => void;
  onCloseMagicItemModal: () => void;
  onCloseInspectPlayer: () => void;
  onRequestTileSelection: (callback: (tileId: string) => void, prompt: string) => void;
  onDispatch: (action: GameAction) => void;
}

export const EconomyModals: React.FC<EconomyModalsProps> = ({
  state,
  controlledPlayerIds,
  showStockBoard,
  showStockSellModal,
  showMagicItemModal,
  inspectedPlayerId,
  onCloseStockBoard,
  onCloseStockSellModal,
  onCloseMagicItemModal,
  onCloseInspectPlayer,
  onRequestTileSelection,
  onDispatch,
}) => {
  const current = state.players[state.currentPlayerIndex];
  const isMyTurn = controlledPlayerIds.includes(current?.id);
  const [investAmount, setInvestAmount] = useState(100);
  const [selectedInvestTileId, setSelectedInvestTileId] = useState<string | null>(null);
  const [bankTab, setBankTab] = useState<'STOCK' | 'INVEST' | 'JOB' | 'GEAR'>('STOCK');
  const [pendingSpellId, setPendingSpellId] = useState<string | null>(null);

  // 1. 株価ボード（閲覧専用）
  if (showStockBoard) {
    return (
      <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-3">
        <div className="bg-white rounded-3xl max-w-2xl w-full p-5 shadow-2xl border-2 border-indigo-300 space-y-3 max-h-[85vh] flex flex-col">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-black text-lg text-slate-900">📈 全エリア株価ボード</h2>
              <p className="text-[11px] text-slate-500">
                ※ 株を持っているエリアで店舗が増資されると株価上昇＆買い物料の20%が株主に配当されます！
              </p>
            </div>
            <button
              type="button"
              onClick={onCloseStockBoard}
              className="px-3 py-1 rounded-xl bg-slate-100 hover:bg-slate-200 font-bold text-xs"
            >
              閉じる
            </button>
          </div>
          <div className="overflow-y-auto space-y-2 pr-1">
            {state.areaOrder.map((aid) => {
              const area = state.areas[aid];
              const cursed = area.tileIds.filter(
                (id) => (state.tiles[id]?.cursedTurns ?? 0) > 0,
              ).length;
              return (
                <div
                  key={aid}
                  className="p-3 rounded-2xl border border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-2"
                >
                  <div className="flex items-center gap-2">
                    <span
                      className="w-3.5 h-3.5 rounded-full"
                      style={{ backgroundColor: area.color }}
                    />
                    <div>
                      <div className="font-black text-sm text-slate-900">
                        {area.name}
                        {cursed > 0 && (
                          <span className="ml-2 px-1.5 py-0.5 rounded bg-purple-100 text-purple-700 text-[10px]">
                            呪い下落中 ({cursed}軒)
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        現在株価 <span className="font-black text-slate-900">{area.stockPrice}G</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex gap-2 text-[11px]">
                    {state.players.map((p) => (
                      <div
                        key={p.id}
                        className="px-2 py-1 rounded-lg bg-white border border-slate-200 font-bold"
                      >
                        <span style={{ color: p.color }}>{p.name.slice(0, 4)}</span>:{' '}
                        {p.stocks[aid] ?? 0}株
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  // 2. プレイヤー装備・職業ステータス確認モーダル
  if (inspectedPlayerId) {
    const p = state.players.find((pl) => pl.id === inspectedPlayerId);
    if (!p) return null;
    const eff = getEffectiveStats(p);
    const w = p.weaponId ? ITEM_BY_ID[p.weaponId] : null;
    const a = p.armorId ? ITEM_BY_ID[p.armorId] : null;
    const as = p.attackSpellId ? ITEM_BY_ID[p.attackSpellId] : null;
    const ds = p.defenseSpellId ? ITEM_BY_ID[p.defenseSpellId] : null;

    return (
      <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-3">
        <div className="bg-white rounded-3xl max-w-md w-full p-5 shadow-2xl border-2 border-sky-300 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-black text-lg text-slate-900">{p.name} のステータス</h2>
              <div className="text-xs font-bold text-indigo-600">
                {JOBS[p.jobId].name} Lv.{p.level} （次Lvまで {Math.max(0, p.nextExp - p.exp)}EXP）
              </div>
            </div>
            <button
              type="button"
              onClick={onCloseInspectPlayer}
              className="px-3 py-1 rounded-xl bg-slate-100 hover:bg-slate-200 font-bold text-xs"
            >
              閉じる
            </button>
          </div>
          <div className="grid grid-cols-5 gap-1.5 text-center bg-slate-50 p-2 rounded-2xl border">
            {[
              ['HP', `${eff.hp}/${eff.maxHp}`],
              ['AT', eff.at],
              ['DF', eff.df],
              ['MG', eff.mg],
              ['SP', eff.sp],
            ].map(([k, v]) => (
              <div key={String(k)}>
                <div className="text-[10px] font-bold text-slate-500">{k}</div>
                <div className="font-black text-xs text-slate-900">{v}</div>
              </div>
            ))}
          </div>
          <div className="text-xs bg-indigo-50 p-2.5 rounded-xl border border-indigo-200">
            <span className="font-black text-indigo-900">職業パッシブ「{JOBS[p.jobId].passiveName}」:</span>
            <span className="text-indigo-800 ml-1">{JOBS[p.jobId].passiveDesc}</span>
          </div>
          <div className="space-y-1.5 text-xs">
            <div className="p-2 rounded-xl bg-slate-50 border">
              <span className="font-bold text-slate-500">🗡 武器:</span>{' '}
              <span className="font-black text-slate-900">{w?.name ?? 'なし'}</span>
            </div>
            <div className="p-2 rounded-xl bg-slate-50 border">
              <span className="font-bold text-slate-500">🛡 防具:</span>{' '}
              <span className="font-black text-slate-900">{a?.name ?? 'なし'}</span>
            </div>
            <div className="p-2 rounded-xl bg-slate-50 border">
              <span className="font-bold text-slate-500">🔥 攻撃魔法:</span>{' '}
              <span className="font-black text-slate-900">{as?.name ?? '魔力弾(標準)'}</span>
            </div>
            <div className="p-2 rounded-xl bg-slate-50 border">
              <span className="font-bold text-slate-500">🔮 防御魔法:</span>{' '}
              <span className="font-black text-slate-900">{ds?.name ?? '基本障壁(標準)'}</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // 3. 株売却モーダル（PRE_ROLL時）
  if (showStockSellModal && isMyTurn && state.phase === 'PRE_ROLL') {
    const heldAreas = state.areaOrder.filter((aid) => (current.stocks[aid] ?? 0) > 0);
    return (
      <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-3">
        <div className="bg-white rounded-3xl max-w-lg w-full p-5 shadow-2xl border-2 border-emerald-400 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-black text-lg text-slate-900">📉 保有株の売却</h2>
            <button
              type="button"
              onClick={onCloseStockSellModal}
              className="px-3 py-1 rounded-xl bg-slate-100 font-bold text-xs"
            >
              閉じる
            </button>
          </div>
          {heldAreas.length === 0 ? (
            <div className="py-6 text-center text-sm text-slate-500 font-bold">
              現在保有している株はありません。
            </div>
          ) : (
            <div className="space-y-2 max-h-80 overflow-y-auto">
              {heldAreas.map((aid) => {
                const area = state.areas[aid];
                const cnt = current.stocks[aid] ?? 0;
                return (
                  <div
                    key={aid}
                    className="p-3 rounded-2xl border border-slate-200 bg-slate-50 flex items-center justify-between gap-2"
                  >
                    <div>
                      <div className="font-black text-sm text-slate-900">{area.name}</div>
                      <div className="text-xs text-slate-600">
                        株価 {area.stockPrice}G / 保有 {cnt}株
                      </div>
                    </div>
                    <div className="flex gap-1.5">
                      {[1, 10, cnt].map((n, idx) => (
                        <button
                          key={idx}
                          type="button"
                          disabled={cnt < n}
                          onClick={() =>
                            onDispatch({
                              type: 'SELL_STOCK',
                              playerId: current.id,
                              areaId: aid,
                              shares: n,
                            })
                          }
                          className="px-2.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white text-xs font-bold"
                        >
                          {idx === 2 ? '全売り' : `${n}株売`}
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    );
  }

  // 4. 魔法・アイテム使用モーダル（PRE_ROLL時）
  if (showMagicItemModal && isMyTurn && state.phase === 'PRE_ROLL') {
    const selectedSpell = pendingSpellId ? getFieldSpell(pendingSpellId) : null;

    return (
      <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-3">
        <div className="bg-white rounded-3xl max-w-lg w-full p-5 shadow-2xl border-2 border-purple-400 space-y-3 max-h-[85vh] overflow-y-auto">
          <div className="flex items-center justify-between">
            <h2 className="font-black text-lg text-slate-900">✨ フィールド魔法 ＆ アイテム</h2>
            <button
              type="button"
              onClick={() => {
                setPendingSpellId(null);
                onCloseMagicItemModal();
              }}
              className="px-3 py-1 rounded-xl bg-slate-100 font-bold text-xs"
            >
              閉じる
            </button>
          </div>

          {selectedSpell ? (
            <div className="space-y-3 bg-purple-50 p-3 rounded-2xl border border-purple-200">
              <div className="font-black text-sm text-purple-950">
                【{selectedSpell.name}】の対象を選択
              </div>
              <p className="text-xs text-purple-800">{selectedSpell.flavor}</p>

              {selectedSpell.needsTargetPlayer && (
                <div className="grid grid-cols-1 gap-1.5">
                  {state.players
                    .filter((p) => p.id !== current.id && !p.isEliminated)
                    .map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => {
                          onDispatch({
                            type: 'USE_FIELD_SPELL',
                            playerId: current.id,
                            spellId: selectedSpell.id,
                            targetPlayerId: p.id,
                          });
                          setPendingSpellId(null);
                          onCloseMagicItemModal();
                        }}
                        className="p-2.5 rounded-xl bg-white hover:bg-purple-100 border border-purple-300 text-left text-xs font-bold"
                      >
                        {p.name}（現金 {p.cash.toLocaleString()}G / HP {p.stats.hp}）
                      </button>
                    ))}
                </div>
              )}

              {selectedSpell.needsTargetArea && (
                <div className="grid grid-cols-2 gap-1.5">
                  {state.areaOrder.map((aid) => (
                    <button
                      key={aid}
                      type="button"
                      onClick={() => {
                        onDispatch({
                          type: 'USE_FIELD_SPELL',
                          playerId: current.id,
                          spellId: selectedSpell.id,
                          targetAreaId: aid,
                        });
                        setPendingSpellId(null);
                        onCloseMagicItemModal();
                      }}
                      className="p-2 rounded-xl bg-white hover:bg-purple-100 border border-purple-300 text-left text-xs font-bold"
                    >
                      {state.areas[aid].name} ({state.areas[aid].stockPrice}G)
                    </button>
                  ))}
                </div>
              )}

              {selectedSpell.needsTargetTile && (
                <button
                  type="button"
                  onClick={() => {
                    const sid = selectedSpell.id;
                    setPendingSpellId(null);
                    onCloseMagicItemModal();
                    onRequestTileSelection((tileId) => {
                      onDispatch({
                        type: 'USE_FIELD_SPELL',
                        playerId: current.id,
                        spellId: sid,
                        targetTileId: tileId,
                      });
                    }, `【${selectedSpell.name}】を唱える店舗を盤面からクリック！`);
                  }}
                  className="w-full py-2.5 rounded-xl bg-purple-600 text-white font-black text-xs"
                >
                  盤面から店舗を選ぶ
                </button>
              )}

              <button
                type="button"
                onClick={() => setPendingSpellId(null)}
                className="text-xs font-bold text-slate-500 underline"
              >
                戻る
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {current.darkLordTurns > 0 && (
                <div className="p-3 rounded-2xl bg-gradient-to-r from-purple-900 to-rose-900 text-white space-y-2">
                  <div className="font-black text-xs">😈 魔王専用奥義（残{current.darkLordTurns}ターン）</div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onDispatch({
                          type: 'USE_DARK_LORD_POWER',
                          playerId: current.id,
                          power: 'ABYSS_DRAIN',
                        });
                        onCloseMagicItemModal();
                      }}
                      className="p-2 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-bold"
                    >
                      アビス・ドレイン（全員から8%吸収）
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const targetArea =
                          state.areaOrder.find((aid) =>
                            state.areas[aid].tileIds.some((tid) => {
                              const o = state.tiles[tid].ownerId;
                              return o && o !== current.id;
                            }),
                          ) ?? state.areaOrder[0];
                        onDispatch({
                          type: 'USE_DARK_LORD_POWER',
                          playerId: current.id,
                          power: 'CATASTROPHE',
                          targetAreaId: targetArea,
                        });
                        onCloseMagicItemModal();
                      }}
                      className="p-2 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-bold"
                    >
                      カタストロフィ（他店エリア呪い）
                    </button>
                  </div>
                </div>
              )}

              <div>
                <div className="text-xs font-bold text-slate-500 mb-1">フィールド魔法</div>
                {current.fieldSpells.length === 0 ? (
                  <div className="text-xs text-slate-400">所持しているフィールド魔法はありません</div>
                ) : (
                  <div className="space-y-1.5">
                    {current.fieldSpells.map((sid, idx) => {
                      const sp = getFieldSpell(sid);
                      if (!sp) return null;
                      return (
                        <div
                          key={`${sid}_${idx}`}
                          className="p-2.5 rounded-xl border border-purple-200 bg-purple-50 flex items-center justify-between gap-2"
                        >
                          <div>
                            <div className="font-black text-xs text-purple-950">{sp.name}</div>
                            <div className="text-[11px] text-purple-800">{sp.flavor}</div>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              if (sp.needsTargetArea || sp.needsTargetPlayer || sp.needsTargetTile) {
                                setPendingSpellId(sp.id);
                              } else {
                                onDispatch({
                                  type: 'USE_FIELD_SPELL',
                                  playerId: current.id,
                                  spellId: sp.id,
                                });
                                onCloseMagicItemModal();
                              }
                            }}
                            className="shrink-0 px-3 py-1.5 rounded-xl bg-purple-600 text-white text-xs font-bold"
                          >
                            詠唱
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div>
                <div className="text-xs font-bold text-slate-500 mb-1">アイテム</div>
                {current.items.length === 0 ? (
                  <div className="text-xs text-slate-400">所持しているアイテムはありません</div>
                ) : (
                  <div className="space-y-1.5">
                    {current.items.map((iid, idx) => {
                      const it = getFieldItem(iid);
                      if (!it) return null;
                      return (
                        <div
                          key={`${iid}_${idx}`}
                          className="p-2.5 rounded-xl border border-sky-200 bg-sky-50 flex items-center justify-between gap-2"
                        >
                          <div>
                            <div className="font-black text-xs text-sky-950">{it.name}</div>
                            <div className="text-[11px] text-sky-800">{it.flavor}</div>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              if (it.needsTargetTile) {
                                onCloseMagicItemModal();
                                onRequestTileSelection((tileId) => {
                                  onDispatch({
                                    type: 'USE_FIELD_ITEM',
                                    playerId: current.id,
                                    itemId: it.id,
                                    targetTileId: tileId,
                                  });
                                }, `「${it.name}」で移動したいマスを盤面からクリック！`);
                              } else {
                                onDispatch({
                                  type: 'USE_FIELD_ITEM',
                                  playerId: current.id,
                                  itemId: it.id,
                                });
                                onCloseMagicItemModal();
                              }
                            }}
                            className="shrink-0 px-3 py-1.5 rounded-xl bg-sky-600 text-white text-xs font-bold"
                          >
                            使用
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  // 5. 銀行通過・株購入・自店増資・転職・出張武具モーダル
  if (state.phase === 'PASSING_BANK' && state.bankPass) {
    const bp = state.bankPass;
    const ownInvestableShops = state.tileOrder
      .map((id) => state.tiles[id])
      .filter(
        (t) =>
          t.ownerId === current.id &&
          getMaxInvestAmount(state, t, current.id) > 0,
      );
    const activeBankTileId =
      selectedInvestTileId && ownInvestableShops.some((s) => s.id === selectedInvestTileId)
        ? selectedInvestTileId
        : ownInvestableShops[0]?.id ?? null;
    const activeBankShop = activeBankTileId ? state.tiles[activeBankTileId] : null;
    const bankMaxInv = activeBankShop
      ? getMaxInvestAmount(state, activeBankShop, current.id)
      : 0;
    const clampedBankInv = Math.min(investAmount, bankMaxInv);
    const bankPreview = activeBankShop
      ? previewInvestImpact(state, activeBankShop.id, clampedBankInv, current.id)
      : null;

    const gearCatalog = [
      ...WEAPONS.filter((w) => w.tier <= 2),
      ...ARMORS.filter((a) => a.tier <= 2),
      ...ATTACK_SPELLS.filter((s) => s.tier <= 2),
      ...DEFENSE_SPELLS.filter((s) => s.tier <= 2),
      ...FIELD_ITEMS.slice(0, 4),
    ];

    return (
      <div className="fixed inset-0 z-50 bg-slate-900/65 backdrop-blur-sm flex items-center justify-center p-3">
        <div className="bg-white rounded-3xl max-w-2xl w-full p-5 shadow-2xl border-4 border-amber-400 space-y-3 max-h-[88vh] flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-black text-lg text-slate-900">
                🏦 銀行窓口 {bp.remainingSteps > 0 ? `（残り ${bp.remainingSteps} 歩）` : ''}
              </h2>
              <div className="text-xs text-slate-600">
                {current.name} の所持金:{' '}
                <span className="font-black text-indigo-700">
                  {current.cash.toLocaleString()}G
                </span>
              </div>
            </div>
            {bp.completedLap && (
              <div className="px-3 py-1 rounded-xl bg-emerald-100 border border-emerald-300 text-emerald-900 text-xs font-black">
                🎉 サラリー +{bp.salaryPaid}G / +{bp.expGained}EXP！
              </div>
            )}
          </div>

          {!isMyTurn ? (
            <div className="py-8 text-center text-sm font-bold text-slate-500">
              {current.name} が銀行で手続きをしています…
            </div>
          ) : (
            <>
              <div className="flex gap-1.5 overflow-x-auto pb-0.5">
                {bp.canBuyStock && (
                  <button
                    type="button"
                    onClick={() => setBankTab('STOCK')}
                    className={`shrink-0 px-3 py-1.5 rounded-xl text-xs font-black ${
                      bankTab === 'STOCK'
                        ? 'bg-indigo-600 text-white'
                        : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    📈 株購入
                  </button>
                )}
                {bp.canInvestOwnShop && (
                  <button
                    type="button"
                    onClick={() => setBankTab('INVEST')}
                    className={`shrink-0 px-3 py-1.5 rounded-xl text-xs font-black ${
                      bankTab === 'INVEST'
                        ? 'bg-emerald-600 text-white'
                        : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    🏗 自店増資 {bp.hasBankInvested ? '(済)' : ''}
                  </button>
                )}
                {bp.canChangeJob && (
                  <button
                    type="button"
                    onClick={() => setBankTab('JOB')}
                    className={`shrink-0 px-3 py-1.5 rounded-xl text-xs font-black ${
                      bankTab === 'JOB'
                        ? 'bg-indigo-600 text-white'
                        : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    ⚔️ 転職
                  </button>
                )}
                {bp.canBuyEquipment && (
                  <button
                    type="button"
                    onClick={() => setBankTab('GEAR')}
                    className={`shrink-0 px-3 py-1.5 rounded-xl text-xs font-black ${
                      bankTab === 'GEAR'
                        ? 'bg-amber-600 text-white'
                        : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    🗡 出張武具・道具
                  </button>
                )}
              </div>

              <div className="overflow-y-auto flex-1 space-y-2 pr-1">
                {bankTab === 'STOCK' && bp.canBuyStock && (
                  <div className="space-y-2">
                    <div className="text-[11px] bg-sky-50 border border-sky-200 rounded-xl p-2 text-sky-900">
                      💡 <strong>ヒント</strong>：自分の店が多いエリアの株を買って増資すると大儲け！10株まとめ買いで株価も+2G上がります。
                    </div>
                    {state.areaOrder.map((aid) => {
                      const area = state.areas[aid];
                      const unit = getStockBuyUnitPrice(area, current);
                      const hold = current.stocks[aid] ?? 0;
                      const ownShops = getAreaChainCount(state, aid, current.id);
                      return (
                        <div
                          key={aid}
                          className="p-3 rounded-2xl border border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-2"
                        >
                          <div className="flex items-center gap-2">
                            <span
                              className="w-3 h-3 rounded-full"
                              style={{ backgroundColor: area.color }}
                            />
                            <div>
                              <div className="font-black text-sm text-slate-900">
                                {area.name}
                                {ownShops > 0 && (
                                  <span className="ml-1.5 text-[10px] px-1.5 py-0.5 rounded bg-amber-100 text-amber-800">
                                    自店{ownShops}軒
                                  </span>
                                )}
                              </div>
                              <div className="text-xs text-slate-600">
                                1株 <span className="font-black">{unit}G</span> / 保有 {hold}株
                              </div>
                            </div>
                          </div>
                          <div className="flex gap-1.5">
                            {[1, 5, 10].map((n) => (
                              <button
                                key={n}
                                type="button"
                                disabled={current.cash < unit * n || hold + n > 99}
                                onClick={() =>
                                  onDispatch({
                                    type: 'BUY_STOCK',
                                    playerId: current.id,
                                    areaId: aid,
                                    shares: n,
                                  })
                                }
                                className="px-2.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-35 text-white text-xs font-bold"
                              >
                                +{n}株 ({unit * n}G)
                              </button>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {bankTab === 'INVEST' && bp.canInvestOwnShop && (
                  <div className="space-y-3">
                    {bp.hasBankInvested ? (
                      <div className="py-6 text-center text-sm font-bold text-emerald-700 bg-emerald-50 rounded-2xl border border-emerald-200">
                        ✅ 今回の銀行通過での増資は完了しました！
                      </div>
                    ) : ownInvestableShops.length === 0 || !activeBankShop || !bankPreview ? (
                      <div className="py-6 text-center text-sm text-slate-500 font-bold">
                        増資できるお店がありません。
                      </div>
                    ) : (
                      <>
                        <div className="flex flex-wrap gap-1.5">
                          {ownInvestableShops.map((s) => (
                            <button
                              key={s.id}
                              type="button"
                              onClick={() => setSelectedInvestTileId(s.id)}
                              className={`px-2.5 py-1.5 rounded-xl text-xs font-bold border ${
                                s.id === activeBankShop.id
                                  ? 'bg-emerald-600 text-white border-emerald-700'
                                  : 'bg-slate-50 border-slate-300 text-slate-700'
                              }`}
                            >
                              {s.name} ({s.shopValue}G)
                            </button>
                          ))}
                        </div>

                        <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-300 text-xs space-y-1.5">
                          <div className="font-black text-emerald-950">
                            📊 増資ビフォー／アフター予測（+{clampedBankInv}G 増資 / 支払 {bankPreview.actualCost}G）
                          </div>
                          <div className="grid grid-cols-2 gap-2">
                            <div className="bg-white p-2 rounded-xl border border-emerald-200">
                              <div className="text-slate-500">買い物料</div>
                              <div className="font-black text-sm text-slate-900">
                                {bankPreview.oldFee}G →{' '}
                                <span className="text-emerald-600">{bankPreview.newFee}G</span>
                              </div>
                            </div>
                            <div className="bg-white p-2 rounded-xl border border-emerald-200">
                              <div className="text-slate-500">エリア株価</div>
                              <div className="font-black text-sm text-slate-900">
                                {bankPreview.oldStockPrice}G →{' '}
                                <span className="text-indigo-600">{bankPreview.newStockPrice}G</span>
                              </div>
                            </div>
                          </div>
                          {bankPreview.stockGainForPlayer > 0 && (
                            <div className="font-black text-amber-800 bg-amber-100 px-2.5 py-1 rounded-lg">
                              💰 あなたの保有株の評価益 +{bankPreview.stockGainForPlayer.toLocaleString()}G！ (+25EXP)
                            </div>
                          )}
                        </div>

                        <div className="flex flex-wrap gap-1.5">
                          {[50, 100, 200, 400, bankMaxInv]
                            .filter((v, idx, arr) => v > 0 && v <= bankMaxInv && arr.indexOf(v) === idx)
                            .map((v) => (
                              <button
                                key={v}
                                type="button"
                                onClick={() => setInvestAmount(v)}
                                className={`px-3 py-1.5 rounded-xl text-xs font-bold border ${
                                  investAmount === v
                                    ? 'bg-emerald-600 text-white border-emerald-700'
                                    : 'bg-slate-50 border-slate-300'
                                }`}
                              >
                                +{v}G
                              </button>
                            ))}
                        </div>

                        <button
                          type="button"
                          disabled={current.cash < bankPreview.actualCost || clampedBankInv <= 0}
                          onClick={() =>
                            onDispatch({
                              type: 'INVEST_SHOP',
                              playerId: current.id,
                              tileId: activeBankShop.id,
                              amount: clampedBankInv,
                            })
                          }
                          className="w-full py-2.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white font-black text-xs"
                        >
                          「{activeBankShop.name}」に増資する！
                        </button>
                      </>
                    )}
                  </div>
                )}

                {bankTab === 'JOB' && bp.canChangeJob && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {ALL_JOB_IDS.map((jid) => {
                      const j = JOBS[jid];
                      const unlocked = isJobUnlocked(current, jid);
                      const isCur = current.jobId === jid;
                      return (
                        <div
                          key={jid}
                          className={`p-3 rounded-2xl border ${
                            isCur
                              ? 'border-indigo-500 bg-indigo-50'
                              : unlocked
                                ? 'border-emerald-300 bg-emerald-50/60'
                                : 'border-slate-200 bg-slate-50 opacity-60'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-black text-sm text-slate-900">{j.name}</span>
                            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-white border">
                              {j.tier === 'ULTIMATE'
                                ? '最上位'
                                : j.tier === 'ADVANCED'
                                  ? '上位職'
                                  : '基本職'}
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-600 mt-0.5">{j.passiveDesc}</div>
                          <div className="text-[10px] text-slate-500 mt-1">条件: {j.unlockDesc}</div>
                          {!isCur && unlocked && (
                            <button
                              type="button"
                              onClick={() =>
                                onDispatch({
                                  type: 'CHANGE_JOB',
                                  playerId: current.id,
                                  jobId: jid,
                                })
                              }
                              className="mt-2 w-full py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs"
                            >
                              この職業に転職する
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}

                {bankTab === 'GEAR' && bp.canBuyEquipment && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {gearCatalog.map((item) => (
                      <div
                        key={item.id}
                        className="p-2.5 rounded-2xl border border-slate-200 bg-slate-50 flex flex-col justify-between gap-1.5"
                      >
                        <div>
                          <div className="flex justify-between gap-2 font-black text-xs text-slate-900">
                            <span>{item.name}</span>
                            <span className="text-amber-700">{item.price}G</span>
                          </div>
                          <p className="text-[10px] text-slate-600 mt-0.5">{item.flavor}</p>
                        </div>
                        <button
                          type="button"
                          disabled={current.cash < item.price}
                          onClick={() =>
                            onDispatch({
                              type: 'BUY_EQUIPMENT',
                              playerId: current.id,
                              itemId: item.id,
                            })
                          }
                          className="w-full py-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 disabled:opacity-35 text-white font-black text-xs"
                        >
                          購入する
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() =>
                  onDispatch({ type: 'FINISH_BANK_PASS', playerId: current.id })
                }
                className="w-full py-3 rounded-2xl bg-amber-500 hover:bg-amber-600 text-white font-black text-sm shadow"
              >
                {bp.remainingSteps > 0
                  ? `窓口を閉じて移動を続ける（残り ${bp.remainingSteps} 歩）`
                  : '手続きを完了する'}
              </button>
            </>
          )}
        </div>
      </div>
    );
  }

  // 6. 店舗購入 / 同エリア増資 / 5倍買い モーダル
  if (state.phase === 'SHOP_ACTION' && state.pendingShop) {
    const ctx = state.pendingShop;
    const landedTile = state.tiles[ctx.tileId];
    const price = landedTile.basePrice ?? 250;

    // 同エリア内で自分が所有＆増資可能な店舗リスト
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
    const clampedInv = Math.min(investAmount, maxInvForTarget);
    const investPreview =
      ctx.mode === 'INVEST_OWN'
        ? previewInvestImpact(state, targetTile.id, clampedInv, current.id)
        : null;

    return (
      <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-3">
        <div className="bg-white rounded-3xl max-w-md w-full p-5 shadow-2xl border-4 border-sky-400 space-y-4">
          <div className="text-center">
            <h2 className="font-black text-xl text-slate-900">🏪 {landedTile.name}</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              所持金: <span className="font-black text-indigo-700">{current.cash.toLocaleString()}G</span>
            </p>
          </div>

          {!isMyTurn ? (
            <div className="py-6 text-center text-sm font-bold text-slate-500">
              {current.name} が店舗について判断しています…
            </div>
          ) : (
            <>
              {ctx.mode === 'BUY_EMPTY' && (
                <div className="space-y-3">
                  <div className="p-3 rounded-2xl bg-sky-50 border border-sky-200 text-center space-y-1">
                    <div className="text-xs text-slate-600">購入価格（購入で +20EXP！）</div>
                    <div className="text-2xl font-black text-slate-900">{price}G</div>
                    {landedTile.areaId && (
                      <div className="text-[11px] font-bold text-indigo-700">
                        {state.areas[landedTile.areaId].name}（現在所有{' '}
                        {getAreaChainCount(state, landedTile.areaId, current.id)}軒）
                      </div>
                    )}
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      disabled={current.cash < price}
                      onClick={() =>
                        onDispatch({ type: 'BUY_SHOP', playerId: current.id, tileId: landedTile.id })
                      }
                      className="py-3 rounded-2xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 text-white font-black text-sm"
                    >
                      購入する
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onDispatch({ type: 'SKIP_SHOP_ACTION', playerId: current.id })
                      }
                      className="py-3 rounded-2xl bg-slate-200 hover:bg-slate-300 text-slate-800 font-black text-sm"
                    >
                      見送る
                    </button>
                  </div>
                </div>
              )}

              {ctx.mode === 'INVEST_OWN' && investPreview && (
                <div className="space-y-3">
                  {sameAreaOwnShops.length > 1 && (
                    <div>
                      <div className="text-[11px] font-bold text-slate-500 mb-1">
                        同じエリアの自店ならどこでも増資OK：
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {sameAreaOwnShops.map((s) => (
                          <button
                            key={s.id}
                            type="button"
                            onClick={() => setSelectedInvestTileId(s.id)}
                            className={`px-2.5 py-1 rounded-xl text-xs font-bold border ${
                              s.id === targetTile.id
                                ? 'bg-emerald-600 text-white border-emerald-700'
                                : 'bg-slate-50 border-slate-300'
                            }`}
                          >
                            {s.name} ({s.shopValue}G)
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs space-y-1.5">
                    <div className="font-black text-emerald-950">
                      📊 増資予測（+{clampedInv}G / 支払 {investPreview.actualCost}G / +25EXP）
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div className="bg-white p-2 rounded-xl border border-emerald-200">
                        <div className="text-slate-500">買い物料</div>
                        <div className="font-black text-slate-900">
                          {investPreview.oldFee}G →{' '}
                          <span className="text-emerald-600">{investPreview.newFee}G</span>
                        </div>
                      </div>
                      <div className="bg-white p-2 rounded-xl border border-emerald-200">
                        <div className="text-slate-500">エリア株価</div>
                        <div className="font-black text-slate-900">
                          {investPreview.oldStockPrice}G →{' '}
                          <span className="text-indigo-600">{investPreview.newStockPrice}G</span>
                        </div>
                      </div>
                    </div>
                    {investPreview.stockGainForPlayer > 0 && (
                      <div className="font-black text-amber-800 bg-amber-100 px-2 py-1 rounded-lg">
                        💰 保有株の評価益 +{investPreview.stockGainForPlayer.toLocaleString()}G！
                      </div>
                    )}
                    {current.halfPriceInvestReady && (
                      <div className="font-black text-amber-700">✨ 半額増資チケット適用中！</div>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {[50, 100, 200, 400, maxInvForTarget]
                      .filter((v, idx, arr) => v > 0 && v <= maxInvForTarget && arr.indexOf(v) === idx)
                      .map((v) => (
                        <button
                          key={v}
                          type="button"
                          onClick={() => setInvestAmount(v)}
                          className={`px-3 py-1.5 rounded-xl text-xs font-bold border ${
                            investAmount === v
                              ? 'bg-emerald-600 text-white border-emerald-700'
                              : 'bg-slate-50 border-slate-300'
                          }`}
                        >
                          +{v}G
                        </button>
                      ))}
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      disabled={current.cash < investPreview.actualCost || clampedInv <= 0}
                      onClick={() =>
                        onDispatch({
                          type: 'INVEST_SHOP',
                          playerId: current.id,
                          tileId: targetTile.id,
                          amount: clampedInv,
                        })
                      }
                      className="py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white font-black text-sm"
                    >
                      増資する
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onDispatch({ type: 'SKIP_SHOP_ACTION', playerId: current.id })
                      }
                      className="py-3 rounded-2xl bg-slate-200 text-slate-800 font-black text-sm"
                    >
                      しない
                    </button>
                  </div>
                </div>
              )}

              {ctx.mode === 'PAID_FEE_BUYOUT_OPTION' && (
                <div className="space-y-3">
                  <div className="p-3 rounded-2xl bg-amber-50 border border-amber-300 text-xs">
                    買い物料 {ctx.feePaid}G を支払いました！
                    <div className="font-black text-base text-amber-950 mt-1">
                      5倍買い費用: {ctx.buyoutCost.toLocaleString()}G
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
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
                      className="py-3 rounded-2xl bg-amber-500 hover:bg-amber-600 disabled:opacity-40 text-white font-black text-sm"
                    >
                      5倍買いする！
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onDispatch({ type: 'SKIP_SHOP_ACTION', playerId: current.id })
                      }
                      className="py-3 rounded-2xl bg-slate-200 text-slate-800 font-black text-sm"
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
  }

  // 7. 空き地改築モーダル
  if (state.phase === 'VACANT_BUILD' && state.pendingVacantTileId) {
    const tid = state.pendingVacantTileId;
    const facilities: VacantFacilityType[] = [
      'CHECKPOINT',
      'TAX_OFFICE',
      'ARCANE_TOWER',
      'GUILD_BRANCH',
    ];
    return (
      <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-3">
        <div className="bg-white rounded-3xl max-w-md w-full p-5 shadow-2xl border-4 border-emerald-400 space-y-3">
          <h2 className="font-black text-lg text-slate-900">
            🏗 {state.tiles[tid]?.name} に施設を建設（+20EXP）
          </h2>
          {!isMyTurn ? (
            <div className="py-6 text-center text-sm font-bold text-slate-500">
              {current.name} が建設する施設を選んでいます…
            </div>
          ) : (
            <div className="space-y-2">
              {facilities.map((f) => {
                const cost = getVacantFacilityCost(f);
                return (
                  <button
                    key={f}
                    type="button"
                    disabled={current.cash < cost}
                    onClick={() =>
                      onDispatch({
                        type: 'BUILD_VACANT',
                        playerId: current.id,
                        tileId: tid,
                        facilityType: f,
                      })
                    }
                    className="w-full p-3 rounded-2xl border-2 border-emerald-200 bg-emerald-50 hover:bg-emerald-100 disabled:opacity-40 text-left flex justify-between items-center"
                  >
                    <span className="font-black text-xs text-emerald-950">
                      {getVacantFacilityName(f)}
                    </span>
                    <span className="font-black text-sm text-emerald-700">{cost}G</span>
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() =>
                  onDispatch({ type: 'SKIP_VACANT_BUILD', playerId: current.id })
                }
                className="w-full py-2.5 rounded-2xl bg-slate-200 text-slate-800 font-bold text-xs"
              >
                建設しない
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  // 8. 武器防具屋 / 魔導書＆道具屋
  if (state.phase === 'EQUIPMENT_SHOP' && state.pendingEquipShopType) {
    const isArmory = state.pendingEquipShopType === 'ARMORY';
    const catalog = isArmory
      ? [...WEAPONS, ...ARMORS]
      : [...ATTACK_SPELLS, ...DEFENSE_SPELLS, ...FIELD_SPELLS, ...FIELD_ITEMS];

    return (
      <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-3">
        <div className="bg-slate-900 text-white rounded-3xl max-w-2xl w-full p-5 shadow-2xl border-2 border-amber-400/60 space-y-3 max-h-[88vh] flex flex-col">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-black text-lg">
                {isArmory ? '🗡 伝説の武器・防具屋' : '📖 禁忌の魔導書 ＆ 道具屋'}
              </h2>
              <div className="text-xs text-amber-300 font-bold">
                {current.name} の所持金: {current.cash.toLocaleString()}G
              </div>
            </div>
            {isMyTurn && (
              <button
                type="button"
                onClick={() =>
                  onDispatch({ type: 'CLOSE_EQUIPMENT_SHOP', playerId: current.id })
                }
                className="px-4 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-black text-xs"
              >
                店を出る
              </button>
            )}
          </div>

          {!isMyTurn ? (
            <div className="py-8 text-center text-sm font-bold text-slate-300">
              {current.name} が品定めをしています…
            </div>
          ) : (
            <div className="overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-2 pr-1">
              {catalog.map((item) => {
                const canAfford = current.cash >= item.price;
                let statText = '';
                if (item.kind === 'WEAPON') {
                  statText = `AT+${item.atBonus} MG+${item.mgBonus} SP+${item.spBonus}`;
                } else if (item.kind === 'ARMOR') {
                  statText = `DF+${item.dfBonus} HP+${item.hpBonus} MG+${item.mgBonus}`;
                } else if (item.kind === 'ATTACK_SPELL') {
                  statText = `攻撃魔法 / 威力${item.power}`;
                } else if (item.kind === 'DEFENSE_SPELL') {
                  statText = `防御魔法 / 軽減${Math.round(item.reductionRatio * 100)}%`;
                } else if (item.kind === 'FIELD_SPELL') {
                  statText = `フィールド魔法`;
                } else {
                  statText = `道具`;
                }

                return (
                  <div
                    key={item.id}
                    className="p-3 rounded-2xl bg-slate-800/90 border border-slate-700 flex flex-col justify-between gap-2"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div className="font-black text-xs text-amber-200">{item.name}</div>
                        <span className="shrink-0 font-black text-xs text-emerald-300">
                          {item.price}G
                        </span>
                      </div>
                      <div className="text-[10px] font-bold text-sky-300 mt-0.5">{statText}</div>
                      <p className="text-[11px] text-slate-300 mt-1">{item.flavor}</p>
                    </div>
                    <button
                      type="button"
                      disabled={!canAfford}
                      onClick={() =>
                        onDispatch({
                          type: 'BUY_EQUIPMENT',
                          playerId: current.id,
                          itemId: item.id,
                        })
                      }
                      className="w-full py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-35 text-white font-black text-xs"
                    >
                      購入する
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    );
  }

  return null;
};
