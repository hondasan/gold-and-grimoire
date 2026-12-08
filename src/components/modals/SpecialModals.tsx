import React, { useState } from 'react';
import {
  Coins,
  Crown,
  Flame,
  Gavel,
  Gift,
  Handshake,
  Skull,
  Sparkles,
  Trophy,
  Zap,
} from 'lucide-react';
import { getEquipmentSpecialBadge, getItemRarity, ITEM_BY_ID } from '../../data/items';
import { JOBS } from '../../data/jobs';
import { calculatePlayerAssetBreakdown } from '../../engine/economy';
import { previewEquipmentPurchase } from '../../engine/rpg';
import { GameAction, GameState, NegotiationOffer } from '../../types/game';
import { CharPortrait } from '../CharPortrait';
import { CharacterPixelSprite } from '../PixelSprites';
import { ResultStatsView } from '../ResultStatsView';
import { CasinoModal } from './CasinoModal';

interface SpecialModalsProps {
  state: GameState;
  controlledPlayerIds: string[];
  roomMode: 'LOCAL' | 'HOST' | 'CLIENT';
  roomId?: string | null;
  showNegotiationBuilder: boolean;
  onCloseNegotiationBuilder: () => void;
  onDispatch: (action: GameAction) => void;
  onRematch?: () => void;
  onReturnToRoomLobby?: () => void;
  onReturnToLobby: () => void;
}

