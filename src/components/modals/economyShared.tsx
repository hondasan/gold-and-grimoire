import React, { useMemo } from 'react';
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  ChevronDown,
  Coins,
  Minus,
  Sparkles,
  Store,
  TrendingDown,
  TrendingUp,
  Zap,
} from 'lucide-react';
import { getEquipmentSpecialBadge, getItemRarity } from '../../data/items';
import { previewInvestImpact } from '../../engine/economy';
import { previewEquipmentPurchase } from '../../engine/rpg';
import {
  EquipmentOrSpell,
  GameState,
  PlayerState,
  TileState,
} from '../../types/game';
import {
  getShopBuildingTier,
  getShopBuildingTierLabel,
  ShopBuildingSprite,
} from '../PixelSprites';

export const LinkedShopChips: React.FC<{ state: GameState; areaId: string }> = ({
  state,
  areaId,
}) => {
  const area = state.areas[areaId];
  if (!area) return null;
  return (
    <div className="flex flex-wrap gap-1.5 mt-2">
      {area.tileIds.map((tid) => {
        const tile = state.tiles[tid];
        if (!tile) return null;
        const owner = tile.ownerId
          ? state.players.find((p) => p.id === tile.ownerId)
          : null;
        return (
          <span
            key={tid}
            className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-[var(--bg-surface)] border border-slate-700/90 text-[11px] text-slate-200"
          >
            <span
              className="w-2.5 h-2.5 rounded-full shrink-0 border border-white/60"
              style={{ backgroundColor: owner ? owner.color : '#cbd5e1' }}
            />
            <span className="font-bold truncate max-w-[100px]">{tile.name}</span>
            <span className="text-[var(--text-gold)] font-bold tabular-nums">
              {(tile.shopValue ?? tile.basePrice ?? 0).toLocaleString()}G
            </span>
          </span>
        );
      })}
    </div>
  );
};

