import React, { useState } from 'react';
import {
  Backpack,
  BookOpen,
  Flame,
  Shield,
  Sparkles,
  Sword,
  Swords,
  X,
} from 'lucide-react';
import {
  FIELD_ITEMS,
  FIELD_SPELLS,
  ITEM_BY_ID,
  SHOP_ARMORS,
  SHOP_ATTACK_SPELLS,
  SHOP_DEFENSE_SPELLS,
  SHOP_WEAPONS,
} from '../../data/items';
import { calculateCombatPower } from '../../engine/rpg';
import {
  EquipmentOrSpell,
  GameAction,
  GameState,
  PlayerState,
} from '../../types/game';
import { EquipCompareCard } from './economyShared';

type ArmoryTab = 'WEAPON' | 'ARMOR';
type ArcaneTab = 'ATTACK_SPELL' | 'DEFENSE_SPELL' | 'FIELD_SPELL' | 'FIELD_ITEM';

export const EquipmentShopModal: React.FC<{
  state: GameState;
  current: PlayerState;
  isMyTurn: boolean;
  actionHint?: string | null;
  onDispatch: (action: GameAction) => void;
}> = ({ state, current, isMyTurn, actionHint = null, onDispatch }) => {
  const [armoryTab, setArmoryTab] = useState<ArmoryTab>('WEAPON');
  const [arcaneTab, setArcaneTab] = useState<ArcaneTab>('ATTACK_SPELL');

  if (!state.pendingEquipShopType) return null;
  if (!isMyTurn && current.isCpu) return null;

  const isArmory = state.pendingEquipShopType === 'ARMORY';
  const curPower = calculateCombatPower(current);
  const curWeapon = current.weaponId ? ITEM_BY_ID[current.weaponId]?.name : 'なし';
  const curArmor = current.armorId ? ITEM_BY_ID[current.armorId]?.name : 'なし';
  const curAtkSp = current.attackSpellId
    ? ITEM_BY_ID[current.attackSpellId]?.name
    : '魔力弾(標準)';
  const curDefSp = current.defenseSpellId
    ? ITEM_BY_ID[current.defenseSpellId]?.name
    : '基本障壁(標準)';

  const catalog: EquipmentOrSpell[] = isArmory
    ? armoryTab === 'WEAPON'
      ? SHOP_WEAPONS
      : SHOP_ARMORS
    : arcaneTab === 'ATTACK_SPELL'
      ? SHOP_ATTACK_SPELLS
      : arcaneTab === 'DEFENSE_SPELL'
        ? SHOP_DEFENSE_SPELLS
        : arcaneTab === 'FIELD_SPELL'
          ? FIELD_SPELLS
          : FIELD_ITEMS;

  return (
    <div className="fixed inset-0 z-40 bg-slate-950/80 flex items-center justify-center p-3">
      <div className="dq-window-gold rounded-2xl max-w-3xl w-full p-5 space-y-3 max-h-[88vh] flex flex-col bg-[var(--bg-surface)]">
        <div className="flex items-center justify-between border-b border-white/20 pb-2.5">
          <div>
            <h2 className="font-dq font-black text-lg text-[var(--text-gold)] flex items-center gap-2">
              {isArmory ? (
                <>
                  <Sword className="w-5 h-5 text-[var(--text-gold)]" />
                  町の武器・防具屋
                </>
              ) : (
                <>
                  <BookOpen className="w-5 h-5 text-[var(--text-gold)]" />
                  魔法と道具のお店
                </>
              )}
            </h2>
            <div className="text-xs text-slate-300 font-bold mt-0.5 tabular-nums">
              所持金:{' '}
              <span className="font-dq text-[var(--text-gold)] font-black text-sm">
                {current.cash.toLocaleString()}G
              </span>
              <span className="ml-2 text-emerald-300">
                (旧装備は50%で自動下取り・差額で購入可能)
              </span>
            </div>
          </div>
          {isMyTurn && (
            <button
              type="button"
              onClick={() =>
                onDispatch({ type: 'CLOSE_EQUIPMENT_SHOP', playerId: current.id })
              }
              className="dq-cmd px-4 py-1.5 rounded-lg bg-[var(--bg-elevated)] hover:bg-slate-800 border border-[var(--border-gold)]/70 text-white font-bold text-xs inline-flex items-center gap-1.5 min-h-[36px]"
            >
              <X className="w-4 h-4" />
              店を出る
            </button>
          )}
        </div>

        <div className="text-xs bg-amber-950/40 border border-amber-400/50 rounded-xl px-3 py-2 text-amber-200 flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-amber-300 shrink-0" />
          <span>
            激レア武具・呪文（SR特別品 / SSR / UR）は非売品です。宝箱・討伐・チャンス・カジノで獲得できます。
          </span>
        </div>

        <div className="bg-[var(--bg-elevated)] border border-slate-700 rounded-xl px-3.5 py-2 text-xs flex flex-wrap items-center justify-between gap-2">
          <div className="font-dq font-black text-[var(--text-gold)] inline-flex items-center gap-1.5 tabular-nums">
            <Swords className="w-4 h-4" />
            現在の戦闘力: {curPower}
          </div>
          <div className="flex flex-wrap gap-x-4 gap-y-1 text-slate-300">
            {isArmory ? (
              <>
                <span className="inline-flex items-center gap-1">
                  <Sword className="w-3.5 h-3.5 text-rose-300" />
                  武器: <strong className="text-white">{curWeapon}</strong>
                </span>
                <span className="inline-flex items-center gap-1">
                  <Shield className="w-3.5 h-3.5 text-sky-300" />
                  防具: <strong className="text-white">{curArmor}</strong>
                </span>
              </>
            ) : (
              <>
                <span className="inline-flex items-center gap-1">
                  <Flame className="w-3.5 h-3.5 text-rose-300" />
                  攻魔: <strong className="text-white">{curAtkSp}</strong>
                </span>
                <span className="inline-flex items-center gap-1">
                  <Shield className="w-3.5 h-3.5 text-sky-300" />
                  防魔: <strong className="text-white">{curDefSp}</strong>
                </span>
              </>
            )}
          </div>
        </div>

        {!isMyTurn ? (
          <div className="py-8 text-center text-sm font-bold text-slate-300">
            {current.name} が品定めをしています…
          </div>
        ) : (
          <>
            {actionHint && (
              <div className="shrink-0 text-xs font-bold bg-indigo-950/70 border border-sky-400/50 text-sky-200 px-3 py-2 rounded-xl">
                {actionHint}
              </div>
            )}

            <div className="flex gap-1.5 overflow-x-auto pb-0.5">
              {isArmory
                ? (
                    [
                      ['WEAPON', `武器 (${SHOP_WEAPONS.length})`, Sword],
                      ['ARMOR', `防具 (${SHOP_ARMORS.length})`, Shield],
                    ] as const
                  ).map(([id, label, Icon]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setArmoryTab(id)}
                      className={`px-3.5 py-2 rounded-lg text-xs font-bold border transition inline-flex items-center gap-1.5 min-h-[38px] ${
                        armoryTab === id
                          ? 'bg-amber-400 text-slate-950 border-white shadow font-black'
                          : 'bg-[var(--bg-elevated)] text-slate-300 border-slate-700 hover:bg-slate-800'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      {label}
                    </button>
                  ))
                : (
                    [
                      ['ATTACK_SPELL', `攻撃魔法 (${SHOP_ATTACK_SPELLS.length})`, Flame],
                      ['DEFENSE_SPELL', `防御魔法 (${SHOP_DEFENSE_SPELLS.length})`, Shield],
                      ['FIELD_SPELL', `フィールド魔法 (${FIELD_SPELLS.length})`, Sparkles],
                      ['FIELD_ITEM', `道具 (${FIELD_ITEMS.length})`, Backpack],
                    ] as const
                  ).map(([id, label, Icon]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setArcaneTab(id)}
                      className={`shrink-0 px-3 py-2 rounded-lg text-xs font-bold border transition inline-flex items-center gap-1.5 min-h-[38px] ${
                        arcaneTab === id
                          ? 'bg-amber-400 text-slate-950 border-white shadow font-black'
                          : 'bg-[var(--bg-elevated)] text-slate-300 border-slate-700 hover:bg-slate-800'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      {label}
                    </button>
                  ))}
            </div>

            <div className="overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-2.5 pr-1">
              {catalog.map((item) => (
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
          </>
        )}
      </div>
    </div>
  );
};
