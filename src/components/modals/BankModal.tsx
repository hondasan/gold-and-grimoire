import React, { useState } from 'react';
import {
  Backpack,
  Building2,
  Coins,
  Crown,
  Flame,
  Hammer,
  Landmark,
  Lightbulb,
  Link2,
  Lock,
  Shuffle,
  Skull,
  Sparkles,
  Sword,
  Swords,
  TrendingDown,
  TrendingUp,
  Wand2,
  X,
} from 'lucide-react';
import {
  FIELD_ITEMS,
  getFieldItem,
  getFieldSpell,
  SHOP_ARMORS,
  SHOP_ATTACK_SPELLS,
  SHOP_DEFENSE_SPELLS,
  SHOP_WEAPONS,
} from '../../data/items';
import {
  ADVANCED_JOBS,
  BASIC_JOBS,
  isJobUnlocked,
  isSecretJobDiscovered,
  JOBS,
  SECRET_JOBS,
  ULTIMATE_JOBS,
} from '../../data/jobs';
import {
  getAreaChainCount,
  getMaxInvestAmount,
  getStockBuyUnitPrice,
  getVacantFacilityCost,
  getVacantFacilityName,
} from '../../engine/economy';
import {
  getJobExpForNextLevel,
  getPlayerJobExp,
  getPlayerJobLevel,
  sanitizeInheritPassives,
} from '../../engine/rpg';
import {
  GameAction,
  GameState,
  JobId,
  PlayerState,
  VacantFacilityType,
} from '../../types/game';
import { CharacterPixelSprite } from '../PixelSprites';
import {
  EquipCompareCard,
  InvestShopPanel,
  LinkedShopChips,
} from './economyShared';

type BankTab = 'STOCK' | 'INVEST' | 'JOB' | 'GEAR';
type BankGearTab = 'WEAPON' | 'ARMOR' | 'SPELL_ITEM';

function formatMasterStatBonus(
  bonus: Partial<Record<'maxHp' | 'at' | 'df' | 'mg' | 'sp', number>>,
): string {
  const parts: string[] = [];
  if (bonus.maxHp) parts.push(`HP+${bonus.maxHp}`);
  if (bonus.at) parts.push(`AT+${bonus.at}`);
  if (bonus.df) parts.push(`DF+${bonus.df}`);
  if (bonus.mg) parts.push(`MG+${bonus.mg}`);
  if (bonus.sp) parts.push(`SP+${bonus.sp}`);
  return parts.join(' / ');
}