export const EquipCompareCard: React.FC<{
  item: EquipmentOrSpell;
  player: PlayerState;
  onBuy: () => void;
}> = ({ item, player, onBuy }) => {
  const preview = previewEquipmentPurchase(player, item.id);
  const specialBadge = getEquipmentSpecialBadge(item);
  const rarity = getItemRarity(item);
  const canAfford = !preview.isAlreadyEquipped && player.cash >= preview.netCost;

  let statText = '';
  if (item.kind === 'WEAPON') {
    statText = `AT+${item.atBonus} MG+${item.mgBonus} SP+${item.spBonus}`;
  } else if (item.kind === 'ARMOR') {
    statText = `DF+${item.dfBonus} HP+${item.hpBonus} MG+${item.mgBonus}`;
  } else if (item.kind === 'ATTACK_SPELL') {
    statText = `威力 ${item.power}`;
  } else if (item.kind === 'DEFENSE_SPELL') {
    statText = `軽減 ${Math.round(item.reductionRatio * 100)}% / 反射 ${Math.round(item.reflectRatio * 100)}%`;
  } else if (item.kind === 'FIELD_SPELL') {
    statText = 'フィールド魔法';
  } else {
    statText = '消費アイテム';
  }

  const diffs: [string, number][] = [
    ['AT', preview.dAt],
    ['DF', preview.dDf],
    ['MG', preview.dMg],
    ['SP', preview.dSp],
    ['HP', preview.dHp],
  ];

  const badgeEl =
    preview.verdict === 'EQUIPPED' ? (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-sky-500/20 border border-sky-400/70 text-sky-200 text-[11px] font-bold shrink-0">
        <CheckCircle2 className="w-3.5 h-3.5" />
        装備中
      </span>
    ) : preview.verdict === 'UPGRADE' ? (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/70 text-emerald-300 text-[11px] font-bold shrink-0 tabular-nums">
        <TrendingUp className="w-3.5 h-3.5" />
        {item.kind === 'WEAPON' || item.kind === 'ARMOR'
          ? `戦闘力 +${preview.powerDelta}`
          : '強化'}
      </span>
    ) : preview.verdict === 'DOWNGRADE' ? (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-500/20 border border-rose-400/70 text-rose-300 text-[11px] font-bold shrink-0 tabular-nums">
        <TrendingDown className="w-3.5 h-3.5" />
        {item.kind === 'WEAPON' || item.kind === 'ARMOR'
          ? `戦闘力 ${preview.powerDelta}`
          : '弱体化'}
      </span>
    ) : preview.verdict === 'SIDEGRADE' ? (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-700 border border-slate-500 text-slate-200 text-[11px] font-bold shrink-0">
        <Minus className="w-3.5 h-3.5" />
        互角
      </span>
    ) : null;

  return (
    <div
      className={`p-3.5 rounded-xl border flex flex-col justify-between gap-2.5 transition ${
        preview.isAlreadyEquipped
          ? 'bg-sky-950/35 border-sky-400/70'
          : `bg-[var(--bg-elevated)] ${rarity.borderClass} hover:brightness-110`
      }`}
    >
      <div className="space-y-1.5">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0">
            <span
              className={`shrink-0 px-1.5 py-0.5 rounded text-[11px] font-bold ${rarity.badgeClass}`}
            >
              {rarity.label}
            </span>
            <span className="font-bold text-sm text-amber-200 leading-snug truncate">
              {item.name}
            </span>
          </div>
          {badgeEl}
        </div>

        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <span className="font-bold text-sky-300 tabular-nums">{statText}</span>
          {specialBadge && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-400/20 border border-[var(--border-gold)]/70 text-amber-200 font-bold text-[11px]">
              <Sparkles className="w-3 h-3 shrink-0" />
              {specialBadge}
            </span>
          )}
        </div>

        {diffs.some(([, v]) => v !== 0) && (
          <div className="flex flex-wrap gap-1 pt-0.5">
            {diffs
              .filter(([, v]) => v !== 0)
              .map(([lbl, v]) => (
                <span
                  key={lbl}
                  className={`px-1.5 py-0.5 rounded text-[11px] font-bold tabular-nums ${
                    v > 0
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                      : 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                  }`}
                >
                  {lbl} {v > 0 ? `+${v}` : v}
                </span>
              ))}
          </div>
        )}

        {preview.spellDeltaText && (
          <div className="text-[11px] font-bold text-emerald-300">
            {preview.spellDeltaText}
          </div>
        )}

        <details className="group pt-0.5">
          <summary className="list-none inline-flex items-center gap-1 text-[11px] text-slate-400 hover:text-slate-200 cursor-pointer select-none">
            <ChevronDown className="w-3.5 h-3.5 transition-transform group-open:rotate-180" />
            効果説明を表示
          </summary>
          <p className="mt-1 text-xs text-slate-300 leading-relaxed bg-[var(--bg-surface)]/70 rounded-lg p-2 border border-slate-700/70">
            {item.flavor}
          </p>
        </details>
      </div>

      <div className="pt-2 border-t border-slate-700/80 space-y-2">
        <div className="flex items-center justify-between gap-2 text-xs">
          {preview.tradeInRefund > 0 ? (
            <span className="text-slate-300 tabular-nums">
              定価 {item.price.toLocaleString()}G / 下取{' '}
              <span className="text-emerald-300 font-bold">
                -{preview.tradeInRefund.toLocaleString()}G
              </span>
            </span>
          ) : (
            <span className="text-slate-400">実質支払額</span>
          )}
          <span className="font-dq font-black text-base text-[var(--text-gold)] tabular-nums">
            {preview.netCost.toLocaleString()}G
          </span>
        </div>

        <button
          type="button"
          disabled={!canAfford}
          onClick={onBuy}
          className={`w-full py-2 px-3 rounded-xl font-bold text-xs transition min-h-[40px] ${
            preview.isAlreadyEquipped
              ? 'bg-slate-800 text-slate-400 cursor-not-allowed border border-slate-700'
              : canAfford
                ? 'bg-gradient-to-r from-amber-400 to-yellow-500 hover:brightness-110 text-slate-950 shadow font-black'
                : 'bg-slate-800/70 text-slate-400 cursor-not-allowed border border-slate-700/70'
          }`}
        >
          {preview.isAlreadyEquipped
            ? '現在装備中'
            : canAfford
              ? preview.tradeInRefund > 0
                ? `入れ替え購入 (${preview.netCost.toLocaleString()}G)`
                : `購入する (${preview.netCost.toLocaleString()}G)`
              : `資金不足 (あと${(preview.netCost - player.cash).toLocaleString()}G)`}
        </button>
      </div>
    </div>
  );
};

