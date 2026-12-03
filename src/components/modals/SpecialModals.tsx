import React, { useState } from 'react';
import { Crown, Flame, Gavel, Gift, Handshake, Sparkles } from 'lucide-react';
import { getEquipmentSpecialBadge, getItemRarity, ITEM_BY_ID } from '../../data/items';
import { calculatePlayerAssetBreakdown } from '../../engine/economy';
import { previewEquipmentPurchase } from '../../engine/rpg';
import { GameAction, GameState, NegotiationOffer } from '../../types/game';
import { CharPortrait } from '../CharPortrait';

interface SpecialModalsProps {
  state: GameState;
  controlledPlayerIds: string[];
  showNegotiationBuilder: boolean;
  onCloseNegotiationBuilder: () => void;
  onDispatch: (action: GameAction) => void;
  onReturnToLobby: () => void;
}

export const SpecialModals: React.FC<SpecialModalsProps> = ({
  state,
  controlledPlayerIds,
  showNegotiationBuilder,
  onCloseNegotiationBuilder,
  onDispatch,
  onReturnToLobby,
}) => {
  const current = state.players[state.currentPlayerIndex];
  const isMyTurn = controlledPlayerIds.includes(current?.id);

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
      <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-3">
        <div className="dq-window rounded-2xl max-w-xl w-full p-5 space-y-3 max-h-[88vh] overflow-y-auto">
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

  // 2. 交渉受信モーダル
  if (state.phase === 'NEGOTIATION' && state.negotiation) {
    const off = state.negotiation;
    const fromP = state.players.find((p) => p.id === off.fromPlayerId)!;
    const toP = state.players.find((p) => p.id === off.toPlayerId)!;
    const canRespond = controlledPlayerIds.includes(toP.id);

    return (
      <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-3">
        <div className="dq-window rounded-2xl max-w-md w-full p-5 space-y-4">
          <h2 className="font-dq font-black text-lg text-center text-amber-300">
            🤝 {fromP.name} から {toP.name} への交渉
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

  // 3. 最下位「漆黒の契約」モーダル（メリット＆悪魔の代償を対比明示）
  if (state.phase === 'DARK_LORD_OFFER' && state.darkLordOfferPlayerId) {
    const target = state.players.find((p) => p.id === state.darkLordOfferPlayerId)!;
    const canAct = controlledPlayerIds.includes(target.id);
    const tribute = Math.max(0, Math.floor(target.cash * 0.3));
    return (
      <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-3">
        <div className="dq-window rounded-2xl max-w-lg w-full p-6 border-purple-400 space-y-4">
          <div className="text-center space-y-1">
            <Flame className="w-10 h-10 text-purple-400 mx-auto animate-pulse" />
            <h2 className="font-dq font-black text-xl text-amber-300">魔王の契約 — 禁断の逆転取引</h2>
            <p className="text-xs text-purple-100">
              {target.name} の前に悪魔の契約書が現れた！（1ゲーム1回限り）
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
            <div className="p-3 rounded-2xl bg-emerald-950/50 border border-emerald-400/50 space-y-1">
              <div className="font-black text-emerald-300">⚡ 得られる力（メリット）</div>
              <ul className="space-y-0.5 text-slate-200 list-disc list-inside">
                <li>3ターンの間「魔王」化</li>
                <li>全ステータス <strong className="text-amber-300">1.35倍</strong></li>
                <li>サイコロ <strong className="text-amber-300">2個</strong> 振り放題</li>
                <li>魔王奥義（<strong>契約中1回限定</strong>）解放</li>
              </ul>
            </div>
            <div className="p-3 rounded-2xl bg-rose-950/60 border border-rose-400/60 space-y-1">
              <div className="font-black text-rose-300">💀 悪魔の代償（リスク）</div>
              <ul className="space-y-0.5 text-rose-100 list-disc list-inside">
                <li>供物として所持金30% (<strong>-{tribute}G</strong>) 没収</li>
                <li>期間中 <strong>サラリー＆店収入半減</strong></li>
                <li>PvP敗北で解除＆懸賞金奪取</li>
                <li>3ターン終了後に <strong>HP半減＆移動制限</strong></li>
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

  // 4-B. ランダム宝箱オープンモーダル
  if (state.phase === 'TREASURE_EVENT' && state.treasure) {
    const tr = state.treasure;
    const opener = state.players.find((p) => p.id === tr.playerId)!;
    const canAct = controlledPlayerIds.includes(opener.id);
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

    let statBadge = '💰 財宝';
    if (item?.kind === 'WEAPON') statBadge = `🗡 武器 / AT+${item.atBonus} MG+${item.mgBonus} SP+${item.spBonus}`;
    if (item?.kind === 'ARMOR') statBadge = `🛡 防具 / DF+${item.dfBonus} HP+${item.hpBonus} MG+${item.mgBonus}`;
    if (item?.kind === 'ATTACK_SPELL') statBadge = `🔥 攻撃魔法 / 威力${item.power}`;
    if (item?.kind === 'DEFENSE_SPELL') statBadge = `🔮 防御魔法 / 軽減${Math.round(item.reductionRatio * 100)}%`;
    if (item?.kind === 'FIELD_SPELL') statBadge = '✨ フィールド魔法';
    if (item?.kind === 'FIELD_ITEM') statBadge = '🎒 アイテム';

    return (
      <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-3">
        <div className="dq-window-gold rounded-2xl max-w-md w-full p-6 text-center space-y-4">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-400/20 border border-amber-300 text-amber-300 text-xs font-black">
            <Gift className="w-4 h-4" /> TREASURE CHEST!
          </div>
          <div className="text-4xl animate-bounce">🎁</div>
          <div>
            <div className="text-[11px] font-bold text-sky-300 flex items-center justify-center gap-1.5 flex-wrap">
              {rarity && (
                <span className={`px-1.5 py-0.2 rounded text-[10px] font-black ${rarity.badgeClass}`}>
                  {rarity.label}
                </span>
              )}
              <span>{statBadge}</span>
              {spBadge && (
                <span className="px-1.5 py-0.2 rounded bg-amber-400/20 border border-amber-400/50 text-amber-200 font-black">
                  ★{spBadge}
                </span>
              )}
            </div>
            <h2 className="text-xl font-black text-amber-200 mt-1">{tr.headline}</h2>
            <p className="text-xs text-slate-200 mt-1.5">{tr.description}</p>
          </div>

          {equipCompare && (
            <div className="p-3 rounded-2xl bg-slate-950/75 border border-slate-700 text-left text-xs space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-slate-400">
                  現在: <strong className="text-white">{equipCompare.currentEquippedName ?? 'なし'}</strong>
                </span>
                {equipCompare.isAlreadyEquipped ? (
                  <span className="px-2 py-0.5 rounded-full bg-sky-500/20 text-sky-200 font-black text-[10px]">
                    同一装備中
                  </span>
                ) : (
                  <span
                    className={`px-2 py-0.5 rounded-full font-black text-[10px] ${
                      equipCompare.powerDelta > 0
                        ? 'bg-emerald-500/20 text-emerald-300'
                        : equipCompare.powerDelta < 0
                          ? 'bg-rose-500/20 text-rose-300'
                          : 'bg-slate-700 text-slate-200'
                    }`}
                  >
                    {equipCompare.spellDeltaText
                      ? equipCompare.spellDeltaText
                      : `⚔戦闘力 ${equipCompare.powerDelta >= 0 ? `+${equipCompare.powerDelta}▲` : `${equipCompare.powerDelta}▼`}`}
                  </span>
                )}
              </div>
              {equipCompare.tradeInRefund > 0 && !equipCompare.isAlreadyEquipped && (
                <div className="text-[11px] text-emerald-300 font-bold">
                  ※ 装備すると今の装備が +{equipCompare.tradeInRefund}G で下取りされます
                </div>
              )}
            </div>
          )}

          {!canAct ? (
            <div className="text-xs font-bold text-slate-300">
              {opener.name} が宝箱の中身を確認しています…
            </div>
          ) : !item ? (
            <button
              type="button"
              onClick={() =>
                onDispatch({ type: 'RESOLVE_TREASURE', playerId: opener.id, mode: 'EQUIP_OR_KEEP' })
              }
              className="w-full py-3 rounded-2xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-sm shadow-lg"
            >
              受け取る（+{tr.goldAmount}G）
            </button>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() =>
                  onDispatch({ type: 'RESOLVE_TREASURE', playerId: opener.id, mode: 'EQUIP_OR_KEEP' })
                }
                className="py-3 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:brightness-110 text-white font-black text-xs shadow-lg"
              >
                {equipCompare
                  ? equipCompare.tradeInRefund > 0
                    ? `装備！(下取+${equipCompare.tradeInRefund}G)`
                    : '装備する！'
                  : '手に入れる！'}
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

  // 4. チャンスカードモーダル
  if (state.phase === 'CHANCE_EVENT' && state.pendingChanceCard) {
    const card = state.pendingChanceCard;
    return (
      <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-3">
        <div className="dq-window-gold rounded-2xl max-w-md w-full p-6 text-center space-y-4">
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

  // 5. カジノモーダル（ドラクエ風ゴールドウィンドウ）
  if (state.phase === 'CASINO' && state.casino) {
    const c = state.casino;
    return (
      <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-3">
        <div className="dq-window-gold rounded-2xl max-w-md w-full p-5 space-y-4">
          <div className="text-center border-b border-white/25 pb-2.5">
            <div className="font-dq text-xs font-black text-amber-300">🎰 CASINO</div>
            <h2 className="font-dq text-xl font-black text-white mt-0.5">ラッキーカジノ</h2>
            <p className="font-dq text-xs text-sky-200 mt-1">{c.message}</p>
          </div>

          {!isMyTurn ? (
            <div className="font-dq py-6 text-center text-sm font-bold text-amber-200">
              {current.name} が カジノで あそんでいる…
            </div>
          ) : c.step === 'SELECT_GAME' ? (
            <div className="space-y-2">
              {(
                [
                  ['HIGH_LOW', '🃏 ハイ＆ロー（最大3連勝で倍率UP）', 100],
                  ['ROULETTE', '🎡 魔導ルーレット（最大5倍）', 150],
                  ['MONSTER_RACE', '🐉 モンスターレース（最大8倍）', 150],
                ] as const
              ).map(([gt, label, wager]) => (
                <button
                  key={gt}
                  type="button"
                  disabled={current.cash < 50}
                  onClick={() =>
                    onDispatch({
                      type: 'CASINO_SELECT_GAME',
                      playerId: current.id,
                      gameType: gt,
                      wager: Math.min(wager, current.cash),
                    })
                  }
                  className="dq-cmd font-dq w-full p-3 rounded-xl bg-slate-900 hover:bg-slate-800 border-2 border-amber-400/70 text-left font-bold text-xs flex justify-between items-center"
                >
                  <span className="flex items-center gap-1">
                    <span className="dq-cursor">▶</span>
                    <span>{label}</span>
                  </span>
                  <span className="text-amber-300 font-black">賭け {Math.min(wager, current.cash)}G</span>
                </button>
              ))}
              <button
                type="button"
                onClick={() => onDispatch({ type: 'CASINO_SKIP', playerId: current.id })}
                className="dq-cmd font-dq w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-white/40 text-xs font-bold flex items-center justify-center gap-1"
              >
                <span className="dq-cursor">▶</span>
                <span>あそばずに でる</span>
              </button>
            </div>
          ) : c.step === 'PLAYING' ? (
            <div className="space-y-3">
              {c.gameType === 'HIGH_LOW' && (
                <>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        onDispatch({
                          type: 'CASINO_PLAY_STEP',
                          playerId: current.id,
                          choice: 'HIGH',
                        })
                      }
                      className="dq-cmd font-dq py-3 rounded-xl bg-rose-700 hover:bg-rose-600 border-2 border-rose-300 font-black text-sm flex items-center justify-center gap-1"
                    >
                      <span className="dq-cursor">▶</span>
                      <span>⬆️ HIGH (大)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onDispatch({
                          type: 'CASINO_PLAY_STEP',
                          playerId: current.id,
                          choice: 'LOW',
                        })
                      }
                      className="dq-cmd font-dq py-3 rounded-xl bg-sky-700 hover:bg-sky-600 border-2 border-sky-300 font-black text-sm flex items-center justify-center gap-1"
                    >
                      <span className="dq-cursor">▶</span>
                      <span>⬇️ LOW (小)</span>
                    </button>
                  </div>
                  {(c.streak ?? 0) > 0 && (
                    <button
                      type="button"
                      onClick={() =>
                        onDispatch({ type: 'CASINO_CASH_OUT', playerId: current.id })
                      }
                      className="dq-cmd font-dq w-full py-2.5 rounded-xl bg-amber-400 hover:brightness-110 text-slate-950 border-2 border-white font-black text-xs"
                    >
                      ▶ ここで かくていして うけとる ({c.accumulatedPrize}G)
                    </button>
                  )}
                </>
              )}

              {c.gameType === 'ROULETTE' && (
                <div className="grid grid-cols-3 gap-2">
                  {[
                    ['RED', '紅 (2倍)', 'bg-rose-700 border-rose-300'],
                    ['BLUE', '蒼 (2倍)', 'bg-sky-700 border-sky-300'],
                    ['GOLD', '黄金 (5倍)', 'bg-amber-400 border-white text-slate-950'],
                  ].map(([ch, label, cls]) => (
                    <button
                      key={ch}
                      type="button"
                      onClick={() =>
                        onDispatch({
                          type: 'CASINO_PLAY_STEP',
                          playerId: current.id,
                          choice: ch,
                        })
                      }
                      className={`dq-cmd font-dq py-3 rounded-xl border-2 ${cls} font-black text-xs`}
                    >
                      ▶ {label}
                    </button>
                  ))}
                </div>
              )}

              {c.gameType === 'MONSTER_RACE' && (
                <div className="grid grid-cols-2 gap-2">
                  {[
                    ['SLIME', 'ゼリー号 (2倍)'],
                    ['WOLF', 'フェンリル号 (3倍)'],
                    ['WYVERN', 'ワイバーン号 (4倍)'],
                    ['DRAGON', 'ドラゴン号 (8倍)'],
                  ].map(([ch, label]) => (
                    <button
                      key={ch}
                      type="button"
                      onClick={() =>
                        onDispatch({
                          type: 'CASINO_PLAY_STEP',
                          playerId: current.id,
                          choice: ch,
                        })
                      }
                      className="dq-cmd font-dq py-2.5 rounded-xl bg-indigo-700 hover:bg-indigo-600 border-2 border-indigo-300 font-bold text-xs flex items-center justify-center gap-1"
                    >
                      <span className="dq-cursor">▶</span>
                      <span>{label}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <button
              type="button"
              onClick={() => onDispatch({ type: 'CASINO_CASH_OUT', playerId: current.id })}
              className="dq-cmd font-dq w-full py-3 rounded-xl bg-amber-400 hover:brightness-110 text-slate-950 border-2 border-white font-black text-sm"
            >
              ▶ カジノを でる
            </button>
          )}
        </div>
      </div>
    );
  }

  // 6. 資金不足清算モーダル（ドラクエ風＋株1株単位売却＋全装備対応＋資産残存ロック）
  if (state.phase === 'LIQUIDATION' && state.liquidation) {
    const liq = state.liquidation;
    const payer = state.players.find((p) => p.id === liq.playerId)!;
    const canAct = controlledPlayerIds.includes(payer.id);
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
      <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-3">
        <div className="dq-window rounded-2xl border-rose-400 max-w-lg w-full p-5 space-y-3 max-h-[90vh] overflow-y-auto">
          <div className="flex items-center justify-between border-b border-white/25 pb-2">
            <h2 className="font-dq font-black text-lg text-rose-300">
              💸 しきんぶそく！ しさんの せいさん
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

  // 7. 競売（オークション）モーダル（ドラクエ風）
  if (state.phase === 'AUCTION' && state.auction) {
    const auc = state.auction;
    const tile = state.tiles[auc.tileId];
    const bidderId = auc.turnOrder[auc.currentBidderIndex];
    const bidder = state.players.find((p) => p.id === bidderId)!;
    const canBid = controlledPlayerIds.includes(bidder.id);
    const minNext = auc.highestBidderId ? auc.currentBid + 50 : auc.startingBid;

    return (
      <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-3">
        <div className="dq-window-gold rounded-2xl max-w-md w-full p-5 space-y-4">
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
      <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-3">
        <div className="dq-window-gold rounded-2xl max-w-xl w-full p-6 space-y-4">
          <div className="text-center">
            <Crown className="w-12 h-12 text-amber-400 mx-auto" />
            <h2 className="font-dq text-2xl font-black text-amber-300 mt-1">
              優勝：{rankings[0].player.name}！！
            </h2>
            <p className="font-dq text-xs text-slate-300">
              マップ: {state.mapName} / 全{state.turn}ターン
            </p>
          </div>

          <div className="space-y-2">
            {rankings.map((r, idx) => (
              <div
                key={r.player.id}
                className={`p-3 rounded-xl border-2 flex items-center gap-3 ${
                  idx === 0
                    ? 'border-amber-400 bg-amber-400/15'
                    : 'border-white/30 bg-slate-900'
                }`}
              >
                <div className="text-xl font-black w-7 text-center">
                  {idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : '4位'}
                </div>
                <CharPortrait
                  characterId={r.player.characterId}
                  jobId={r.player.jobId}
                  playerColor={r.player.color}
                  size="sm"
                />
                <div className="flex-1 min-w-0">
                  <div className="font-dq font-black text-sm text-white">
                    {r.player.name} <span className="text-amber-300 text-xs">Lv.{r.player.level}</span>
                  </div>
                  <div className="text-[11px] text-slate-300">
                    現金 {r.breakdown.cash.toLocaleString()}G / 店{' '}
                    {r.breakdown.shops.toLocaleString()}G / 株{' '}
                    {r.breakdown.stocks.toLocaleString()}G
                  </div>
                </div>
                <div className="font-dq font-black text-base text-amber-300">
                  {r.breakdown.total.toLocaleString()}G
                </div>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={onReturnToLobby}
            className="dq-cmd font-dq w-full py-3.5 rounded-xl bg-amber-400 hover:brightness-110 text-slate-950 font-black text-sm shadow-lg border-2 border-white"
          >
            ▶ ロビーに戻る
          </button>
        </div>
      </div>
    );
  }

  return null;
};
