import React, { useEffect, useRef, useState } from 'react';
import { Eye, Minimize2, Shield, Sparkles, Swords, Zap } from 'lucide-react';
import { soundEngine } from '../../audio/soundEngine';
import { PRANK_TITLES } from '../../data/characters';
import { JOBS } from '../../data/jobs';
import { MONSTERS } from '../../data/monsters';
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
  getScaledMonsterLevelDisplay,
  previewEquipmentPurchase,
} from '../../engine/rpg';
import {
  BattleAttackCommand,
  BattleDefenseCommand,
  GameAction,
  GameState,
} from '../../types/game';
import { CharPortrait } from '../CharPortrait';
import {
  CharacterPixelSprite,
  CoffinPixelSprite,
  MonsterPixelSprite,
} from '../PixelSprites';

const ATK_CMD_LABEL: Record<BattleAttackCommand, string> = {
  ATTACK: '⚔️ たたかう',
  SPECIAL: '💥 必殺とくぎ',
  MAGIC: '✨ じゅもん',
  FLEE: '💨 にげる',
};

const DEF_CMD_LABEL: Record<BattleDefenseCommand, string> = {
  DEFEND: '🛡 ぼうぎょ',
  COUNTER: '⚡ カウンター',
  BARRIER: '🔮 バリア',
  SURRENDER: '🏳 こうさん',
};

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
  const [clashStage, setClashStage] = useState<'IDLE' | 'LUNGE' | 'IMPACT'>('IDLE');
  const [clashKey, setClashKey] = useState(0);
  const [spectatorMinimized, setSpectatorMinimized] = useState(false);
  const lastSeenBattleLogsRef = useRef<number>(0);
  const lastResultKoRef = useRef<string | null>(null);

  const activeBattleLogCount =
    state.phase === 'BATTLE' && state.battle ? state.battle.logs.length : 0;
  const latestBattleLog =
    state.phase === 'BATTLE' && state.battle && activeBattleLogCount > 0
      ? state.battle.logs[activeBattleLogCount - 1]
      : null;
  const battleSessionKey = state.battle
    ? `${state.battle.attackerId}_${state.battle.defenderId}_${state.battle.isPvp}`
    : '';

  useEffect(() => {
    lastSeenBattleLogsRef.current = 0;
    setClashStage('IDLE');
    setSpectatorMinimized(false);
  }, [battleSessionKey]);

  useEffect(() => {
    if (
      state.phase !== 'BATTLE' &&
      state.phase !== 'BATTLE_RESULT' &&
      state.phase !== 'PVP_REWARD' &&
      state.phase !== 'PVP_REWARD_RESULT'
    ) {
      setSpectatorMinimized(false);
    }
  }, [state.phase]);

  const renderSpectatorBadgeAndMinimize = () => (
    <div className="flex items-center gap-1.5 shrink-0">
      <span className="font-dq px-2 py-0.5 rounded-full bg-sky-500/25 border border-sky-400/70 text-[10px] font-black text-sky-200 flex items-center gap-1">
        <Eye className="w-3 h-3" />
        ライブ観戦
      </span>
      <button
        type="button"
        onClick={() => setSpectatorMinimized(true)}
        className="font-dq px-2 py-0.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-white/40 text-[10px] font-bold text-slate-200 flex items-center gap-1 transition"
        title="戦闘ウィンドウを最小化して盤面や株価を見る"
      >
        <Minimize2 className="w-3 h-3" />
        最小化
      </button>
    </div>
  );

  const renderMinimizedRestoreButton = (label: string) => (
    <div className="fixed bottom-16 left-3 z-40">
      <button
        type="button"
        onClick={() => setSpectatorMinimized(false)}
        className="dq-cmd font-dq px-3.5 py-2 rounded-xl bg-gradient-to-r from-indigo-900 to-slate-900 hover:brightness-110 text-amber-200 border-2 border-amber-300 shadow-[0_6px_20px_rgba(0,0,0,0.7)] text-xs font-black flex items-center gap-2 animate-pulse"
      >
        <Swords className="w-4 h-4 text-rose-400" />
        <span>観戦に戻る：{label}</span>
      </button>
    </div>
  );

  useEffect(() => {
    if (state.phase !== 'BATTLE' || !latestBattleLog) {
      setClashStage('IDLE');
      return;
    }
    if (activeBattleLogCount <= lastSeenBattleLogsRef.current) return;
    lastSeenBattleLogsRef.current = activeBattleLogCount;
    setClashKey((k) => k + 1);
    setClashStage('LUNGE');

    const t1 = window.setTimeout(() => {
      setClashStage('IMPACT');
      if (latestBattleLog.damageToAttacker > latestBattleLog.damageToDefender) {
        soundEngine.playCounterSpark();
      } else if (latestBattleLog.isCrit || latestBattleLog.damageToDefender >= 20) {
        soundEngine.playCritImpact();
      }
    }, 380);
    const t2 = window.setTimeout(() => {
      setClashStage('IDLE');
    }, 1350);

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [state.phase, activeBattleLogCount, latestBattleLog]);

  useEffect(() => {
    if (state.phase === 'BATTLE_RESULT' && state.battleResult?.loserInCoffin) {
      const key = `${state.seq}_${state.battleResult.loserId ?? 'ko'}`;
      if (lastResultKoRef.current !== key) {
        lastResultKoRef.current = key;
        soundEngine.playKoCoffin();
      }
    }
  }, [state.phase, state.battleResult, state.seq]);

  // 0-A. バトル決着リザルト画面（急に終わらないための確認画面）
  if (state.phase === 'BATTLE_RESULT' && state.battleResult) {
    const res = state.battleResult;
    const canAck = controlledPlayerIds.includes(res.ackPlayerId);
    const ackPlayer = state.players.find((p) => p.id === res.ackPlayerId);
    const atkP = state.players.find((p) => p.id === res.attackerId);
    const defP = res.isPvp ? state.players.find((p) => p.id === res.defenderId) : null;
    const hasHuman = Boolean((atkP && !atkP.isCpu) || (defP && !defP.isCpu));
    if (!canAck && !hasHuman) return null;
    if (!canAck && spectatorMinimized) {
      return renderMinimizedRestoreButton(`${atkP?.name ?? ''} バトル決着`);
    }
    const isAckWinner = res.winnerId === res.ackPlayerId;
    const winnerPlayer = res.winnerId
      ? state.players.find((p) => p.id === res.winnerId)
      : null;
    const loserPlayer = res.loserId
      ? state.players.find((p) => p.id === res.loserId)
      : null;

    return (
      <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-3">
        <div
          className={`rounded-2xl max-w-md w-full p-6 text-center space-y-4 ${
            res.endedByFlee
              ? 'dq-window'
              : isAckWinner
                ? 'dq-window-gold'
                : 'dq-window border-rose-500'
          }`}
        >
          {!canAck && (
            <div className="flex justify-end">{renderSpectatorBadgeAndMinimize()}</div>
          )}
          <div className="font-dq text-xs font-black tracking-widest uppercase text-amber-300">
            {res.endedByFlee ? 'ESCAPE' : isAckWinner ? 'VICTORY!' : 'DEFEAT...'}
          </div>
          <h2 className="font-dq text-2xl font-black">
            {res.endedByFlee
              ? '💨 戦場から にげだした！'
              : isAckWinner
                ? `🏆 ${res.winnerName} の 勝利！`
                : `⚰ ${res.loserName} は たおれた…`}
          </h2>

          {!res.endedByFlee && (
            <div className="flex items-center justify-center gap-4">
              {winnerPlayer && (isAckWinner || !res.loserInCoffin) && (
                <div className="flex flex-col items-center gap-1">
                  <CharPortrait
                    characterId={winnerPlayer.characterId}
                    jobId={winnerPlayer.jobId}
                    playerColor={winnerPlayer.color}
                    size="lg"
                    animated
                  />
                  <span className="font-dq text-[10px] font-black text-amber-200">
                    🏆 {winnerPlayer.name}
                  </span>
                </div>
              )}

              {res.loserInCoffin && (
                <div className="flex flex-col items-center gap-1 bg-slate-950/80 border-2 border-rose-400/70 rounded-2xl px-4 py-2.5 shadow-inner animate-battle-shake">
                  <CoffinPixelSprite
                    size={isAckWinner ? 54 : 74}
                    ribbonColor={loserPlayer?.color ?? '#ef4444'}
                    floatingSoul
                  />
                  <span className="font-dq text-[11px] font-black text-rose-300">
                    ⚰ {res.loserName} 棺桶入り…
                  </span>
                </div>
              )}
            </div>
          )}

          {res.finalAtkCmd && res.finalDefCmd && !res.endedByFlee && (
            <div className="bg-slate-900/95 rounded-xl px-3 py-2 border-2 border-amber-400/60 space-y-1">
              <div className="font-dq text-[10px] font-black text-amber-300 tracking-wider">
                ⚔️ 決着の瞬間（ファイナルクラッシュ）
              </div>
              <div className="font-dq text-xs font-black text-white flex items-center justify-center gap-1.5 flex-wrap">
                <span className="text-sky-200">
                  {res.finalAttackerName}【{ATK_CMD_LABEL[res.finalAtkCmd]}】
                </span>
                <span className="text-amber-300">VS</span>
                <span className="text-rose-200">
                  {res.finalDefenderName}【{DEF_CMD_LABEL[res.finalDefCmd]}】
                </span>
              </div>
              {res.finalClashLabel && (
                <div className="font-dq text-sm font-black text-amber-300">
                  {res.finalClashLabel}
                  {typeof res.damageToAttacker === 'number' &&
                    res.damageToAttacker > 0 &&
                    `（反撃 -${res.damageToAttacker}!!）`}
                  {typeof res.damageToDefender === 'number' &&
                    res.damageToDefender > 0 &&
                    `（-${res.damageToDefender} ダメージ）`}
                </div>
              )}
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
              className="dq-cmd font-dq w-full py-3 rounded-xl bg-amber-400 hover:brightness-110 text-slate-950 font-black text-sm shadow-lg border-2 border-white flex items-center justify-center gap-1"
            >
              <span className="dq-cursor text-slate-950">▶</span>
              <span>{res.isPvp && !res.endedByFlee ? 'つぎへ（戦利品をえらぶ）' : 'ＯＫ（つぎへすすむ）'}</span>
            </button>
          ) : (
            <div className="font-dq text-xs font-bold text-slate-300">
              {ackPlayer?.name ?? ''} が かくにんしています…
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
    const wP = state.players.find((p) => p.id === sum.winnerId);
    const lP = state.players.find((p) => p.id === sum.loserId);
    const hasHuman = Boolean((wP && !wP.isCpu) || (lP && !lP.isCpu));
    if (!canAck && !hasHuman) return null;
    if (!canAck && spectatorMinimized) {
      return renderMinimizedRestoreButton(`${sum.winnerName} 戦利品結果`);
    }
    const isLoserViewing = sum.ackPlayerId === sum.loserId;

    return (
      <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-3">
        <div
          className={`rounded-2xl max-w-md w-full p-6 text-center space-y-4 ${
            isLoserViewing ? 'dq-window border-rose-500' : 'dq-window-gold'
          }`}
        >
          {!canAck && (
            <div className="flex justify-end">{renderSpectatorBadgeAndMinimize()}</div>
          )}
          <div className="font-dq text-xs font-black tracking-widest text-rose-300">
            {isLoserViewing ? '戦利品を うばわれた…' : '戦利品を かくとく！'}
          </div>
          <h2 className="font-dq text-xl font-black text-amber-200">{sum.title}</h2>
          <p className="font-dq text-sm text-sky-100 bg-slate-900 p-3 rounded-xl border border-white/30">
            {sum.detail}
          </p>
          {canAck ? (
            <button
              type="button"
              onClick={() =>
                onDispatch({ type: 'ACK_PVP_REWARD_RESULT', playerId: sum.ackPlayerId })
              }
              className="dq-cmd font-dq w-full py-3 rounded-xl bg-amber-400 hover:brightness-110 text-slate-950 font-black text-sm shadow-lg border-2 border-white flex items-center justify-center gap-1"
            >
              <span className="dq-cursor text-slate-950">▶</span>
              <span>かくにんした</span>
            </button>
          ) : (
            <div className="font-dq text-xs font-bold text-slate-300">かくにんまち…</div>
          )}
        </div>
      </div>
    );
  }

  if (state.phase === 'PVP_REWARD' && state.pvpRewardWinnerId && state.pvpRewardLoserId) {
    const winner = state.players.find((p) => p.id === state.pvpRewardWinnerId)!;
    const loser = state.players.find((p) => p.id === state.pvpRewardLoserId)!;
    if (!controlledPlayerIds.includes(winner.id) && winner.isCpu && loser.isCpu) return null;
    const canAct = controlledPlayerIds.includes(winner.id);
    const isParticipant =
      controlledPlayerIds.includes(winner.id) || controlledPlayerIds.includes(loser.id);
    if (!isParticipant && spectatorMinimized) {
      return renderMinimizedRestoreButton(`${winner.name} 戦利品選択`);
    }
    const loserShops = state.tileOrder.filter((id) => state.tiles[id].ownerId === loser.id);
    const cashRatio = winner.jobId === 'THIEF' || winner.jobId === 'NINJA' ? 0.35 : 0.25;
    const estCash = Math.min(800, Math.floor(loser.cash * cashRatio));
    const loserWeapon = loser.weaponId ? ITEM_BY_ID[loser.weaponId] : null;
    const loserArmor = loser.armorId ? ITEM_BY_ID[loser.armorId] : null;
    const loserFirstItem = loser.items[0] ? ITEM_BY_ID[loser.items[0]] : null;

    return (
      <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-3">
        <div className="dq-window-gold rounded-2xl max-w-lg w-full p-5 space-y-3.5 max-h-[90vh] overflow-y-auto">
          {!isParticipant && (
            <div className="flex justify-end">{renderSpectatorBadgeAndMinimize()}</div>
          )}
          <div className="text-center border-b border-white/25 pb-2.5">
            <div className="font-dq text-xs font-black text-amber-300 uppercase tracking-widest">
              VICTORY REWARD
            </div>
            <h2 className="font-dq text-xl font-black text-white mt-0.5">
              🏆 {winner.name} の 勝利！ 戦利品をえらぼう
            </h2>
            <p className="font-dq text-xs text-slate-300 mt-0.5">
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
  const isParticipant =
    controlledPlayerIds.includes(b.attackerId) ||
    (b.isPvp && controlledPlayerIds.includes(b.defenderId));
  const hasHuman = Boolean(!playerA.isCpu || (playerB && !playerB.isCpu));
  if (!hasHuman) return null;
  if (!isParticipant && spectatorMinimized) {
    return renderMinimizedRestoreButton(
      `${playerA.name} VS ${playerB?.name ?? b.monster?.name ?? 'モンスター'}`,
    );
  }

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
  const atkSpellA = getAttackSpell(playerA.attackSpellId);
  const defSpellA = getDefenseSpell(playerA.defenseSpellId);
  const defWeaponB = playerB ? getWeapon(playerB.weaponId) : null;
  const defArmorB = playerB ? getArmor(playerB.armorId) : null;
  const atkSpellB = playerB ? getAttackSpell(playerB.attackSpellId) : null;
  const defSpellB = playerB ? getDefenseSpell(playerB.defenseSpellId) : null;
  const powA = calculateCombatPower(playerA);
  const rankA = getPowerRank(powA);
  const powB = playerB
    ? calculateCombatPower(playerB)
    : Math.round(statsB.maxHp * 0.45 + statsB.at * 2.4 + statsB.df * 1.8 + statsB.mg * 2.2 + statsB.sp * 1.4);
  const rankB = getPowerRank(powB);
  const firstTurnId = b.turnOrder[0];
  const monsterRelLabel =
    powA >= powB * 1.15 ? '有利' : powB >= powA * 1.15 ? '強敵!' : '互角';
  const monsterRelCls =
    powA >= powB * 1.15
      ? 'bg-emerald-600/35 border-emerald-400 text-emerald-200'
      : powB >= powA * 1.15
        ? 'bg-rose-600/35 border-rose-400 text-rose-200'
        : 'bg-amber-500/25 border-amber-400 text-amber-200';
  const monsterDef = b.monster ? MONSTERS.find((m) => m.id === b.monster?.defId) : undefined;
  const enemyLevel = playerB
    ? playerB.level
    : getScaledMonsterLevelDisplay(monsterDef?.tier ?? 1, state.turn);

  const latestDmgToA = latestBattleLog
    ? latestBattleLog.defenderId === playerA.id
      ? latestBattleLog.damageToDefender
      : latestBattleLog.attackerId === playerA.id
        ? latestBattleLog.damageToAttacker
        : 0
    : 0;
  const latestDmgToB = latestBattleLog
    ? latestBattleLog.defenderId === b.defenderId
      ? latestBattleLog.damageToDefender
      : latestBattleLog.attackerId === b.defenderId
        ? latestBattleLog.damageToAttacker
        : 0
    : 0;
  const latestAttackerIsA = latestBattleLog?.attackerId === playerA.id;
  const isCounterReverse = Boolean(
    latestBattleLog && latestBattleLog.damageToAttacker > latestBattleLog.damageToDefender,
  );
  const latestAtkActorName = latestBattleLog
    ? latestBattleLog.attackerId === playerA.id
      ? playerA.name
      : (playerB?.name ?? b.monster?.name ?? '')
    : '';
  const latestDefActorName = latestBattleLog
    ? latestBattleLog.defenderId === playerA.id
      ? playerA.name
      : (playerB?.name ?? b.monster?.name ?? '')
    : '';

  const renderStatChips = (
    mine: typeof statsA,
    other: typeof statsB,
  ) => {
    const items: { key: keyof typeof statsA; label: string; icon: string; tone: string }[] = [
      { key: 'at', label: 'こうげき', icon: '⚔', tone: 'text-rose-200' },
      { key: 'df', label: 'しゅび', icon: '🛡', tone: 'text-sky-200' },
      { key: 'mg', label: 'まりょく', icon: '✨', tone: 'text-purple-200' },
      { key: 'sp', label: 'すばやさ', icon: '💨', tone: 'text-amber-200' },
    ];
    return (
      <div className="grid grid-cols-2 gap-1.5 w-full">
        {items.map((st) => {
          const val = mine[st.key];
          const oppVal = other[st.key];
          const isHigher = val > oppVal;
          return (
            <div
              key={st.key}
              className={`rounded-lg px-2 py-1 border flex items-center justify-between gap-1 ${
                isHigher
                  ? 'bg-emerald-950/75 border-emerald-400/80 shadow-[inset_0_0_8px_rgba(16,185,129,0.22)]'
                  : 'bg-slate-900/95 border-white/25'
              }`}
            >
              <span className={`font-dq text-[10px] sm:text-[11px] font-bold ${st.tone}`}>
                {st.icon}
                {st.label}
              </span>
              <span className="font-dq text-xs sm:text-sm font-black tabular-nums text-white flex items-center gap-0.5">
                {val}
                {isHigher && <span className="text-[10px] text-emerald-300">▲</span>}
              </span>
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4">
      <div className="dq-window rounded-2xl max-w-2xl w-full p-3.5 sm:p-5 space-y-3 max-h-[95vh] overflow-y-auto">
        {/* 上部ヘッダー */}
        <div className="flex items-center justify-between gap-2 border-b border-white/25 pb-2">
          <div className="flex items-center gap-2 min-w-0">
            <Swords className="w-5 h-5 text-amber-300 shrink-0" />
            <span className="font-dq font-black text-base sm:text-lg text-amber-300 truncate">
              {b.isPvp ? '直接対決バトル！' : `${b.monster?.name} が あらわれた！`}
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {!isParticipant && renderSpectatorBadgeAndMinimize()}
            <span className="font-dq px-2.5 py-0.5 rounded bg-slate-900 border border-white/50 text-xs font-black text-sky-300">
              ROUND {b.round} / {b.maxRounds}
            </span>
          </div>
        </div>

        {/* 王道ドラクエ風 戦場ビューポート */}
        <div className="relative rounded-xl border-2 border-white/75 overflow-hidden bg-gradient-to-b from-indigo-950 via-slate-900 to-emerald-950 p-3">
          {/* 地面ライン */}
          <div className="absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-emerald-950 via-emerald-900/60 to-transparent pointer-events-none" />

          {/* 攻防クラッシュ演出オーバーレイ（攻撃VS防御＋斬撃/魔法/カウンター雷＋ダメージポップ） */}
          {latestBattleLog && clashStage !== 'IDLE' && (
            <div
              key={`clash_fx_${clashKey}`}
              className="pointer-events-none absolute inset-x-2 top-2 z-30 flex flex-col items-center gap-1"
            >
              <div className="animate-dq-clash-banner rounded-xl bg-slate-950/92 border-2 border-amber-300 px-3 py-1 shadow-[0_6px_18px_rgba(0,0,0,0.85)] text-center">
                <div className="font-dq text-[10px] sm:text-xs font-black text-white flex items-center justify-center gap-1.5 flex-wrap">
                  <span className="text-sky-200">
                    {latestAtkActorName}【{latestBattleLog.spellName ? `✨${latestBattleLog.spellName}` : ATK_CMD_LABEL[latestBattleLog.atkCmd]}】
                  </span>
                  <span className="text-amber-300">VS</span>
                  <span className="text-rose-200">
                    {latestDefActorName}【{DEF_CMD_LABEL[latestBattleLog.defCmd]}】
                  </span>
                </div>
                {latestBattleLog.clashLabel && (
                  <div
                    className={`font-dq text-xs sm:text-sm font-black mt-0.5 ${
                      isCounterReverse ? 'text-amber-300' : 'text-emerald-300'
                    }`}
                  >
                    {latestBattleLog.clashLabel}
                  </div>
                )}
              </div>

              {clashStage === 'IMPACT' && (
                <div className="animate-dq-slash flex items-center justify-center">
                  {isCounterReverse ? (
                    <svg width="86" height="44" viewBox="0 0 86 44" className="drop-shadow-[0_0_12px_rgba(251,191,36,0.95)]">
                      <polygon
                        points="48,2 24,22 40,22 28,42 62,18 44,18"
                        fill="#fde047"
                        stroke="#ef4444"
                        strokeWidth="2.5"
                      />
                    </svg>
                  ) : latestBattleLog.atkCmd === 'MAGIC' ? (
                    <svg width="86" height="44" viewBox="0 0 86 44" className="drop-shadow-[0_0_12px_rgba(192,132,252,0.95)]">
                      <circle cx="43" cy="22" r="16" fill="none" stroke="#e879f9" strokeWidth="3" strokeDasharray="6 3" />
                      <polygon points="43,4 48,17 62,22 48,27 43,40 38,27 24,22 38,17" fill="#f0abfc" />
                    </svg>
                  ) : (
                    <svg width="86" height="44" viewBox="0 0 86 44" className="drop-shadow-[0_0_10px_rgba(255,255,255,0.9)]">
                      <path d="M12 36 Q42 18 74 6" stroke="#ffffff" strokeWidth="4" fill="none" strokeLinecap="round" />
                      <path d="M18 8 Q46 22 70 36" stroke="#fbbf24" strokeWidth="3.5" fill="none" strokeLinecap="round" />
                    </svg>
                  )}
                </div>
              )}
            </div>
          )}

          {!b.isPvp && b.monster ? (
            /* モンスター戦：中央に大型ドットモンスター＋右上に敵ステータス、左下に自分 */
            <div className="relative z-10 grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
              {/* 自分側ステータス＋キャラ */}
              <div
                className={`relative sm:col-span-6 dq-window rounded-xl p-2.5 flex items-start gap-2.5 order-2 sm:order-1 transition-transform duration-200 ${
                  clashStage === 'LUNGE' && latestAttackerIsA
                    ? 'translate-x-2 -translate-y-1'
                    : clashStage === 'IMPACT' && latestDmgToA > 0
                      ? 'animate-battle-shake ring-2 ring-rose-400 bg-rose-950/40'
                      : ''
                }`}
              >
                {clashStage === 'IMPACT' && latestDmgToA > 0 && (
                  <div className="animate-dq-dmg-pop pointer-events-none absolute -top-4 left-4 z-30 px-2.5 py-0.5 rounded-full bg-rose-600 border-2 border-white font-dq font-black text-sm text-white shadow-lg">
                    {isCounterReverse && latestAttackerIsA ? '⚡倍返し ' : ''}-{latestDmgToA}!
                  </div>
                )}
                <div className="flex flex-col items-center gap-1 shrink-0">
                  {statsA.hp <= 0 ? (
                    <CoffinPixelSprite size={48} ribbonColor={playerA.color} floatingSoul />
                  ) : (
                    <CharacterPixelSprite
                      characterId={playerA.characterId}
                      jobId={playerA.jobId}
                      playerColor={playerA.color}
                      isDarkLord={playerA.darkLordTurns > 0}
                      animated
                      size={54}
                    />
                  )}
                  <span className="font-dq text-[10px] px-1.5 py-0.5 rounded bg-slate-900 border border-white/30 text-sky-200">
                    {JOBS[playerA.jobId].name}
                  </span>
                </div>
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex items-center gap-1 flex-wrap">
                    <span className="font-dq font-black text-xs sm:text-sm text-white truncate">
                      {playerA.name}
                    </span>
                    <span className="font-dq px-1.5 rounded bg-amber-400/20 border border-amber-300 text-[10px] text-amber-200">
                      Lv.{playerA.level}
                    </span>
                    <span className={`font-dq px-1.5 rounded text-[10px] font-black ${rankA.badgeClass}`}>
                      ⚔{powA}[{rankA.rank}]
                    </span>
                    {firstTurnId === playerA.id && (
                      <span className="font-dq px-1 rounded bg-sky-500/30 border border-sky-300 text-[9px] text-sky-200">
                        ⚡先攻
                      </span>
                    )}
                  </div>
                  <div className="space-y-0.5">
                    <div className="flex justify-between items-center text-xs font-dq font-black text-emerald-300">
                      <span>HP</span>
                      <span className="tabular-nums text-sm">
                        {statsA.hp} / {statsA.maxHp}
                      </span>
                    </div>
                    <div className="h-2.5 bg-slate-900 rounded-full overflow-hidden border border-white/35">
                      <div
                        className="h-full bg-emerald-400 transition-all"
                        style={{ width: `${(statsA.hp / Math.max(1, statsA.maxHp)) * 100}%` }}
                      />
                    </div>
                  </div>
                  {renderStatChips(statsA, statsB)}
                  {(atkWeapon || atkArmor) && (
                    <div className="text-[10px] text-amber-200 font-bold flex flex-wrap items-center gap-1.5">
                      {atkWeapon && (
                        <span className="inline-flex items-center gap-0.5 truncate">
                          <span className={`px-1 rounded text-[8px] font-black ${getItemRarity(atkWeapon).badgeClass}`}>
                            {getItemRarity(atkWeapon).label}
                          </span>
                          🗡{atkWeapon.name}
                        </span>
                      )}
                      {atkArmor && (
                        <span className="inline-flex items-center gap-0.5 truncate text-sky-200">
                          🛡{atkArmor.name}
                        </span>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* 中央〜右：モンスター立ち絵＋敵ステータス */}
              <div className="sm:col-span-6 flex flex-col items-center order-1 sm:order-2 space-y-1.5">
                <div className="dq-window rounded-xl px-3 py-2 w-full space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
                      <span className="font-dq font-black text-sm text-rose-200 truncate">
                        {b.monster.name}
                      </span>
                      <span className="font-dq px-1 rounded bg-rose-500/25 border border-rose-400 text-[10px] text-rose-200 shrink-0">
                        Lv.{enemyLevel}
                      </span>
                      <span className={`font-dq px-1 rounded text-[10px] font-black shrink-0 ${rankB.badgeClass}`}>
                        ⚔{powB}[{rankB.rank}]
                      </span>
                      <span className={`font-dq px-1 rounded border text-[9px] font-black shrink-0 ${monsterRelCls}`}>
                        {monsterRelLabel}
                      </span>
                    </div>
                    <span className="font-dq text-xs sm:text-sm font-black tabular-nums text-rose-300 shrink-0">
                      HP {statsB.hp}/{statsB.maxHp}
                    </span>
                  </div>
                  <div className="w-full h-2.5 bg-slate-900 rounded-full overflow-hidden border border-white/40">
                    <div
                      className="h-full bg-rose-500 transition-all"
                      style={{ width: `${(statsB.hp / Math.max(1, statsB.maxHp)) * 100}%` }}
                    />
                  </div>
                  <div className="grid grid-cols-4 gap-1 text-center font-dq text-[10px] font-black">
                    <span className="bg-slate-900 rounded py-0.5 border border-white/20 text-rose-200">
                      AT {statsB.at}
                    </span>
                    <span className="bg-slate-900 rounded py-0.5 border border-white/20 text-sky-200">
                      DF {statsB.df}
                    </span>
                    <span className="bg-slate-900 rounded py-0.5 border border-white/20 text-purple-200">
                      MG {statsB.mg}
                    </span>
                    <span className="bg-slate-900 rounded py-0.5 border border-white/20 text-amber-200">
                      SP {statsB.sp}
                    </span>
                  </div>
                </div>
                <div
                  key={`mon_hit_${b.logs.length}`}
                  className={`relative py-1 flex flex-col items-center transition-transform duration-200 ${
                    clashStage === 'LUNGE' && !latestAttackerIsA
                      ? '-translate-x-2 translate-y-1'
                      : clashStage === 'IMPACT' && latestDmgToB > 0
                        ? 'animate-battle-shake'
                        : ''
                  }`}
                >
                  {clashStage === 'IMPACT' && latestDmgToB > 0 && (
                    <div className="animate-dq-dmg-pop pointer-events-none absolute -top-2 z-30 px-2.5 py-0.5 rounded-full bg-amber-400 border-2 border-white font-dq font-black text-base text-slate-950 shadow-lg">
                      {latestBattleLog?.isCrit ? '⚡かいしん ' : ''}-{latestDmgToB}!
                    </div>
                  )}
                  <MonsterPixelSprite
                    monsterId={b.monster.defId}
                    size={98}
                    className={`drop-shadow-[0_8px_12px_rgba(0,0,0,0.85)] ${
                      clashStage === 'IMPACT' && latestDmgToB > 0 ? 'brightness-150' : ''
                    }`}
                  />
                  <div className="w-24 h-3 rounded-full bg-black/55 -mt-2" />
                </div>
              </div>
            </div>
          ) : (
            /* PvP直接対決：双方の見やすいドラクエ風ステータスウィンドウ＋対峙スプライト */
            <div className="relative z-10 grid grid-cols-1 sm:grid-cols-2 gap-3 items-stretch">
              {/* プレイヤーA（先攻・仕掛側） */}
              <div
                className={`relative dq-window rounded-xl p-2.5 sm:p-3 flex flex-col gap-2 transition-transform duration-200 ${
                  atkActorId === playerA.id ? 'border-amber-300 ring-2 ring-amber-400/40' : ''
                } ${
                  clashStage === 'LUNGE' && latestAttackerIsA
                    ? 'translate-x-2'
                    : clashStage === 'IMPACT' && latestDmgToA > 0
                      ? 'animate-battle-shake ring-2 ring-rose-400 bg-rose-950/40'
                      : ''
                }`}
              >
                {clashStage === 'IMPACT' && latestDmgToA > 0 && (
                  <div className="animate-dq-dmg-pop pointer-events-none absolute -top-3 right-2 z-30 px-2.5 py-0.5 rounded-full bg-rose-600 border-2 border-white font-dq font-black text-sm text-white shadow-lg">
                    {isCounterReverse && latestAttackerIsA ? '⚡倍返し ' : latestBattleLog?.isCrit && !latestAttackerIsA ? '⚡かいしん ' : ''}-{latestDmgToA}!
                  </div>
                )}
                <div className="flex items-center gap-2.5">
                  <div
                    className="rounded-xl p-1 border border-white/40 bg-slate-900/80 shrink-0"
                    style={{ boxShadow: `0 0 12px ${playerA.color}44` }}
                  >
                    {statsA.hp <= 0 ? (
                      <CoffinPixelSprite size={48} ribbonColor={playerA.color} floatingSoul />
                    ) : (
                      <CharacterPixelSprite
                        characterId={playerA.characterId}
                        jobId={playerA.jobId}
                        playerColor={playerA.color}
                        isDarkLord={playerA.darkLordTurns > 0}
                        animated
                        size={56}
                      />
                    )}
                  </div>
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center gap-1 flex-wrap">
                      <span className="font-dq font-black text-sm text-white truncate">
                        {playerA.name}
                      </span>
                      <span className="font-dq px-1.5 py-0.2 rounded bg-amber-400/20 border border-amber-300 text-[10px] text-amber-200 font-black">
                        Lv.{playerA.level}
                      </span>
                      {firstTurnId === playerA.id && (
                        <span className="font-dq px-1.5 rounded bg-sky-500/30 border border-sky-300 text-[9px] text-sky-200 font-black">
                          ⚡先攻
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="font-dq text-[10px] px-1.5 py-0.5 rounded bg-slate-900 border border-white/30 text-sky-200">
                        {JOBS[playerA.jobId].name}
                      </span>
                      <span className={`font-dq px-1.5 py-0.5 rounded text-[10px] font-black ${rankA.badgeClass}`}>
                        ⚔戦闘力 {powA}[{rankA.rank}]
                      </span>
                    </div>
                  </div>
                </div>

                {/* HPバー */}
                <div className="space-y-0.5">
                  <div className="font-dq flex justify-between items-center text-xs font-black text-emerald-300">
                    <span>HP</span>
                    <span className="text-sm sm:text-base tabular-nums">
                      {statsA.hp} / {statsA.maxHp}
                    </span>
                  </div>
                  <div className="h-3 bg-slate-900 rounded-full overflow-hidden border border-white/40">
                    <div
                      className="h-full bg-gradient-to-r from-emerald-500 to-lime-400 transition-all"
                      style={{ width: `${(statsA.hp / Math.max(1, statsA.maxHp)) * 100}%` }}
                    />
                  </div>
                </div>

                {/* 4大ステータス比較チップ */}
                {renderStatChips(statsA, statsB)}

                {/* 装備一覧 */}
                <div className="text-[10px] text-slate-200 bg-slate-900/90 border border-white/20 rounded-lg px-2 py-1 flex flex-wrap gap-x-2.5 gap-y-0.5">
                  <span className="text-amber-200 truncate">
                    🗡 {atkWeapon ? atkWeapon.name : '素手'}
                  </span>
                  <span className="text-sky-200 truncate">
                    🛡 {atkArmor ? atkArmor.name : '普段着'}
                  </span>
                  <span className="text-purple-200 truncate">
                    ✨ {atkSpellA ? atkSpellA.name : '魔力弾'}
                  </span>
                  <span className="text-indigo-200 truncate">
                    🔮 {defSpellA ? defSpellA.name : '基本障壁'}
                  </span>
                </div>
              </div>

              {/* プレイヤーB（迎撃側） */}
              {playerB && (
                <div
                  className={`relative dq-window rounded-xl p-2.5 sm:p-3 flex flex-col gap-2 transition-transform duration-200 ${
                    atkActorId === playerB.id ? 'border-amber-300 ring-2 ring-amber-400/40' : ''
                  } ${
                    clashStage === 'LUNGE' && !latestAttackerIsA
                      ? '-translate-x-2'
                      : clashStage === 'IMPACT' && latestDmgToB > 0
                        ? 'animate-battle-shake ring-2 ring-rose-400 bg-rose-950/40'
                        : ''
                  }`}
                >
                  {clashStage === 'IMPACT' && latestDmgToB > 0 && (
                    <div className="animate-dq-dmg-pop pointer-events-none absolute -top-3 left-2 z-30 px-2.5 py-0.5 rounded-full bg-amber-400 border-2 border-white font-dq font-black text-sm text-slate-950 shadow-lg">
                      {isCounterReverse && !latestAttackerIsA ? '⚡倍返し ' : latestBattleLog?.isCrit && latestAttackerIsA ? '⚡かいしん ' : ''}-{latestDmgToB}!
                    </div>
                  )}
                  <div className="flex items-center gap-2.5">
                    <div
                      className="rounded-xl p-1 border border-white/40 bg-slate-900/80 shrink-0"
                      style={{ boxShadow: `0 0 12px ${playerB.color}44` }}
                    >
                      {statsB.hp <= 0 ? (
                        <CoffinPixelSprite size={48} ribbonColor={playerB.color} floatingSoul />
                      ) : (
                        <CharacterPixelSprite
                          characterId={playerB.characterId}
                          jobId={playerB.jobId}
                          playerColor={playerB.color}
                          isDarkLord={playerB.darkLordTurns > 0}
                          animated
                          size={56}
                        />
                      )}
                    </div>
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center gap-1 flex-wrap">
                        <span className="font-dq font-black text-sm text-white truncate">
                          {playerB.name}
                        </span>
                        <span className="font-dq px-1.5 py-0.2 rounded bg-amber-400/20 border border-amber-300 text-[10px] text-amber-200 font-black">
                          Lv.{playerB.level}
                        </span>
                        {firstTurnId === playerB.id && (
                          <span className="font-dq px-1.5 rounded bg-sky-500/30 border border-sky-300 text-[9px] text-sky-200 font-black">
                            ⚡先攻
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-dq text-[10px] px-1.5 py-0.5 rounded bg-slate-900 border border-white/30 text-rose-200">
                          {JOBS[playerB.jobId].name}
                        </span>
                        <span className={`font-dq px-1.5 py-0.5 rounded text-[10px] font-black ${rankB.badgeClass}`}>
                          ⚔戦闘力 {powB}[{rankB.rank}]
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-0.5">
                    <div className="font-dq flex justify-between items-center text-xs font-black text-rose-300">
                      <span>HP</span>
                      <span className="text-sm sm:text-base tabular-nums">
                        {statsB.hp} / {statsB.maxHp}
                      </span>
                    </div>
                    <div className="h-3 bg-slate-900 rounded-full overflow-hidden border border-white/40">
                      <div
                        className="h-full bg-gradient-to-r from-rose-500 to-orange-400 transition-all"
                        style={{ width: `${(statsB.hp / Math.max(1, statsB.maxHp)) * 100}%` }}
                      />
                    </div>
                  </div>

                  {renderStatChips(statsB, statsA)}

                  <div className="text-[10px] text-slate-200 bg-slate-900/90 border border-white/20 rounded-lg px-2 py-1 flex flex-wrap gap-x-2.5 gap-y-0.5">
                    <span className="text-amber-200 truncate">
                      🗡 {defWeaponB ? defWeaponB.name : '素手'}
                    </span>
                    <span className="text-sky-200 truncate">
                      🛡 {defArmorB ? defArmorB.name : '普段着'}
                    </span>
                    <span className="text-purple-200 truncate">
                      ✨ {atkSpellB ? atkSpellB.name : '魔力弾'}
                    </span>
                    <span className="text-indigo-200 truncate">
                      🔮 {defSpellB ? defSpellB.name : '基本障壁'}
                    </span>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* ドラクエ風 メッセージウィンドウ */}
        <div className="dq-window rounded-xl p-2.5 text-xs space-y-1 max-h-24 overflow-y-auto">
          {b.logs.length === 0 ? (
            <div className="font-dq text-white">
              ▶ {b.isPvp ? `${playerB?.name} と バトルになった！` : `${b.monster?.name} が しょうぶを いどんできた！`}
            </div>
          ) : (
            b.logs.slice(-3).map((l, idx) => (
              <div key={idx} className="font-dq text-slate-100 leading-relaxed">
                <span className="text-amber-300 font-bold">[R{l.round}]</span>{' '}
                <span className="inline-block px-1 py-0.2 rounded bg-slate-900 border border-white/25 text-[10px] text-sky-200 mr-1">
                  {ATK_CMD_LABEL[l.atkCmd]} VS {DEF_CMD_LABEL[l.defCmd]}
                </span>
                {l.clashLabel && (
                  <span className="inline-block px-1 py-0.2 rounded bg-amber-400/20 border border-amber-300/60 text-[10px] font-black text-amber-300 mr-1">
                    {l.clashLabel}
                  </span>
                )}
                <span>{l.note}</span>
                {l.damageToDefender > 0 && (
                  <span className="text-rose-300 font-bold ml-1">(-{l.damageToDefender}!)</span>
                )}
                {l.damageToAttacker > 0 && (
                  <span className="text-amber-300 font-bold ml-1">(反撃 -{l.damageToAttacker}!)</span>
                )}
              </div>
            ))
          )}
        </div>

        {/* 三すくみ相性早見バー */}
        <div className="bg-slate-900 border border-white/30 rounded-lg px-3 py-1.5 text-[10px] sm:text-[11px] flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 text-slate-200">
          <span>
            <strong className="text-rose-300">💥必殺</strong> ＞{' '}
            <strong className="text-sky-300">🛡防御</strong> ＞{' '}
            <strong className="text-blue-200">⚔たたかう</strong> ＞{' '}
            <strong className="text-amber-300">⚡カウンター</strong> ＞{' '}
            <strong className="text-rose-300">💥必殺</strong>
          </span>
          <span className="text-slate-500">|</span>
          <span>
            <strong className="text-purple-300">✨じゅもん</strong>（防御/カウンター貫通・<strong className="text-violet-300">🔮バリア</strong>に弱い）
          </span>
        </div>

        {/* コマンドウィンドウ（▶ カーソル付き） */}
        {!canControl ? (
          <div className="font-dq text-center py-4 text-sm font-bold text-amber-200 animate-pulse">
            ▶ {expectedActorName} は コマンドを えらんでいる…
          </div>
        ) : !isWaitingForDef ? (
          <div className="space-y-2">
            <div className="font-dq text-xs font-black text-amber-300 flex items-center gap-1">
              <Zap className="w-4 h-4" />
              {expectedActorName} の こうげき！ コマンドを えらぼう：
            </div>
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  {
                    cmd: 'ATTACK' as BattleAttackCommand,
                    label: '⚔️ たたかう',
                    sub: '安定・相手のカウンターを潰す',
                    cls: 'from-sky-900 to-slate-900 border-sky-400',
                  },
                  {
                    cmd: 'SPECIAL' as BattleAttackCommand,
                    label: '💥 必殺とくぎ',
                    sub: '大威力・防御を砕く（反撃注意）',
                    cls: 'from-rose-900 to-slate-900 border-rose-400',
                  },
                  {
                    cmd: 'MAGIC' as BattleAttackCommand,
                    label: `✨ ${atkSpell?.name ?? 'メラ・魔力弾'}`,
                    sub: 'MG依存・防御やカウンターを貫通',
                    cls: 'from-purple-900 to-slate-900 border-purple-400',
                  },
                  {
                    cmd: 'FLEE' as BattleAttackCommand,
                    label: '💨 にげる',
                    sub: 'SP依存でバトルを離脱',
                    cls: 'from-slate-800 to-slate-900 border-slate-400',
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
                  className={`dq-cmd p-2.5 rounded-xl bg-gradient-to-br ${item.cls} border-2 text-left hover:brightness-125 transition active:scale-95`}
                >
                  <div className="font-dq font-black text-sm flex items-center gap-1 text-white">
                    <span className="dq-cursor">▶</span>
                    <span>{item.label}</span>
                  </div>
                  <div className="text-[10px] text-slate-300 mt-0.5 pl-4">{item.sub}</div>
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="space-y-2">
            <div className="font-dq text-xs font-black text-sky-300 flex items-center gap-1 flex-wrap">
              <Shield className="w-4 h-4" />
              <span>{expectedActorName} の ぼうぎょターン！</span>
              {!b.isPvp && (
                <span className="ml-1 px-2 py-0.5 rounded bg-rose-700 border border-rose-300 text-white">
                  敵の気配：{b.pendingAtkCmd === 'MAGIC' ? 'じゅもんの気配…！' : b.pendingAtkCmd === 'SPECIAL' ? '大技の構え…！' : '通常攻撃の構え'}
                </span>
              )}
            </div>
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  {
                    cmd: 'DEFEND' as BattleDefenseCommand,
                    label: '🛡 ぼうぎょ',
                    sub: '通常攻撃を大幅軽減',
                    cls: 'from-sky-900 to-slate-900 border-sky-400',
                  },
                  {
                    cmd: 'COUNTER' as BattleDefenseCommand,
                    label: '⚡ カウンター',
                    sub: '必殺技を倍返し！（通常攻撃に弱い）',
                    cls: 'from-amber-900 to-slate-900 border-amber-400',
                  },
                  {
                    cmd: 'BARRIER' as BattleDefenseCommand,
                    label: `🔮 ${defSpell?.name ?? 'マジックバリア'}`,
                    sub: '攻撃呪文を軽減＆反射！',
                    cls: 'from-purple-900 to-slate-900 border-purple-400',
                  },
                  {
                    cmd: 'SURRENDER' as BattleDefenseCommand,
                    label: '🏳 こうさん',
                    sub: 'バトルを終了する',
                    cls: 'from-slate-800 to-slate-900 border-slate-400',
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
                  className={`dq-cmd p-2.5 rounded-xl bg-gradient-to-br ${item.cls} border-2 text-left hover:brightness-125 transition active:scale-95`}
                >
                  <div className="font-dq font-black text-sm flex items-center gap-1 text-white">
                    <span className="dq-cursor">▶</span>
                    {item.cmd === 'BARRIER' && <Sparkles className="w-3.5 h-3.5" />}
                    <span>{item.label}</span>
                  </div>
                  <div className="text-[10px] text-slate-300 mt-0.5 pl-4">{item.sub}</div>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