export interface InvestShopPanelProps {
  state: GameState;
  current: PlayerState;
  targetTile: TileState;
  maxInvest: number;
  amount: number;
  onChangeAmount: (next: number) => void;
  onInvest: (amount: number) => void;
  confirmLabel?: string;
}

export const InvestShopPanel: React.FC<InvestShopPanelProps> = ({
  state,
  current,
  targetTile,
  maxInvest,
  amount,
  onChangeAmount,
  onInvest,
  confirmLabel,
}) => {
  const clampedAmount = Math.max(10, Math.min(amount, Math.max(10, maxInvest)));

  const { preview, affordableMax, presets } = useMemo(() => {
    const pv = previewInvestImpact(state, targetTile.id, clampedAmount, current.id);
    let maxAff = 0;
    for (let v = 10; v <= maxInvest; v += 10) {
      if (previewInvestImpact(state, targetTile.id, v, current.id).actualCost <= current.cash) {
        maxAff = v;
      } else {
        break;
      }
    }
    const baseCap = maxAff > 0 ? maxAff : maxInvest;
    const rawTargets = [
      { key: '25%', val: Math.max(10, Math.floor((baseCap * 0.25) / 10) * 10) },
      { key: '50%', val: Math.max(10, Math.floor((baseCap * 0.5) / 10) * 10) },
      { key: 'MAX', val: baseCap },
    ];
    const seen = new Set<number>();
    const uniquePresets = rawTargets
      .filter((t) => {
        if (t.val <= 0 || t.val > maxInvest || seen.has(t.val)) return false;
        seen.add(t.val);
        return true;
      })
      .map((t) => ({
        ...t,
        cost: previewInvestImpact(state, targetTile.id, t.val, current.id).actualCost,
      }));
    return { preview: pv, affordableMax: maxAff, presets: uniquePresets };
  }, [state, targetTile.id, clampedAmount, current.id, current.cash, maxInvest]);

  const basePrice = targetTile.basePrice ?? 250;
  const oldVal = targetTile.shopValue ?? basePrice;
  const oldTier = getShopBuildingTier(targetTile.ownerId, oldVal, basePrice);
  const newTier = getShopBuildingTier(current.id, oldVal + clampedAmount, basePrice);
  const canConfirm = maxInvest >= 10 && clampedAmount > 0 && current.cash >= preview.actualCost;

  return (
    <div className="space-y-3">
      {/* 建物ティア進化プレビュー */}
      <div className="p-3 rounded-xl bg-[var(--bg-surface)] border border-slate-700/80 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-300">
            <Store className="w-4 h-4 text-[var(--text-gold)] shrink-0" />
            <span className="truncate">{targetTile.name}</span>
          </div>
          <div className="text-xs text-slate-400 mt-0.5 tabular-nums">
            店舗価値 {oldVal.toLocaleString()}G →{' '}
            <span className="text-emerald-300 font-bold">
              {(oldVal + clampedAmount).toLocaleString()}G
            </span>{' '}
            <span className="text-slate-400">(上限残 {maxInvest.toLocaleString()}G)</span>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0 bg-[var(--bg-elevated)] px-2.5 py-1.5 rounded-lg border border-slate-700">
          <div className="flex flex-col items-center">
            <ShopBuildingSprite tier={oldTier} roofColor={current.color} size={28} />
            <span className="text-[11px] font-bold text-slate-300">
              {getShopBuildingTierLabel(oldTier)}
            </span>
          </div>
          <ArrowRight className="w-4 h-4 text-[var(--text-gold)]" />
          <div className="flex flex-col items-center">
            <ShopBuildingSprite tier={newTier} roofColor={current.color} size={28} />
            <span
              className={`text-[11px] font-bold ${
                newTier > oldTier ? 'text-amber-300' : 'text-emerald-300'
              }`}
            >
              {getShopBuildingTierLabel(newTier)}
            </span>
          </div>
        </div>
      </div>

      {/* 3つの主要KPIカード */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        <div className="bg-[var(--bg-surface)] p-2.5 rounded-xl border border-slate-700">
          <div className="flex items-center gap-1 text-[11px] font-bold text-slate-400">
            <Coins className="w-3.5 h-3.5 text-emerald-400" />
            買い物料変化
          </div>
          <div className="font-dq font-black text-base text-white mt-0.5 tabular-nums">
            {preview.oldFee.toLocaleString()}G →{' '}
            <span className="text-emerald-300">{preview.newFee.toLocaleString()}G</span>
          </div>
        </div>
        <div className="bg-[var(--bg-surface)] p-2.5 rounded-xl border border-slate-700">
          <div className="flex items-center gap-1 text-[11px] font-bold text-slate-400">
            <TrendingUp className="w-3.5 h-3.5 text-amber-400" />
            エリア株価変化
          </div>
          <div className="font-dq font-black text-base text-white mt-0.5 tabular-nums">
            {preview.oldStockPrice.toLocaleString()}G →{' '}
            <span className="text-[var(--text-gold)]">
              {preview.newStockPrice.toLocaleString()}G
            </span>
          </div>
        </div>
        <div className="bg-[var(--bg-surface)] p-2.5 rounded-xl border border-slate-700">
          <div className="flex items-center gap-1 text-[11px] font-bold text-slate-400">
            <Building2 className="w-3.5 h-3.5 text-sky-400" />
            保有株評価益
          </div>
          <div className="font-dq font-black text-base text-amber-300 mt-0.5 tabular-nums">
            +{preview.stockGainForPlayer.toLocaleString()}G
          </div>
        </div>
      </div>

      {/* ワンタップ即増資ボタン (25% / 50% / MAX) */}
      <div>
        <div className="flex items-center justify-between text-[11px] font-bold text-slate-300 mb-1.5">
          <span className="inline-flex items-center gap-1">
            <Zap className="w-3.5 h-3.5 text-amber-400" />
            ワンタップ即増資（所持金上限 {affordableMax.toLocaleString()}G）
          </span>
          <span className="text-emerald-300 tabular-nums">
            現在指定支払: {preview.actualCost.toLocaleString()}G (+25EXP)
          </span>
        </div>
        <div className="grid grid-cols-3 gap-2">
          {presets.map((p) => {
            const affordable = current.cash >= p.cost;
            return (
              <button
                key={p.key}
                type="button"
                disabled={!affordable}
                onClick={() => onInvest(p.val)}
                className="py-2 px-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white font-bold text-xs shadow transition flex flex-col items-center tabular-nums"
              >
                <span className="font-black">
                  {p.key} (+{p.val.toLocaleString()}G)
                </span>
                <span className="text-[11px] text-emerald-100">
                  支払 {p.cost.toLocaleString()}G
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* スライダー微調整 + 実行ボタン */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 pt-1">
        <input
          type="range"
          min={10}
          max={Math.max(10, maxInvest)}
          step={10}
          value={clampedAmount}
          onChange={(e) => onChangeAmount(Number(e.target.value))}
          className="flex-1 accent-amber-400 h-2 cursor-pointer"
        />
        <button
          type="button"
          disabled={!canConfirm}
          onClick={() => onInvest(clampedAmount)}
          className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-500 hover:brightness-110 disabled:opacity-40 text-slate-950 font-black text-xs shrink-0 tabular-nums shadow min-h-[44px]"
        >
          {confirmLabel ??
            `+${clampedAmount.toLocaleString()}G 増資 (支払 ${preview.actualCost.toLocaleString()}G)`}
        </button>
      </div>
    </div>
  );
};