export const SpecialModals: React.FC<SpecialModalsProps> = ({
  state,
  controlledPlayerIds,
  roomMode,
  roomId,
  showNegotiationBuilder,
  onCloseNegotiationBuilder,
  onDispatch,
  onRematch,
  onReturnToRoomLobby,
  onReturnToLobby,
}) => {
  const current = state.players[state.currentPlayerIndex];
  const isMyTurn = controlledPlayerIds.includes(current?.id);
  const [resultTab, setResultTab] = useState<'RANKING' | 'STATS'>('RANKING');

  const [targetId, setTargetId] = useState<string>(
    state.players.find((p) => p.id !== current?.id && !p.isEliminated)?.id ?? 'p2',
  );
  const [offerCash, setOfferCash] = useState(0);
  const [requestCash, setRequestCash] = useState(0);
  const [offerTiles, setOfferTiles] = useState<string[]>([]);
  const [requestTiles, setRequestTiles] = useState<string[]>([]);
  const [liqStockQtys, setLiqStockQtys] = useState<Record<string, number>>({});

  // 1. 交渉作成モーダル（PRE_ROLL時）
  if (showNegotiationBuilder && isMyTurn && state.phase === 'PRE_ROLL') {
    const rivals = state.players.filter((p) => p.id !== current.id && !p.isEliminated);
    const targetPlayer = rivals.find((r) => r.id === targetId) ?? rivals[0];
    const myShops = state.tileOrder.filter((id) => state.tiles[id].ownerId === current.id);
    const theirShops = targetPlayer
      ? state.tileOrder.filter((id) => state.tiles[id].ownerId === targetPlayer.id)
      : [];

    const toggleId = (list: string[], setter: (v: string[]) => void, id: string) => {
      setter(list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
    };

    const submitOffer = () => {
      if (!targetPlayer) return;
      const offer: NegotiationOffer = {
        fromPlayerId: current.id,
        toPlayerId: targetPlayer.id,
        offerCash,
        offerTileIds: offerTiles,
        offerItemIds: [],
        requestCash,
        requestTileIds: requestTiles,
        requestItemIds: [],
      };
      onDispatch({ type: 'PROPOSE_NEGOTIATION', playerId: current.id, offer });
      onCloseNegotiationBuilder();
    };

    return (
      <div className="fixed inset-0 z-50 bg-slate-950/80 flex items-center justify-center p-3">
        <div className="dq-window-gold rounded-2xl max-w-xl w-full p-5 space-y-3 max-h-[88vh] overflow-y-auto bg-[var(--bg-surface)]">
          <div className="flex items-center justify-between border-b border-slate-800 pb-2">
            <h2 className="font-black text-lg text-amber-300 flex items-center gap-1.5">
              <Handshake className="w-5 h-5 text-sky-400" />
              プレイヤー間トレード交渉
            </h2>
            <button
              type="button"
              onClick={onCloseNegotiationBuilder}
              className="px-3 py-1 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-xs font-bold"
            >
              閉じる
            </button>
          </div>

          <div className="flex gap-1.5">
            {rivals.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => {
                  setTargetId(r.id);
                  setRequestTiles([]);
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold border ${
                  targetPlayer?.id === r.id
                    ? 'bg-amber-400 text-slate-950 border-amber-300'
                    : 'bg-slate-800 border-slate-700 text-slate-300'
                }`}
              >
                {r.name}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="p-3 rounded-2xl bg-slate-800/80 border border-sky-400/40 space-y-2">
              <div className="font-black text-sky-300">あなたが渡すもの</div>
              <label className="block">
                <span className="text-slate-300">現金 (最大 {current.cash}G)</span>
                <input
                  type="number"
                  min={0}
                  max={current.cash}
                  step={50}
                  value={offerCash}
                  onChange={(e) => setOfferCash(Math.max(0, Math.min(current.cash, Number(e.target.value))))}
                  className="mt-1 w-full rounded-lg border border-slate-600 px-2 py-1 font-bold bg-slate-950 text-white"
                />
              </label>
              <div className="space-y-1 max-h-32 overflow-y-auto">
                {myShops.map((tid) => (
                  <label key={tid} className="flex items-center gap-1.5 cursor-pointer text-slate-200">
                    <input
                      type="checkbox"
                      checked={offerTiles.includes(tid)}
                      onChange={() => toggleId(offerTiles, setOfferTiles, tid)}
                    />
                    <span>
                      {state.tiles[tid].name} ({state.tiles[tid].shopValue}G)
                    </span>
                  </label>
                ))}
              </div>
            </div>

            <div className="p-3 rounded-2xl bg-slate-800/80 border border-amber-400/40 space-y-2">
              <div className="font-black text-amber-300">相手にもらうもの</div>
              <label className="block">
                <span className="text-slate-300">現金 (最大 {targetPlayer?.cash ?? 0}G)</span>
                <input
                  type="number"
                  min={0}
                  max={targetPlayer?.cash ?? 0}
                  step={50}
                  value={requestCash}
                  onChange={(e) =>
                    setRequestCash(
                      Math.max(0, Math.min(targetPlayer?.cash ?? 0, Number(e.target.value))),
                    )
                  }
                  className="mt-1 w-full rounded-lg border border-slate-600 px-2 py-1 font-bold bg-slate-950 text-white"
                />
              </label>
              <div className="space-y-1 max-h-32 overflow-y-auto">
                {theirShops.map((tid) => (
                  <label key={tid} className="flex items-center gap-1.5 cursor-pointer text-slate-200">
                    <input
                      type="checkbox"
                      checked={requestTiles.includes(tid)}
                      onChange={() => toggleId(requestTiles, setRequestTiles, tid)}
                    />
                    <span>
                      {state.tiles[tid].name} ({state.tiles[tid].shopValue}G)
                    </span>
                  </label>
                ))}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={submitOffer}
            className="w-full py-3 rounded-2xl bg-gradient-to-r from-amber-400 to-yellow-500 hover:brightness-110 text-slate-950 font-black text-sm shadow"
          >
            この条件で交渉を提案する！
          </button>
        </div>
      </div>
    );
  }

  // 2. 交渉受信モーダル（CPU同士なら非表示）
  if (state.phase === 'NEGOTIATION' && state.negotiation) {
    const off = state.negotiation;
    const fromP = state.players.find((p) => p.id === off.fromPlayerId)!;
    const toP = state.players.find((p) => p.id === off.toPlayerId)!;
    const canRespond = controlledPlayerIds.includes(toP.id);
    if (!canRespond && fromP.isCpu && toP.isCpu) return null;

    return (
      <div className="fixed inset-0 z-50 bg-slate-950/80 flex items-center justify-center p-3">
        <div className="dq-window-gold rounded-2xl max-w-md w-full p-5 space-y-4 bg-[var(--bg-surface)]">
          <h2 className="font-dq font-black text-lg text-center text-[var(--text-gold)] inline-flex items-center justify-center gap-2 w-full">
            <Handshake className="w-5 h-5 text-sky-400" />
            <span>{fromP.name} から {toP.name} への交渉</span>
          </h2>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="p-3 rounded-xl bg-emerald-950/50 border border-emerald-400/50">
              <div className="font-black text-emerald-300">もらえるもの</div>
              <div>現金: {off.offerCash}G</div>
              {off.offerTileIds.map((id) => (
                <div key={id}>店: {state.tiles[id]?.name}</div>
              ))}
            </div>
            <div className="p-3 rounded-xl bg-rose-950/50 border border-rose-400/50">
              <div className="font-black text-rose-300">渡すもの</div>
              <div>現金: {off.requestCash}G</div>
              {off.requestTileIds.map((id) => (
                <div key={id}>店: {state.tiles[id]?.name}</div>
              ))}
            </div>
          </div>
          {!canRespond ? (
            <div className="text-center text-sm font-bold text-slate-300">
              {toP.name} の返答を待っています…
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() =>
                  onDispatch({ type: 'RESPOND_NEGOTIATION', playerId: toP.id, accept: true })
                }
                className="py-3 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-sm"
              >
                承諾する
              </button>
              <button
                type="button"
                onClick={() =>
                  onDispatch({ type: 'RESPOND_NEGOTIATION', playerId: toP.id, accept: false })
                }
                className="py-3 rounded-2xl bg-slate-700 hover:bg-slate-600 text-white font-black text-sm"
              >
                断る
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  // 3. 最下位「漆黒の契約」モーダル（CPU単体行動時は非表示）
  if (state.phase === 'DARK_LORD_OFFER' && state.darkLordOfferPlayerId) {
    const target = state.players.find((p) => p.id === state.darkLordOfferPlayerId)!;
    const canAct = controlledPlayerIds.includes(target.id);
    if (!canAct && target.isCpu) return null;
    const tribute = Math.max(0, Math.floor(target.cash * 0.3));
    return (
      <div className="fixed inset-0 z-50 bg-slate-950/85 flex items-center justify-center p-3">
        <div className="dq-window-gold rounded-2xl max-w-lg w-full p-6 border-purple-400 space-y-4 bg-[var(--bg-surface)]">
          <div className="text-center space-y-1">
            <Flame className="w-10 h-10 text-purple-400 mx-auto" />
            <h2 className="font-dq font-black text-xl text-[var(--text-gold)]">魔王の契約 — 禁断の逆転取引</h2>
            <p className="text-xs text-purple-100">
              {target.name} の前に悪魔の契約書が現れた（1ゲーム1回限り）
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
            <div className="p-3.5 rounded-xl bg-emerald-950/50 border border-emerald-400/50 space-y-1.5">
              <div className="font-bold text-emerald-300 inline-flex items-center gap-1.5">
                <Zap className="w-4 h-4" />
                得られる力（メリット）
              </div>
              <ul className="space-y-0.5 text-slate-200 list-disc list-inside">
                <li>3ターン以上「魔王」化</li>
                <li>全ステータス <strong className="text-amber-300">1.7倍</strong>・毎ターンHP12%回復</li>
                <li>サイコロ <strong className="text-amber-300">2個</strong> 振り放題</li>
                <li>魔王奥義（<strong>2回限定</strong>）解放（魔物強襲は所有維持・価値-25%・呪い・魔物駐留）</li>
              </ul>
            </div>
            <div className="p-3.5 rounded-xl bg-rose-950/60 border border-rose-400/60 space-y-1.5">
              <div className="font-bold text-rose-300 inline-flex items-center gap-1.5">
                <Skull className="w-4 h-4" />
                悪魔の代償（リスク）
              </div>
              <ul className="space-y-0.5 text-rose-100 list-disc list-inside">
                <li>供物として所持金30% (<strong className="tabular-nums">-{tribute.toLocaleString()}G</strong>) 没収</li>
                <li>期間中 <strong>サラリー＆店収入 0.75倍</strong></li>
                <li>PvP敗北で解除＆懸賞金奪取</li>
                <li>契約解除後に <strong>HP半減＆移動制限</strong></li>
              </ul>
            </div>
          </div>

          {!canAct ? (
            <div className="text-center text-sm font-bold text-purple-200">
              {target.name} が決断しています…
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() =>
                  onDispatch({ type: 'ACCEPT_DARK_LORD', playerId: target.id, accept: true })
                }
                className="py-3 rounded-2xl bg-gradient-to-r from-purple-600 to-rose-600 hover:brightness-110 font-black text-sm shadow-lg"
              >
                代償を払い契約する！
              </button>
              <button
                type="button"
                onClick={() =>
                  onDispatch({ type: 'ACCEPT_DARK_LORD', playerId: target.id, accept: false })
                }
                className="py-3 rounded-2xl bg-slate-700 hover:bg-slate-600 font-bold text-sm"
              >
                リスクを避けて断る
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  // 4-B. ランダム宝箱オープンモーダル（CPU単体行動時は非表示）
  if (state.phase === 'TREASURE_EVENT' && state.treasure) {
    const tr = state.treasure;
    const opener = state.players.find((p) => p.id === tr.playerId)!;
    const canAct = controlledPlayerIds.includes(opener.id);
    if (!canAct && opener.isCpu) return null;
    const item = tr.itemId ? ITEM_BY_ID[tr.itemId] : null;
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

    let statBadge = '財宝';
    if (tr.secretJobId) statBadge = '激レア転職の書（さとり）';
    if (item?.kind === 'WEAPON') statBadge = `武器 / AT+${item.atBonus} MG+${item.mgBonus} SP+${item.spBonus}`;
    if (item?.kind === 'ARMOR') statBadge = `防具 / DF+${item.dfBonus} HP+${item.hpBonus} MG+${item.mgBonus}`;
    if (item?.kind === 'ATTACK_SPELL') statBadge = `攻撃魔法 / 威力${item.power}`;
    if (item?.kind === 'DEFENSE_SPELL') statBadge = `防御魔法 / 軽減${Math.round(item.reductionRatio * 100)}%`;
    if (item?.kind === 'FIELD_SPELL') statBadge = 'フィールド魔法';
    if (item?.kind === 'FIELD_ITEM') statBadge = 'アイテム';

    const secretNeedsLv5 = Boolean(tr.secretJobId && opener.level < 5);

    return (
      <div className="fixed inset-0 z-50 bg-slate-950/80 flex items-center justify-center p-3">
        <div className="dq-window-gold rounded-2xl max-w-md w-full p-6 text-center space-y-4 bg-[var(--bg-surface)]">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-400/20 border border-amber-300 text-amber-300 text-xs font-bold">
            <Gift className="w-4 h-4" /> TREASURE CHEST
          </div>
          {tr.secretJobId ? (
            <div className="flex flex-col items-center gap-1.5">
              <div className="rounded-2xl bg-[var(--bg-elevated)] border-2 border-[var(--border-gold)] p-2 shadow-[0_0_20px_rgba(251,191,36,0.5)]">
                <CharacterPixelSprite
                  characterId={opener.characterId}
                  jobId={tr.secretJobId}
                  playerColor={opener.color}
                  animated
                  size={64}
                />
              </div>
              <span className="font-dq text-xs font-black text-[var(--text-gold)]">
                {secretNeedsLv5
                  ? `隠し職業「${JOBS[tr.secretJobId].name}」を解放（Lv5以上で転職可）`
                  : `隠し職業「${JOBS[tr.secretJobId].name}」へ覚醒転職`}
              </span>
            </div>
          ) : (
            <div className="mx-auto w-14 h-14 rounded-2xl bg-amber-400/15 border border-amber-400/50 flex items-center justify-center">
              <Gift className="w-8 h-8 text-amber-300" />
            </div>
          )}
          <div>
            <div className="text-[11px] font-bold text-sky-300 flex items-center justify-center gap-1.5 flex-wrap">
              {rarity && (
                <span className={`px-1.5 py-0.5 rounded text-[11px] font-bold ${rarity.badgeClass}`}>
                  {rarity.label}
                </span>
              )}
              <span>{statBadge}</span>
              {spBadge && (
                <span className="px-1.5 py-0.5 rounded bg-amber-400/20 border border-amber-400/50 text-amber-200 font-bold inline-flex items-center gap-0.5">
                  <Sparkles className="w-3 h-3" />
                  {spBadge}
                </span>
              )}
            </div>
            <h2 className="text-xl font-black text-amber-200 mt-1">{tr.headline}</h2>
            <p className="text-xs text-slate-200 mt-1.5">{tr.description}</p>
          </div>

          {equipCompare && (
            <div className="p-3 rounded-xl bg-[var(--bg-elevated)] border border-slate-700 text-left text-xs space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-400">
                  現在: <strong className="text-white">{equipCompare.currentEquippedName ?? 'なし'}</strong>
                </span>
                {equipCompare.isAlreadyEquipped ? (
                  <span className="px-2 py-0.5 rounded-full bg-sky-500/20 text-sky-200 font-bold text-[11px]">
                    同一装備中
                  </span>
                ) : (
                  <span
                    className={`px-2 py-0.5 rounded-full font-bold text-[11px] tabular-nums ${
                      equipCompare.powerDelta > 0
                        ? 'bg-emerald-500/20 text-emerald-300'
                        : equipCompare.powerDelta < 0
                          ? 'bg-rose-500/20 text-rose-300'
                          : 'bg-slate-700 text-slate-200'
                    }`}
                  >
                    {equipCompare.spellDeltaText
                      ? equipCompare.spellDeltaText
                      : `戦闘力 ${equipCompare.powerDelta >= 0 ? `+${equipCompare.powerDelta}` : equipCompare.powerDelta}`}
                  </span>
                )}
              </div>
              {equipCompare.tradeInRefund > 0 && !equipCompare.isAlreadyEquipped && (
                <div className="text-[11px] text-emerald-300 font-bold tabular-nums">
                  装備すると今の装備が +{equipCompare.tradeInRefund.toLocaleString()}G で下取りされます
                </div>
              )}
            </div>
          )}

          {!canAct ? (
            <div className="text-xs font-bold text-slate-300">
              {opener.name} が宝箱の中身を確認しています…
            </div>
          ) : !item && !tr.secretJobId ? (
            <button
              type="button"
              onClick={() =>
                onDispatch({ type: 'RESOLVE_TREASURE', playerId: opener.id, mode: 'EQUIP_OR_KEEP' })
              }
              className="w-full py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-sm shadow-lg tabular-nums min-h-[48px]"
            >
              受け取る（+{tr.goldAmount.toLocaleString()}G）
            </button>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() =>
                  onDispatch({ type: 'RESOLVE_TREASURE', playerId: opener.id, mode: 'EQUIP_OR_KEEP' })
                }
                className="py-3 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:brightness-110 text-white font-black text-xs shadow-lg min-h-[48px]"
              >
                {tr.secretJobId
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
                  onDispatch({ type: 'RESOLVE_TREASURE', playerId: opener.id, mode: 'SELL' })
                }
                className="py-3 rounded-2xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs shadow-lg"
              >
                売却して換金 (+{tr.sellValue}G)
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  // 4. チャンスカードモーダル（CPU単体行動時は非表示）
  if (state.phase === 'CHANCE_EVENT' && state.pendingChanceCard) {
    if (!isMyTurn && current.isCpu) return null;
    const card = state.pendingChanceCard;
    return (
      <div className="fixed inset-0 z-50 bg-slate-950/80 flex items-center justify-center p-3">
        <div className="dq-window-gold rounded-2xl max-w-md w-full p-6 text-center space-y-4 bg-[var(--bg-surface)]">
          <div className="font-dq inline-flex items-center gap-1 px-3 py-1 rounded bg-amber-400/20 border border-amber-400/60 text-amber-300 text-xs font-black">
            <Sparkles className="w-4 h-4" /> CHANCE CARD
          </div>
          <h2 className="font-dq text-xl font-black text-amber-200">{card.title}</h2>
          <p className="text-sm text-slate-200 leading-relaxed">{card.description}</p>
          {isMyTurn ? (
            <button
              type="button"
              onClick={() =>
                onDispatch({ type: 'ACK_CHANCE_CARD', playerId: current.id })
              }
              className="w-full py-3 rounded-2xl bg-gradient-to-r from-amber-400 to-yellow-500 hover:brightness-110 text-slate-950 font-black text-sm shadow"
            >
              OK！
            </button>
          ) : (
            <div className="text-xs font-bold text-slate-400">
              {current.name} が確認しています…
            </div>
          )}
        </div>
      </div>
    );
  }

  // 5. カジノモーダル（CPU単体行動時は非表示）
  if (state.phase === 'CASINO' && state.casino) {
    if (!isMyTurn && current.isCpu) return null;
    return (
      <CasinoModal
        state={state}
        controlledPlayerIds={controlledPlayerIds}
        onDispatch={onDispatch}
      />
    );
  }

  // 6. 資金不足清算モーダル（CPU単体行動時は非表示）
  if (state.phase === 'LIQUIDATION' && state.liquidation) {
    const liq = state.liquidation;
    const payer = state.players.find((p) => p.id === liq.playerId)!;
    const canAct = controlledPlayerIds.includes(payer.id);
    if (!canAct && payer.isCpu) return null;
    const short = Math.max(0, liq.owedAmount - payer.cash);
    const heldAreas = state.areaOrder.filter((aid) => (payer.stocks[aid] ?? 0) > 0);
    const ownShops = state.tileOrder.filter((tid) => state.tiles[tid].ownerId === payer.id);
    const equipSlots = (
      [
        ['WEAPON', '🗡 武器', payer.weaponId],
        ['ARMOR', '🛡 防具', payer.armorId],
        ['ATTACK_SPELL', '🔥 攻撃魔法', payer.attackSpellId],
        ['DEFENSE_SPELL', '🔮 防御魔法', payer.defenseSpellId],
      ] as const
    ).filter(([, , id]) => Boolean(id && ITEM_BY_ID[id]));
    const hasAnySellableAsset =
      heldAreas.length > 0 ||
      equipSlots.length > 0 ||
      payer.items.length > 0 ||
      ownShops.length > 0;
    const cannotConfirmBankrupt = short > 0 && hasAnySellableAsset;

    return (
      <div className="fixed inset-0 z-50 bg-slate-950/85 flex items-center justify-center p-3">
        <div className="dq-window rounded-2xl border-rose-400 max-w-lg w-full p-5 space-y-3 max-h-[90vh] overflow-y-auto bg-[var(--bg-surface)]">
          <div className="flex items-center justify-between border-b border-white/20 pb-2">
            <h2 className="font-dq font-black text-lg text-rose-300 inline-flex items-center gap-2">
              <Coins className="w-5 h-5 text-rose-300" />
              資金不足・資産の清算
            </h2>
            <span className="font-dq text-xs px-2 py-0.5 rounded bg-slate-900 border border-white/40 text-amber-200">
              {payer.name}
            </span>
          </div>

          <div className="p-3 rounded-xl bg-slate-900 border-2 border-rose-400/60 text-xs space-y-1">
            <div className="text-slate-200">理由: {liq.reason}</div>
            <div className="flex justify-between font-dq">
              <span>
                ひつよう額:{' '}
                <strong className="text-amber-300 text-sm">{liq.owedAmount.toLocaleString()}G</strong>
              </span>
              <span>
                しょじ金:{' '}
                <strong className="text-white text-sm">{payer.cash.toLocaleString()}G</strong>
              </span>
            </div>
            <div
              className={`font-dq font-black text-sm pt-1 border-t border-white/15 ${
                short > 0 ? 'text-rose-300' : 'text-emerald-300'
              }`}
            >
              {short > 0
                ? `▶ あと ${short.toLocaleString()}G たりません！`
                : '▶ おかねが たりました！ したのボタンで 支払えます！'}
            </div>
          </div>

          {!canAct ? (
            <div className="font-dq py-6 text-center text-sm font-bold text-slate-300">
              {payer.name} が しさんを うって おかねをつくっています…
            </div>
          ) : (
            <div className="space-y-2.5 text-xs">
              {heldAreas.length > 0 && (
                <div className="space-y-2">
                  <div className="font-dq text-[11px] font-black text-emerald-300">
                    📈 ほゆう株を 1株ずつ ばいきゃく（株価は10株以上売ると下落）
                  </div>
                  {heldAreas.map((aid) => {
                    const area = state.areas[aid];
                    const held = payer.stocks[aid] ?? 0;
                    const unitPrice = Math.max(1, area.stockPrice);
                    const neededForShort =
                      short > 0 ? Math.min(held, Math.max(1, Math.ceil(short / unitPrice))) : 1;
                    const rawQty = liqStockQtys[aid] ?? neededForShort;
                    const qty = Math.max(1, Math.min(held, rawQty));
                    const setQty = (next: number) =>
                      setLiqStockQtys((prev) => ({
                        ...prev,
                        [aid]: Math.max(1, Math.min(held, next)),
                      }));

                    return (
                      <div
                        key={aid}
                        className="p-2.5 rounded-xl bg-slate-900 border border-emerald-400/50 space-y-2"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="font-dq font-black text-sm text-white flex items-center gap-1.5">
                            <span
                              className="w-2.5 h-2.5 rounded-full inline-block"
                              style={{ backgroundColor: area.color }}
                            />
                            <span>{area.name}</span>
                          </div>
                          <div className="font-dq text-amber-200 font-bold">
                            {held}株 × {unitPrice}G
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-1.5">
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => setQty(qty - 1)}
                              className="w-7 h-7 rounded-lg bg-slate-800 hover:bg-slate-700 border border-white/40 font-black"
                            >
                              -
                            </button>
                            <span className="font-dq px-2.5 py-1 rounded-lg bg-slate-950 border border-emerald-400/50 font-black text-emerald-300 min-w-[54px] text-center">
                              {qty}株
                            </span>
                            <button
                              type="button"
                              onClick={() => setQty(qty + 1)}
                              className="w-7 h-7 rounded-lg bg-slate-800 hover:bg-slate-700 border border-white/40 font-black"
                            >
                              +
                            </button>
                          </div>

                          <button
                            type="button"
                            onClick={() =>
                              onDispatch({
                                type: 'LIQUIDATE_SELL_STOCK',
                                playerId: payer.id,
                                areaId: aid,
                                shares: qty,
                              })
                            }
                            className="dq-cmd font-dq px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black"
                          >
                            ▶ {qty}株うって +{(qty * unitPrice).toLocaleString()}G
                          </button>
                        </div>

                        <div className="flex flex-wrap gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              onDispatch({
                                type: 'LIQUIDATE_SELL_STOCK',
                                playerId: payer.id,
                                areaId: aid,
                                shares: 1,
                              })
                            }
                            className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 border border-white/30 font-dq text-[11px]"
                          >
                            1株売 (+{unitPrice}G)
                          </button>
                          {held >= 5 && (
                            <button
                              type="button"
                              onClick={() =>
                                onDispatch({
                                  type: 'LIQUIDATE_SELL_STOCK',
                                  playerId: payer.id,
                                  areaId: aid,
                                  shares: 5,
                                })
                              }
                              className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 border border-white/30 font-dq text-[11px]"
                            >
                              5株売 (+{(5 * unitPrice).toLocaleString()}G)
                            </button>
                          )}
                          {short > 0 && neededForShort < held && (
                            <button
                              type="button"
                              onClick={() =>
                                onDispatch({
                                  type: 'LIQUIDATE_SELL_STOCK',
                                  playerId: payer.id,
                                  areaId: aid,
                                  shares: neededForShort,
                                })
                              }
                              className="px-2 py-1 rounded bg-sky-700 hover:bg-sky-600 border border-sky-300 font-dq text-[11px] font-black text-white"
                            >
                              必要分({neededForShort}株)
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() =>
                              onDispatch({
                                type: 'LIQUIDATE_SELL_STOCK',
                                playerId: payer.id,
                                areaId: aid,
                                shares: held,
                              })
                            }
                            className="px-2 py-1 rounded bg-rose-800/80 hover:bg-rose-700 border border-rose-400/60 font-dq text-[11px]"
                          >
                            すべて売却 ({held}株)
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {(equipSlots.length > 0 || payer.items.length > 0) && (
                <div className="space-y-1.5">
                  <div className="font-dq text-[11px] font-black text-amber-300">
                    🎒 そうび・じゅもん・どうぐを うる
                  </div>
                  {equipSlots.map(([slotKey, label, itemId]) => {
                    const eq = ITEM_BY_ID[itemId!];
                    const val = Math.floor((eq?.price ?? 200) * 0.6);
                    return (
                      <div
                        key={slotKey}
                        className="p-2 rounded-xl bg-slate-900 border border-amber-400/40 flex justify-between items-center gap-2"
                      >
                        <span className="font-dq text-slate-100 truncate">
                          {label}: <strong className="text-amber-200">{eq?.name}</strong>
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            onDispatch({
                              type: 'LIQUIDATE_SELL_EQUIP',
                              playerId: payer.id,
                              slot: slotKey,
                            })
                          }
                          className="dq-cmd font-dq shrink-0 px-2.5 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-black"
                        >
                          ▶ うる (+{val}G)
                        </button>
                      </div>
                    );
                  })}
                  {payer.items.map((itId, idx) => {
                    const it = ITEM_BY_ID[itId];
                    const val = Math.floor((it?.price ?? 200) * 0.6);
                    return (
                      <div
                        key={`${itId}_${idx}`}
                        className="p-2 rounded-xl bg-slate-900 border border-sky-400/40 flex justify-between items-center gap-2"
                      >
                        <span className="font-dq text-slate-100 truncate">
                          🎒 道具: <strong className="text-sky-200">{it?.name ?? itId}</strong>
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            onDispatch({
                              type: 'LIQUIDATE_SELL_EQUIP',
                              playerId: payer.id,
                              slot: 'ITEM',
                              itemId: itId,
                            })
                          }
                          className="dq-cmd font-dq shrink-0 px-2.5 py-1 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-black"
                        >
                          ▶ うる (+{val}G)
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}

              {ownShops.length > 0 && (
                <div className="space-y-1.5">
                  <div className="font-dq text-[11px] font-black text-rose-300">
                    🏠 みせを てばなす（価値の75%で競売へ）
                  </div>
                  {ownShops.map((tid) => {
                    const val = Math.floor((state.tiles[tid].shopValue ?? 250) * 0.75);
                    return (
                      <div
                        key={tid}
                        className="p-2 rounded-xl bg-slate-900 border border-rose-400/50 flex justify-between items-center gap-2"
                      >
                        <span className="font-dq text-slate-100 truncate">
                          店: <strong className="text-white">{state.tiles[tid].name}</strong>
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            onDispatch({
                              type: 'LIQUIDATE_SELL_SHOP',
                              playerId: payer.id,
                              tileId: tid,
                            })
                          }
                          className="dq-cmd font-dq shrink-0 px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-black"
                        >
                          ▶ てばなす (+{val}G)
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}

              {cannotConfirmBankrupt && (
                <div className="font-dq text-[11px] text-amber-200 bg-rose-950/60 border border-rose-400/60 rounded-lg px-3 py-1.5 text-center">
                  ⚠ まだ うれる しさんが のこっています！ おかねが たるまで うってください
                </div>
              )}

              <button
                type="button"
                disabled={cannotConfirmBankrupt}
                onClick={() =>
                  onDispatch({ type: 'LIQUIDATE_CONFIRM', playerId: payer.id })
                }
                className={`dq-cmd font-dq w-full py-3 rounded-xl font-black text-sm mt-2 border-2 ${
                  short === 0
                    ? 'bg-emerald-400 hover:brightness-110 text-slate-950 border-white'
                    : cannotConfirmBankrupt
                      ? 'bg-slate-800 text-slate-500 border-slate-600 cursor-not-allowed'
                      : 'bg-rose-600 hover:bg-rose-500 text-white border-rose-300'
                }`}
              >
                ▶{' '}
                {short === 0
                  ? 'しはらいを かくていする！'
                  : 'しはらいふのう として はさんしょりへ'}
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  // 7. 競売（オークション）モーダル（人間に誰も入札権がない場合は非表示）
  if (state.phase === 'AUCTION' && state.auction) {
    const auc = state.auction;
    const tile = state.tiles[auc.tileId];
    const bidderId = auc.turnOrder[auc.currentBidderIndex];
    const bidder = state.players.find((p) => p.id === bidderId)!;
    const canBid = controlledPlayerIds.includes(bidder.id);
    const anyHumanStillInAuction = auc.turnOrder.some(
      (id) => !auc.passedPlayerIds.includes(id) && controlledPlayerIds.includes(id),
    );
    if (!canBid && !anyHumanStillInAuction) return null;
    const minNext = auc.highestBidderId ? auc.currentBid + 50 : auc.startingBid;

    return (
      <div className="fixed inset-0 z-50 bg-slate-950/80 flex items-center justify-center p-3">
        <div className="dq-window-gold rounded-2xl max-w-md w-full p-5 space-y-4 bg-[var(--bg-surface)]">
          <div className="font-dq flex items-center gap-2 text-amber-300 font-black text-base border-b border-white/25 pb-2">
            <Gavel className="w-5 h-5" /> 店舗オークション！
          </div>
          <div className="p-3.5 rounded-xl bg-slate-900 border border-amber-400/50 text-center space-y-1">
            <div className="font-dq font-black text-lg text-white">{tile?.name}</div>
            <div className="font-dq text-xs text-slate-300">元値: {tile?.shopValue}G</div>
            <div className="font-dq text-2xl font-black text-amber-300">
              げんざいかかく {auc.currentBid.toLocaleString()}G
            </div>
            <div className="font-dq text-xs font-bold text-sky-200">
              さいこうにゅうさつしゃ:{' '}
              {auc.highestBidderId
                ? state.players.find((p) => p.id === auc.highestBidderId)?.name
                : 'まだなし'}
            </div>
          </div>

          <div className="font-dq text-xs font-bold text-center text-emerald-300">
            いまの てばん: {bidder.name}（しょじ金 {bidder.cash.toLocaleString()}G）
          </div>

          {canBid ? (
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                disabled={bidder.cash < minNext}
                onClick={() =>
                  onDispatch({ type: 'AUCTION_BID', playerId: bidder.id, amount: minNext })
                }
                className="dq-cmd font-dq py-2.5 rounded-xl bg-amber-400 hover:brightness-110 disabled:opacity-40 text-slate-950 border-2 border-white font-black text-xs"
              >
                ▶ {minNext}G 入札
              </button>
              <button
                type="button"
                disabled={bidder.cash < minNext + 100}
                onClick={() =>
                  onDispatch({
                    type: 'AUCTION_BID',
                    playerId: bidder.id,
                    amount: minNext + 100,
                  })
                }
                className="dq-cmd font-dq py-2.5 rounded-xl bg-orange-600 hover:bg-orange-500 disabled:opacity-40 text-white border-2 border-orange-300 font-black text-xs"
              >
                ▶ +100G ({minNext + 100}G)
              </button>
              <button
                type="button"
                onClick={() => onDispatch({ type: 'AUCTION_PASS', playerId: bidder.id })}
                className="dq-cmd font-dq py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-white/40 text-slate-200 font-black text-xs"
              >
                ▶ パス
              </button>
            </div>
          ) : (
            <div className="font-dq text-center text-xs font-bold text-slate-300">
              {bidder.name} が かんがえています…
            </div>
          )}
        </div>
      </div>
    );
  }

  // 8. ゲーム終了リザルト表彰台モーダル
  if (state.phase === 'GAME_OVER') {
    const rankings = [...state.players]
      .map((p) => ({
        player: p,
        breakdown: calculatePlayerAssetBreakdown(state, p.id),
      }))
      .sort((a, b) => {
        if (a.player.id === state.winnerId) return -1;
        if (b.player.id === state.winnerId) return 1;
        return b.breakdown.total - a.breakdown.total;
      });

    return (
      <div className="fixed inset-0 z-50 bg-slate-950/85 flex items-center justify-center p-3">
        <div className="dq-window-gold rounded-2xl max-w-2xl w-full p-5 sm:p-6 space-y-4 max-h-[92vh] flex flex-col bg-[var(--bg-surface)]">
          <div className="text-center shrink-0">
            <Crown className="w-11 h-11 text-amber-400 mx-auto" />
            <h2 className="font-dq text-xl sm:text-2xl font-black text-amber-300 mt-1">
              優勝：{rankings[0].player.name}！！
            </h2>
            <p className="font-dq text-xs text-slate-300">
              マップ: {state.mapName} / 全{state.turn}ターン
              {roomId ? ` / ROOM: ${roomId}` : ''}
            </p>
          </div>

          {/* リザルトタブ切替 */}
          <div className="grid grid-cols-2 gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setResultTab('RANKING')}
              className={`dq-cmd py-2 rounded-xl text-xs font-bold border transition inline-flex items-center justify-center gap-1.5 ${
                resultTab === 'RANKING'
                  ? 'bg-amber-400 text-slate-950 border-white shadow font-black'
                  : 'bg-[var(--bg-elevated)] text-slate-200 border-slate-700 hover:bg-slate-800'
              }`}
            >
              <Trophy className="w-4 h-4" />
              最終順位・資産内訳
            </button>
            <button
              type="button"
              onClick={() => setResultTab('STATS')}
              className={`dq-cmd font-dq py-2 rounded-xl text-xs font-black border-2 transition ${
                resultTab === 'STATS'
                  ? 'bg-amber-400 text-slate-950 border-white shadow'
                  : 'bg-slate-900 text-slate-200 border-white/30 hover:bg-slate-800'
              }`}
            >
              📈 資産推移グラフ・戦闘戦績
            </button>
          </div>

          <div className="overflow-y-auto space-y-3 pr-1 flex-1 min-h-0">
            {resultTab === 'RANKING' ? (
              <div className="space-y-2">
                {rankings.map((r, idx) => {
                  const battleWins = state.matchStats?.[r.player.id]?.battleWins ?? 0;
                  return (
                    <div
                      key={r.player.id}
                      className={`p-3 rounded-xl border-2 flex items-center gap-3 ${
                        idx === 0
                          ? 'border-amber-400 bg-amber-400/15'
                          : 'border-white/30 bg-slate-900'
                      }`}
                    >
                      <div className="text-xl font-black w-7 text-center shrink-0">
                        {idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : '4位'}
                      </div>
                      <CharPortrait
                        characterId={r.player.characterId}
                        jobId={r.player.jobId}
                        playerColor={r.player.color}
                        size="sm"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="font-dq font-black text-sm text-white flex items-center gap-1.5 flex-wrap">
                          <span>{r.player.name}</span>
                          <span className="text-amber-300 text-xs">Lv.{r.player.level}</span>
                          <span className="px-1.5 py-0.5 rounded bg-rose-500/25 border border-rose-400/50 text-rose-200 text-[11px] font-bold">
                            ⚔{battleWins}勝
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-300">
                          現金 {r.breakdown.cash.toLocaleString()}G / 店{' '}
                          {r.breakdown.shops.toLocaleString()}G / 株{' '}
                          {r.breakdown.stocks.toLocaleString()}G
                        </div>
                      </div>
                      <div className="font-dq font-black text-base text-amber-300 shrink-0">
                        {r.breakdown.total.toLocaleString()}G
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <ResultStatsView state={state} />
            )}
          </div>

          {/* 終了後アクション（オンライン同部屋継続対応） */}
          <div className="shrink-0 pt-1 space-y-2">
            {roomMode === 'HOST' && (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {onRematch && (
                    <button
                      type="button"
                      onClick={onRematch}
                      className="dq-cmd font-dq py-3 rounded-xl bg-gradient-to-r from-emerald-400 to-teal-400 hover:brightness-110 text-slate-950 font-black text-xs sm:text-sm shadow-lg border-2 border-white"
                    >
                      ▶ 同じ設定でもう一戦！
                    </button>
                  )}
                  {onReturnToRoomLobby && (
                    <button
                      type="button"
                      onClick={onReturnToRoomLobby}
                      className="dq-cmd font-dq py-3 rounded-xl bg-amber-400 hover:brightness-110 text-slate-950 font-black text-xs sm:text-sm shadow-lg border-2 border-white"
                    >
                      ▶ 同じ部屋で設定を変える
                    </button>
                  )}
                </div>
                <button
                  type="button"
                  onClick={onReturnToLobby}
                  className="font-dq w-full py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-white/40 text-slate-200 font-bold text-xs"
                >
                  部屋を解散してトップへ戻る
                </button>
              </>
            )}

            {roomMode === 'CLIENT' && (
              <>
                <div className="font-dq text-center text-xs font-bold text-sky-200 bg-indigo-950/70 border border-sky-400/50 rounded-xl py-2.5 px-3">
                  ⏳ ホストの次の操作を待っています…（このまま同じ部屋で連戦できます）
                </div>
                <button
                  type="button"
                  onClick={onReturnToLobby}
                  className="font-dq w-full py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-white/40 text-slate-200 font-bold text-xs"
                >
                  部屋を出てトップへ戻る
                </button>
              </>
            )}

            {roomMode === 'LOCAL' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {onRematch && (
                  <button
                    type="button"
                    onClick={onRematch}
                    className="dq-cmd font-dq py-3 rounded-xl bg-gradient-to-r from-emerald-400 to-teal-400 hover:brightness-110 text-slate-950 font-black text-sm shadow-lg border-2 border-white"
                  >
                    ▶ 同じ設定でもう一戦！
                  </button>
                )}
                <button
                  type="button"
                  onClick={onReturnToLobby}
                  className="dq-cmd font-dq py-3 rounded-xl bg-amber-400 hover:brightness-110 text-slate-950 font-black text-sm shadow-lg border-2 border-white"
                >
                  ▶ ロビーに戻る
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  return null;
};
