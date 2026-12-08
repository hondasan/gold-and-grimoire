import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Coins,
  Gem,
  Gift,
  ShieldCheck,
  SkipForward,
  Skull,
  Sparkles,
  Swords,
} from 'lucide-react';
import { soundEngine } from '../../audio/soundEngine';
import {
  getEquipmentSpecialBadge,
  getItemRarity,
  ITEM_BY_ID,
} from '../../data/items';
import { JOBS } from '../../data/jobs';
import { previewEquipmentPurchase } from '../../engine/rpg';
import {
  GameAction,
  PlayerState,
  TreasureRewardState,
  TreasureRouletteSlot,
} from '../../types/game';
import { CharacterPixelSprite } from '../PixelSprites';

interface TreasureRouletteModalProps {
  treasure: TreasureRewardState;
  opener: PlayerState;
  canAct: boolean;
  onDispatch: (action: GameAction) => void;
}

const GRID_POSITIONS: readonly { col: number; row: number }[] = [
  { col: 1, row: 1 }, // 0
  { col: 2, row: 1 }, // 1
  { col: 3, row: 1 }, // 2
  { col: 3, row: 2 }, // 3
  { col: 3, row: 3 }, // 4
  { col: 3, row: 4 }, // 5
  { col: 3, row: 5 }, // 6
  { col: 3, row: 6 }, // 7
  { col: 2, row: 6 }, // 8
  { col: 1, row: 6 }, // 9
  { col: 1, row: 5 }, // 10
  { col: 1, row: 4 }, // 11
  { col: 1, row: 3 }, // 12
  { col: 1, row: 2 }, // 13
  { col: 2, row: 2 }, // 14
  { col: 2, row: 5 }, // 15
];

function getChestTheme(tier: TreasureRewardState['chestTier']) {
  if (tier === 'CURSED_GOLD') {
    return {
      badge: 'ハイリスク・ハイリターン',
      border: 'border-amber-400',
      centerBg: 'from-amber-900/90 via-rose-950/90 to-[#0b1120] border-amber-300',
      iconColor: 'text-amber-300',
      subText: 'UR武具・複数さとり・大ワナ混在',
    };
  }
  if (tier === 'SILVER') {
    return {
      badge: 'ミドルリスク・レア狙い',
      border: 'border-sky-400',
      centerBg: 'from-sky-900/80 via-slate-900 to-[#0b1120] border-sky-300',
      iconColor: 'text-sky-300',
      subText: '非売品レア＆さとり入り・中ワナあり',
    };
  }
  return {
    badge: '安全・安定',
    border: 'border-emerald-400',
    centerBg: 'from-emerald-950/90 via-slate-900 to-[#0b1120] border-emerald-400',
    iconColor: 'text-emerald-300',
    subText: '軽微なワナ中心・無難なお宝構成',
  };
}

function getSlotVisual(slot: TreasureRouletteSlot, isHighlighted: boolean) {
  if (isHighlighted) {
    return 'bg-amber-400 text-slate-950 border-white ring-2 ring-amber-200 font-black shadow-lg';
  }
  if (slot.kind === 'TRAP') {
    return 'bg-rose-950/65 text-rose-200 border-rose-500/50';
  }
  if (slot.kind === 'SECRET_JOB') {
    return 'bg-fuchsia-950/75 text-fuchsia-200 border-fuchsia-400/70';
  }
  if (slot.kind === 'RARE_ITEM') {
    return 'bg-amber-950/65 text-amber-200 border-amber-400/60';
  }
  if (slot.kind === 'GOLD') {
    return 'bg-emerald-950/60 text-emerald-200 border-emerald-500/50';
  }
  return 'bg-[var(--bg-elevated)] text-slate-100 border-slate-600/80';
}

