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

  // 5. カジノモーダル
  if (state.phase === 'CASINO' && state.casino) {
    const c = state.casino;
    return (
      <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-3">
        <div className="bg-gradient-to-b from-fuchsia-950 to-slate-900 text-white rounded-3xl max-w-md w-full p-5 shadow-2xl border-2 border-fuchsia-400 space-y-4">
          <div className="text-center">
            <div className="text-xs font-black text-fuchsia-300">🎰 CASINO</div>
            <h2 className="text-xl font-black mt-0.5">ラッキーカジノ</h2>
            <p className="text-xs text-fuchsia-100 mt-1">{c.message}</p>
          </div>

          {!isMyTurn ? (
            <div className="py-6 text-center text-sm font-bold text-fuchsia-200">
              {current.name} がカジノで遊んでいます…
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
                  className="w-full p-3 rounded-2xl bg-white/10 hover:bg-white/20 border border-fuchsia-400/50 text-left font-bold text-xs flex justify-between"
                >
                  <span>{label}</span>
                  <span className="text-amber-300">賭け {Math.min(wager, current.cash)}G</span>
                </button>
              ))}
              <button
                type="button"
                onClick={() => onDispatch({ type: 'CASINO_SKIP', playerId: current.id })}
                className="w-full py-2.5 rounded-xl bg-slate-700 text-xs font-bold"
              >
                遊ばずに出る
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
                      className="py-3 rounded-2xl bg-rose-600 hover:bg-rose-500 font-black text-sm"
                    >
                      ⬆️ HIGH (大)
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
                      className="py-3 rounded-2xl bg-sky-600 hover:bg-sky-500 font-black text-sm"
                    >
                      ⬇️ LOW (小)
                    </button>
                  </div>
                  {(c.streak ?? 0) > 0 && (
                    <button
                      type="button"
                      onClick={() =>
                        onDispatch({ type: 'CASINO_CASH_OUT', playerId: current.id })
                      }
                      className="w-full py-2.5 rounded-xl bg-amber-500 text-slate-950 font-black text-xs"
                    >
                      ここで確定して受け取る ({c.accumulatedPrize}G)
                    </button>
                  )}
                </>
              )}

              {c.gameType === 'ROULETTE' && (
                <div className="grid grid-cols-3 gap-2">
                  {[
                    ['RED', '紅 (2倍)', 'bg-rose-600'],
                    ['BLUE', '蒼 (2倍)', 'bg-sky-600'],
                    ['GOLD', '黄金 (5倍)', 'bg-amber-500 text-slate-950'],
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
                      className={`py-3 rounded-2xl ${cls} font-black text-xs`}
                    >
                      {label}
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
                      className="py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 font-bold text-xs"
                    >
                      {label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <button
              type="button"
              onClick={() => onDispatch({ type: 'CASINO_CASH_OUT', playerId: current.id })}
              className="w-full py-3 rounded-2xl bg-amber-500 text-slate-950 font-black text-sm"
            >
              カジノを出る
            </button>
          )}
        </div>
      </div>
    );
  }

  // 6. 資金不足清算モーダル
  if (state.phase === 'LIQUIDATION' && state.liquidation) {
    const liq = state.liquidation;
    const payer = state.players.find((p) => p.id === liq.playerId)!;
    const canAct = controlledPlayerIds.includes(payer.id);
    const short = Math.max(0, liq.owedAmount - payer.cash);
    const heldAreas = state.areaOrder.filter((aid) => (payer.stocks[aid] ?? 0) > 0);
    const ownShops = state.tileOrder.filter((tid) => state.tiles[tid].ownerId === payer.id);

    return (
      <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-3">
        <div className="bg-white rounded-3xl max-w-lg w-full p-5 shadow-2xl border-4 border-rose-500 space-y-3 max-h-[88vh] overflow-y-auto">
          <h2 className="font-black text-lg text-rose-700">💸 資金不足！ 資産の清算</h2>
          <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-xs space-y-1">
            <div>理由: {liq.reason}</div>
            <div>
              必要額: <span className="font-black">{liq.owedAmount}G</span> / 所持金:{' '}
              <span className="font-black">{payer.cash}G</span>
            </div>
            <div className="font-black text-rose-700">
              {short > 0 ? `あと ${short}G 足りません！` : '支払い可能です！'}
            </div>
          </div>

          {!canAct ? (
            <div className="py-6 text-center text-sm font-bold text-slate-500">
              {payer.name} が資産を売却しています…
            </div>
          ) : (
            <div className="space-y-2 text-xs">
              {heldAreas.map((aid) => (
                <div
                  key={aid}
                  className="p-2 rounded-xl bg-slate-50 border flex justify-between items-center"
                >
                  <span>
                    株: {state.areas[aid].name} ({payer.stocks[aid]}株 × {state.areas[aid].stockPrice}G)
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      onDispatch({
                        type: 'LIQUIDATE_SELL_STOCK',
                        playerId: payer.id,
                        areaId: aid,
                        shares: payer.stocks[aid] ?? 0,
                      })
                    }
                    className="px-3 py-1 rounded-lg bg-emerald-600 text-white font-bold"
                  >
                    すべて売却
                  </button>
                </div>
              ))}

              {payer.weaponId && (
                <div className="p-2 rounded-xl bg-slate-50 border flex justify-between items-center">
                  <span>武器: {ITEM_BY_ID[payer.weaponId]?.name}</span>
                  <button
                    type="button"
                    onClick={() =>
                      onDispatch({
                        type: 'LIQUIDATE_SELL_EQUIP',
                        playerId: payer.id,
                        slot: 'WEAPON',
                      })
                    }
                    className="px-3 py-1 rounded-lg bg-amber-600 text-white font-bold"
                  >
                    売却
                  </button>
                </div>
              )}

              {ownShops.map((tid) => (
                <div
                  key={tid}
                  className="p-2 rounded-xl bg-slate-50 border flex justify-between items-center"
                >
                  <span>
                    店: {state.tiles[tid].name} (売値{' '}
                    {Math.floor((state.tiles[tid].shopValue ?? 250) * 0.75)}G)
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
                    className="px-3 py-1 rounded-lg bg-rose-600 text-white font-bold"
                  >
                    手放す
                  </button>
                </div>
              ))}

              <button
                type="button"
                onClick={() =>
                  onDispatch({ type: 'LIQUIDATE_CONFIRM', playerId: payer.id })
                }
                className="w-full py-3 rounded-2xl bg-indigo-600 text-white font-black text-sm mt-2"
              >
                {short === 0 ? '支払いを確定する！' : '支払い不能として破産処理へ'}
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  // 7. 競売（オークション）モーダル
  if (state.phase === 'AUCTION' && state.auction) {
    const auc = state.auction;
    const tile = state.tiles[auc.tileId];
    const bidderId = auc.turnOrder[auc.currentBidderIndex];
    const bidder = state.players.find((p) => p.id === bidderId)!;
    const canBid = controlledPlayerIds.includes(bidder.id);
    const minNext = auc.highestBidderId ? auc.currentBid + 50 : auc.startingBid;

    return (
      <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-3">
        <div className="bg-white rounded-3xl max-w-md w-full p-5 shadow-2xl border-4 border-amber-500 space-y-4">
          <div className="flex items-center gap-2 text-amber-700 font-black">
            <Gavel className="w-5 h-5" /> 店舗オークション！
          </div>
          <div className="p-3 rounded-2xl bg-amber-50 border border-amber-200 text-center space-y-1">
            <div className="font-black text-lg text-slate-900">{tile?.name}</div>
            <div className="text-xs text-slate-600">元値: {tile?.shopValue}G</div>
            <div className="text-2xl font-black text-amber-700">
              現在価格 {auc.currentBid}G
            </div>
            <div className="text-xs font-bold text-slate-700">
              最高入札者:{' '}
              {auc.highestBidderId
                ? state.players.find((p) => p.id === auc.highestBidderId)?.name
                : 'まだなし'}
            </div>
          </div>

          <div className="text-xs font-bold text-center text-indigo-700">
            現在の手番: {bidder.name}（所持金 {bidder.cash}G）
          </div>

          {canBid ? (
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                disabled={bidder.cash < minNext}
                onClick={() =>
                  onDispatch({ type: 'AUCTION_BID', playerId: bidder.id, amount: minNext })
                }
                className="py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 disabled:opacity-40 text-white font-black text-xs"
              >
                {minNext}G で入札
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
                className="py-2.5 rounded-xl bg-orange-600 hover:bg-orange-700 disabled:opacity-40 text-white font-black text-xs"
              >
                +100G ({minNext + 100}G)
              </button>
              <button
                type="button"
                onClick={() => onDispatch({ type: 'AUCTION_PASS', playerId: bidder.id })}
                className="py-2.5 rounded-xl bg-slate-200 text-slate-800 font-black text-xs"
              >
                パス
              </button>
            </div>
          ) : (
            <div className="text-center text-xs font-bold text-slate-400">
              {bidder.name} が考えています…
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
