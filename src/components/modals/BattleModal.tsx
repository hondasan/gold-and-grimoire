import React, { useState } from 'react';
import { Shield, Sparkles, Swords, Zap } from 'lucide-react';
import { PRANK_TITLES } from '../../data/characters';
import {
  getArmor,
  getAttackSpell,
  getDefenseSpell,
  getEquipmentSpecialBadge,
  getItemRarity,
  getWeapon,
  ITEM_BY_ID,
} from '../../data/items';
import { getActiveBattleActorIds } from '../../engine/battle';
import {
  calculateCombatPower,
  getEffectiveStats,
  getPowerRank,
  previewEquipmentPurchase,
} from '../../engine/rpg';
import {
  BattleAttackCommand,
  BattleDefenseCommand,
  GameAction,
  GameState,
} from '../../types/game';
import { CharPortrait } from '../CharPortrait';

interface BattleModalProps {
  state: GameState;
  controlledPlayerIds: string[];
  onDispatch: (action: GameAction) => void;
}

export const BattleModal: React.FC<BattleModalProps> = ({
  state,
  controlledPlayerIds,
  onDispatch,
}) => {
  const [selectedTitle, setSelectedTitle] = useState(PRANK_TITLES[0]);

  // 0-A. バトル決着リザルト画面（急に終わらないための確認画面）
  if (state.phase === 'BATTLE_RESULT' && state.battleResult) {
    const res = state.battleResult;
    const canAck = controlledPlayerIds.includes(res.ackPlayerId);
    const ackPlayer = state.players.find((p) => p.id === res.ackPlayerId);
    const isAckWinner = res.winnerId === res.ackPlayerId;
    const winnerPlayer = res.winnerId
      ? state.players.find((p) => p.id === res.winnerId)
      : null;

    return (
      <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-3">
        <div
          className={`rounded-3xl max-w-md w-full p-6 shadow-2xl border-4 text-center space-y-4 ${
            res.endedByFlee
              ? 'bg-slate-900 border-slate-400 text-white'
              : isAckWinner
                ? 'bg-gradient-to-b from-indigo-950 via-slate-900 to-amber-950/80 border-amber-400 text-white'
                : 'bg-gradient-to-b from-slate-900 to-rose-950/90 border-rose-500 text-white'
          }`}
        >
          <div className="text-xs font-black tracking-widest uppercase text-amber-300">
            {res.endedByFlee ? 'ESCAPE' : isAckWinner ? 'VICTORY!' : 'DEFEAT...'}
          </div>
          <h2 className="text-2xl font-black">
            {res.endedByFlee
              ? '💨 戦場から離脱した'
              : isAckWinner
                ? `🏆 ${res.winnerName} の勝利！`
                : `💀 ${res.loserName} は敗北した…`}
          </h2>

          {winnerPlayer && (
            <div className="flex justify-center">
              <CharPortrait characterId={winnerPlayer.characterId} size="lg" />
            </div>
          )}

          <div className="bg-slate-950/70 rounded-2xl p-3 border border-white/15 text-xs space-y-1.5">
            <div className="font-bold text-sky-200">{res.lastLogNote}</div>
            <div className="text-amber-300 font-black">{res.damageSummary}</div>
            {(res.rewardGold > 0 || res.bountyGold > 0 || res.rewardExp > 0) && (
              <div className="pt-1 border-t border-white/10 text-emerald-300 font-black">
                {res.rewardGold > 0 && `獲得: +${res.rewardGold}G `}
                {res.bountyGold > 0 && `懸賞金: +${res.bountyGold}G `}
                {res.rewardExp > 0 && `EXP: +${res.rewardExp}`}
              </div>
            )}
            {res.droppedItemName && (
              <div className="px-2 py-1 rounded-lg bg-amber-500/20 border border-amber-400/50 text-amber-200 font-black">
                🎁 ドロップ獲得: {res.droppedItemName}
              </div>
            )}
            {!isAckWinner && !res.endedByFlee && (
              <div className="text-rose-300 font-bold">
                {res.isPvp ? 'このあと勝者による戦利品選択へ進みます…' : 'HPが0になった場合は銀行で1ターン休みになります。'}
              </div>
            )}
          </div>

          {canAck ? (
            <button
              type="button"
              onClick={() =>
                onDispatch({ type: 'ACK_BATTLE_RESULT', playerId: res.ackPlayerId })
              }
              className="w-full py-3 rounded-2xl bg-gradient-to-r from-amber-500 to-yellow-400 hover:brightness-110 text-slate-950 font-black text-sm shadow-lg"
            >
              {res.isPvp && !res.endedByFlee ? '次へ（戦利品フェーズ）' : 'OK（次へ進む）'}
            </button>
          ) : (
            <div className="text-xs font-bold text-slate-300">
              {ackPlayer?.name ?? ''} が確認しています…
            </div>
          )}
        </div>
      </div>
    );
  }

  // 0-B. PvP略奪レポート画面（負けたあと何を取られたか明確に確認）
  if (state.phase === 'PVP_REWARD_RESULT' && state.pvpRewardSummary) {
    const sum = state.pvpRewardSummary;
    const canAck = controlledPlayerIds.includes(sum.ackPlayerId);
    const isLoserViewing = sum.ackPlayerId === sum.loserId;

    return (
      <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-3">
        <div
          className={`rounded-3xl max-w-md w-full p-6 shadow-2xl border-4 text-center space-y-4 ${
            isLoserViewing
              ? 'bg-gradient-to-b from-slate-900 to-rose-950 border-rose-400 text-white'
              : 'bg-gradient-to-b from-slate-900 to-indigo-950 border-amber-400 text-white'
          }`}
        >
          <div className="text-xs font-black tracking-widest text-rose-300">
            {isLoserViewing ? '戦利品を奪われた…' : '戦利品を獲得！'}
          </div>
          <h2 className="text-xl font-black">{sum.title}</h2>
          <p className="text-sm text-sky-100 bg-slate-950/60 p-3 rounded-2xl border border-white/15">
            {sum.detail}
          </p>
          {canAck ? (
            <button
              type="button"
              onClick={() =>
                onDispatch({ type: 'ACK_PVP_REWARD_RESULT', playerId: sum.ackPlayerId })
              }
              className="w-full py-3 rounded-2xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-sm shadow-lg"
            >
              確認した
            </button>
          ) : (
            <div className="text-xs font-bold text-slate-300">確認待ち…</div>
          )}
        </div>
      </div>
    );
  }

  if (state.phase === 'PVP_REWARD' && state.pvpRewardWinnerId && state.pvpRewardLoserId) {
    const winner = state.players.find((p) => p.id === state.pvpRewardWinnerId)!;
    const loser = state.players.find((p) => p.id === state.pvpRewardLoserId)!;
    const canAct = controlledPlayerIds.includes(winner.id);
    const loserShops = state.tileOrder.filter((id) => state.tiles[id].ownerId === loser.id);
    const cashRatio = winner.jobId === 'THIEF' || winner.jobId === 'NINJA' ? 0.35 : 0.25;
    const estCash = Math.min(800, Math.floor(loser.cash * cashRatio));
    const loserWeapon = loser.weaponId ? ITEM_BY_ID[loser.weaponId] : null;
    const loserArmor = loser.armorId ? ITEM_BY_ID[loser.armorId] : null;
    const loserFirstItem = loser.items[0] ? ITEM_BY_ID[loser.items[0]] : null;

    return (
      <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-3">
        <div className="bg-slate-900 text-white rounded-3xl max-w-lg w-full p-5 shadow-2xl border-2 border-amber-400 space-y-3.5 max-h-[90vh] overflow-y-auto">
          <div className="text-center border-b border-slate-800 pb-2.5">
            <div className="text-xs font-black text-amber-400 uppercase tracking-widest">
              VICTORY REWARD
            </div>
            <h2 className="text-xl font-black text-white mt-0.5">
              🏆 {winner.name} の勝利！戦利品を選ぼう
            </h2>
            <p className="text-xs text-slate-300 mt-0.5">
              敗者：{loser.name}（所持金 {loser.cash.toLocaleString()}G）
            </p>
          </div>

          {!canAct ? (
            <div className="text-center py-6 text-sm font-bold text-slate-300">
              {winner.name} が戦利品を選んでいます…
            </div>
          ) : (
            <div className="space-y-2.5">
              {/* 1. 資金強奪 */}
              <button
                type="button"
                onClick={() =>
                  onDispatch({ type: 'PVP_REWARD_CHOICE', playerId: winner.id, choice: 'CASH' })
                }
                className="w-full text-left p-3 rounded-2xl border border-amber-400/60 bg-amber-950/35 hover:bg-amber-950/60 transition"
              >
                <div className="font-black text-sm text-amber-300">
                  💰 資金を奪う（{Math.round(cashRatio * 100)}%・上限800G）
                </div>
                <div className="text-xs text-slate-200 mt-0.5">
                  約 <span className="font-black text-amber-200">{estCash.toLocaleString()}G</span> を即座に獲得
                </div>
              </button>

              {/* 2. 装備・アイテム強奪（今の装備と比較＆装備／換金選択） */}
              {(loserWeapon || loserArmor) && (
                <div className="p-3 rounded-2xl border border-sky-400/60 bg-slate-800/90 space-y-2.5">
                  <div className="font-black text-xs text-sky-300">
                    ⚔️ 相手の装備を奪う（現在の自分の装備と比較）
                  </div>
                  {(
                    [
                      ['WEAPON', '🗡 武器', loserWeapon],
                      ['ARMOR', '🛡 防具', loserArmor],
                    ] as const
                  ).map(([slotKey, slotLabel, eq]) => {
                    if (!eq) return null;
                    const rarity = getItemRarity(eq);
                    const pv = previewEquipmentPurchase(winner, eq.id);
                    const spBadge = getEquipmentSpecialBadge(eq);
                    const sellG = Math.floor(eq.price * 0.5);
                    const statPairs: [string, number][] = [
                      ['AT', pv.dAt],
                      ['DF', pv.dDf],
                      ['MG', pv.dMg],
                      ['SP', pv.dSp],
                      ['HP', pv.dHp],
                    ];
                    return (
                      <div
                        key={slotKey}
                        className={`p-2.5 rounded-xl bg-slate-950/75 border ${rarity.borderClass} space-y-1.5`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-1">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span className="text-[10px] text-slate-400 font-bold">{slotLabel}</span>
                            <span className={`px-1.5 py-0.2 rounded text-[9px] font-black ${rarity.badgeClass}`}>
                              {rarity.label}
                            </span>
                            <span className="font-black text-xs text-amber-200 truncate">{eq.name}</span>
                          </div>
                          {pv.isAlreadyEquipped ? (
                            <span className="px-2 py-0.5 rounded-full bg-sky-500/20 border border-sky-400 text-sky-200 text-[10px] font-black">
                              同一装備中
                            </span>
                          ) : (
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-black border ${
                                pv.powerDelta > 0
                                  ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                                  : pv.powerDelta < 0
                                    ? 'bg-rose-500/20 border-rose-400 text-rose-300'
                                    : 'bg-slate-700 border-slate-500 text-slate-200'
                              }`}
                            >
                              戦闘力 {pv.powerDelta >= 0 ? `+${pv.powerDelta}▲` : `${pv.powerDelta}▼`}
                            </span>
                          )}
                        </div>

                        <div className="text-[10px] text-slate-300 flex flex-wrap items-center gap-1.5">
                          <span>現在: <strong className="text-white">{pv.currentEquippedName ?? 'なし'}</strong></span>
                          {spBadge && (
                            <span className="px-1.5 py-0.2 rounded bg-amber-400/20 text-amber-200 font-black">
                              ★{spBadge}
                            </span>
                          )}
                        </div>

                        {statPairs.some(([, v]) => v !== 0) && (
                          <div className="flex flex-wrap gap-1">
                            {statPairs
                              .filter(([, v]) => v !== 0)
                              .map(([lbl, v]) => (
                                <span
                                  key={lbl}
                                  className={`px-1.5 py-0.5 rounded text-[10px] font-black ${
                                    v > 0 ? 'bg-emerald-500/20 text-emerald-300' : 'bg-rose-500/20 text-rose-300'
                                  }`}
                                >
                                  {lbl}{v > 0 ? `+${v}▲` : `${v}▼`}
                                </span>
                              ))}
                          </div>
                        )}

                        <div className="grid grid-cols-2 gap-1.5 pt-0.5">
                          <button
                            type="button"
                            disabled={pv.isAlreadyEquipped}
                            onClick={() =>
                              onDispatch({
                                type: 'PVP_REWARD_CHOICE',
                                playerId: winner.id,
                                choice: 'ITEM',
                                stealSlot: slotKey,
                                equipStolen: true,
                              })
                            }
                            className="py-1.5 px-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-35 text-slate-950 font-black text-[11px]"
                          >
                            {pv.tradeInRefund > 0 ? `奪って装備 (下取+${pv.tradeInRefund}G)` : '奪って装備する'}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              onDispatch({
                                type: 'PVP_REWARD_CHOICE',
                                playerId: winner.id,
                                choice: 'ITEM',
                                stealSlot: slotKey,
                                equipStolen: false,
                              })
                            }
                            className="py-1.5 px-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-[11px]"
                          >
                            奪って即換金 (+{sellG}G)
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {loserFirstItem && (
                <button
                  type="button"
                  onClick={() =>
                    onDispatch({
                      type: 'PVP_REWARD_CHOICE',
                      playerId: winner.id,
                      choice: 'ITEM',
                      stealSlot: 'ITEM',
                      targetItemId: loserFirstItem.id,
                    })
                  }
                  className="w-full text-left p-3 rounded-2xl border border-sky-400/50 bg-sky-950/35 hover:bg-sky-950/60 transition"
                >
                  <div className="font-black text-xs text-sky-300">
                    🎒 持ち物「{loserFirstItem.name}」を奪う
                  </div>
                  <div className="text-[11px] text-slate-300 mt-0.5">{loserFirstItem.flavor}</div>
                </button>
              )}

              {loserShops.length > 0 && (
                <button
                  type="button"
                  onClick={() =>
                    onDispatch({
                      type: 'PVP_REWARD_CHOICE',
                      playerId: winner.id,
                      choice: 'SHOP',
                      targetTileId: loserShops[0],
                    })
                  }
                  className="w-full text-left p-3 rounded-2xl border border-rose-400/60 bg-rose-950/35 hover:bg-rose-950/60 transition"
                >
                  <div className="font-black text-sm text-rose-300">
                    🏠 店舗を強襲（「{state.tiles[loserShops[0]].name}」）
                  </div>
                  <div className="text-xs text-slate-200">
                    半額({Math.floor((state.tiles[loserShops[0]].shopValue ?? 250) * 0.5)}G)で強制買収（資金不足時は3ターン呪い付与）
                  </div>
                </button>
              )}

              <div className="p-3 rounded-2xl border border-pink-400/50 bg-pink-950/30 space-y-2">
                <div className="font-black text-xs text-pink-300">
                  🏷 恥ずかしい二つ名に変更する（5ターン継続・AT-5%）
                </div>
                <div className="flex gap-2">
                  <select
                    value={selectedTitle}
                    onChange={(e) => setSelectedTitle(e.target.value)}
                    className="flex-1 rounded-xl border border-pink-400/40 bg-slate-950 text-white px-2.5 py-1.5 text-xs font-bold"
                  >
                    {PRANK_TITLES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() =>
                      onDispatch({
                        type: 'PVP_REWARD_CHOICE',
                        playerId: winner.id,
                        choice: 'PRANK_TITLE',
                        prankTitle: selectedTitle,
                      })
                    }
                    className="px-4 py-1.5 rounded-xl bg-pink-600 hover:bg-pink-500 text-white font-black text-xs"
                  >
                    決定！
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  if (state.phase !== 'BATTLE' || !state.battle) return null;
  const b = state.battle;
  const { atkActorId, defActorId } = getActiveBattleActorIds(b);

  const playerA = state.players.find((p) => p.id === b.attackerId)!;
  const playerB = b.isPvp ? state.players.find((p) => p.id === b.defenderId)! : null;

  const statsA = getEffectiveStats(playerA);
  const statsB = playerB ? getEffectiveStats(playerB) : b.monster!.stats;

  const isWaitingForDef = Boolean(b.pendingAtkCmd);
  const expectedActorId = isWaitingForDef ? defActorId : atkActorId;
  const canControl = controlledPlayerIds.includes(expectedActorId);
  const expectedActorName =
    state.players.find((p) => p.id === expectedActorId)?.name ?? b.monster?.name ?? '';

  const atkPlayer = state.players.find((p) => p.id === atkActorId);
  const defPlayer = state.players.find((p) => p.id === defActorId);
  const atkSpell = atkPlayer ? getAttackSpell(atkPlayer.attackSpellId) : null;
  const defSpell = defPlayer ? getDefenseSpell(defPlayer.defenseSpellId) : null;

  const atkWeapon = getWeapon(playerA.weaponId);
  const atkArmor = getArmor(playerA.armorId);
  const powA = calculateCombatPower(playerA);
  const rankA = getPowerRank(powA);
  const powB = playerB
    ? calculateCombatPower(playerB)
    : Math.round(statsB.maxHp * 0.45 + statsB.at * 2.4 + statsB.df * 1.8 + statsB.mg * 2.2 + statsB.sp * 1.4);
  const rankB = getPowerRank(powB);

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4">
      <div className="bg-gradient-to-b from-slate-900 via-slate-900 to-indigo-950 text-white rounded-3xl max-w-2xl w-full p-4 sm:p-6 shadow-2xl border-2 border-indigo-400/50 space-y-4">
        {/* ヘッダー */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Swords className="w-5 h-5 text-rose-400" />
            <span className="font-black text-base sm:text-lg">
              {b.isPvp ? '直接対決バトル' : 'モンスターバトル'}
            </span>
          </div>
          <span className="px-3 py-1 rounded-full bg-indigo-800/80 border border-indigo-400/50 text-xs font-black">
            ROUND {b.round} / {b.maxRounds}
          </span>
        </div>

        {/* 対峙エリア */}
        <div className="grid grid-cols-2 gap-3 items-center bg-slate-950/60 rounded-2xl p-3 border border-white/10">
          {/* 左側 */}
          <div className="flex flex-col items-center text-center space-y-1.5">
            <CharPortrait
              characterId={playerA.characterId}
              size="lg"
              isDarkLord={playerA.darkLordTurns > 0}
            />
            <div className="font-black text-sm flex items-center gap-1.5">
              <span>{playerA.name}</span>
              <span className={`px-1.5 rounded text-[10px] font-black ${rankA.badgeClass}`}>
                ⚔{powA}({rankA.rank})
              </span>
            </div>
            <div className="w-full max-w-[160px] space-y-0.5">
              <div className="flex justify-between text-[11px] font-bold text-emerald-300">
                <span>HP</span>
                <span>
                  {statsA.hp} / {statsA.maxHp}
                </span>
              </div>
              <div className="h-2 bg-slate-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-emerald-500 transition-all"
                  style={{ width: `${(statsA.hp / Math.max(1, statsA.maxHp)) * 100}%` }}
                />
              </div>
            </div>
            <div className="text-[10px] text-slate-300">
              AT:{statsA.at} DF:{statsA.df} MG:{statsA.mg} SP:{statsA.sp}
            </div>
            {(atkWeapon || atkArmor) && (
              <div className="text-[10px] text-amber-300 font-bold truncate max-w-full flex items-center gap-1 justify-center">
                {atkWeapon && (
                  <>
                    <span className={`px-1 rounded text-[8px] font-black ${getItemRarity(atkWeapon).badgeClass}`}>
                      {getItemRarity(atkWeapon).label}
                    </span>
                    <span className="truncate">🗡{atkWeapon.name}</span>
                  </>
                )}
              </div>
            )}
          </div>

          {/* 右側 */}
          <div className="flex flex-col items-center text-center space-y-1.5">
            {playerB ? (
              <CharPortrait
                characterId={playerB.characterId}
                size="lg"
                isDarkLord={playerB.darkLordTurns > 0}
              />
            ) : (
              <div className="w-24 h-28 rounded-xl border-2 border-rose-500/70 bg-gradient-to-br from-rose-950 to-slate-900 flex flex-col items-center justify-center shadow-lg">
                <span className="text-4xl">🐉</span>
                <span className="text-[10px] font-black text-rose-300 mt-1">MONSTER</span>
              </div>
            )}
            <div className="font-black text-sm flex items-center gap-1.5">
              <span>{playerB ? playerB.name : b.monster?.name}</span>
              <span className={`px-1.5 rounded text-[10px] font-black ${rankB.badgeClass}`}>
                ⚔{powB}({rankB.rank})
              </span>
            </div>
            <div className="w-full max-w-[160px] space-y-0.5">
              <div className="flex justify-between text-[11px] font-bold text-rose-300">
                <span>HP</span>
                <span>
                  {statsB.hp} / {statsB.maxHp}
                </span>
              </div>
              <div className="h-2 bg-slate-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-rose-500 transition-all"
                  style={{ width: `${(statsB.hp / Math.max(1, statsB.maxHp)) * 100}%` }}
                />
              </div>
            </div>
            <div className="text-[10px] text-slate-300">
              AT:{statsB.at} DF:{statsB.df} MG:{statsB.mg} SP:{statsB.sp}
            </div>
          </div>
        </div>

        {/* 直近ログ */}
        {b.logs.length > 0 && (
          <div className="bg-slate-800/80 rounded-xl p-2.5 text-xs space-y-1 max-h-24 overflow-y-auto border border-white/10">
            {b.logs.slice(-3).map((l, idx) => (
              <div key={idx} className="text-sky-100">
                <span className="text-amber-400 font-bold">[R{l.round}]</span> {l.note}
                {l.damageToDefender > 0 && (
                  <span className="text-rose-300 font-bold ml-1">(-{l.damageToDefender}HP)</span>
                )}
                {l.damageToAttacker > 0 && (
                  <span className="text-amber-300 font-bold ml-1">(反撃-{l.damageToAttacker}HP)</span>
                )}
              </div>
            ))}
          </div>
        )}

        {/* 三すくみ相性早見バー */}
        <div className="bg-indigo-950/70 border border-indigo-400/30 rounded-xl px-3 py-1.5 text-[10px] sm:text-[11px] flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-indigo-100">
          <span>
            <strong className="text-rose-300">💥必殺</strong> ＞{' '}
            <strong className="text-sky-300">🛡防御</strong> ＞{' '}
            <strong className="text-blue-200">⚔通常</strong> ＞{' '}
            <strong className="text-amber-300">⚡カウンター</strong> ＞{' '}
            <strong className="text-rose-300">💥必殺</strong>
          </span>
          <span className="text-indigo-400">|</span>
          <span>
            <strong className="text-purple-300">✨魔法</strong>（防御/カウンター貫通・<strong className="text-violet-300">🔮障壁</strong>に弱い）
          </span>
        </div>

        {/* コマンド選択 */}
        {!canControl ? (
          <div className="text-center py-4 text-sm font-bold text-sky-200 animate-pulse">
            {expectedActorName} がコマンドを選択しています…
          </div>
        ) : !isWaitingForDef ? (
          <div className="space-y-2">
            <div className="text-xs font-black text-amber-300 flex items-center gap-1">
              <Zap className="w-4 h-4" />
              {expectedActorName} の攻撃ターン！ コマンドを選択：
            </div>
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  {
                    cmd: 'ATTACK' as BattleAttackCommand,
                    label: '⚔️ 通常攻撃',
                    sub: '安定・相手のカウンターを潰す',
                    cls: 'from-sky-600 to-blue-700 border-sky-400',
                  },
                  {
                    cmd: 'SPECIAL' as BattleAttackCommand,
                    label: '💥 必殺技',
                    sub: '高威力・防御を砕く（カウンター注意）',
                    cls: 'from-rose-600 to-red-700 border-rose-400',
                  },
                  {
                    cmd: 'MAGIC' as BattleAttackCommand,
                    label: `✨ ${atkSpell?.name ?? '魔力弾'}`,
                    sub: 'MG依存・防御やカウンターを貫通',
                    cls: 'from-purple-600 to-indigo-700 border-purple-400',
                  },
                  {
                    cmd: 'FLEE' as BattleAttackCommand,
                    label: '💨 逃走',
                    sub: 'SP依存でバトルを離脱',
                    cls: 'from-slate-600 to-slate-700 border-slate-400',
                  },
                ]
              ).map((item) => (
                <button
                  key={item.cmd}
                  type="button"
                  onClick={() =>
                    onDispatch({
                      type: 'BATTLE_ATTACK_CMD',
                      playerId: expectedActorId,
                      command: item.cmd,
                    })
                  }
                  className={`p-3 rounded-2xl bg-gradient-to-br ${item.cls} border text-left hover:brightness-110 transition active:scale-95`}
                >
                  <div className="font-black text-sm">{item.label}</div>
                  <div className="text-[10px] text-white/80 mt-0.5">{item.sub}</div>
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="space-y-2">
            <div className="text-xs font-black text-sky-300 flex items-center gap-1">
              <Shield className="w-4 h-4" />
              {expectedActorName} の防御ターン！
              {!b.isPvp && (
                <span className="ml-1 px-2 py-0.5 rounded bg-rose-600/80 text-white">
                  敵の気配：{b.pendingAtkCmd === 'MAGIC' ? '魔法の気配…！' : b.pendingAtkCmd === 'SPECIAL' ? '大技の構え…！' : '通常攻撃の構え'}
                </span>
              )}
            </div>
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  {
                    cmd: 'DEFEND' as BattleDefenseCommand,
                    label: '🛡 防御',
                    sub: '通常攻撃を大幅軽減',
                    cls: 'from-sky-600 to-cyan-700 border-sky-400',
                  },
                  {
                    cmd: 'COUNTER' as BattleDefenseCommand,
                    label: '⚡ カウンター',
                    sub: '必殺技を倍返し！（通常攻撃に弱い）',
                    cls: 'from-amber-600 to-orange-700 border-amber-400',
                  },
                  {
                    cmd: 'BARRIER' as BattleDefenseCommand,
                    label: `🔮 ${defSpell?.name ?? '魔法障壁'}`,
                    sub: '攻撃魔法を軽減＆反射！',
                    cls: 'from-purple-600 to-violet-700 border-purple-400',
                  },
                  {
                    cmd: 'SURRENDER' as BattleDefenseCommand,
                    label: '🏳 降参',
                    sub: 'バトルを終了する',
                    cls: 'from-slate-600 to-slate-700 border-slate-400',
                  },
                ]
              ).map((item) => (
                <button
                  key={item.cmd}
                  type="button"
                  onClick={() =>
                    onDispatch({
                      type: 'BATTLE_DEFENSE_CMD',
                      playerId: expectedActorId,
                      command: item.cmd,
                    })
                  }
                  className={`p-3 rounded-2xl bg-gradient-to-br ${item.cls} border text-left hover:brightness-110 transition active:scale-95`}
                >
                  <div className="font-black text-sm flex items-center gap-1">
                    {item.cmd === 'BARRIER' && <Sparkles className="w-3.5 h-3.5" />}
                    {item.label}
                  </div>
                  <div className="text-[10px] text-white/80 mt-0.5">{item.sub}</div>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
