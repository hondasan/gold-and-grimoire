import React, { useState } from 'react';
import {
  FIELD_ITEMS,
  FIELD_SPELLS,
  getArmor,
  getAttackSpell,
  getDefenseSpell,
  getEquipmentSpecialBadge,
  getFieldItem,
  getFieldSpell,
  getItemRarity,
  getWeapon,
  ITEM_BY_ID,
  SHOP_ARMORS,
  SHOP_ATTACK_SPELLS,
  SHOP_DEFENSE_SPELLS,
  SHOP_WEAPONS,
} from '../../data/items';
import {
  ADVANCED_JOBS,
  BASIC_JOBS,
  isJobUnlocked,
  JOBS,
  SECRET_JOBS,
  ULTIMATE_JOBS,
} from '../../data/jobs';
import {
  calculatePlayerAssetBreakdown,
  getAreaChainCount,
  getMaxInvestAmount,
  getShopPurchaseCost,
  getStockBuyUnitPrice,
  getVacantFacilityCost,
  getVacantFacilityName,
  previewInvestImpact,
} from '../../engine/economy';
import {
  calculateCombatPower,
  getEffectiveStats,
  getPowerRank,
  previewEquipmentPurchase,
} from '../../engine/rpg';
import {
  EquipmentOrSpell,
  GameAction,
  GameState,
  PlayerState,
  VacantFacilityType,
} from '../../types/game';
import { CharPortrait } from '../CharPortrait';
import {
  CharacterPixelSprite,
  getShopBuildingTier,
  getShopBuildingTierLabel,
  ShopBuildingSprite,
} from '../PixelSprites';

interface EconomyModalsProps {
  state: GameState;
  controlledPlayerIds: string[];
  actionHint?: string | null;
  showStockBoard: boolean;
  showStockSellModal: boolean;
  showMagicItemModal: boolean;
  inspectedPlayerId: string | null;
  onCloseStockBoard: () => void;
  onCloseStockSellModal: () => void;
  onCloseMagicItemModal: () => void;
  onCloseInspectPlayer: () => void;
  onSelectInspectPlayer?: (playerId: string) => void;
  onRequestTileSelection: (callback: (tileId: string) => void, prompt: string) => void;
  onDispatch: (action: GameAction) => void;
}

type ArmoryTab = 'WEAPON' | 'ARMOR';
type ArcaneTab = 'ATTACK_SPELL' | 'DEFENSE_SPELL' | 'FIELD_SPELL' | 'FIELD_ITEM';
type BankGearTab = 'WEAPON' | 'ARMOR' | 'SPELL_ITEM';

function renderLinkedShopChips(state: GameState, areaId: string) {
  const area = state.areas[areaId];
  if (!area) return null;
  return (
    <div className="flex flex-wrap gap-1 mt-1.5">
      {area.tileIds.map((tid) => {
        const tile = state.tiles[tid];
        if (!tile) return null;
        const owner = tile.ownerId ? state.players.find((p) => p.id === tile.ownerId) : null;
        return (
          <span
            key={tid}
            className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-slate-950/75 border border-slate-700 text-[10px] text-slate-200"
          >
            <span
              className="w-2 h-2 rounded-full shrink-0 border border-white/60"
              style={{ backgroundColor: owner ? owner.color : '#cbd5e1' }}
            />
            <span className="font-bold truncate max-w-[90px]">{tile.name}</span>
            <span className="text-amber-300 font-black">
              {tile.shopValue ?? tile.basePrice}G
            </span>
          </span>
        );
      })}
    </div>
  );
}

function renderEquipCompareCard(
  item: EquipmentOrSpell,
  player: PlayerState,
  onBuy: () => void,
) {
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
      <span className="px-2 py-0.5 rounded-full bg-sky-500/25 border border-sky-400 text-sky-200 text-[10px] font-black">
        ✅ 装備中
      </span>
    ) : preview.verdict === 'UPGRADE' ? (
      <span className="px-2 py-0.5 rounded-full bg-emerald-500/25 border border-emerald-400 text-emerald-300 text-[10px] font-black">
        ▲ {item.kind === 'WEAPON' || item.kind === 'ARMOR' ? `戦闘力 +${preview.powerDelta}` : '強化'}
      </span>
    ) : preview.verdict === 'DOWNGRADE' ? (
      <span className="px-2 py-0.5 rounded-full bg-rose-500/25 border border-rose-400 text-rose-300 text-[10px] font-black">
        ▼ {item.kind === 'WEAPON' || item.kind === 'ARMOR' ? `戦闘力 ${preview.powerDelta}` : '弱体化'}
      </span>
    ) : preview.verdict === 'SIDEGRADE' ? (
      <span className="px-2 py-0.5 rounded-full bg-slate-700 border border-slate-500 text-slate-200 text-[10px] font-black">
        ━ 互角
      </span>
    ) : null;

  return (
    <div
      key={item.id}
      className={`p-3 rounded-2xl border-2 flex flex-col justify-between gap-2 transition ${
        preview.isAlreadyEquipped
          ? 'bg-sky-950/40 border-sky-400/70'
          : `bg-slate-800/90 ${rarity.borderClass} hover:brightness-110`
      }`}
    >
      <div className="space-y-1">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0">
            <span className={`shrink-0 px-1.5 py-0.5 rounded text-[9px] font-black ${rarity.badgeClass}`}>
              {rarity.label}
            </span>
            <span className="font-black text-xs text-amber-200 leading-snug truncate">{item.name}</span>
          </div>
          {badgeEl}
        </div>

        <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
          <span className="font-bold text-sky-300">{statText}</span>
          {specialBadge && (
            <span className="px-1.5 py-0.5 rounded bg-amber-400/20 border border-amber-400/50 text-amber-200 font-black">
              ★ {specialBadge}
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
                  className={`px-1.5 py-0.5 rounded text-[10px] font-black ${
                    v > 0
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : 'bg-rose-500/20 text-rose-300'
                  }`}
                >
                  {lbl}
                  {v > 0 ? `+${v}▲` : `${v}▼`}
                </span>
              ))}
          </div>
        )}

        {preview.spellDeltaText && (
          <div className="text-[10px] font-black text-emerald-300">{preview.spellDeltaText}</div>
        )}

        <p className="text-[11px] text-slate-300 leading-relaxed">{item.flavor}</p>
      </div>

      <div className="pt-1 border-t border-slate-700/80 space-y-1.5">
        <div className="flex items-center justify-between text-[11px]">
          {preview.tradeInRefund > 0 ? (
            <span className="text-slate-300">
              定価{item.price}G − 下取り<span className="text-emerald-300 font-bold">{preview.tradeInRefund}G</span>
            </span>
          ) : (
            <span className="text-slate-400">価格</span>
          )}
          <span className="font-black text-amber-300">
            実質 {preview.netCost.toLocaleString()}G
          </span>
        </div>

        <button
          type="button"
          disabled={!canAfford}
          onClick={onBuy}
          className={`w-full py-2 rounded-xl font-black text-xs transition ${
            preview.isAlreadyEquipped
              ? 'bg-slate-700 text-slate-400 cursor-not-allowed'
              : canAfford
                ? 'bg-gradient-to-r from-amber-400 to-yellow-500 hover:brightness-110 text-slate-950 shadow'
                : 'bg-slate-700/60 text-slate-400 cursor-not-allowed'
          }`}
        >
          {preview.isAlreadyEquipped
            ? '現在装備中'
            : canAfford
              ? preview.tradeInRefund > 0
                ? `入れ替え購入 (${preview.netCost}G)`
                : `購入する (${preview.netCost}G)`
              : `資金不足 (あと${preview.netCost - player.cash}G)`}
        </button>
      </div>
    </div>
  );
}