export const StockSellModal: React.FC<{
  state: GameState;
  current: PlayerState;
  onClose: () => void;
  onDispatch: (action: GameAction) => void;
}> = ({ state, current, onClose, onDispatch }) => {
  const heldAreas = state.areaOrder.filter((aid) => (current.stocks[aid] ?? 0) > 0);
  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-40 bg-slate-950/80 flex items-center justify-center p-3"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="dq-window rounded-2xl max-w-lg w-full p-5 space-y-3 bg-[var(--bg-surface)]"
      >
        <div className="flex items-center justify-between border-b border-white/25 pb-2.5">
          <h2 className="font-dq font-black text-lg text-[var(--text-gold)] flex items-center gap-2">
            <TrendingDown className="w-5 h-5 text-[var(--text-gold)]" />
            保有株の売却
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="dq-cmd px-3.5 py-1.5 rounded-lg bg-[var(--bg-elevated)] hover:bg-slate-800 border border-white/60 font-bold text-xs inline-flex items-center gap-1 min-h-[36px]"
          >
            <X className="w-4 h-4" />
            とじる
          </button>
        </div>
        {heldAreas.length === 0 ? (
          <div className="py-8 text-center text-sm text-slate-300 font-bold">
            現在保有している株はありません。
          </div>
        ) : (
          <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
            {heldAreas.map((aid) => {
              const area = state.areas[aid];
              const cnt = current.stocks[aid] ?? 0;
              const tag = String.fromCharCode(65 + state.areaOrder.indexOf(aid));
              return (
                <div
                  key={aid}
                  className="p-3 rounded-xl border border-white/50 bg-[#131c31] flex items-center justify-between gap-2 flex-wrap"
                >
                  <div>
                    <div className="font-dq font-black text-sm text-white flex items-center gap-1.5">
                      <span className="px-1.5 py-0.5 rounded bg-[var(--bg-surface)] border border-white/50 text-[var(--text-gold)] text-[11px]">
                        {tag}
                      </span>
                      {area.name}
                    </div>
                    <div className="text-xs text-slate-300 mt-0.5 tabular-nums">
                      株価{' '}
                      <span className="text-[var(--text-gold)] font-bold">
                        {area.stockPrice.toLocaleString()}G
                      </span>{' '}
                      / 保有 {cnt}株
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
                        className={`dq-cmd px-2.5 py-1.5 rounded-lg disabled:opacity-35 text-xs font-bold tabular-nums min-h-[36px] ${
                          idx === 2
                            ? 'bg-amber-400 hover:bg-amber-300 border border-[var(--border-gold)] text-slate-950 font-black'
                            : 'bg-[var(--bg-surface)] hover:bg-slate-800 border border-white/60 text-white'
                        }`}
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
};

export const MagicItemModal: React.FC<{
  state: GameState;
  current: PlayerState;
  onClose: () => void;
  onRequestTileSelection: (callback: (tileId: string) => void, prompt: string) => void;
  onDispatch: (action: GameAction) => void;
}> = ({ state, current, onClose, onRequestTileSelection, onDispatch }) => {
  const [pendingSpellId, setPendingSpellId] = useState<string | null>(null);
  const selectedSpell = pendingSpellId ? getFieldSpell(pendingSpellId) : null;

  const dlUsesLeft = current.darkLordPowerUsesLeft ?? 0;
  const dlExhausted = dlUsesLeft <= 0;
  const hasRivalShop = state.tileOrder.some(
    (tid) =>
      state.tiles[tid].type === 'SHOP' &&
      state.tiles[tid].ownerId &&
      state.tiles[tid].ownerId !== current.id,
  );

  return (
    <div
      onClick={() => {
        setPendingSpellId(null);
        onClose();
      }}
      className="fixed inset-0 z-40 bg-slate-950/80 flex items-center justify-center p-3"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="dq-window rounded-2xl max-w-lg w-full p-5 space-y-3 max-h-[85vh] overflow-y-auto bg-[var(--bg-surface)]"
      >
        <div className="flex items-center justify-between border-b border-white/25 pb-2.5">
          <h2 className="font-dq font-black text-lg text-[var(--text-gold)] flex items-center gap-2">
            <Wand2 className="w-5 h-5 text-[var(--text-gold)]" />
            フィールド呪文 ＆ 道具
          </h2>
          <button
            type="button"
            onClick={() => {
              setPendingSpellId(null);
              onClose();
            }}
            className="dq-cmd px-3.5 py-1.5 rounded-lg bg-[var(--bg-elevated)] hover:bg-slate-800 border border-white/60 font-bold text-xs inline-flex items-center gap-1 min-h-[36px]"
          >
            <X className="w-4 h-4" />
            とじる
          </button>
        </div>

        {selectedSpell ? (
          <div className="space-y-3 bg-[#131c31] p-4 rounded-xl border border-white/70">
            <div className="font-bold text-sm text-[var(--text-gold)]">
              【{selectedSpell.name}】の対象を選択
            </div>
            <p className="text-xs text-slate-200 leading-relaxed">{selectedSpell.flavor}</p>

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
                        onClose();
                      }}
                      className="p-2.5 rounded-xl bg-[var(--bg-surface)] hover:bg-slate-800 border border-white/60 text-left text-xs font-bold flex items-center justify-between"
                    >
                      <span style={{ color: p.color }} className="font-black">
                        {p.name}
                      </span>
                      <span className="text-slate-300 tabular-nums">
                        現金 {p.cash.toLocaleString()}G / HP {p.stats.hp}
                      </span>
                    </button>
                  ))}
              </div>
            )}

            {selectedSpell.needsTargetArea && (
              <div className="grid grid-cols-2 gap-1.5">
                {state.areaOrder.map((aid, idx) => (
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
                      onClose();
                    }}
                    className="p-2.5 rounded-xl bg-[var(--bg-surface)] hover:bg-slate-800 border border-white/60 text-left text-xs font-bold tabular-nums"
                  >
                    [{String.fromCharCode(65 + idx)}] {state.areas[aid].name} (
                    {state.areas[aid].stockPrice.toLocaleString()}G)
                  </button>
                ))}
              </div>
            )}

            {selectedSpell.needsTargetTile && (
              <button
                type="button"
                onClick={() => {
                  const sid = selectedSpell.id;
                  const promptMsg =
                    selectedSpell.effect === 'WARP_TO_SHOP'
                      ? `【${selectedSpell.name}】ワープしたいマスを盤面からクリック！`
                      : selectedSpell.effect === 'SUMMON_MONSTER'
                        ? `【${selectedSpell.name}】魔物を放つ他人の店舗を盤面からクリック！`
                        : `【${selectedSpell.name}】を唱える店舗を盤面からクリック！`;
                  setPendingSpellId(null);
                  onClose();
                  onRequestTileSelection((tileId) => {
                    onDispatch({
                      type: 'USE_FIELD_SPELL',
                      playerId: current.id,
                      spellId: sid,
                      targetTileId: tileId,
                    });
                  }, promptMsg);
                }}
                className="dq-cmd w-full py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 border border-[var(--border-gold)] text-slate-950 font-black text-xs shadow min-h-[44px]"
              >
                盤面上のマスをクリックして選択する
              </button>
            )}

            <button
              type="button"
              onClick={() => setPendingSpellId(null)}
              className="dq-cmd w-full py-2 rounded-xl bg-[var(--bg-surface)] hover:bg-slate-800 border border-white/50 text-slate-200 font-bold text-xs min-h-[40px]"
            >
              もどる
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {current.darkLordTurns > 0 && (
              <div className="p-3.5 rounded-xl bg-[#131c31] border border-rose-400 text-white space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-xs text-rose-300 inline-flex items-center gap-1.5">
                    <Crown className="w-4 h-4 text-rose-300" />
                    魔王専用奥義（残{current.darkLordTurns}ターン）
                  </span>
                  <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-black/45 border border-rose-400/60 text-rose-200 tabular-nums">
                    {dlExhausted ? '使用済み (0/2回)' : `残り ${dlUsesLeft} / 2回`}
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    disabled={dlExhausted}
                    onClick={() => {
                      onDispatch({
                        type: 'USE_DARK_LORD_POWER',
                        playerId: current.id,
                        power: 'ABYSS_DRAIN',
                      });
                      onClose();
                    }}
                    className="p-2.5 rounded-xl bg-[#0b1120] hover:bg-rose-950/60 border border-rose-400/70 disabled:opacity-40 text-xs font-bold text-left flex items-center gap-1.5"
                  >
                    <Coins className="w-4 h-4 shrink-0 text-rose-300" />
                    <span>やみのいぶき（全員6%/上限500G）</span>
                  </button>
                  <button
                    type="button"
                    disabled={dlExhausted}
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
                      onClose();
                    }}
                    className="p-2.5 rounded-xl bg-[#0b1120] hover:bg-rose-950/60 border border-rose-400/70 disabled:opacity-40 text-xs font-bold text-left flex items-center gap-1.5"
                  >
                    <Flame className="w-4 h-4 shrink-0 text-rose-300" />
                    <span>カタストロフィ（他店エリア3T呪い）</span>
                  </button>
                  <button
                    type="button"
                    disabled={dlExhausted || !hasRivalShop}
                    onClick={() => {
                      onClose();
                      onRequestTileSelection((tileId) => {
                        onDispatch({
                          type: 'USE_DARK_LORD_POWER',
                          playerId: current.id,
                          power: 'MONSTER_RAID',
                          targetTileId: tileId,
                        });
                      }, '【魔物強襲】価値-25%＋3T呪い＋魔物駐留を付与する他人の店舗を盤面からクリック！');
                    }}
                    className="p-2.5 rounded-xl bg-[#0b1120] hover:bg-rose-950/60 border border-rose-400/70 disabled:opacity-40 text-xs font-bold text-left flex items-center gap-1.5"
                  >
                    <Skull className="w-4 h-4 shrink-0 text-rose-300" />
                    <span>魔物強襲（所有権維持・価値-25%・呪い・魔物駐留）</span>
                  </button>
                  <button
                    type="button"
                    disabled={dlExhausted}
                    onClick={() => {
                      onDispatch({
                        type: 'USE_DARK_LORD_POWER',
                        playerId: current.id,
                        power: 'GRAVITY_PRISON',
                      });
                      onClose();
                    }}
                    className="p-2.5 rounded-xl bg-[#0b1120] hover:bg-rose-950/60 border border-rose-400/70 disabled:opacity-40 text-xs font-bold text-left flex items-center gap-1.5"
                  >
                    <Link2 className="w-4 h-4 shrink-0 text-rose-300" />
                    <span>重力獄（全員15ダメ＋移動制限）</span>
                  </button>
                  <button
                    type="button"
                    disabled={dlExhausted}
                    onClick={() => {
                      onDispatch({
                        type: 'USE_DARK_LORD_POWER',
                        playerId: current.id,
                        power: 'CHAOS_HARASS',
                      });
                      onClose();
                    }}
                    className="sm:col-span-2 p-2.5 rounded-xl bg-[#0b1120] hover:bg-rose-950/60 border border-rose-400/70 disabled:opacity-40 text-xs font-bold text-left flex items-center gap-1.5"
                  >
                    <Shuffle className="w-4 h-4 shrink-0 text-rose-300" />
                    <span>混沌の悪戯（店奪取・株価暴落・年貢・呪いのランダム効果）</span>
                  </button>
                </div>
              </div>
            )}

            <div>
              <div className="text-xs font-bold text-slate-300 mb-1.5 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[var(--text-gold)]" />
                フィールド魔法
              </div>
              {current.fieldSpells.length === 0 ? (
                <div className="text-xs text-slate-400 py-2">
                  所持しているフィールド魔法はありません
                </div>
              ) : (
                <div className="space-y-1.5">
                  {current.fieldSpells.map((sid, idx) => {
                    const sp = getFieldSpell(sid);
                    if (!sp) return null;
                    return (
                      <div
                        key={`${sid}_${idx}`}
                        className="p-3 rounded-xl border border-white/50 bg-[#131c31] flex items-center justify-between gap-2"
                      >
                        <div>
                          <div className="font-bold text-xs text-white">{sp.name}</div>
                          <div className="text-[11px] text-slate-300 mt-0.5">{sp.flavor}</div>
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
                              onClose();
                            }
                          }}
                          className="dq-cmd shrink-0 px-3.5 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 border border-[var(--border-gold)] text-slate-950 text-xs font-black min-h-[36px]"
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
              <div className="text-xs font-bold text-slate-300 mb-1.5 flex items-center gap-1.5">
                <Backpack className="w-3.5 h-3.5 text-[var(--text-gold)]" />
                アイテム
              </div>
              {current.items.length === 0 ? (
                <div className="text-xs text-slate-400 py-2">
                  所持しているアイテムはありません
                </div>
              ) : (
                <div className="space-y-1.5">
                  {current.items.map((iid, idx) => {
                    const it = getFieldItem(iid);
                    if (!it) return null;
                    return (
                      <div
                        key={`${iid}_${idx}`}
                        className="p-3 rounded-xl border border-white/50 bg-[#131c31] flex items-center justify-between gap-2"
                      >
                        <div>
                          <div className="font-bold text-xs text-white">{it.name}</div>
                          <div className="text-[11px] text-slate-300 mt-0.5">{it.flavor}</div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            if (it.needsTargetTile) {
                              onClose();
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
                              onClose();
                            }
                          }}
                          className="dq-cmd shrink-0 px-3.5 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 border border-[var(--border-gold)] text-slate-950 text-xs font-black min-h-[36px]"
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
};

export const PassingBankModal: React.FC<{
  state: GameState;
  current: PlayerState;
  isMyTurn: boolean;
  actionHint?: string | null;
  onDispatch: (action: GameAction) => void;
}> = ({ state, current, isMyTurn, actionHint = null, onDispatch }) => {
  const bp = state.bankPass;
  const [bankTab, setBankTab] = useState<BankTab>('STOCK');
  const [bankGearTab, setBankGearTab] = useState<BankGearTab>('WEAPON');
  const [selectedInvestTileId, setSelectedInvestTileId] = useState<string | null>(null);
  const [investAmount, setInvestAmount] = useState(100);

  if (!bp) return null;
  if (!isMyTurn && current.isCpu) return null;

  const ownInvestableShops = state.tileOrder
    .map((id) => state.tiles[id])
    .filter(
      (t) => t.ownerId === current.id && getMaxInvestAmount(state, t, current.id) > 0,
    );
  const activeBankTileId =
    selectedInvestTileId && ownInvestableShops.some((s) => s.id === selectedInvestTileId)
      ? selectedInvestTileId
      : ownInvestableShops[0]?.id ?? null;
  const activeBankShop = activeBankTileId ? state.tiles[activeBankTileId] : null;
  const bankMaxInv = activeBankShop
    ? getMaxInvestAmount(state, activeBankShop, current.id)
    : 0;

  const gearCatalog =
    bankGearTab === 'WEAPON'
      ? SHOP_WEAPONS
      : bankGearTab === 'ARMOR'
        ? SHOP_ARMORS
        : [
            ...SHOP_ATTACK_SPELLS,
            ...SHOP_DEFENSE_SPELLS,
            ...FIELD_ITEMS.slice(0, 4),
          ];

  return (
    <div className="fixed inset-0 z-40 bg-slate-950/75 flex items-center justify-center p-3">
      <div className="dq-window rounded-2xl max-w-2xl w-full p-5 space-y-3 max-h-[88vh] flex flex-col bg-[var(--bg-surface)]">
        <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 border-b border-white/25 pb-2.5">
          <div>
            <h2 className="font-dq font-black text-lg text-[var(--text-gold)] flex items-center gap-2">
              <Landmark className="w-5 h-5 text-[var(--text-gold)]" />
              銀行窓口{' '}
              {bp.remainingSteps > 0 ? (
                <span className="tabular-nums text-sm text-slate-200">
                  (残り {bp.remainingSteps}歩)
                </span>
              ) : null}
            </h2>
            <div className="text-xs text-slate-300 mt-0.5 tabular-nums">
              {current.name} の所持金:{' '}
              <span className="font-dq font-black text-[var(--text-gold)] text-sm">
                {current.cash.toLocaleString()}G
              </span>
            </div>
          </div>
          {bp.completedLap && (
            <div className="px-3 py-1 rounded-xl bg-amber-400/15 border border-[var(--border-gold)] text-amber-200 text-xs font-bold tabular-nums">
              サラリー +{bp.salaryPaid.toLocaleString()}G / +{bp.expGained}EXP
            </div>
          )}
        </div>

        {!isMyTurn ? (
          <div className="py-8 text-center text-sm font-bold text-slate-300">
            {current.name} が銀行で手続きをしています…
          </div>
        ) : (
          <>
            {actionHint && (
              <div className="shrink-0 text-xs font-bold bg-[#131c31] border border-white/60 text-slate-100 px-3 py-2 rounded-xl">
                {actionHint}
              </div>
            )}

            <div className="shrink-0 flex gap-1.5 overflow-x-auto pb-1">
              {bp.canBuyStock && (
                <button
                  type="button"
                  onClick={() => setBankTab('STOCK')}
                  className={`shrink-0 px-3 py-2 rounded-xl text-xs font-bold transition inline-flex items-center gap-1.5 min-h-[38px] border ${
                    bankTab === 'STOCK'
                      ? 'bg-amber-400 text-slate-950 border-[var(--border-gold)] font-black'
                      : 'bg-[var(--bg-elevated)] text-slate-200 hover:bg-slate-800 border-white/50'
                  }`}
                >
                  <TrendingUp className="w-4 h-4" />
                  株購入
                </button>
              )}
              {bp.canInvestOwnShop && (
                <button
                  type="button"
                  onClick={() => setBankTab('INVEST')}
                  className={`shrink-0 px-3 py-2 rounded-xl text-xs font-bold transition inline-flex items-center gap-1.5 min-h-[38px] border ${
                    bankTab === 'INVEST'
                      ? 'bg-amber-400 text-slate-950 border-[var(--border-gold)] font-black'
                      : 'bg-[var(--bg-elevated)] text-slate-200 hover:bg-slate-800 border-white/50'
                  }`}
                >
                  <Hammer className="w-4 h-4" />
                  自店増資 {bp.hasBankInvested ? '(済)' : ''}
                </button>
              )}
              {bp.canChangeJob && (
                <button
                  type="button"
                  onClick={() => setBankTab('JOB')}
                  className={`shrink-0 px-3 py-2 rounded-xl text-xs font-bold transition inline-flex items-center gap-1.5 min-h-[38px] border ${
                    bankTab === 'JOB'
                      ? 'bg-amber-400 text-slate-950 border-[var(--border-gold)] font-black'
                      : 'bg-[var(--bg-elevated)] text-slate-200 hover:bg-slate-800 border-white/50'
                  }`}
                >
                  <Swords className="w-4 h-4" />
                  転職
                </button>
              )}
              {bp.canBuyEquipment && (
                <button
                  type="button"
                  onClick={() => setBankTab('GEAR')}
                  className={`shrink-0 px-3 py-2 rounded-xl text-xs font-bold transition inline-flex items-center gap-1.5 min-h-[38px] border ${
                    bankTab === 'GEAR'
                      ? 'bg-amber-400 text-slate-950 border-[var(--border-gold)] font-black'
                      : 'bg-[var(--bg-elevated)] text-slate-200 hover:bg-slate-800 border-white/50'
                  }`}
                >
                  <Sword className="w-4 h-4" />
                  出張武具・道具
                </button>
              )}
            </div>

            <div className="overflow-y-auto flex-1 space-y-2.5 pr-1">
              {bankTab === 'STOCK' && bp.canBuyStock && (
                <div className="space-y-2.5">
                  <div className="text-xs bg-[#131c31] border border-white/40 rounded-xl p-2.5 text-slate-200 flex items-center gap-2">
                    <Lightbulb className="w-4 h-4 text-amber-300 shrink-0" />
                    <span>
                      自店や増資予定のお店が含まれるエリアの株を買うと、増資ごとの株価上昇＆配当が狙えます。
                    </span>
                  </div>
                  {state.areaOrder.map((aid, idx) => {
                    const area = state.areas[aid];
                    const tag = String.fromCharCode(65 + idx);
                    const unit = getStockBuyUnitPrice(area, current);
                    const hold = current.stocks[aid] ?? 0;
                    const ownShops = getAreaChainCount(state, aid, current.id);
                    const maxBuy = Math.min(
                      99 - hold,
                      Math.floor(Math.max(0, current.cash) / Math.max(1, unit)),
                    );
                    return (
                      <div
                        key={aid}
                        className="p-3.5 rounded-xl border border-white/50 bg-[#131c31] space-y-1.5"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="px-2 py-0.5 rounded bg-[var(--bg-surface)] border border-white/50 text-[var(--text-gold)] font-black text-xs">
                              {tag}
                            </span>
                            <div>
                              <div className="font-bold text-sm text-white flex items-center gap-1.5">
                                <span>{area.name}</span>
                                {ownShops > 0 && (
                                  <span className="text-[11px] px-2 py-0.5 rounded bg-amber-400/20 border border-[var(--border-gold)]/70 text-amber-300 font-bold">
                                    自店{ownShops}軒
                                  </span>
                                )}
                              </div>
                              <div className="text-xs text-slate-300 tabular-nums">
                                1株{' '}
                                <span className="font-bold text-[var(--text-gold)]">
                                  {unit.toLocaleString()}G
                                </span>{' '}
                                / 保有 {hold}株
                              </div>
                            </div>
                          </div>
                          <div className="flex flex-wrap gap-1.5">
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
                                className="dq-cmd px-2.5 py-1.5 rounded-xl bg-[var(--bg-surface)] hover:bg-slate-800 border border-white/60 disabled:opacity-35 text-white text-xs font-bold tabular-nums min-h-[36px]"
                              >
                                +{n}株 ({(unit * n).toLocaleString()}G)
                              </button>
                            ))}
                            <button
                              type="button"
                              disabled={maxBuy <= 0}
                              onClick={() =>
                                onDispatch({
                                  type: 'BUY_STOCK',
                                  playerId: current.id,
                                  areaId: aid,
                                  shares: maxBuy,
                                })
                              }
                              className="dq-cmd px-2.5 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 border border-[var(--border-gold)] disabled:opacity-35 text-slate-950 text-xs font-black tabular-nums min-h-[36px]"
                            >
                              MAX (+{maxBuy})
                            </button>
                          </div>
                        </div>
                        <LinkedShopChips state={state} areaId={aid} />
                      </div>
                    );
                  })}
                </div>
              )}

              {bankTab === 'INVEST' && bp.canInvestOwnShop && (
                <div className="space-y-3">
                  {bp.hasBankInvested ? (
                    <div className="py-8 text-center text-sm font-bold text-amber-200 bg-[#131c31] rounded-xl border border-[var(--border-gold)]">
                      今回の銀行通過での増資は完了しました。
                    </div>
                  ) : ownInvestableShops.length === 0 || !activeBankShop ? (
                    <div className="py-8 text-center text-sm text-slate-400 font-bold">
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
                            className={`px-3 py-1.5 rounded-xl text-xs font-bold border tabular-nums ${
                              s.id === activeBankShop.id
                                ? 'bg-amber-400 text-slate-950 border-[var(--border-gold)] font-black'
                                : 'bg-[var(--bg-elevated)] border-white/50 text-slate-200 hover:bg-slate-800'
                            }`}
                          >
                            {s.name} ({(s.shopValue ?? s.basePrice ?? 0).toLocaleString()}G)
                          </button>
                        ))}
                      </div>

                      <InvestShopPanel
                        state={state}
                        current={current}
                        targetTile={activeBankShop}
                        maxInvest={bankMaxInv}
                        amount={investAmount}
                        onChangeAmount={setInvestAmount}
                        onInvest={(amount) =>
                          onDispatch({
                            type: 'INVEST_SHOP',
                            playerId: current.id,
                            tileId: activeBankShop.id,
                            amount,
                          })
                        }
                      />
                    </>
                  )}
                </div>
              )}

              {bankTab === 'JOB' && bp.canChangeJob && (() => {
                const equippedInherits = sanitizeInheritPassives(
                  current,
                  current.equippedInheritJobIds ?? [],
                );
                const handleToggleInherit = (jid: JobId) => {
                  if (jid === current.jobId) return;
                  const exists = equippedInherits.includes(jid);
                  const nextList = exists
                    ? equippedInherits.filter((id) => id !== jid)
                    : equippedInherits.length >= 2
                      ? [equippedInherits[1], jid]
                      : [...equippedInherits, jid];
                  onDispatch({
                    type: 'SET_INHERIT_PASSIVES',
                    playerId: current.id,
                    jobIds: sanitizeInheritPassives(current, nextList),
                  });
                };

                return (
                <div className="space-y-3">
                  <div className="p-3 rounded-xl bg-[#131c31] border border-white/60 space-y-2">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <span className="font-dq text-xs font-black text-[var(--text-gold)] tabular-nums">
                        継承スキル（最大2枠・装備中 {equippedInherits.length}/2）
                      </span>
                      <span className="text-xs text-slate-300">
                        職業Lv5マスターで継承解放（本職と同一職は装備不可）
                      </span>
                    </div>
                    {current.masteredJobs.length === 0 ? (
                      <div className="text-xs text-slate-400">
                        マスター済みの職業がまだありません。戦闘や銀行周回でJobEXPを稼ぎLv5に到達すると永続ステータス＆継承パッシブが解放されます。
                      </div>
                    ) : (
                      <>
                        <div className="flex flex-wrap gap-1.5">
                          {current.masteredJobs.map((mJid) => {
                            const mj = JOBS[mJid];
                            const isSameCurrent = mJid === current.jobId;
                            const isEq = equippedInherits.includes(mJid);
                            return (
                              <button
                                key={mJid}
                                type="button"
                                disabled={isSameCurrent}
                                onClick={() => handleToggleInherit(mJid)}
                                className={`px-2.5 py-1.5 rounded-lg border text-xs font-bold transition min-h-[34px] ${
                                  isSameCurrent
                                    ? 'border-slate-700 bg-slate-900/70 text-slate-500 cursor-not-allowed'
                                    : isEq
                                      ? 'border-[var(--border-gold)] bg-amber-400/20 text-amber-200'
                                      : 'border-white/50 bg-[var(--bg-surface)] text-slate-200 hover:border-white'
                                }`}
                              >
                                ★{mj.name}：{mj.inheritPassiveName}
                                {isSameCurrent ? '（本職発動中）' : ''}
                              </button>
                            );
                          })}
                        </div>
                        {equippedInherits.length > 0 && (
                          <div className="text-xs text-slate-200 space-y-0.5 pt-1 border-t border-white/20">
                            {equippedInherits.map((eJid) => (
                              <div key={`bank_inh_${eJid}`}>
                                <span className="text-amber-300 font-bold">
                                  [{JOBS[eJid].inheritPassiveName}]
                                </span>{' '}
                                {JOBS[eJid].inheritPassiveDesc}
                              </div>
                            ))}
                          </div>
                        )}
                      </>
                    )}
                  </div>

                  {(
                    [
                      ['基本職', BASIC_JOBS],
                      ['上級職 (基本職を★MASTERで解放)', ADVANCED_JOBS],
                      ['最上位職 (キャラLv6〜7以上＆指定職★MASTERで解放)', ULTIMATE_JOBS],
                      ['レア隠し職 (さとり／設計図＋キャラLv5以上で転職可)', SECRET_JOBS],
                    ] as const
                  ).map(([groupTitle, jobList]) => (
                    <div key={groupTitle} className="space-y-2">
                      <div className="font-dq text-xs font-black text-[var(--text-gold)] border-b border-white/15 pb-1">
                        {groupTitle}
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {jobList.map((jid) => {
                          const j = JOBS[jid];
                          const unlocked = isJobUnlocked(current, jid);
                          const discovered =
                            j.tier === 'SECRET'
                              ? isSecretJobDiscovered(current, jid)
                              : true;
                          const isCur = current.jobId === jid;
                          const isMastered = current.masteredJobs.includes(jid);
                          const isSecretUndiscovered = j.tier === 'SECRET' && !discovered;
                          const isSecretLevelGated =
                            j.tier === 'SECRET' && discovered && !unlocked;
                          const jLv = getPlayerJobLevel(current, jid);
                          const jExp = getPlayerJobExp(current, jid);
                          const nextJExp = getJobExpForNextLevel(jLv);
                          const jExpPct = isMastered
                            ? 100
                            : Math.max(0, Math.min(100, (jExp / Math.max(1, nextJExp)) * 100));
                          const bonusText = formatMasterStatBonus(j.masterStatBonus);

                          return (
                            <div
                              key={jid}
                              className={`p-3 rounded-xl border flex items-start gap-2.5 ${
                                isCur
                                  ? 'border-[var(--border-gold)] bg-amber-400/10'
                                  : unlocked
                                    ? 'border-white/60 bg-[var(--bg-elevated)]'
                                    : isSecretLevelGated
                                      ? 'border-[var(--border-gold)]/60 bg-[var(--bg-elevated)]/90 opacity-90'
                                      : 'border-slate-700 bg-[var(--bg-elevated)]/60 opacity-65'
                              }`}
                            >
                              <div className="shrink-0 rounded-lg bg-[var(--bg-surface)] border border-white/20 p-0.5">
                                {isSecretUndiscovered ? (
                                  <div className="w-[38px] h-[38px] flex items-center justify-center font-dq font-black text-amber-300 text-lg">
                                    <Lock className="w-5 h-5" />
                                  </div>
                                ) : (
                                  <CharacterPixelSprite
                                    characterId={current.characterId}
                                    jobId={jid}
                                    playerColor={current.color}
                                    size={38}
                                  />
                                )}
                              </div>
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center justify-between gap-1">
                                  <span className="font-dq font-black text-sm text-white truncate">
                                    {isSecretUndiscovered ? '？？？ (シークレット)' : j.name}
                                  </span>
                                    <div className="flex items-center gap-1 shrink-0">
                                      {!isSecretUndiscovered && (
                                        <span
                                          className={`text-xs font-bold px-1.5 py-0.5 rounded tabular-nums border ${
                                            isMastered
                                              ? 'bg-amber-400/20 border-[var(--border-gold)] text-amber-200'
                                              : 'bg-slate-900 border-white/40 text-slate-200'
                                          }`}
                                        >
                                          {isMastered ? '★MASTER' : `JLv${jLv}/5`}
                                        </span>
                                      )}
                                      <span className="text-xs font-bold px-1.5 py-0.5 rounded bg-[var(--bg-surface)] border border-white/30 text-[var(--text-gold)] shrink-0">
                                        {isCur
                                          ? '現在'
                                          : isSecretLevelGated
                                            ? '解放済(Lv5〜)'
                                            : j.tier === 'SECRET'
                                              ? '隠し職'
                                              : j.tier === 'ULTIMATE'
                                                ? '最上位'
                                                : j.tier === 'ADVANCED'
                                                  ? '上級'
                                                  : '基本'}
                                      </span>
                                    </div>
                                  </div>
                                  {!isSecretUndiscovered && (
                                    <div className="mt-1 space-y-0.5">
                                      <div className="h-1.5 w-full bg-slate-900 rounded-full overflow-hidden border border-white/20">
                                        <div
                                          className={`h-full ${isMastered ? 'bg-amber-400' : 'bg-slate-200'}`}
                                          style={{ width: `${jExpPct}%` }}
                                        />
                                      </div>
                                      <div className="text-xs text-slate-400 tabular-nums flex justify-between">
                                        <span>
                                          {isMastered
                                            ? 'J-EXP MAX'
                                            : `J-EXP ${jExp}/${nextJExp}`}
                                        </span>
                                        {bonusText && (
                                          <span className="text-amber-300">
                                            極意:{bonusText}
                                          </span>
                                        )}
                                      </div>
                                    </div>
                                  )}
                                  <div className="text-xs text-slate-200 mt-1 leading-snug">
                                    {isSecretUndiscovered
                                      ? '宝箱・カジノ・チャンスで「さとり／設計図」を入手すると正体が判明します'
                                      : `${j.passiveName}: ${j.passiveDesc}`}
                                  </div>
                                  {!isSecretUndiscovered && (
                                    <div className="text-xs text-amber-200/90 mt-0.5 leading-snug">
                                      継承[{j.inheritPassiveName}]: {j.inheritPassiveDesc}
                                    </div>
                                  )}
                                  <div className="text-xs text-slate-400 mt-0.5">
                                    条件: {j.unlockDesc}
                                  </div>
                                  {isSecretLevelGated && (
                                    <div className="mt-1.5 text-xs font-bold text-amber-300">
                                      解放済（Lv5以上で転職可）
                                    </div>
                                  )}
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
                                      className="dq-cmd mt-2 w-full py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 border border-[var(--border-gold)] text-slate-950 font-black text-xs min-h-[34px]"
                                    >
                                      転職する
                                    </button>
                                  )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
                );
              })()}

              {bankTab === 'GEAR' && bp.canBuyEquipment && (
                <div className="space-y-2.5">
                  <div className="text-xs bg-[#131c31] border border-[var(--border-gold)]/60 rounded-xl p-2.5 text-amber-200 flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-amber-300 shrink-0" />
                    <span>
                      SSR・URなど激レア武具は非売品です。宝箱・モンスター討伐・チャンス・カジノで獲得できます。
                    </span>
                  </div>
                  <div className="flex gap-1.5">
                    {(
                      [
                        ['WEAPON', '武器'],
                        ['ARMOR', '防具'],
                        ['SPELL_ITEM', '呪文・道具'],
                      ] as const
                    ).map(([id, label]) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setBankGearTab(id)}
                        className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border min-h-[36px] ${
                          bankGearTab === id
                            ? 'bg-amber-400 text-slate-950 border-[var(--border-gold)] font-black'
                            : 'bg-[var(--bg-elevated)] text-slate-200 border-white/50 hover:bg-slate-800'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {gearCatalog.map((item) => (
                      <EquipCompareCard
                        key={item.id}
                        item={item}
                        player={current}
                        onBuy={() =>
                          onDispatch({
                            type: 'BUY_EQUIPMENT',
                            playerId: current.id,
                            itemId: item.id,
                          })
                        }
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => onDispatch({ type: 'FINISH_BANK_PASS', playerId: current.id })}
              className="dq-cmd shrink-0 w-full py-3 rounded-xl bg-amber-400 hover:bg-amber-300 border-2 border-[var(--border-gold)] text-slate-950 font-black text-sm shadow min-h-[48px]"
            >
              銀行を出て次へ進む
            </button>
          </>
        )}
      </div>
    </div>
  );
};

export const VacantBuildModal: React.FC<{
  state: GameState;
  current: PlayerState;
  isMyTurn: boolean;
  onDispatch: (action: GameAction) => void;
}> = ({ state, current, isMyTurn, onDispatch }) => {
  const tid = state.pendingVacantTileId;
  if (!tid) return null;
  if (!isMyTurn && current.isCpu) return null;

  const facilities: VacantFacilityType[] = [
    'CHECKPOINT',
    'TAX_OFFICE',
    'ARCANE_TOWER',
    'GUILD_BRANCH',
  ];

  return (
    <div className="fixed inset-0 z-40 bg-slate-950/80 flex items-center justify-center p-3">
      <div className="dq-window rounded-2xl max-w-md w-full p-5 space-y-3 bg-[var(--bg-surface)]">
        <h2 className="font-dq font-black text-lg text-[var(--text-gold)] border-b border-white/25 pb-2.5 flex items-center gap-2">
          <Building2 className="w-5 h-5 text-[var(--text-gold)] shrink-0" />
          <span>{state.tiles[tid]?.name} に施設を建設 (+20EXP)</span>
        </h2>
        {!isMyTurn ? (
          <div className="py-6 text-center text-sm font-bold text-slate-300">
            {current.name} が施設を選んでいます…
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
                  className="dq-cmd w-full p-3 rounded-xl border border-white/60 bg-[#131c31] hover:bg-slate-800 hover:border-[var(--border-gold)] disabled:opacity-40 text-left flex justify-between items-center min-h-[48px]"
                >
                  <span className="font-bold text-xs text-white flex items-center gap-2">
                    <Hammer className="w-4 h-4 text-[var(--text-gold)] shrink-0" />
                    <span>{getVacantFacilityName(f)}</span>
                  </span>
                  <span className="font-dq font-black text-base text-[var(--text-gold)] tabular-nums">
                    {cost.toLocaleString()}G
                  </span>
                </button>
              );
            })}
            <button
              type="button"
              onClick={() =>
                onDispatch({ type: 'SKIP_VACANT_BUILD', playerId: current.id })
              }
              className="dq-cmd w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-white font-bold text-xs min-h-[44px]"
            >
              建設しない
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