export const TreasureRouletteModal: React.FC<TreasureRouletteModalProps> = ({
  treasure,
  opener,
  canAct,
  onDispatch,
}) => {
  const slots = treasure.rouletteSlots ?? [];
  const hasRoulette = slots.length === 16 && typeof treasure.winningIndex === 'number';
  const targetIdx = treasure.winningIndex ?? 0;

  const [spinState, setSpinState] = useState<'READY' | 'SPINNING' | 'REVEALED'>(() =>
    !hasRoulette ? 'REVEALED' : !canAct ? 'SPINNING' : 'READY',
  );
  const [cursorIdx, setCursorIdx] = useState<number>(0);

  // CPU操作時は即自動スピン開始
  useEffect(() => {
    if (!hasRoulette || canAct || spinState !== 'READY') return;
    setSpinState('SPINNING');
  }, [hasRoulette, canAct, spinState]);

  useEffect(() => {
    if (spinState !== 'SPINNING' || !hasRoulette) return;
    const totalTicks = 32 + targetIdx; // 必ず2周＋targetIdxで停止
    let tick = 0;
    let timerId = 0;
    let cancelled = false;

    const runStep = () => {
      if (cancelled) return;
      tick += 1;
      setCursorIdx(tick % 16);
      soundEngine.playCursor();
      if (tick >= totalTicks) {
        setSpinState('REVEALED');
        return;
      }
      const progress = tick / totalTicks;
      const delay = progress < 0.65 ? 45 : progress < 0.85 ? 85 : 145;
      timerId = window.setTimeout(runStep, delay);
    };

    timerId = window.setTimeout(runStep, 50);
    return () => {
      cancelled = true;
      window.clearTimeout(timerId);
    };
  }, [spinState, hasRoulette, targetIdx]);

  const theme = getChestTheme(treasure.chestTier);
  const item = treasure.itemId ? ITEM_BY_ID[treasure.itemId] : null;
  const rarity = item ? getItemRarity(item) : null;
  const spBadge = item ? getEquipmentSpecialBadge(item) : null;
  const equipCompare =
    item &&
    (item.kind === 'WEAPON' ||
      item.kind === 'ARMOR' ||
      item.kind === 'ATTACK_SPELL' ||
      item.kind === 'DEFENSE_SPELL')
      ? previewEquipmentPurchase(opener, item.id)
      : null;

  const secretNeedsLv5 = Boolean(treasure.secretJobId && opener.level < 5);

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/85 flex items-center justify-center p-2.5 sm:p-4">
      <div className="dq-window-gold rounded-2xl max-w-lg w-full p-4 sm:p-5 space-y-3 bg-[var(--bg-surface)] max-h-[94vh] overflow-y-auto">
        {/* ヘッダー看板 */}
        <div className="flex items-center justify-between gap-2 border-b border-white/20 pb-2">
          <div className="flex items-center gap-2 min-w-0">
            <Gift className={`w-5 h-5 shrink-0 ${theme.iconColor}`} />
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-dq font-black text-base text-[var(--text-gold)]">
                  {treasure.chestName ?? '宝箱発見'}
                </span>
                <span className="text-xs font-bold px-2 py-0.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-gold)]/50 text-amber-200">
                  {theme.badge}
                </span>
              </div>
              <div className="text-xs text-slate-300 truncate">{theme.subText}</div>
            </div>
          </div>

          {spinState === 'SPINNING' && (
            <button
              type="button"
              onClick={() => {
                setCursorIdx(targetIdx);
                setSpinState('REVEALED');
              }}
              className="shrink-0 px-2.5 py-1 rounded-lg bg-[var(--bg-elevated)] hover:bg-slate-800 border border-[var(--border-gold)]/60 text-xs font-bold text-amber-200 inline-flex items-center gap-1"
            >
              <SkipForward className="w-3.5 h-3.5" />
              スキップ
            </button>
          )}
        </div>

        {/* ドカポン風 3列×6行（16枠＋中央宝箱）ルーレット盤面 */}
        {hasRoulette && (
          <div className="p-2 rounded-xl border-2 border-[var(--border-gold)]/70 bg-[#070b14]">
            <div className="grid grid-cols-3 grid-rows-6 gap-1.5">
              {slots.map((slot, idx) => {
                const pos = GRID_POSITIONS[idx];
                const isActive =
                  (spinState === 'SPINNING' && cursorIdx === idx) ||
                  (spinState === 'REVEALED' && idx === targetIdx);
                return (
                  <div
                    key={idx}
                    style={{ gridColumnStart: pos.col, gridRowStart: pos.row }}
                    className={`rounded-lg border px-1.5 py-1.5 text-center text-xs font-bold leading-tight flex items-center justify-center min-h-[34px] transition-colors duration-100 tabular-nums ${getSlotVisual(
                      slot,
                      isActive,
                    )}`}
                  >
                    <span className="truncate w-full">{slot.label}</span>
                  </div>
                );
              })}

              {/* 中央2行×1列：宝箱ビジュアル */}
              <div
                style={{ gridColumnStart: 2, gridRowStart: 3, gridRowEnd: 5 }}
                className={`rounded-xl border-2 bg-gradient-to-b ${theme.centerBg} flex flex-col items-center justify-center p-1.5 gap-1`}
              >
                {treasure.chestTier === 'CURSED_GOLD' ? (
                  <Skull className="w-8 h-8 text-amber-300" />
                ) : treasure.chestTier === 'SILVER' ? (
                  <Gem className="w-8 h-8 text-sky-300" />
                ) : (
                  <Gift className="w-8 h-8 text-emerald-300" />
                )}
                <span className="font-dq text-xs font-black text-white">
                  {spinState === 'READY'
                    ? '待機中'
                    : spinState === 'SPINNING'
                      ? '抽選中…'
                      : treasure.trapType
                        ? treasure.trapDodged
                          ? '回避！'
                          : 'ワナ！'
                        : '的中！'}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* 下部メッセージ＆アクションボックス */}
        {spinState === 'READY' && (
          <div className="space-y-2.5">
            <div className="p-3 rounded-xl bg-[var(--bg-elevated)] border border-slate-700 text-xs text-slate-200 text-center">
              {canAct
                ? `${opener.name} の目の前に ${treasure.chestName ?? '宝箱'} が現れた！中身を狙って気合いを入れて開けよう！（完全ランダム抽選）`
                : `${opener.name} が宝箱を開けようとしています…`}
            </div>
            {canAct && (
              <button
                type="button"
                onClick={() => setSpinState('SPINNING')}
                className="dq-cmd w-full py-3 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-400 hover:brightness-110 text-slate-950 font-black text-sm shadow-lg border-2 border-white min-h-[48px]"
              >
                宝箱を開ける！（抽選スタート）
              </button>
            )}
          </div>
        )}

        {spinState === 'SPINNING' && (
          <div className="p-3 rounded-xl bg-[var(--bg-elevated)] border border-slate-700 text-xs font-bold text-amber-200 text-center">
            運命のルーレット回転中…！
          </div>
        )}

        {spinState === 'REVEALED' && (
          <div className="space-y-3">
            {treasure.trapType ? (
              <div
                className={`p-3.5 rounded-xl border text-center space-y-2 ${
                  treasure.trapDodged
                    ? 'bg-emerald-950/50 border-emerald-400/70'
                    : 'bg-rose-950/60 border-rose-400/70'
                }`}
              >
                <div className="inline-flex items-center gap-1.5 text-sm font-black">
                  {treasure.trapDodged ? (
                    <>
                      <ShieldCheck className="w-5 h-5 text-emerald-300" />
                      <span className="text-emerald-200">
                        ワナだ！！ {opener.name} は ワナを見切った！
                      </span>
                    </>
                  ) : (
                    <>
                      <AlertTriangle className="w-5 h-5 text-rose-300" />
                      <span className="text-rose-200">ワナだ！！</span>
                    </>
                  )}
                </div>
                <p className="text-xs text-slate-100">{treasure.description}</p>
              </div>
            ) : (
              <div className="p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-gold)]/50 space-y-2 text-center">
                {treasure.secretJobId && (
                  <div className="flex flex-col items-center gap-1">
                    <CharacterPixelSprite
                      characterId={opener.characterId}
                      jobId={treasure.secretJobId}
                      playerColor={opener.color}
                      animated
                      size={52}
                    />
                    <span className="text-xs font-bold text-[var(--text-gold)]">
                      {secretNeedsLv5
                        ? `隠し職業「${JOBS[treasure.secretJobId].name}」を解放（Lv5以上で転職可）`
                        : `隠し職業「${JOBS[treasure.secretJobId].name}」へ覚醒転職`}
                    </span>
                  </div>
                )}

                <div className="flex items-center justify-center gap-1.5 flex-wrap text-xs">
                  {rarity && (
                    <span
                      className={`px-1.5 py-0.5 rounded text-xs font-bold ${rarity.badgeClass}`}
                    >
                      {rarity.label}
                    </span>
                  )}
                  <span className="font-bold text-base text-[var(--text-gold)]">
                    {treasure.headline}
                  </span>
                  {spBadge && (
                    <span className="px-1.5 py-0.5 rounded bg-amber-400/20 border border-amber-400/50 text-amber-200 text-xs font-bold inline-flex items-center gap-0.5">
                      <Sparkles className="w-3 h-3" />
                      {spBadge}
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-200">{treasure.description}</p>

                {equipCompare && (
                  <div className="p-2.5 rounded-lg bg-[var(--bg-surface)] border border-slate-700 text-left text-xs space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-slate-400">
                        現在:{' '}
                        <strong className="text-white">
                          {equipCompare.currentEquippedName ?? 'なし'}
                        </strong>
                      </span>
                      {equipCompare.isAlreadyEquipped ? (
                        <span className="px-2 py-0.5 rounded-full bg-sky-500/20 text-sky-200 font-bold text-xs">
                          同一装備中
                        </span>
                      ) : (
                        <span
                          className={`px-2 py-0.5 rounded-full font-bold text-xs tabular-nums inline-flex items-center gap-1 ${
                            equipCompare.powerDelta > 0
                              ? 'bg-emerald-500/20 text-emerald-300'
                              : equipCompare.powerDelta < 0
                                ? 'bg-rose-500/20 text-rose-300'
                                : 'bg-slate-700 text-slate-200'
                          }`}
                        >
                          <Swords className="w-3 h-3" />
                          {equipCompare.spellDeltaText
                            ? equipCompare.spellDeltaText
                            : `戦闘力 ${equipCompare.powerDelta >= 0 ? `+${equipCompare.powerDelta}` : equipCompare.powerDelta}`}
                        </span>
                      )}
                    </div>
                    {equipCompare.tradeInRefund > 0 && !equipCompare.isAlreadyEquipped && (
                      <div className="text-xs text-emerald-300 font-bold tabular-nums">
                        装備すると今の装備が +{equipCompare.tradeInRefund.toLocaleString()}G で下取りされます
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {!canAct ? (
              <div className="text-xs font-bold text-slate-300 text-center">
                {opener.name} が結果を確認しています…
              </div>
            ) : treasure.trapType || (!item && !treasure.secretJobId) ? (
              <button
                type="button"
                onClick={() =>
                  onDispatch({
                    type: 'RESOLVE_TREASURE',
                    playerId: opener.id,
                    mode: 'EQUIP_OR_KEEP',
                  })
                }
                className="dq-cmd w-full py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-sm shadow-lg tabular-nums min-h-[48px] inline-flex items-center justify-center gap-1.5"
              >
                {treasure.trapType ? (
                  <span>次へ進む</span>
                ) : (
                  <>
                    <Coins className="w-4 h-4" />
                    <span>受け取る（+{treasure.goldAmount.toLocaleString()}G）</span>
                  </>
                )}
              </button>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() =>
                    onDispatch({
                      type: 'RESOLVE_TREASURE',
                      playerId: opener.id,
                      mode: 'EQUIP_OR_KEEP',
                    })
                  }
                  className="py-3 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:brightness-110 text-white font-black text-xs shadow-lg min-h-[48px]"
                >
                  {treasure.secretJobId
                    ? secretNeedsLv5
                      ? 'さとりを受け取り解放'
                      : 'さとりを使って転職'
                    : equipCompare
                      ? equipCompare.tradeInRefund > 0
                        ? `装備 (下取+${equipCompare.tradeInRefund.toLocaleString()}G)`
                        : '装備する'
                      : '手に入れる'}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onDispatch({
                      type: 'RESOLVE_TREASURE',
                      playerId: opener.id,
                      mode: 'SELL',
                    })
                  }
                  className="py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs shadow-lg tabular-nums min-h-[48px]"
                >
                  売却して換金 (+{treasure.sellValue.toLocaleString()}G)
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