export const EconomyModals: React.FC<EconomyModalsProps> = ({
  state,
  controlledPlayerIds,
  actionHint = null,
  showStockBoard,
  showStockSellModal,
  showMagicItemModal,
  inspectedPlayerId,
  onCloseStockBoard,
  onCloseStockSellModal,
  onCloseMagicItemModal,
  onCloseInspectPlayer,
  onSelectInspectPlayer,
  onRequestTileSelection,
  onDispatch,
}) => {
  const current = state.players[state.currentPlayerIndex];
  const isMyTurn = controlledPlayerIds.includes(current?.id);
  const [investAmount, setInvestAmount] = useState(100);
  const [selectedInvestTileId, setSelectedInvestTileId] = useState<string | null>(null);
  const [bankTab, setBankTab] = useState<'STOCK' | 'INVEST' | 'JOB' | 'GEAR'>('STOCK');
  const [armoryTab, setArmoryTab] = useState<ArmoryTab>('WEAPON');
  const [arcaneTab, setArcaneTab] = useState<ArcaneTab>('ATTACK_SPELL');
  const [bankGearTab, setBankGearTab] = useState<BankGearTab>('WEAPON');
  const [pendingSpellId, setPendingSpellId] = useState<string | null>(null);

  // 1. 株価ボード（連動店舗チップ＆記号タグ表示・DQウィンドウ統一・最前面）
  if (showStockBoard) {
    return (
      <div
        onClick={onCloseStockBoard}
        className="fixed inset-0 z-[60] bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-3"
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className="dq-window-gold rounded-2xl max-w-2xl w-full p-5 space-y-3 max-h-[86vh] flex flex-col"
        >
          <div className="shrink-0 flex items-center justify-between gap-2 border-b border-white/25 pb-2.5">
            <div>
              <h2 className="font-dq font-black text-base sm:text-lg text-amber-300">
                📈 全エリア株価 ＆ 連動店舗マップ
              </h2>
              <p className="text-[11px] text-slate-300">
                ※ 下に並ぶ「連動店舗」が増資・連鎖するほど株価が急上昇＆買い物料の20%が株主に配当！
              </p>
            </div>
            <button
              type="button"
              onClick={onCloseStockBoard}
              className="dq-cmd font-dq shrink-0 whitespace-nowrap px-3.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-white/60 font-bold text-xs"
            >
              ▶ とじる
            </button>
          </div>
          <div className="overflow-y-auto space-y-2 pr-1">
            {state.areaOrder.map((aid, idx) => {
              const area = state.areas[aid];
              const tag = String.fromCharCode(65 + idx);
              const cursed = area.tileIds.filter(
                (id) => (state.tiles[id]?.cursedTurns ?? 0) > 0,
              ).length;
              return (
                <div
                  key={aid}
                  className="p-3 rounded-xl border border-white/30 bg-slate-900 space-y-1"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-dq px-1.5 py-0.5 rounded bg-slate-950 border border-amber-400/70 text-amber-300 font-black text-xs">
                        {tag}
                      </span>
                      <div>
                        <div className="font-dq font-black text-sm text-white">
                          {area.name}
                          {cursed > 0 && (
                            <span className="ml-2 px-1.5 py-0.5 rounded bg-purple-900/90 border border-purple-400/50 text-purple-200 text-[10px]">
                              呪い下落中 ({cursed}軒)
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-300">
                          現在株価 <span className="font-dq font-black text-amber-300">{area.stockPrice}G</span>
                        </div>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-1.5 text-[11px]">
                      {state.players.map((p) => (
                        <div
                          key={p.id}
                          className="px-2 py-0.5 rounded-lg bg-slate-950 border border-white/25 font-bold"
                        >
                          <span style={{ color: p.color }}>{p.name.replace('(CPU)', '').slice(0, 4)}</span>:{' '}
                          <span className="font-dq text-white">{p.stocks[aid] ?? 0}株</span>
                        </div>
                      ))}
                    </div>
                  </div>
                  {renderLinkedShopChips(state, aid)}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  // 2. プレイヤー装備・職業ステータス確認モーダル（4人タブ切替対応・最前面）
  if (inspectedPlayerId) {
    const p = state.players.find((pl) => pl.id === inspectedPlayerId);
    if (!p) return null;
    const eff = getEffectiveStats(p);
    const power = calculateCombatPower(p);
    const rank = getPowerRank(power);
    const breakdown = calculatePlayerAssetBreakdown(state, p.id);
    const ownedShopCount = state.tileOrder.filter(
      (tid) => state.tiles[tid].ownerId === p.id && state.tiles[tid].type === 'SHOP',
    ).length;
    const totalShares = Object.values(p.stocks).reduce((sum, n) => sum + n, 0);
    const w = getWeapon(p.weaponId);
    const a = getArmor(p.armorId);
    const as = getAttackSpell(p.attackSpellId);
    const ds = getDefenseSpell(p.defenseSpellId);
    const savedW = p.darkLordSavedWeaponId ? getWeapon(p.darkLordSavedWeaponId) : null;
    const savedA = p.darkLordSavedArmorId ? getArmor(p.darkLordSavedArmorId) : null;

    const expPct = Math.max(
      0,
      Math.min(100, (p.exp / Math.max(1, p.nextExp)) * 100),
    );

    const equipBonusHp = a?.hpBonus ?? 0;
    const equipBonusAt = w?.atBonus ?? 0;
    const equipBonusDf = a?.dfBonus ?? 0;
    const equipBonusMg = (w?.mgBonus ?? 0) + (a?.mgBonus ?? 0);
    const equipBonusSp = w?.spBonus ?? 0;

    return (
      <div
        onClick={onCloseInspectPlayer}
        className="fixed inset-0 z-[60] bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-3"
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className="dq-window rounded-2xl max-w-xl w-full p-5 space-y-3 max-h-[92vh] overflow-y-auto"
        >
          {/* 4人ワンクリック切り替えタブ */}
          {onSelectInspectPlayer && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
              {state.players.map((pl) => {
                const isActive = pl.id === p.id;
                const plPow = calculateCombatPower(pl);
                const plRank = getPowerRank(plPow);
                return (
                  <button
                    key={pl.id}
                    type="button"
                    onClick={() => onSelectInspectPlayer(pl.id)}
                    className={`px-2 py-1.5 rounded-xl border text-left transition flex items-center gap-1.5 min-w-0 ${
                      isActive
                        ? 'bg-amber-400 text-slate-950 border-white font-black shadow'
                        : 'bg-slate-900 hover:bg-slate-800 border-white/30 text-slate-200 font-bold'
                    }`}
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0 border border-white/70"
                      style={{ backgroundColor: pl.color }}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="font-dq text-[11px] truncate">{pl.name}</div>
                      <div
                        className={`text-[10px] font-dq font-black tabular-nums truncate ${
                          isActive ? 'text-slate-900' : 'text-amber-300'
                        }`}
                      >
                        Lv{pl.level} ⚔{plPow}[{plRank.rank}]
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          <div className="flex items-start justify-between border-b border-white/25 pb-2.5 gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <CharPortrait
                characterId={p.characterId}
                jobId={p.jobId}
                playerColor={p.color}
                isDarkLord={p.darkLordTurns > 0}
                size="md"
                animated
              />
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="font-dq font-black text-lg text-amber-300 truncate">{p.name}</h2>
                  <span
                    className={`font-dq px-2.5 py-0.5 rounded-lg text-xs sm:text-sm font-black tabular-nums shadow ${rank.badgeClass}`}
                  >
                    ⚔ 戦闘力 {power} [{rank.rank}]
                  </span>
                  {p.darkLordTurns > 0 && (
                    <span className="font-dq px-2 py-0.5 rounded-lg bg-purple-700 border border-fuchsia-300 text-[10px] font-black text-white">
                      😈 魔王覚醒中
                    </span>
                  )}
                </div>
                <div className="font-dq text-xs font-bold text-sky-300 mt-0.5">
                  {JOBS[p.jobId].name} <span className="text-amber-200">Lv.{p.level}</span>
                  <span className="text-slate-300 ml-1 tabular-nums">
                    （あと {Math.max(0, p.nextExp - p.exp)}EXP）
                  </span>
                </div>
                <div className="mt-1 h-1.5 w-full bg-slate-800 rounded-full overflow-hidden border border-white/25">
                  <div className="h-full bg-amber-400" style={{ width: `${expPct}%` }} />
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={onCloseInspectPlayer}
              className="font-dq shrink-0 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-white/60 font-bold text-xs"
            >
              とじる
            </button>
          </div>

          {p.darkLordTurns > 0 && (
            <div className="rounded-xl p-2.5 bg-purple-950/75 border border-fuchsia-400/70 text-xs space-y-1">
              <div className="font-dq font-black text-fuchsia-200">
                😈 魔王の加護（全ステ1.7倍・2ダイス・毎ターンHP12%回復）
              </div>
              <div className="text-[11px] text-purple-200">
                {(p.darkLordElapsedTurns ?? 0) < 3
                  ? `契約保証中（経過 ${p.darkLordElapsedTurns ?? 0}/3ターン ・ 3ターン後から毎ターン50%で自然解除）`
                  : '解除抽選フェーズ（ターン終了時に50%で自然解除・反動あり）'}
                {(savedW || savedA) &&
                  ` ／ 退避中の元装備: ${savedW?.name ?? 'なし'}・${savedA?.name ?? 'なし'}`}
              </div>
            </div>
          )}

          <div className="grid grid-cols-4 gap-1.5 text-center bg-slate-900/90 p-2 rounded-xl border border-amber-400/35 text-[11px]">
            <div>
              <div className="text-[9px] text-slate-400">総資産</div>
              <div className="font-dq font-black tabular-nums text-amber-300">{breakdown.total.toLocaleString()}G</div>
            </div>
            <div>
              <div className="text-[9px] text-slate-400">現金</div>
              <div className="font-dq font-black tabular-nums text-white">{p.cash.toLocaleString()}G</div>
            </div>
            <div>
              <div className="text-[9px] text-slate-400">所有店舗</div>
              <div className="font-dq font-black tabular-nums text-sky-300">{ownedShopCount}軒</div>
            </div>
            <div>
              <div className="text-[9px] text-slate-400">保有株</div>
              <div className="font-dq font-black tabular-nums text-emerald-300">{totalShares}株</div>
            </div>
          </div>

          <div className="grid grid-cols-5 gap-1.5 text-center bg-slate-900 p-2.5 rounded-xl border border-white/30">
            {[
              {
                label: 'HP',
                main: `${eff.hp}/${eff.maxHp}`,
                sub: `基礎${p.stats.maxHp}${equipBonusHp > 0 ? `+${equipBonusHp}` : ''}`,
                cls: 'text-emerald-300',
              },
              {
                label: 'ちから',
                main: String(eff.at),
                sub: `基礎${p.stats.at}${equipBonusAt > 0 ? `+${equipBonusAt}` : ''}`,
                cls: 'text-rose-300',
              },
              {
                label: 'まもり',
                main: String(eff.df),
                sub: `基礎${p.stats.df}${equipBonusDf > 0 ? `+${equipBonusDf}` : ''}`,
                cls: 'text-sky-300',
              },
              {
                label: 'まりょく',
                main: String(eff.mg),
                sub: `基礎${p.stats.mg}${equipBonusMg > 0 ? `+${equipBonusMg}` : ''}`,
                cls: 'text-purple-300',
              },
              {
                label: 'すばやさ',
                main: String(eff.sp),
                sub: `基礎${p.stats.sp}${equipBonusSp > 0 ? `+${equipBonusSp}` : ''}`,
                cls: 'text-amber-300',
              },
            ].map((st) => (
              <div key={st.label} className="bg-slate-950/70 rounded-lg py-1 px-0.5 border border-white/10">
                <div className="font-dq text-[10px] font-bold text-slate-400">{st.label}</div>
                <div className={`font-dq font-black text-sm sm:text-base tabular-nums ${st.cls}`}>
                  {st.main}
                </div>
                <div className="text-[9px] text-slate-400 tabular-nums truncate">
                  {st.sub}
                  {p.darkLordTurns > 0 ? ' ×1.7' : ''}
                </div>
              </div>
            ))}
          </div>

          <div className="text-xs bg-slate-900 p-2.5 rounded-xl border border-white/30">
            <span className="font-dq font-black text-amber-300">とくせい「{JOBS[p.jobId].passiveName}」:</span>
            <span className="text-slate-200 ml-1">{JOBS[p.jobId].passiveDesc}</span>
          </div>

          <div className="space-y-2 text-xs">
            <div className="font-dq font-black text-xs text-sky-300">⚔️ 装備・じゅもん詳細</div>
            {(
              [
                { label: '🗡 武器', eq: w, fallback: 'なし（素手）' },
                { label: '🛡 防具', eq: a, fallback: 'なし（普段着）' },
                { label: '🔥 攻撃じゅもん', eq: as, fallback: '魔力弾（標準・威力16）' },
                { label: '🔮 防御じゅもん', eq: ds, fallback: '基本バリア（軽減65%・反射20%）' },
              ] as const
            ).map(({ label, eq, fallback }) => {
              const r = eq ? getItemRarity(eq) : null;
              const badge = eq ? getEquipmentSpecialBadge(eq) : null;
              const bonusChips: string[] = [];
              if (eq?.kind === 'WEAPON') {
                if (eq.atBonus) bonusChips.push(`AT+${eq.atBonus}`);
                if (eq.mgBonus) bonusChips.push(`MG+${eq.mgBonus}`);
                if (eq.spBonus) bonusChips.push(`SP+${eq.spBonus}`);
              } else if (eq?.kind === 'ARMOR') {
                if (eq.dfBonus) bonusChips.push(`DF+${eq.dfBonus}`);
                if (eq.hpBonus) bonusChips.push(`HP+${eq.hpBonus}`);
                if (eq.mgBonus) bonusChips.push(`MG+${eq.mgBonus}`);
              } else if (eq?.kind === 'ATTACK_SPELL') {
                bonusChips.push(`威力${eq.power}`);
              } else if (eq?.kind === 'DEFENSE_SPELL') {
                bonusChips.push(`軽減${Math.round(eq.reductionRatio * 100)}%`);
                bonusChips.push(`反射${Math.round(eq.reflectRatio * 100)}%`);
              }

              return (
                <div
                  key={label}
                  className={`p-2.5 rounded-xl bg-slate-900/95 border space-y-1 ${
                    r ? r.borderClass : 'border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="font-bold text-slate-400 shrink-0">{label}</span>
                      {r && (
                        <span className={`px-1.5 py-0.2 rounded text-[9px] font-black shrink-0 ${r.badgeClass}`}>
                          {r.label}
                        </span>
                      )}
                      <span className="font-dq font-black text-amber-200 truncate">
                        {eq ? eq.name : fallback}
                      </span>
                    </div>
                    <div className="flex items-center gap-1 flex-wrap">
                      {bonusChips.map((chip) => (
                        <span
                          key={chip}
                          className="px-1.5 py-0.5 rounded bg-slate-800 border border-white/15 font-dq text-[10px] font-black text-emerald-300 tabular-nums"
                        >
                          {chip}
                        </span>
                      ))}
                      {badge && (
                        <span className="px-1.5 py-0.5 rounded bg-amber-400/20 border border-amber-300/60 font-dq text-[10px] font-black text-amber-200">
                          ★ {badge}
                        </span>
                      )}
                    </div>
                  </div>
                  {eq && <div className="text-[11px] text-slate-300 leading-snug">{eq.flavor}</div>}
                </div>
              );
            })}
          </div>

          <div className="rounded-xl bg-slate-900/80 border border-white/20 p-2.5 text-[11px] text-slate-200 flex flex-wrap items-center gap-2">
            <span className="font-dq font-black text-sky-300">🎒 所持道具・状態:</span>
            <span className="px-1.5 py-0.5 rounded bg-slate-800 border border-white/15">
              🛡 魔封シールド: {p.shieldCharges}回
            </span>
            {p.halfPriceInvestReady && (
              <span className="px-1.5 py-0.5 rounded bg-emerald-600/30 border border-emerald-400 text-emerald-200 font-bold">
                🔨 次回増資半額
              </span>
            )}
            <span>道具 {p.items.length}/8</span>
            <span>フィールド魔法 {p.fieldSpells.length}種</span>
          </div>
        </div>
      </div>
    );
  }

  // 3. 株売却モーダル（PRE_ROLL時・DQウィンドウ統一）
  if (showStockSellModal && isMyTurn && state.phase === 'PRE_ROLL') {
    const heldAreas = state.areaOrder.filter((aid) => (current.stocks[aid] ?? 0) > 0);
    return (
      <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-3">
        <div className="dq-window rounded-2xl border-emerald-400 max-w-lg w-full p-5 space-y-3">
          <div className="flex items-center justify-between border-b border-white/25 pb-2">
            <h2 className="font-dq font-black text-lg text-emerald-300">📉 ほゆう株の ばいきゃく</h2>
            <button
              type="button"
              onClick={onCloseStockSellModal}
              className="dq-cmd font-dq px-3.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-white/60 font-bold text-xs"
            >
              ▶ とじる
            </button>
          </div>
          {heldAreas.length === 0 ? (
            <div className="font-dq py-6 text-center text-sm text-slate-300 font-bold">
              いま もっている 株は ありません。
            </div>
          ) : (
            <div className="space-y-2 max-h-80 overflow-y-auto">
              {heldAreas.map((aid) => {
                const area = state.areas[aid];
                const cnt = current.stocks[aid] ?? 0;
                const tag = String.fromCharCode(65 + state.areaOrder.indexOf(aid));
                return (
                  <div
                    key={aid}
                    className="p-3 rounded-xl border border-white/30 bg-slate-900 flex items-center justify-between gap-2 flex-wrap"
                  >
                    <div>
                      <div className="font-dq font-black text-sm text-white flex items-center gap-1.5">
                        <span className="px-1 rounded bg-slate-950 border border-amber-400/60 text-amber-300 text-[10px]">
                          {tag}
                        </span>
                        {area.name}
                      </div>
                      <div className="font-dq text-xs text-slate-300">
                        株価 <span className="text-amber-300 font-bold">{area.stockPrice}G</span> / 保有 {cnt}株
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
                          className="dq-cmd font-dq px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-35 border border-emerald-300 text-white text-xs font-black"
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

  // 4. 魔法・アイテム使用モーダル（PRE_ROLL時・DQウィンドウ統一）
  if (showMagicItemModal && isMyTurn && state.phase === 'PRE_ROLL') {
    const selectedSpell = pendingSpellId ? getFieldSpell(pendingSpellId) : null;

    return (
      <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-3">
        <div className="dq-window rounded-2xl border-purple-400 max-w-lg w-full p-5 space-y-3 max-h-[85vh] overflow-y-auto">
          <div className="flex items-center justify-between border-b border-white/25 pb-2">
            <h2 className="font-dq font-black text-lg text-purple-300">✨ フィールドじゅもん ＆ どうぐ</h2>
            <button
              type="button"
              onClick={() => {
                setPendingSpellId(null);
                onCloseMagicItemModal();
              }}
              className="dq-cmd font-dq px-3.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-white/60 font-bold text-xs"
            >
              ▶ とじる
            </button>
          </div>

          {selectedSpell ? (
            <div className="space-y-3 bg-purple-950/50 p-3.5 rounded-2xl border border-purple-400/50">
              <div className="font-black text-sm text-amber-300">
                【{selectedSpell.name}】の対象を選択
              </div>
              <p className="text-xs text-slate-200">{selectedSpell.flavor}</p>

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
                        className="p-2.5 rounded-xl bg-slate-800 hover:bg-purple-800/70 border border-purple-400/50 text-left text-xs font-bold flex items-center justify-between"
                      >
                        <span style={{ color: p.color }} className="font-black">
                          {p.name}
                        </span>
                        <span className="text-slate-300">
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
                        onCloseMagicItemModal();
                      }}
                      className="p-2 rounded-xl bg-slate-800 hover:bg-purple-800/70 border border-purple-400/50 text-left text-xs font-bold"
                    >
                      [{String.fromCharCode(65 + idx)}] {state.areas[aid].name} ({state.areas[aid].stockPrice}G)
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
                    onCloseMagicItemModal();
                    onRequestTileSelection((tileId) => {
                      onDispatch({
                        type: 'USE_FIELD_SPELL',
                        playerId: current.id,
                        spellId: sid,
                        targetTileId: tileId,
                      });
                    }, promptMsg);
                  }}
                  className="w-full py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-black text-xs"
                >
                  {selectedSpell.effect === 'WARP_TO_SHOP'
                    ? '盤面からワープ先を選ぶ'
                    : '盤面から店舗を選ぶ'}
                </button>
              )}

              <button
                type="button"
                onClick={() => setPendingSpellId(null)}
                className="text-xs font-bold text-slate-300 underline"
              >
                戻る
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {current.darkLordTurns > 0 && (() => {
                const dlUsesLeft =
                  current.darkLordPowerUsesLeft ?? (current.darkLordPowerUsed ? 0 : 2);
                const dlExhausted = dlUsesLeft <= 0;
                const hasRivalShop = state.tileOrder.some(
                  (tid) => state.tiles[tid].type === 'SHOP' && state.tiles[tid].ownerId && state.tiles[tid].ownerId !== current.id,
                );
                return (
                  <div className="p-3 rounded-2xl bg-gradient-to-r from-purple-950 to-rose-950 border border-purple-400/60 text-white space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-black text-xs text-amber-300">
                        😈 魔王専用奥義（残{current.darkLordTurns}ターン）
                      </span>
                      <span className="text-[11px] font-black px-2 py-0.5 rounded-full bg-black/45 border border-purple-300/50 text-amber-200 tabular-nums">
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
                          onCloseMagicItemModal();
                        }}
                        className="p-2 rounded-xl bg-purple-700 hover:bg-purple-600 disabled:opacity-40 text-xs font-bold text-left"
                      >
                        💸 やみのいぶき（全員6%/上限500G）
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
                          onCloseMagicItemModal();
                        }}
                        className="p-2 rounded-xl bg-rose-700 hover:bg-rose-600 disabled:opacity-40 text-xs font-bold text-left"
                      >
                        🔥 カタストロフィ（他店エリア3T呪い）
                      </button>
                      <button
                        type="button"
                        disabled={dlExhausted || !hasRivalShop}
                        onClick={() => {
                          onCloseMagicItemModal();
                          onRequestTileSelection((tileId) => {
                            onDispatch({
                              type: 'USE_DARK_LORD_POWER',
                              playerId: current.id,
                              power: 'MONSTER_RAID',
                              targetTileId: tileId,
                            });
                          }, '😈【魔物強襲】所有権を剥奪して魔物を放つ他人の店舗を盤面からクリック！');
                        }}
                        className="p-2 rounded-xl bg-red-800 hover:bg-red-700 disabled:opacity-40 text-xs font-bold text-left"
                      >
                        👹 魔物強襲（他店1軒の所有剥奪＆魔物配置）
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
                          onCloseMagicItemModal();
                        }}
                        className="p-2 rounded-xl bg-indigo-700 hover:bg-indigo-600 disabled:opacity-40 text-xs font-bold text-left"
                      >
                        ⛓ 重力獄（全員15ダメ＋次ターン移動制限）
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
                          onCloseMagicItemModal();
                        }}
                        className="sm:col-span-2 p-2 rounded-xl bg-fuchsia-800 hover:bg-fuchsia-700 disabled:opacity-40 text-xs font-bold text-left"
                      >
                        🃏 混沌の悪戯（店奪取・株価暴落・年貢・呪いのランダム嫌がらせ！）
                      </button>
                    </div>
                  </div>
                );
              })()}

              <div>
                <div className="text-xs font-bold text-slate-400 mb-1">フィールド魔法</div>
                {current.fieldSpells.length === 0 ? (
                  <div className="text-xs text-slate-500">所持しているフィールド魔法はありません</div>
                ) : (
                  <div className="space-y-1.5">
                    {current.fieldSpells.map((sid, idx) => {
                      const sp = getFieldSpell(sid);
                      if (!sp) return null;
                      return (
                        <div
                          key={`${sid}_${idx}`}
                          className="p-2.5 rounded-xl border border-purple-500/40 bg-slate-800/80 flex items-center justify-between gap-2"
                        >
                          <div>
                            <div className="font-black text-xs text-purple-200">{sp.name}</div>
                            <div className="text-[11px] text-slate-300">{sp.flavor}</div>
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
                            className="shrink-0 px-3 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-black"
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
                <div className="text-xs font-bold text-slate-400 mb-1">アイテム</div>
                {current.items.length === 0 ? (
                  <div className="text-xs text-slate-500">所持しているアイテムはありません</div>
                ) : (
                  <div className="space-y-1.5">
                    {current.items.map((iid, idx) => {
                      const it = getFieldItem(iid);
                      if (!it) return null;
                      return (
                        <div
                          key={`${iid}_${idx}`}
                          className="p-2.5 rounded-xl border border-sky-500/40 bg-slate-800/80 flex items-center justify-between gap-2"
                        >
                          <div>
                            <div className="font-black text-xs text-sky-200">{it.name}</div>
                            <div className="text-[11px] text-slate-300">{it.flavor}</div>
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
                            className="shrink-0 px-3 py-1.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-black"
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

  // 5. 銀行通過・株購入・自店増資・転職・出張武具モーダル（CPU単体行動時は非表示）
  if (state.phase === 'PASSING_BANK' && state.bankPass) {
    if (!isMyTurn && current?.isCpu) return null;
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
    const clampedBankInv = Math.max(10, Math.min(investAmount, bankMaxInv));
    const bankPreview = activeBankShop
      ? previewInvestImpact(state, activeBankShop.id, clampedBankInv, current.id)
      : null;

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
      <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-3">
        <div className="dq-window rounded-2xl max-w-2xl w-full p-5 space-y-3 max-h-[88vh] flex flex-col">
          <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2.5">
            <div>
              <h2 className="font-black text-lg text-amber-300">
                🏦 銀行窓口 {bp.remainingSteps > 0 ? `（残り ${bp.remainingSteps} 歩）` : ''}
              </h2>
              <div className="text-xs text-slate-300">
                {current.name} の所持金:{' '}
                <span className="font-black text-amber-300">
                  {current.cash.toLocaleString()}G
                </span>
              </div>
            </div>
            {bp.completedLap && (
              <div className="px-3 py-1 rounded-xl bg-emerald-500/20 border border-emerald-400 text-emerald-300 text-xs font-black">
                🎉 サラリー +{bp.salaryPaid}G / +{bp.expGained}EXP！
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
                <div className="shrink-0 text-[11px] font-bold bg-indigo-950/70 border border-sky-400/50 text-sky-200 px-3 py-1.5 rounded-xl">
                  {actionHint}
                </div>
              )}
              <div className="shrink-0 flex gap-1.5 overflow-x-auto pb-1">
                {bp.canBuyStock && (
                  <button
                    type="button"
                    onClick={() => setBankTab('STOCK')}
                    className={`shrink-0 px-3 py-1.5 rounded-xl text-xs font-black transition ${
                      bankTab === 'STOCK'
                        ? 'bg-amber-400 text-slate-950 shadow'
                        : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                    }`}
                  >
                    📈 株購入
                  </button>
                )}
                {bp.canInvestOwnShop && (
                  <button
                    type="button"
                    onClick={() => setBankTab('INVEST')}
                    className={`shrink-0 px-3 py-1.5 rounded-xl text-xs font-black transition ${
                      bankTab === 'INVEST'
                        ? 'bg-emerald-500 text-white shadow'
                        : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                    }`}
                  >
                    🏗 自店増資 {bp.hasBankInvested ? '(済)' : ''}
                  </button>
                )}
                {bp.canChangeJob && (
                  <button
                    type="button"
                    onClick={() => setBankTab('JOB')}
                    className={`shrink-0 px-3 py-1.5 rounded-xl text-xs font-black transition ${
                      bankTab === 'JOB'
                        ? 'bg-indigo-500 text-white shadow'
                        : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                    }`}
                  >
                    ⚔️ 転職
                  </button>
                )}
                {bp.canBuyEquipment && (
                  <button
                    type="button"
                    onClick={() => setBankTab('GEAR')}
                    className={`shrink-0 px-3 py-1.5 rounded-xl text-xs font-black transition ${
                      bankTab === 'GEAR'
                        ? 'bg-amber-500 text-slate-950 shadow'
                        : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                    }`}
                  >
                    🗡 出張武具・道具
                  </button>
                )}
              </div>

              <div className="overflow-y-auto flex-1 space-y-2 pr-1">
                {bankTab === 'STOCK' && bp.canBuyStock && (
                  <div className="space-y-2">
                    <div className="text-[11px] bg-indigo-950/60 border border-indigo-400/40 rounded-xl p-2 text-sky-200">
                      💡 自分の店や増資したいお店が含まれるエリアの株を買うと、増資のたびに株価上昇＆配当が狙えます！
                    </div>
                    {state.areaOrder.map((aid, idx) => {
                      const area = state.areas[aid];
                      const tag = String.fromCharCode(65 + idx);
                      const unit = getStockBuyUnitPrice(area, current);
                      const hold = current.stocks[aid] ?? 0;
                      const ownShops = getAreaChainCount(state, aid, current.id);
                      const maxBuy = Math.min(99 - hold, Math.floor(Math.max(0, current.cash) / Math.max(1, unit)));
                      return (
                        <div
                          key={aid}
                          className="p-3 rounded-2xl border border-slate-700 bg-slate-800/80 space-y-1.5"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <span className="px-1.5 py-0.5 rounded bg-slate-950 border border-amber-400/60 text-amber-300 font-black text-xs">
                                {tag}
                              </span>
                              <div>
                                <div className="font-black text-sm text-white">
                                  {area.name}
                                  {ownShops > 0 && (
                                    <span className="ml-1.5 text-[10px] px-1.5 py-0.5 rounded bg-amber-400/20 border border-amber-400/50 text-amber-300">
                                      自店{ownShops}軒
                                    </span>
                                  )}
                                </div>
                                <div className="text-xs text-slate-300">
                                  1株 <span className="font-black text-amber-300">{unit}G</span> / 保有 {hold}株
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
                                  className="px-2.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-35 text-white text-xs font-black"
                                >
                                  +{n}株 ({unit * n}G)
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
                                className="px-2.5 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-35 text-slate-950 text-xs font-black"
                              >
                                MAX (+{maxBuy})
                              </button>
                            </div>
                          </div>
                          {renderLinkedShopChips(state, aid)}
                        </div>
                      );
                    })}
                  </div>
                )}

                {bankTab === 'INVEST' && bp.canInvestOwnShop && (
                  <div className="space-y-3">
                    {bp.hasBankInvested ? (
                      <div className="py-6 text-center text-sm font-bold text-emerald-300 bg-emerald-950/50 rounded-2xl border border-emerald-400/50">
                        ✅ 今回の銀行通過での増資は完了しました！
                      </div>
                    ) : ownInvestableShops.length === 0 || !activeBankShop || !bankPreview ? (
                      <div className="py-6 text-center text-sm text-slate-400 font-bold">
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
                                  ? 'bg-emerald-500 text-white border-emerald-300'
                                  : 'bg-slate-800 border-slate-700 text-slate-300'
                              }`}
                            >
                              {s.name} ({s.shopValue}G)
                            </button>
                          ))}
                        </div>

                        <div className="p-3 rounded-2xl bg-emerald-950/40 border border-emerald-400/50 text-xs space-y-2">
                          <div className="font-black text-emerald-300">
                            📊 増資予測（+{clampedBankInv}G 増資 / 支払 {bankPreview.actualCost}G）
                          </div>
                          <div className="grid grid-cols-2 gap-2">
                            <div className="bg-slate-950/70 p-2 rounded-xl border border-slate-700">
                              <div className="text-slate-400">買い物料</div>
                              <div className="font-black text-sm text-white">
                                {bankPreview.oldFee}G →{' '}
                                <span className="text-emerald-300">{bankPreview.newFee}G</span>
                              </div>
                            </div>
                            <div className="bg-slate-950/70 p-2 rounded-xl border border-slate-700">
                              <div className="text-slate-400">エリア株価</div>
                              <div className="font-black text-sm text-white">
                                {bankPreview.oldStockPrice}G →{' '}
                                <span className="text-amber-300">{bankPreview.newStockPrice}G</span>
                              </div>
                            </div>
                          </div>
                          {bankPreview.stockGainForPlayer > 0 && (
                            <div className="font-black text-amber-200 bg-amber-500/20 border border-amber-400/40 px-2.5 py-1 rounded-lg">
                              💰 保有株の評価益 +{bankPreview.stockGainForPlayer.toLocaleString()}G！ (+25EXP)
                            </div>
                          )}
                        </div>

                        {/* ワンタップ即増資ボタン */}
                        <div>
                          <div className="text-[11px] font-bold text-slate-400 mb-1">
                            ⚡ ワンタップで即増資：
                          </div>
                          <div className="grid grid-cols-3 gap-1.5">
                            {[100, 200, bankMaxInv]
                              .filter((v, idx, arr) => v > 0 && v <= bankMaxInv && arr.indexOf(v) === idx)
                              .map((v) => (
                                <button
                                  key={`quick_${v}`}
                                  type="button"
                                  disabled={current.cash < previewInvestImpact(state, activeBankShop.id, v, current.id).actualCost}
                                  onClick={() =>
                                    onDispatch({
                                      type: 'INVEST_SHOP',
                                      playerId: current.id,
                                      tileId: activeBankShop.id,
                                      amount: v,
                                    })
                                  }
                                  className="py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-35 text-white font-black text-xs shadow"
                                >
                                  {v === bankMaxInv ? `最大 +${v}G` : `+${v}G 即増資`}
                                </button>
                              ))}
                          </div>
                        </div>

                        {/* スライダー微調整＋確定 */}
                        <div className="flex items-center gap-2 pt-1">
                          <input
                            type="range"
                            min={10}
                            max={Math.max(10, bankMaxInv)}
                            step={10}
                            value={clampedBankInv}
                            onChange={(e) => setInvestAmount(Number(e.target.value))}
                            className="flex-1 accent-emerald-400"
                          />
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
                            className="px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-40 text-slate-950 font-black text-xs"
                          >
                            +{clampedBankInv}G 増資
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                )}

                {bankTab === 'JOB' && bp.canChangeJob && (
                  <div className="space-y-3">
                    {(
                      [
                        ['基本職 (初期からも選択可能)', BASIC_JOBS],
                        ['上級職 (Lv.4〜5以上＆前提職で解放)', ADVANCED_JOBS],
                        ['最上位職 (Lv.7〜8以上＆上級職で解放)', ULTIMATE_JOBS],
                        ['✨ レア隠し職 (ラッキーイベント限定)', SECRET_JOBS],
                      ] as const
                    ).map(([groupTitle, jobList]) => (
                      <div key={groupTitle} className="space-y-1.5">
                        <div className="font-dq text-xs font-black text-amber-300 border-b border-white/20 pb-0.5">
                          ▶ {groupTitle}
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {jobList.map((jid) => {
                            const j = JOBS[jid];
                            const unlocked = isJobUnlocked(current, jid);
                            const isCur = current.jobId === jid;
                            const isMastered = current.masteredJobs.includes(jid);
                            const isSecretLocked = j.tier === 'SECRET' && !unlocked;
                            return (
                              <div
                                key={jid}
                                className={`p-2.5 rounded-xl border-2 flex items-start gap-2.5 ${
                                  isCur
                                    ? 'border-amber-400 bg-indigo-950/75'
                                    : unlocked
                                      ? j.tier === 'SECRET'
                                        ? 'border-amber-400/90 bg-amber-950/35'
                                        : 'border-emerald-400/70 bg-slate-900'
                                      : 'border-slate-700 bg-slate-900/60 opacity-60'
                                }`}
                              >
                                <div className="shrink-0 rounded-lg bg-slate-950 border border-white/25 p-0.5">
                                  {isSecretLocked ? (
                                    <div className="w-[38px] h-[38px] flex items-center justify-center font-dq font-black text-amber-300 text-lg">
                                      ？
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
                                      {isSecretLocked ? '？？？ (シークレット)' : j.name}
                                    </span>
                                    <span className="font-dq text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-950 border border-white/30 text-amber-300 shrink-0">
                                      {isCur
                                        ? '現在'
                                        : isMastered
                                          ? '経験済'
                                          : j.tier === 'SECRET'
                                            ? 'レア隠し'
                                            : j.tier === 'ULTIMATE'
                                              ? '最上位'
                                              : j.tier === 'ADVANCED'
                                                ? '上級'
                                                : '基本'}
                                    </span>
                                  </div>
                                  <div className="text-[11px] text-emerald-200 mt-0.5 leading-snug">
                                    {isSecretLocked
                                      ? 'ラッキーイベントで「さとり」を入手すると正体と極限能力が解放されます'
                                      : `${j.passiveName}: ${j.passiveDesc}`}
                                  </div>
                                  <div className="text-[10px] text-slate-400 mt-0.5">条件: {j.unlockDesc}</div>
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
                                      className="dq-cmd font-dq mt-1.5 w-full py-1 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs"
                                    >
                                      ▶ 転職する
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
                )}

                {bankTab === 'GEAR' && bp.canBuyEquipment && (
                  <div className="space-y-2">
                    <div className="font-dq text-[11px] bg-amber-950/50 border border-amber-400/50 rounded-xl p-2 text-amber-200">
                      ✨ SSR・URなど激レア武具は お店では買えません！宝箱・モンスター討伐・チャンス・カジノで手に入れよう！
                    </div>
                    <div className="flex gap-1.5">
                      {(
                        [
                          ['WEAPON', '🗡 武器'],
                          ['ARMOR', '🛡 防具'],
                          ['SPELL_ITEM', '✨ 魔法・道具'],
                        ] as const
                      ).map(([tid, lbl]) => (
                        <button
                          key={tid}
                          type="button"
                          onClick={() => setBankGearTab(tid)}
                          className={`font-dq px-3 py-1 rounded-lg text-xs font-black border ${
                            bankGearTab === tid
                              ? 'bg-amber-400 text-slate-950 border-white'
                              : 'bg-slate-900 text-slate-300 border-white/30'
                          }`}
                        >
                          {lbl}
                        </button>
                      ))}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {gearCatalog.map((item) =>
                        renderEquipCompareCard(item, current, () =>
                          onDispatch({
                            type: 'BUY_EQUIPMENT',
                            playerId: current.id,
                            itemId: item.id,
                          }),
                        ),
                      )}
                    </div>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() =>
                  onDispatch({ type: 'FINISH_BANK_PASS', playerId: current.id })
                }
                className="w-full py-3 rounded-2xl bg-gradient-to-r from-amber-400 to-yellow-500 hover:brightness-110 text-slate-950 font-black text-sm shadow-lg"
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

  // 6. 店舗購入 / 同エリア増資 / 5倍買い モーダル（CPU単体行動時は非表示）
  if (state.phase === 'SHOP_ACTION' && state.pendingShop) {
    if (!isMyTurn && current?.isCpu) return null;
    const ctx = state.pendingShop;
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
    const clampedInv = Math.max(10, Math.min(investAmount, maxInvForTarget));
    const investPreview =
      ctx.mode === 'INVEST_OWN'
        ? previewInvestImpact(state, targetTile.id, clampedInv, current.id)
        : null;

    const basePriceForTarget = targetTile.basePrice ?? 250;
    const oldShopVal = targetTile.shopValue ?? basePriceForTarget;
    const oldBuildingTier = getShopBuildingTier(targetTile.ownerId, oldShopVal, basePriceForTarget);
    const newBuildingTier =
      ctx.mode === 'INVEST_OWN' && investPreview
        ? getShopBuildingTier(current.id, oldShopVal + clampedInv, basePriceForTarget)
        : oldBuildingTier;

    return (
      <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-3">
        <div className="dq-window rounded-2xl max-w-md w-full p-5 space-y-4">
          <div className="text-center border-b border-white/25 pb-2.5">
            <h2 className="font-dq font-black text-xl text-amber-300">🏪 {landedTile.name}</h2>
            <p className="font-dq text-xs text-slate-300 mt-0.5">
              所持金: <span className="font-black text-amber-300">{current.cash.toLocaleString()}G</span>
            </p>
          </div>

          {!isMyTurn ? (
            <div className="py-6 text-center text-sm font-bold text-slate-300">
              {current.name} が店舗について判断しています…
            </div>
          ) : (
            <>
              {actionHint && (
                <div className="text-[11px] font-bold bg-indigo-950/70 border border-sky-400/50 text-sky-200 px-3 py-1.5 rounded-xl">
                  {actionHint}
                </div>
              )}
              {ctx.mode === 'BUY_EMPTY' && (
                <div className="space-y-3">
                  <div className="p-3.5 rounded-xl bg-slate-900 border border-white/30 text-center space-y-1">
                    <div className="font-dq text-xs text-slate-300">
                      こうにゅうかかく（こうにゅうで +20EXP！）
                    </div>
                    <div className="font-dq text-3xl font-black text-amber-300">
                      {price}G
                      {price < baseShopPrice && (
                        <span className="ml-2 text-xs text-emerald-300">
                          (商人10%OFF! 元値{baseShopPrice}G)
                        </span>
                      )}
                    </div>
                    {landedTile.areaId && (
                      <div className="text-[11px] font-bold text-sky-300">
                        [{String.fromCharCode(65 + state.areaOrder.indexOf(landedTile.areaId))}] {' '}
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
                      className="dq-cmd font-dq py-3 rounded-xl bg-amber-400 hover:brightness-110 disabled:opacity-40 text-slate-950 border-2 border-white font-black text-sm shadow"
                    >
                      ▶ 購入する ({price}G)
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onDispatch({ type: 'SKIP_SHOP_ACTION', playerId: current.id })
                      }
                      className="dq-cmd font-dq py-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-white/40 text-white font-black text-sm"
                    >
                      ▶ 見送る
                    </button>
                  </div>
                </div>
              )}

              {ctx.mode === 'INVEST_OWN' && investPreview && (
                <div className="space-y-3">
                  {sameAreaOwnShops.length > 1 && (
                    <div>
                      <div className="text-[11px] font-bold text-slate-400 mb-1">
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
                                ? 'bg-emerald-500 text-white border-emerald-300'
                                : 'bg-slate-800 border-slate-700 text-slate-300'
                            }`}
                          >
                            {s.name} ({s.shopValue}G)
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="p-3 rounded-xl bg-slate-900 border border-emerald-400/60 text-xs space-y-2">
                    <div className="font-dq font-black text-emerald-300">
                      📊 増資予測（+{clampedInv}G / 支払 {investPreview.actualCost}G / +25EXP）
                    </div>
                    {/* お店建物グレード進化プレビュー */}
                    <div className="flex items-center justify-center gap-3 bg-slate-950 rounded-lg p-2 border border-white/25">
                      <div className="flex flex-col items-center">
                        <ShopBuildingSprite tier={oldBuildingTier} roofColor={current.color} size={34} />
                        <span className="font-dq text-[10px] text-slate-300 mt-0.5">
                          {getShopBuildingTierLabel(oldBuildingTier)}
                        </span>
                      </div>
                      <span className="font-dq text-amber-300 font-black">➡</span>
                      <div className="flex flex-col items-center">
                        <ShopBuildingSprite tier={newBuildingTier} roofColor={current.color} size={38} />
                        <span
                          className={`font-dq text-[10px] mt-0.5 font-black ${
                            newBuildingTier > oldBuildingTier ? 'text-amber-300 animate-pulse' : 'text-emerald-200'
                          }`}
                        >
                          {getShopBuildingTierLabel(newBuildingTier)}
                          {newBuildingTier > oldBuildingTier ? ' へ進化！' : ''}
                        </span>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div className="bg-slate-950/70 p-2 rounded-xl border border-slate-700">
                        <div className="text-slate-400">買い物料</div>
                        <div className="font-black text-white">
                          {investPreview.oldFee}G →{' '}
                          <span className="text-emerald-300">{investPreview.newFee}G</span>
                        </div>
                      </div>
                      <div className="bg-slate-950/70 p-2 rounded-xl border border-slate-700">
                        <div className="text-slate-400">エリア株価</div>
                        <div className="font-black text-white">
                          {investPreview.oldStockPrice}G →{' '}
                          <span className="text-amber-300">{investPreview.newStockPrice}G</span>
                        </div>
                      </div>
                    </div>
                    {investPreview.stockGainForPlayer > 0 && (
                      <div className="font-black text-amber-200 bg-amber-500/20 px-2 py-1 rounded-lg">
                        💰 保有株の評価益 +{investPreview.stockGainForPlayer.toLocaleString()}G！
                      </div>
                    )}
                    {current.halfPriceInvestReady && (
                      <div className="font-black text-amber-300">✨ 半額増資チケット適用中！</div>
                    )}
                  </div>

                  {/* ワンタップ即増資ボタン */}
                  <div>
                    <div className="text-[11px] font-bold text-slate-400 mb-1">
                      ⚡ ワンタップで即増資：
                    </div>
                    <div className="grid grid-cols-3 gap-1.5">
                      {[100, 200, maxInvForTarget]
                        .filter((v, idx, arr) => v > 0 && v <= maxInvForTarget && arr.indexOf(v) === idx)
                        .map((v) => (
                          <button
                            key={`qinv_${v}`}
                            type="button"
                            disabled={current.cash < previewInvestImpact(state, targetTile.id, v, current.id).actualCost}
                            onClick={() =>
                              onDispatch({
                                type: 'INVEST_SHOP',
                                playerId: current.id,
                                tileId: targetTile.id,
                                amount: v,
                              })
                            }
                            className="py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-35 text-white font-black text-xs"
                          >
                            {v === maxInvForTarget ? `最大 +${v}G` : `+${v}G 即増資`}
                          </button>
                        ))}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <input
                      type="range"
                      min={10}
                      max={Math.max(10, maxInvForTarget)}
                      step={10}
                      value={clampedInv}
                      onChange={(e) => setInvestAmount(Number(e.target.value))}
                      className="flex-1 accent-emerald-400"
                    />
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
                      className="py-3 rounded-2xl bg-gradient-to-r from-amber-400 to-yellow-500 hover:brightness-110 disabled:opacity-40 text-slate-950 font-black text-sm"
                    >
                      +{clampedInv}G 増資する
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onDispatch({ type: 'SKIP_SHOP_ACTION', playerId: current.id })
                      }
                      className="py-3 rounded-2xl bg-slate-700 hover:bg-slate-600 text-white font-black text-sm"
                    >
                      しない
                    </button>
                  </div>
                </div>
              )}

              {ctx.mode === 'PAID_FEE_BUYOUT_OPTION' && (
                <div className="space-y-3">
                  <div className="p-3 rounded-2xl bg-amber-950/40 border border-amber-400/50 text-xs text-slate-200">
                    買い物料 <span className="font-black text-rose-300">{ctx.feePaid}G</span> を支払いました！
                    <div className="font-black text-base text-amber-300 mt-1">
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
                      className="py-3 rounded-2xl bg-gradient-to-r from-amber-400 to-yellow-500 hover:brightness-110 disabled:opacity-40 text-slate-950 font-black text-sm"
                    >
                      5倍買いする！
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onDispatch({ type: 'SKIP_SHOP_ACTION', playerId: current.id })
                      }
                      className="py-3 rounded-2xl bg-slate-700 hover:bg-slate-600 text-white font-black text-sm"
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

  // 7. 空き地改築モーダル（CPU単体行動時は非表示）
  if (state.phase === 'VACANT_BUILD' && state.pendingVacantTileId) {
    if (!isMyTurn && current?.isCpu) return null;
    const tid = state.pendingVacantTileId;
    const facilities: VacantFacilityType[] = [
      'CHECKPOINT',
      'TAX_OFFICE',
      'ARCANE_TOWER',
      'GUILD_BRANCH',
    ];
    return (
      <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-3">
        <div className="dq-window rounded-2xl border-emerald-400 max-w-md w-full p-5 space-y-3">
          <h2 className="font-dq font-black text-lg text-emerald-300 border-b border-white/25 pb-2">
            🏗 {state.tiles[tid]?.name} に しせつを けんせつ（+20EXP）
          </h2>
          {!isMyTurn ? (
            <div className="font-dq py-6 text-center text-sm font-bold text-slate-300">
              {current.name} が しせつを えらんでいます…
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
                    className="dq-cmd font-dq w-full p-3 rounded-xl border-2 border-emerald-400/60 bg-slate-900 hover:bg-emerald-950/60 disabled:opacity-40 text-left flex justify-between items-center"
                  >
                    <span className="font-black text-xs text-white flex items-center gap-1">
                      <span className="dq-cursor">▶</span>
                      <span>{getVacantFacilityName(f)}</span>
                    </span>
                    <span className="font-black text-sm text-amber-300">{cost}G</span>
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() =>
                  onDispatch({ type: 'SKIP_VACANT_BUILD', playerId: current.id })
                }
                className="dq-cmd font-dq w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-white/40 text-white font-bold text-xs"
              >
                ▶ けんせつしない
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  // 8. 町の武器・防具屋 / 魔法と道具のお店（CPU単体行動時は非表示）
  if (state.phase === 'EQUIPMENT_SHOP' && state.pendingEquipShopType) {
    if (!isMyTurn && current?.isCpu) return null;
    const isArmory = state.pendingEquipShopType === 'ARMORY';
    const curPower = calculateCombatPower(current);
    const curWeapon = current.weaponId ? ITEM_BY_ID[current.weaponId]?.name : 'なし';
    const curArmor = current.armorId ? ITEM_BY_ID[current.armorId]?.name : 'なし';
    const curAtkSp = current.attackSpellId ? ITEM_BY_ID[current.attackSpellId]?.name : '魔力弾(標準)';
    const curDefSp = current.defenseSpellId ? ITEM_BY_ID[current.defenseSpellId]?.name : '基本障壁(標準)';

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
      <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-3">
        <div className="dq-window rounded-2xl max-w-3xl w-full p-5 space-y-3 max-h-[88vh] flex flex-col">
          <div className="flex items-center justify-between border-b border-white/25 pb-2.5">
            <div>
              <h2 className="font-dq font-black text-lg text-amber-300">
                {isArmory ? '🗡 町の武器・防具屋' : '📖 魔法と道具のお店'}
              </h2>
              <div className="text-xs text-slate-300 font-bold">
                所持金: <span className="font-dq text-amber-300 font-black">{current.cash.toLocaleString()}G</span>
                <span className="ml-2 text-emerald-300">（※旧装備は50%で自動下取り・差額で購入OK）</span>
              </div>
            </div>
            {isMyTurn && (
              <button
                type="button"
                onClick={() =>
                  onDispatch({ type: 'CLOSE_EQUIPMENT_SHOP', playerId: current.id })
                }
                className="dq-cmd font-dq px-4 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-white/60 text-white font-black text-xs"
              >
                ▶ みせを でる
              </button>
            )}
          </div>

          <div className="font-dq text-[11px] bg-amber-950/45 border border-amber-400/50 rounded-xl px-3 py-1.5 text-amber-200">
            ✨ 伝説の激レア武具・呪文（SR特別品 / SSR / UR）は非売品です！ 宝箱・モンスター討伐・チャンス・カジノで手に入れよう！
          </div>

          {/* 現在の装備サマリー固定バー */}
          <div className="bg-slate-900 border border-white/30 rounded-xl px-3 py-2 text-[11px] flex flex-wrap items-center justify-between gap-2">
            <div className="font-dq font-black text-amber-300">
              げんざいの戦闘力: ⚔{curPower}
            </div>
            <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-slate-300">
              {isArmory ? (
                <>
                  <span>🗡 武器: <strong className="text-white">{curWeapon}</strong></span>
                  <span>🛡 防具: <strong className="text-white">{curArmor}</strong></span>
                </>
              ) : (
                <>
                  <span>🔥 攻魔: <strong className="text-white">{curAtkSp}</strong></span>
                  <span>🔮 防魔: <strong className="text-white">{curDefSp}</strong></span>
                </>
              )}
            </div>
          </div>

          {!isMyTurn ? (
            <div className="font-dq py-8 text-center text-sm font-bold text-slate-300">
              {current.name} が しなさだめを しています…
            </div>
          ) : (
            <>
              {actionHint && (
                <div className="shrink-0 text-[11px] font-bold bg-indigo-950/70 border border-sky-400/50 text-sky-200 px-3 py-1.5 rounded-xl">
                  {actionHint}
                </div>
              )}
              <div className="flex gap-1.5 overflow-x-auto pb-0.5">
                {isArmory
                  ? (
                      [
                        ['WEAPON', `🗡 武器 (${SHOP_WEAPONS.length})`],
                        ['ARMOR', `🛡 防具 (${SHOP_ARMORS.length})`],
                      ] as const
                    ).map(([id, label]) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setArmoryTab(id)}
                        className={`font-dq px-3.5 py-1.5 rounded-lg text-xs font-black border transition ${
                          armoryTab === id
                            ? 'bg-amber-400 text-slate-950 border-white shadow'
                            : 'bg-slate-900 text-slate-300 border-white/30 hover:bg-slate-800'
                        }`}
                      >
                        {label}
                      </button>
                    ))
                  : (
                      [
                        ['ATTACK_SPELL', `🔥 攻撃魔法 (${SHOP_ATTACK_SPELLS.length})`],
                        ['DEFENSE_SPELL', `🔮 防御魔法 (${SHOP_DEFENSE_SPELLS.length})`],
                        ['FIELD_SPELL', `✨ フィールド魔法 (${FIELD_SPELLS.length})`],
                        ['FIELD_ITEM', `🎒 道具 (${FIELD_ITEMS.length})`],
                      ] as const
                    ).map(([id, label]) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setArcaneTab(id)}
                        className={`font-dq shrink-0 px-3 py-1.5 rounded-lg text-xs font-black border transition ${
                          arcaneTab === id
                            ? 'bg-amber-400 text-slate-950 border-white shadow'
                            : 'bg-slate-900 text-slate-300 border-white/30 hover:bg-slate-800'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
              </div>

              <div className="overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-2.5 pr-1">
                {catalog.map((item) =>
                  renderEquipCompareCard(item, current, () =>
                    onDispatch({
                      type: 'BUY_EQUIPMENT',
                      playerId: current.id,
                      itemId: item.id,
                    }),
                  ),
                )}
              </div>
            </>
          )}
        </div>
      </div>
    );
  }

  return null;
};
