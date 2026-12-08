import React, { useEffect, useRef, useState } from 'react';
import {
  Backpack,
  Coins,
  Crown,
  Eye,
  Flame,
  Flag,
  Gift,
  Minimize2,
  Shield,
  SkipForward,
  Skull,
  Sparkles,
  Store,
  Sword,
  Swords,
  Tag,
  Trophy,
  Wind,
  Zap,
} from 'lucide-react';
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
  AttackSpell,
  BattleAttackCommand,
  BattleDefenseCommand,
  GameAction,
  GameState,
  PlayerStats,
} from '../../types/game';
import { BossArtwork } from '../BossArtwork';
import { CharPortrait } from '../CharPortrait';
import {
  CharacterPixelSprite,
  CoffinPixelSprite,
  MonsterPixelSprite,
} from '../PixelSprites';

const ATK_CMD_LABEL: Record<BattleAttackCommand, string> = {
  ATTACK: 'たたかう',
  SPECIAL: '必殺とくぎ',
  MAGIC: 'じゅもん',
  FLEE: 'にげる',
};

const DEF_CMD_LABEL: Record<BattleDefenseCommand, string> = {
  DEFEND: 'ぼうぎょ',
  COUNTER: 'カウンター',
  BARRIER: 'バリア',
  SURRENDER: 'こうさん',
};

function estimateCommandDamageRange(
  cmd: BattleAttackCommand,
  atkStats: PlayerStats,
  defStats: PlayerStats,
  atkSpell: AttackSpell | null | undefined,
): { min: number; max: number } | null {
  if (cmd === 'FLEE') return null;
  let base = 0;
  if (cmd === 'ATTACK') {
    base = Math.max(6, atkStats.at * 1.45 - defStats.df * 0.65);
  } else if (cmd === 'SPECIAL') {
    base = Math.max(10, atkStats.at * 2.15 - defStats.df * 0.55);
  } else {
    const spellPower = atkSpell?.power ?? 16;
    base = Math.max(10, atkStats.mg * 1.3 + spellPower);
  }
  const minVal = Math.max(cmd === 'ATTACK' ? 6 : 10, Math.floor(base * 0.92));
  const maxVal = Math.max(minVal, Math.floor(base * 1.08));
  return { min: minVal, max: maxVal };
}

const BattleHpBar: React.FC<{
  hp: number;
  maxHp: number;
  fillClass: string;
  heightClass?: string;
  previewDmg?: { min: number; max: number } | null;
}> = ({ hp, maxHp, fillClass, heightClass = 'h-3', previewDmg = null }) => {
  const safeMax = Math.max(1, maxHp);
  const hpPct = Math.max(0, Math.min(100, (hp / safeMax) * 100));
  const afterMaxPct = previewDmg
    ? Math.max(0, Math.min(hpPct, ((hp - previewDmg.max) / safeMax) * 100))
    : hpPct;
  const previewSpanPct = Math.max(0, hpPct - afterMaxPct);

  return (
    <div
      className={`relative ${heightClass} bg-[var(--bg-surface)] rounded-full overflow-hidden border border-white/35`}
    >
      {/* 遅延白ゲージ残像 */}
      <div
        className="absolute inset-y-0 left-0 bg-white/75 transition-[width] duration-500 ease-out"
        style={{ width: `${hpPct}%` }}
      />
      {/* 現在HPゲージ */}
      <div
        className={`relative h-full ${fillClass} transition-[width] duration-150 ease-out`}
        style={{ width: `${hpPct}%` }}
      />
      {/* ホバー時の推定ダメージプレビュー帯 */}
      {previewSpanPct > 0 && (
        <div
          className="absolute inset-y-0 bg-amber-300/75 transition-all duration-150 pointer-events-none"
          style={{ left: `${afterMaxPct}%`, width: `${previewSpanPct}%` }}
        />
      )}
    </div>
  );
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
  const [hoveredAtkCmd, setHoveredAtkCmd] = useState<BattleAttackCommand | null>(null);
  const [finalReplayStage, setFinalReplayStage] = useState<'IDLE' | 'LUNGE' | 'IMPACT' | 'KO' | 'DONE'>('DONE');
  const [spectatorMinimized, setSpectatorMinimized] = useState(false);
  const lastSeenBattleLogsRef = useRef<number>(0);
  const lastResultKeyRef = useRef<string | null>(null);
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
    setHoveredAtkCmd(null);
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
      <span className="px-2.5 py-0.5 rounded-full bg-sky-500/25 border border-sky-400/70 text-[11px] font-bold text-sky-200 flex items-center gap-1">
        <Eye className="w-3.5 h-3.5" />
        ライブ観戦
      </span>
      <button
        type="button"
        onClick={() => setSpectatorMinimized(true)}
        className="px-2.5 py-0.5 rounded-lg bg-[var(--bg-elevated)] hover:bg-slate-800 border border-slate-500/70 text-[11px] font-bold text-slate-200 flex items-center gap-1 transition"
        title="戦闘ウィンドウを最小化して盤面や株価を見る"
      >
        <Minimize2 className="w-3.5 h-3.5" />
        最小化
      </button>
    </div>
  );

  const renderMinimizedRestoreButton = (label: string) => (
    <div className="fixed bottom-16 left-3 z-40">
      <button
        type="button"
        onClick={() => setSpectatorMinimized(false)}
        className="dq-cmd px-3.5 py-2 rounded-xl bg-gradient-to-r from-indigo-900 to-[var(--bg-surface)] hover:brightness-110 text-amber-200 border-2 border-[var(--border-gold)] shadow-[0_6px_20px_rgba(0,0,0,0.7)] text-xs font-black flex items-center gap-2"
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
    if (state.phase !== 'BATTLE_RESULT' || !state.battleResult) {
      lastResultKeyRef.current = null;
      setFinalReplayStage('DONE');
      return;
    }
    const res = state.battleResult;
    const key = `${state.seq}_${res.winnerId ?? 'flee'}_${res.loserId ?? 'none'}`;
    if (lastResultKeyRef.current === key) return;
    lastResultKeyRef.current = key;

    if (res.endedByFlee || !res.finalAtkCmd || !res.finalDefCmd) {
      setFinalReplayStage('DONE');
      return;
    }

    setFinalReplayStage('LUNGE');
    const t1 = window.setTimeout(() => {
      setFinalReplayStage('IMPACT');
      if ((res.damageToAttacker ?? 0) > (res.damageToDefender ?? 0)) {
        soundEngine.playCounterSpark();
      } else if (res.finalIsCrit || res.finalAtkCmd === 'SPECIAL' || (res.damageToDefender ?? 0) >= 20) {
        soundEngine.playCritImpact();
      } else if (res.finalAtkCmd === 'MAGIC') {
        soundEngine.playMagic();
      } else {
        soundEngine.playSlash();
      }
    }, 380);
    const t2 = window.setTimeout(() => {
      setFinalReplayStage('KO');
      if (res.loserInCoffin && lastResultKoRef.current !== key) {
        lastResultKoRef.current = key;
        soundEngine.playKoCoffin();
      }
    }, 1180);
    const t3 = window.setTimeout(() => {
      setFinalReplayStage('DONE');
    }, 1880);

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
    };
  }, [state.phase, state.battleResult, state.seq]);

  const renderCommandEffectOverlay = (opts: {
    keyVal: string | number;
    stage: 'IDLE' | 'LUNGE' | 'IMPACT' | 'KO' | 'DONE';
    atkName: string;
    defName: string;
    atkCmd: BattleAttackCommand;
    defCmd: BattleDefenseCommand;
    clashLabel?: string | null;
    spellName?: string | null;
    effectiveTag?: string | null;
    isCrit?: boolean;
    isCounterReverse: boolean;
  }) => {
    const isImpact = opts.stage === 'IMPACT' || opts.stage === 'KO';
    return (
      <div
        key={`clash_fx_${opts.keyVal}`}
        className="pointer-events-none absolute inset-0 z-30 flex flex-col items-center justify-start pt-2 px-2"
      >
        <div className="animate-dq-clash-banner relative rounded-xl bg-[var(--bg-surface)]/95 border-2 border-[var(--border-gold)] px-3 py-1.5 shadow-[0_8px_22px_rgba(0,0,0,0.9)] text-center max-w-full">
          <div className="font-dq text-xs font-black text-white flex items-center justify-center gap-1.5 flex-wrap">
            <span className="text-sky-200">
              {opts.atkName}【{opts.spellName ? opts.spellName : ATK_CMD_LABEL[opts.atkCmd]}】
            </span>
            <span className="text-[var(--text-gold)]">VS</span>
            <span className="text-rose-200">
              {opts.defName}【{DEF_CMD_LABEL[opts.defCmd]}】
            </span>
          </div>
          <div className="flex items-center justify-center gap-1.5 flex-wrap mt-0.5">
            {opts.effectiveTag && (
              <span className="px-1.5 py-0.5 rounded bg-orange-600/90 border border-amber-200 text-[11px] font-bold text-white">
                {opts.effectiveTag}
              </span>
            )}
            {opts.isCrit && (
              <span className="px-1.5 py-0.5 rounded bg-amber-400 text-slate-950 text-[11px] font-black inline-flex items-center gap-0.5">
                <Zap className="w-3 h-3" />
                かいしん
              </span>
            )}
            {opts.clashLabel && (
              <span
                className={`font-dq text-xs sm:text-sm font-black ${
                  opts.isCounterReverse ? 'text-amber-300' : 'text-emerald-300'
                }`}
              >
                {opts.clashLabel}
              </span>
            )}
          </div>
        </div>

        {isImpact && (
          <div className="mt-2 flex items-center justify-center">
            {opts.isCounterReverse ? (
              <div className="animate-dq-counter-bolt flex flex-col items-center">
                <svg width="118" height="60" viewBox="0 0 118 60" className="drop-shadow-[0_0_16px_rgba(251,191,36,0.95)]">
                  <polygon
                    points="64,2 30,30 52,30 38,58 88,24 62,24"
                    fill="#fde047"
                    stroke="#dc2626"
                    strokeWidth="3"
                  />
                  <circle cx="59" cy="30" r="24" fill="none" stroke="#fbbf24" strokeWidth="2.5" strokeDasharray="8 4" />
                </svg>
              </div>
            ) : opts.atkCmd === 'MAGIC' ? (
              <div className="relative flex items-center justify-center">
                <svg width="110" height="60" viewBox="0 0 110 60" className="animate-dq-magic-spin drop-shadow-[0_0_16px_rgba(192,132,252,0.95)]">
                  <circle cx="55" cy="30" r="24" fill="none" stroke="#e879f9" strokeWidth="3.5" strokeDasharray="7 3" />
                  <circle cx="55" cy="30" r="15" fill="none" stroke="#38bdf8" strokeWidth="2.5" />
                  <polygon points="55,4 61,23 80,30 61,37 55,56 49,37 30,30 49,23" fill="#f0abfc" />
                </svg>
                {opts.defCmd === 'BARRIER' && (
                  <svg width="96" height="56" viewBox="0 0 96 56" className="animate-dq-shield-pulse -ml-8 drop-shadow-[0_0_14px_rgba(56,189,248,0.95)]">
                    <polygon points="48,4 82,16 82,40 48,52 14,40 14,16" fill="rgba(56,189,248,0.22)" stroke="#38bdf8" strokeWidth="3" />
                  </svg>
                )}
              </div>
            ) : opts.atkCmd === 'SPECIAL' ? (
              <div className="animate-dq-slash flex items-center justify-center">
                <svg width="132" height="62" viewBox="0 0 132 62" className="drop-shadow-[0_0_18px_rgba(249,115,22,0.95)]">
                  <path d="M12 52 Q66 26 120 8" stroke="#ffffff" strokeWidth="6" fill="none" strokeLinecap="round" />
                  <path d="M16 10 Q68 32 116 52" stroke="#facc15" strokeWidth="5.5" fill="none" strokeLinecap="round" />
                  <path d="M8 31 L124 31" stroke="#fb7185" strokeWidth="3.5" strokeDasharray="10 4" strokeLinecap="round" />
                  <circle cx="66" cy="31" r="10" fill="#fef08a" opacity="0.85" />
                </svg>
              </div>
            ) : opts.defCmd === 'DEFEND' ? (
              <div className="animate-dq-shield-pulse flex items-center gap-2">
                <svg width="88" height="54" viewBox="0 0 88 54" className="drop-shadow-[0_0_14px_rgba(56,189,248,0.9)]">
                  <path d="M44 4 L72 14 L68 36 L44 50 L20 36 L16 14 Z" fill="rgba(56,189,248,0.28)" stroke="#7dd3fc" strokeWidth="3.5" />
                  <path d="M12 36 Q40 20 68 10" stroke="#ffffff" strokeWidth="3.5" fill="none" strokeLinecap="round" />
                </svg>
              </div>
            ) : (
              <div className="animate-dq-slash flex items-center justify-center">
                <svg width="102" height="50" viewBox="0 0 102 50" className="drop-shadow-[0_0_12px_rgba(255,255,255,0.95)]">
                  <path d="M12 40 Q52 20 90 6" stroke="#ffffff" strokeWidth="4.5" fill="none" strokeLinecap="round" />
                  <path d="M22 10 Q54 25 84 40" stroke="#fbbf24" strokeWidth="4" fill="none" strokeLinecap="round" />
                </svg>
              </div>
            )}
          </div>
        )}
      </div>
    );
  };

  // 0-A. バトル決着リザルト画面（最終ターンアニメを再生してから結果カードへ移行）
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

    if (
      finalReplayStage !== 'DONE' &&
      !res.endedByFlee &&
      res.finalAtkCmd &&
      res.finalDefCmd
    ) {
      const replayCounterRev = (res.damageToAttacker ?? 0) > (res.damageToDefender ?? 0);
      const replayAtkIsA = (res.finalAttackerId ?? res.attackerId) === res.attackerId;
      const dmgToA = replayAtkIsA ? (res.damageToAttacker ?? 0) : (res.damageToDefender ?? 0);
      const dmgToB = replayAtkIsA ? (res.damageToDefender ?? 0) : (res.damageToAttacker ?? 0);
      const showImpact = finalReplayStage === 'IMPACT' || finalReplayStage === 'KO';
      const hpADisp = showImpact
        ? (res.finalHpA ?? atkP?.stats.hp ?? 0)
        : Math.min(res.finalMaxHpA ?? atkP?.stats.maxHp ?? 100, (res.finalHpA ?? 0) + dmgToA);
      const maxHpADisp = Math.max(1, res.finalMaxHpA ?? atkP?.stats.maxHp ?? 100);
      const hpBDisp = showImpact
        ? (res.finalHpB ?? defP?.stats.hp ?? 0)
        : Math.min(res.finalMaxHpB ?? defP?.stats.maxHp ?? 100, (res.finalHpB ?? 0) + dmgToB);
      const maxHpBDisp = Math.max(1, res.finalMaxHpB ?? defP?.stats.maxHp ?? 100);
      const aDead = finalReplayStage === 'KO' && hpADisp <= 0;
      const bDead = finalReplayStage === 'KO' && hpBDisp <= 0;

      return (
        <div className="fixed inset-0 z-50 bg-slate-950/90 flex items-center justify-center p-3">
          <div className="dq-window-gold rounded-2xl max-w-2xl w-full p-4 sm:p-5 space-y-3 bg-[var(--bg-surface)]">
            <div className="flex items-center justify-between gap-2 border-b border-amber-400/40 pb-2">
              <div className="flex items-center gap-2 min-w-0">
                <Swords className="w-5 h-5 text-amber-300 shrink-0" />
                <span className="font-dq font-black text-sm sm:text-base text-[var(--text-gold)] truncate">
                  最終ターン・決着クラッシュ
                </span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {!canAck && renderSpectatorBadgeAndMinimize()}
                <button
                  type="button"
                  onClick={() => setFinalReplayStage('DONE')}
                  className="px-3 py-1 rounded-lg bg-[var(--bg-elevated)] hover:bg-slate-800 border border-[var(--border-gold)]/70 text-[11px] font-bold text-amber-200 transition inline-flex items-center gap-1"
                >
                  <SkipForward className="w-3.5 h-3.5" />
                  結果へスキップ
                </button>
              </div>
            </div>

            <div className="relative rounded-xl border-2 border-white/75 overflow-hidden bg-gradient-to-b from-indigo-950 via-slate-900 to-rose-950/80 p-3 sm:p-4 min-h-[240px]">
              {renderCommandEffectOverlay({
                keyVal: `final_${state.seq}`,
                stage: finalReplayStage,
                atkName: res.finalAttackerName ?? atkP?.name ?? '',
                defName: res.finalDefenderName ?? res.monsterName ?? defP?.name ?? '',
                atkCmd: res.finalAtkCmd,
                defCmd: res.finalDefCmd,
                clashLabel: res.finalClashLabel,
                spellName: res.finalSpellName,
                effectiveTag: res.finalEffectiveTag,
                isCrit: res.finalIsCrit,
                isCounterReverse: replayCounterRev,
              })}

              <div className="relative z-10 grid grid-cols-2 gap-3 pt-16 items-end">
                {/* 先攻側カード */}
                <div
                  className={`relative dq-window rounded-xl p-2.5 flex flex-col items-center gap-1.5 transition-transform duration-200 ${
                    finalReplayStage === 'LUNGE' && replayAtkIsA
                      ? 'translate-x-3 -translate-y-1'
                      : showImpact && dmgToA > 0
                        ? 'animate-battle-shake ring-2 ring-rose-400 bg-rose-950/45'
                        : ''
                  }`}
                >
                  {showImpact && dmgToA > 0 && (
                    <div className="animate-dq-dmg-pop pointer-events-none absolute -top-4 left-1/2 z-30 px-2.5 py-0.5 rounded-full bg-rose-600 border-2 border-white font-dq font-black text-base text-white shadow-lg tabular-nums">
                      {replayCounterRev && replayAtkIsA ? '倍返し ' : ''}-{dmgToA}
                    </div>
                  )}
                  {atkP && (aDead ? (
                    <CoffinPixelSprite size={60} ribbonColor={atkP.color} floatingSoul />
                  ) : (
                    <CharacterPixelSprite
                      characterId={atkP.characterId}
                      jobId={atkP.jobId}
                      playerColor={atkP.color}
                      isDarkLord={atkP.darkLordTurns > 0}
                      animated
                      size={64}
                    />
                  ))}
                  <div className="font-dq font-black text-xs sm:text-sm text-white truncate max-w-full">
                    {atkP?.name ?? res.finalAttackerName}
                  </div>
                  <div className="w-full space-y-0.5">
                    <div className="flex justify-between font-dq text-xs font-black text-emerald-300 tabular-nums">
                      <span>HP</span>
                      <span>{hpADisp} / {maxHpADisp}</span>
                    </div>
                    <BattleHpBar
                      hp={hpADisp}
                      maxHp={maxHpADisp}
                      fillClass="bg-emerald-400"
                      heightClass="h-2.5"
                    />
                  </div>
                </div>

                {/* 迎撃側 / モンスターカード */}
                <div
                  className={`relative dq-window rounded-xl p-2.5 flex flex-col items-center gap-1.5 transition-transform duration-200 ${
                    finalReplayStage === 'LUNGE' && !replayAtkIsA
                      ? '-translate-x-3 -translate-y-1'
                      : showImpact && dmgToB > 0
                        ? 'animate-battle-shake ring-2 ring-amber-400 bg-rose-950/45'
                        : ''
                  }`}
                >
                  {showImpact && dmgToB > 0 && (
                    <div className="animate-dq-dmg-pop pointer-events-none absolute -top-4 left-1/2 z-30 px-2.5 py-0.5 rounded-full bg-amber-400 border-2 border-white font-dq font-black text-base text-slate-950 shadow-lg tabular-nums">
                      {res.finalIsCrit ? 'かいしん ' : ''}-{dmgToB}
                    </div>
                  )}
                  {defP ? (
                    bDead ? (
                      <CoffinPixelSprite size={60} ribbonColor={defP.color} floatingSoul />
                    ) : (
                      <CharacterPixelSprite
                        characterId={defP.characterId}
                        jobId={defP.jobId}
                        playerColor={defP.color}
                        isDarkLord={defP.darkLordTurns > 0}
                        animated
                        size={64}
                      />
                    )
                  ) : res.isFieldBoss ? (
                    <BossArtwork
                      bossId={res.defenderId}
                      spriteDefId={res.monsterDefId ?? 'm_ancient_dragon'}
                      name={res.monsterName ?? res.finalDefenderName}
                      size="board"
                      className={bDead ? 'opacity-30 grayscale scale-90 transition-all duration-300' : ''}
                    />
                  ) : (
                    <MonsterPixelSprite
                      monsterId={res.monsterDefId ?? 'm_slime_knight'}
                      size={74}
                      className={bDead ? 'opacity-30 grayscale scale-90 transition-all duration-300' : ''}
                    />
                  )}
                  <div className="font-dq font-black text-xs sm:text-sm text-rose-200 truncate max-w-full">
                    {defP?.name ?? res.monsterName ?? res.finalDefenderName}
                  </div>
                  <div className="w-full space-y-0.5">
                    <div className="flex justify-between font-dq text-xs font-black text-rose-300 tabular-nums">
                      <span>HP</span>
                      <span>{hpBDisp} / {maxHpBDisp}</span>
                    </div>
                    <BattleHpBar
                      hp={hpBDisp}
                      maxHp={maxHpBDisp}
                      fillClass="bg-rose-500"
                      heightClass="h-2.5"
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="dq-window rounded-xl p-2.5 text-center font-dq text-xs sm:text-sm font-bold text-sky-100">
              {showImpact ? res.lastLogNote : '決着の一撃をくりだした！'}
            </div>
          </div>
        </div>
      );
    }

    const isAckWinner = res.winnerId === res.ackPlayerId;
    const winnerPlayer = res.winnerId
      ? state.players.find((p) => p.id === res.winnerId)
      : null;
    const loserPlayer = res.loserId
      ? state.players.find((p) => p.id === res.loserId)
      : null;

    return (
      <div className="fixed inset-0 z-50 bg-slate-950/85 flex items-center justify-center p-3">
        <div
          className={`rounded-2xl max-w-md w-full p-6 text-center space-y-4 bg-[var(--bg-surface)] ${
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
          <div className="font-dq text-xs font-black tracking-widest uppercase text-[var(--text-gold)]">
            {res.endedByFlee ? 'ESCAPE' : isAckWinner ? 'VICTORY!' : 'DEFEAT...'}
          </div>
          <h2 className="font-dq text-2xl font-black flex items-center justify-center gap-2">
            {res.endedByFlee ? (
              <>
                <Wind className="w-6 h-6 text-sky-300" />
                <span>戦場から逃げ出した</span>
              </>
            ) : res.isFieldBoss && isAckWinner ? (
              <>
                <Crown className="w-6 h-6 text-[var(--text-gold)]" />
                <span>{res.winnerName} がボス撃破</span>
              </>
            ) : isAckWinner ? (
              <>
                <Trophy className="w-6 h-6 text-[var(--text-gold)]" />
                <span>{res.winnerName} の勝利</span>
              </>
            ) : (
              <>
                <Skull className="w-6 h-6 text-rose-400" />
                <span>{res.loserName} は倒れた…</span>
              </>
            )}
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
                  <span className="font-dq text-xs font-black text-amber-200 inline-flex items-center gap-1">
                    <Trophy className="w-3.5 h-3.5 text-[var(--text-gold)]" />
                    {winnerPlayer.name}
                  </span>
                </div>
              )}

              {res.loserInCoffin && (
                <div className="flex flex-col items-center gap-1 bg-[var(--bg-elevated)] border-2 border-rose-400/70 rounded-2xl px-4 py-2.5 shadow-inner animate-battle-shake">
                  <CoffinPixelSprite
                    size={isAckWinner ? 54 : 74}
                    ribbonColor={loserPlayer?.color ?? '#ef4444'}
                    floatingSoul
                  />
                  <span className="font-dq text-xs font-black text-rose-300 inline-flex items-center gap-1">
                    <Skull className="w-3.5 h-3.5" />
                    {res.loserName} 棺桶入り…
                  </span>
                </div>
              )}
            </div>
          )}

          {res.finalAtkCmd && res.finalDefCmd && !res.endedByFlee && (
            <div className="bg-[var(--bg-elevated)] rounded-xl px-3 py-2 border border-[var(--border-gold)]/60 space-y-1">
              <div className="text-[11px] font-bold text-[var(--text-gold)] tracking-wider inline-flex items-center justify-center gap-1">
                <Swords className="w-3.5 h-3.5" />
                決着の瞬間（ファイナルクラッシュ）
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
              <div className="px-2.5 py-1 rounded-lg bg-amber-500/20 border border-amber-400/50 text-amber-200 font-bold inline-flex items-center justify-center gap-1.5 w-full">
                <Gift className="w-4 h-4 shrink-0" />
                <span>ドロップ獲得: {res.droppedItemName}</span>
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
      <div className="fixed inset-0 z-50 bg-slate-950/85 flex items-center justify-center p-3">
        <div
          className={`rounded-2xl max-w-md w-full p-6 text-center space-y-4 bg-[var(--bg-surface)] ${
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
      <div className="fixed inset-0 z-50 bg-slate-950/85 flex items-center justify-center p-3">
        <div className="dq-window-gold rounded-2xl max-w-lg w-full p-5 space-y-3.5 max-h-[90vh] overflow-y-auto bg-[var(--bg-surface)]">
          {!isParticipant && (
            <div className="flex justify-end">{renderSpectatorBadgeAndMinimize()}</div>
          )}
          <div className="text-center border-b border-white/20 pb-2.5">
            <div className="font-dq text-xs font-black text-[var(--text-gold)] uppercase tracking-widest">
              VICTORY REWARD
            </div>
            <h2 className="font-dq text-xl font-black text-white mt-0.5 flex items-center justify-center gap-2">
              <Trophy className="w-5 h-5 text-[var(--text-gold)]" />
              <span>{winner.name} の勝利・戦利品選択</span>
            </h2>
            <p className="text-xs text-slate-300 mt-0.5 tabular-nums">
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
                className="w-full text-left p-3 rounded-xl border border-amber-400/60 bg-amber-950/35 hover:bg-amber-950/60 transition"
              >
                <div className="font-bold text-sm text-amber-300 inline-flex items-center gap-1.5">
                  <Coins className="w-4 h-4" />
                  <span>資金を奪う（{Math.round(cashRatio * 100)}%・上限800G）</span>
                </div>
                <div className="text-xs text-slate-200 mt-0.5 tabular-nums">
                  約 <span className="font-black text-amber-200">{estCash.toLocaleString()}G</span> を即座に獲得
                </div>
              </button>

              {/* 2. 装備・アイテム強奪 */}
              {(loserWeapon || loserArmor) && (
                <div className="p-3 rounded-xl border border-sky-400/60 bg-[var(--bg-elevated)] space-y-2.5">
                  <div className="font-bold text-xs text-sky-300 inline-flex items-center gap-1.5">
                    <Swords className="w-4 h-4" />
                    <span>相手の装備を奪う（現在の装備と比較）</span>
                  </div>
                  {(
                    [
                      ['WEAPON', '武器', loserWeapon],
                      ['ARMOR', '防具', loserArmor],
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
                        className={`p-2.5 rounded-xl bg-[var(--bg-surface)] border ${rarity.borderClass} space-y-1.5`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-1">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span className="text-[11px] text-slate-400 font-bold">{slotLabel}</span>
                            <span className={`px-1.5 py-0.5 rounded text-[11px] font-bold ${rarity.badgeClass}`}>
                              {rarity.label}
                            </span>
                            <span className="font-bold text-xs text-amber-200 truncate">{eq.name}</span>
                          </div>
                          {pv.isAlreadyEquipped ? (
                            <span className="px-2 py-0.5 rounded-full bg-sky-500/20 border border-sky-400 text-sky-200 text-[11px] font-bold">
                              同一装備中
                            </span>
                          ) : (
                            <span
                              className={`px-2 py-0.5 rounded-full text-[11px] font-bold border tabular-nums ${
                                pv.powerDelta > 0
                                  ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                                  : pv.powerDelta < 0
                                    ? 'bg-rose-500/20 border-rose-400 text-rose-300'
                                    : 'bg-slate-700 border-slate-500 text-slate-200'
                              }`}
                            >
                              戦闘力 {pv.powerDelta >= 0 ? `+${pv.powerDelta}` : `${pv.powerDelta}`}
                            </span>
                          )}
                        </div>

                        <div className="text-[11px] text-slate-300 flex flex-wrap items-center gap-1.5">
                          <span>現在: <strong className="text-white">{pv.currentEquippedName ?? 'なし'}</strong></span>
                          {spBadge && (
                            <span className="px-1.5 py-0.5 rounded bg-amber-400/20 text-amber-200 font-bold inline-flex items-center gap-0.5">
                              <Sparkles className="w-3 h-3" />
                              {spBadge}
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
                                  className={`px-1.5 py-0.5 rounded text-[11px] font-bold tabular-nums ${
                                    v > 0 ? 'bg-emerald-500/20 text-emerald-300' : 'bg-rose-500/20 text-rose-300'
                                  }`}
                                >
                                  {lbl} {v > 0 ? `+${v}` : v}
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
                  className="w-full text-left p-3 rounded-xl border border-sky-400/50 bg-sky-950/35 hover:bg-sky-950/60 transition"
                >
                  <div className="font-bold text-xs text-sky-300 inline-flex items-center gap-1.5">
                    <Backpack className="w-4 h-4" />
                    <span>持ち物「{loserFirstItem.name}」を奪う</span>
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
                  className="w-full text-left p-3 rounded-xl border border-rose-400/60 bg-rose-950/35 hover:bg-rose-950/60 transition"
                >
                  <div className="font-bold text-sm text-rose-300 inline-flex items-center gap-1.5">
                    <Store className="w-4 h-4" />
                    <span>店舗を強襲（「{state.tiles[loserShops[0]].name}」）</span>
                  </div>
                  <div className="text-xs text-slate-200 tabular-nums">
                    半額({Math.floor((state.tiles[loserShops[0]].shopValue ?? 250) * 0.5).toLocaleString()}G)で強制買収（資金不足時は3ターン呪い付与）
                  </div>
                </button>
              )}

              <div className="p-3 rounded-xl border border-pink-400/50 bg-pink-950/30 space-y-2">
                <div className="font-bold text-xs text-pink-300 inline-flex items-center gap-1.5">
                  <Tag className="w-4 h-4" />
                  <span>恥ずかしい二つ名に変更する（5ターン継続・AT-5%）</span>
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
  const monsterSpriteId = b.monster?.spriteDefId ?? b.monster?.defId;
  const monsterDef = b.monster ? MONSTERS.find((m) => m.id === monsterSpriteId) : undefined;
  const enemyLevel = playerB
    ? playerB.level
    : b.monster?.isFieldBoss
      ? getScaledMonsterLevelDisplay(3, state) + 3
      : getScaledMonsterLevelDisplay(monsterDef?.tier ?? 1, state);

  const curAtkStats = atkActorId === playerA.id ? statsA : statsB;
  const curDefStats = atkActorId === playerA.id ? statsB : statsA;
  const isAtkTurnA = atkActorId === playerA.id;
  const previewCmdToShow = isWaitingForDef ? b.pendingAtkCmd : hoveredAtkCmd;
  const previewDmg =
    previewCmdToShow && !b.isPvp
      ? estimateCommandDamageRange(previewCmdToShow, curAtkStats, curDefStats, atkSpell)
      : previewCmdToShow && canControl
        ? estimateCommandDamageRange(previewCmdToShow, curAtkStats, curDefStats, atkSpell)
        : null;
  const previewOnA = Boolean(previewDmg && !isAtkTurnA);
  const previewOnB = Boolean(previewDmg && isAtkTurnA);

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
    const items: { key: keyof typeof statsA; label: string; Icon: React.FC<{ className?: string }>; tone: string }[] = [
      { key: 'at', label: 'ちから', Icon: Sword, tone: 'text-rose-200' },
      { key: 'df', label: 'まもり', Icon: Shield, tone: 'text-sky-200' },
      { key: 'mg', label: 'まりょく', Icon: Sparkles, tone: 'text-purple-200' },
      { key: 'sp', label: 'すばやさ', Icon: Wind, tone: 'text-amber-200' },
    ];
    return (
      <div className="grid grid-cols-2 gap-1.5 w-full">
        {items.map(({ key, label, Icon, tone }) => {
          const val = mine[key];
          const oppVal = other[key];
          const isHigher = val > oppVal;
          return (
            <div
              key={key}
              className={`rounded-lg px-2 py-1 border flex items-center justify-between gap-1 ${
                isHigher
                  ? 'bg-emerald-950/75 border-emerald-400/80 shadow-[inset_0_0_8px_rgba(16,185,129,0.22)]'
                  : 'bg-[var(--bg-surface)]/95 border-slate-700'
              }`}
            >
              <span className={`text-[11px] font-bold inline-flex items-center gap-1 ${tone}`}>
                <Icon className="w-3 h-3 shrink-0" />
                {label}
              </span>
              <span className="font-dq text-xs sm:text-sm font-black tabular-nums text-white flex items-center gap-0.5">
                {val}
                {isHigher && <span className="text-[11px] text-emerald-300">+</span>}
              </span>
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/85 flex items-center justify-center p-2 sm:p-4">
      <div
        className={`dq-window-gold rounded-2xl max-w-2xl w-full p-3.5 sm:p-5 space-y-3 max-h-[95vh] overflow-y-auto bg-[var(--bg-surface)] ${
          b.monster?.isFieldBoss ? 'border-rose-400 shadow-[0_0_30px_rgba(244,63,94,0.45)]' : ''
        }`}
      >
        <div className="flex items-center justify-between gap-2 border-b border-white/20 pb-2">
          <div className="flex items-center gap-2 min-w-0">
            {b.monster?.isFieldBoss ? (
              <Crown className="w-5 h-5 shrink-0 text-rose-400" />
            ) : (
              <Swords className="w-5 h-5 shrink-0 text-[var(--text-gold)]" />
            )}
            <span className="font-dq font-black text-base sm:text-lg text-[var(--text-gold)] truncate">
              {b.isPvp
                ? '直接対決バトル'
                : b.monster?.isFieldBoss
                  ? `${b.monster.name} 降臨戦`
                  : `${b.monster?.name} があらわれた`}
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {!isParticipant && renderSpectatorBadgeAndMinimize()}
            <span className="font-dq px-2.5 py-0.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-gold)]/50 text-xs font-black text-sky-300 tabular-nums">
              ROUND {b.round} / {b.maxRounds}
            </span>
          </div>
        </div>

        {/* 王道ドラクエ風 戦場ビューポート */}
        <div className="relative rounded-xl border-2 border-white/75 overflow-hidden bg-gradient-to-b from-indigo-950 via-slate-900 to-emerald-950 p-3">
          {/* 地面ライン */}
          <div className="absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-emerald-950 via-emerald-900/60 to-transparent pointer-events-none" />

          {/* 攻防クラッシュ演出オーバーレイ（コマンド別アニメ＋斬撃/必殺/魔法陣/盾/カウンター稲妻） */}
          {latestBattleLog &&
            clashStage !== 'IDLE' &&
            renderCommandEffectOverlay({
              keyVal: clashKey,
              stage: clashStage,
              atkName: latestAtkActorName,
              defName: latestDefActorName,
              atkCmd: latestBattleLog.atkCmd,
              defCmd: latestBattleLog.defCmd,
              clashLabel: latestBattleLog.clashLabel,
              spellName: latestBattleLog.spellName,
              effectiveTag: latestBattleLog.effectiveTag,
              isCrit: latestBattleLog.isCrit,
              isCounterReverse,
            })}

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
                  <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-[var(--bg-elevated)] border border-slate-600 text-sky-200">
                    {JOBS[playerA.jobId].name}
                  </span>
                </div>
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex items-center gap-1 flex-wrap">
                    <span className="font-dq font-black text-xs sm:text-sm text-white truncate">
                      {playerA.name}
                    </span>
                    <span className="font-dq px-1.5 rounded bg-amber-400/25 border border-amber-300 text-xs font-black text-amber-200 tabular-nums">
                      Lv.{playerA.level}
                    </span>
                    <span className={`font-dq px-2 py-0.5 rounded-md text-xs font-black shadow inline-flex items-center gap-1 tabular-nums ${rankA.badgeClass}`}>
                      <Swords className="w-3 h-3" />
                      {powA} [{rankA.rank}]
                    </span>
                    {firstTurnId === playerA.id && (
                      <span className="px-1.5 py-0.5 rounded bg-sky-500/30 border border-sky-300/80 text-[11px] font-bold text-sky-200 inline-flex items-center gap-0.5">
                        <Zap className="w-3 h-3" />
                        先攻
                      </span>
                    )}
                  </div>
                  <div className="space-y-0.5">
                    <div className="flex justify-between items-center text-xs font-dq font-black text-emerald-300">
                      <span>HP</span>
                      <span className="tabular-nums text-base sm:text-lg text-white">
                        {statsA.hp} <span className="text-xs text-emerald-300">/ {statsA.maxHp}</span>
                      </span>
                    </div>
                    <BattleHpBar
                      hp={statsA.hp}
                      maxHp={statsA.maxHp}
                      fillClass="bg-gradient-to-r from-emerald-500 to-lime-400"
                      previewDmg={previewOnA ? previewDmg : null}
                    />
                  </div>
                  {renderStatChips(statsA, statsB)}
                  {(atkWeapon || atkArmor) && (
                    <div className="text-[11px] text-amber-200 font-bold flex flex-wrap items-center gap-1.5 bg-[var(--bg-surface)]/80 rounded-lg px-2 py-1 border border-slate-700">
                      {atkWeapon && (
                        <span className="inline-flex items-center gap-1 flex-wrap">
                          <span className={`px-1.5 py-0.5 rounded text-[11px] font-bold ${getItemRarity(atkWeapon).badgeClass}`}>
                            {getItemRarity(atkWeapon).label}
                          </span>
                          <Sword className="w-3 h-3 text-amber-300" />
                          {atkWeapon.name}
                          {getEquipmentSpecialBadge(atkWeapon) && (
                            <span className="px-1.5 py-0.5 rounded bg-amber-400/20 border border-amber-300/40 text-[11px] text-amber-100">
                              {getEquipmentSpecialBadge(atkWeapon)}
                            </span>
                          )}
                        </span>
                      )}
                      {atkArmor && (
                        <span className="inline-flex items-center gap-1 flex-wrap text-sky-200">
                          <Shield className="w-3 h-3 text-sky-300" />
                          {atkArmor.name}
                          {getEquipmentSpecialBadge(atkArmor) && (
                            <span className="px-1.5 py-0.5 rounded bg-sky-400/20 border border-sky-300/40 text-[11px] text-sky-100">
                              {getEquipmentSpecialBadge(atkArmor)}
                            </span>
                          )}
                        </span>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* モンスター側 */}
              <div className="sm:col-span-6 flex flex-col items-center order-1 sm:order-2 space-y-1.5">
                <div className="dq-window rounded-xl px-3 py-2 w-full space-y-1.5 bg-[var(--bg-elevated)]">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
                      <span className="font-dq font-black text-sm text-rose-200 truncate">
                        {b.monster.name}
                      </span>
                      <span className="font-dq px-1.5 rounded bg-rose-500/25 border border-rose-400 text-xs font-black text-rose-200 shrink-0 tabular-nums">
                        Lv.{enemyLevel}
                      </span>
                      <span className={`font-dq px-2 py-0.5 rounded-md text-xs font-black shrink-0 shadow inline-flex items-center gap-1 tabular-nums ${rankB.badgeClass}`}>
                        <Swords className="w-3 h-3" />
                        {powB} [{rankB.rank}]
                      </span>
                      <span className={`px-1.5 py-0.5 rounded border text-[11px] font-bold shrink-0 ${monsterRelCls}`}>
                        {monsterRelLabel}
                      </span>
                    </div>
                    <span className="font-dq text-base font-black tabular-nums text-white shrink-0">
                      <span className="text-[11px] text-rose-300 mr-1">HP</span>
                      {statsB.hp}/{statsB.maxHp}
                    </span>
                  </div>
                  <BattleHpBar
                    hp={statsB.hp}
                    maxHp={statsB.maxHp}
                    fillClass="bg-rose-500"
                    heightClass="h-2.5"
                    previewDmg={previewOnB ? previewDmg : null}
                  />
                  <div className="grid grid-cols-4 gap-1 text-center font-dq text-[11px] font-black tabular-nums">
                    <span className="bg-[var(--bg-surface)] rounded py-0.5 border border-slate-700 text-rose-200">
                      AT {statsB.at}
                    </span>
                    <span className="bg-[var(--bg-surface)] rounded py-0.5 border border-slate-700 text-sky-200">
                      DF {statsB.df}
                    </span>
                    <span className="bg-[var(--bg-surface)] rounded py-0.5 border border-slate-700 text-purple-200">
                      MG {statsB.mg}
                    </span>
                    <span className="bg-[var(--bg-surface)] rounded py-0.5 border border-slate-700 text-amber-200">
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
                    <div className="animate-dq-dmg-pop pointer-events-none absolute -top-2 z-30 px-2.5 py-0.5 rounded-full bg-amber-400 border-2 border-white font-dq font-black text-base text-slate-950 shadow-lg tabular-nums">
                      {latestBattleLog?.isCrit ? 'かいしん ' : ''}-{latestDmgToB}
                    </div>
                  )}
                  {b.monster.isFieldBoss ? (
                    <BossArtwork
                      bossId={b.defenderId}
                      spriteDefId={b.monster.spriteDefId ?? b.monster.defId}
                      name={b.monster.name}
                      size="battle"
                      className={clashStage === 'IMPACT' && latestDmgToB > 0 ? 'brightness-125' : ''}
                    />
                  ) : (
                    <MonsterPixelSprite
                      monsterId={b.monster.spriteDefId ?? b.monster.defId}
                      size={98}
                      className={`drop-shadow-[0_8px_12px_rgba(0,0,0,0.85)] ${
                        clashStage === 'IMPACT' && latestDmgToB > 0 ? 'brightness-150' : ''
                      }`}
                    />
                  )}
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
                  <div className="animate-dq-dmg-pop pointer-events-none absolute -top-3 right-2 z-30 px-2.5 py-0.5 rounded-full bg-rose-600 border-2 border-white font-dq font-black text-sm text-white shadow-lg tabular-nums">
                    {isCounterReverse && latestAttackerIsA ? '倍返し ' : latestBattleLog?.isCrit && !latestAttackerIsA ? 'かいしん ' : ''}-{latestDmgToA}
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
                      <span className="font-dq px-1.5 py-0.5 rounded bg-amber-400/20 border border-amber-300 text-[11px] text-amber-200 font-black tabular-nums">
                        Lv.{playerA.level}
                      </span>
                      {firstTurnId === playerA.id && (
                        <span className="px-1.5 py-0.5 rounded bg-sky-500/30 border border-sky-300 text-[11px] text-sky-200 font-bold inline-flex items-center gap-0.5">
                          <Zap className="w-3 h-3" />
                          先攻
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-[var(--bg-surface)] border border-slate-600 text-sky-200">
                        {JOBS[playerA.jobId].name}
                      </span>
                      <span className={`font-dq px-2 py-0.5 rounded-md text-xs font-black shadow inline-flex items-center gap-1 tabular-nums ${rankA.badgeClass}`}>
                        <Swords className="w-3 h-3" />
                        {powA} [{rankA.rank}]
                      </span>
                    </div>
                  </div>
                </div>

                {/* HPバー */}
                <div className="space-y-0.5">
                  <div className="font-dq flex justify-between items-center text-xs font-black text-emerald-300">
                    <span>HP</span>
                    <span className="text-base sm:text-lg text-white tabular-nums">
                      {statsA.hp} <span className="text-xs text-emerald-300">/ {statsA.maxHp}</span>
                    </span>
                  </div>
                  <BattleHpBar
                    hp={statsA.hp}
                    maxHp={statsA.maxHp}
                    fillClass="bg-gradient-to-r from-emerald-500 to-lime-400"
                    previewDmg={previewOnA ? previewDmg : null}
                  />
                </div>

                {renderStatChips(statsA, statsB)}

                <div className="text-[11px] text-slate-200 bg-[var(--bg-surface)]/90 border border-slate-700 rounded-lg px-2.5 py-1.5 flex flex-wrap gap-x-2.5 gap-y-1">
                  <span className="text-amber-200 inline-flex items-center gap-1">
                    <Sword className="w-3 h-3" />
                    {atkWeapon ? atkWeapon.name : '素手'}
                    {atkWeapon && getEquipmentSpecialBadge(atkWeapon) && (
                      <span className="ml-0.5 px-1.5 rounded bg-amber-400/20 text-[11px] text-amber-100">
                        {getEquipmentSpecialBadge(atkWeapon)}
                      </span>
                    )}
                  </span>
                  <span className="text-sky-200 inline-flex items-center gap-1">
                    <Shield className="w-3 h-3" />
                    {atkArmor ? atkArmor.name : '普段着'}
                    {atkArmor && getEquipmentSpecialBadge(atkArmor) && (
                      <span className="ml-0.5 px-1.5 rounded bg-sky-400/20 text-[11px] text-sky-100">
                        {getEquipmentSpecialBadge(atkArmor)}
                      </span>
                    )}
                  </span>
                  <span className="text-purple-200 truncate inline-flex items-center gap-1">
                    <Sparkles className="w-3 h-3" />
                    {atkSpellA ? atkSpellA.name : '魔力弾'}
                  </span>
                  <span className="text-indigo-200 truncate inline-flex items-center gap-1">
                    <Shield className="w-3 h-3 text-indigo-300" />
                    {defSpellA ? defSpellA.name : '基本障壁'}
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
                    <div className="animate-dq-dmg-pop pointer-events-none absolute -top-3 left-2 z-30 px-2.5 py-0.5 rounded-full bg-amber-400 border-2 border-white font-dq font-black text-sm text-slate-950 shadow-lg tabular-nums">
                      {isCounterReverse && !latestAttackerIsA ? '倍返し ' : latestBattleLog?.isCrit && latestAttackerIsA ? 'かいしん ' : ''}-{latestDmgToB}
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
                        <span className="font-dq px-1.5 py-0.5 rounded bg-amber-400/20 border border-amber-300 text-[11px] text-amber-200 font-black tabular-nums">
                          Lv.{playerB.level}
                        </span>
                        {firstTurnId === playerB.id && (
                          <span className="px-1.5 py-0.5 rounded bg-sky-500/30 border border-sky-300 text-[11px] text-sky-200 font-bold inline-flex items-center gap-0.5">
                            <Zap className="w-3 h-3" />
                            先攻
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-[var(--bg-surface)] border border-slate-600 text-rose-200">
                          {JOBS[playerB.jobId].name}
                        </span>
                        <span className={`font-dq px-2 py-0.5 rounded-md text-xs font-black shadow inline-flex items-center gap-1 tabular-nums ${rankB.badgeClass}`}>
                          <Swords className="w-3 h-3" />
                          {powB} [{rankB.rank}]
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-0.5">
                    <div className="font-dq flex justify-between items-center text-xs font-black text-rose-300">
                      <span>HP</span>
                      <span className="text-base sm:text-lg text-white tabular-nums">
                        {statsB.hp} <span className="text-xs text-rose-300">/ {statsB.maxHp}</span>
                      </span>
                    </div>
                    <BattleHpBar
                      hp={statsB.hp}
                      maxHp={statsB.maxHp}
                      fillClass="bg-gradient-to-r from-rose-500 to-orange-400"
                      previewDmg={previewOnB ? previewDmg : null}
                    />
                  </div>

                  {renderStatChips(statsB, statsA)}

                  <div className="text-[11px] text-slate-200 bg-[var(--bg-surface)]/90 border border-slate-700 rounded-lg px-2.5 py-1.5 flex flex-wrap gap-x-2.5 gap-y-1">
                    <span className="text-amber-200 inline-flex items-center gap-1">
                      <Sword className="w-3 h-3" />
                      {defWeaponB ? defWeaponB.name : '素手'}
                      {defWeaponB && getEquipmentSpecialBadge(defWeaponB) && (
                        <span className="ml-0.5 px-1.5 rounded bg-amber-400/20 text-[11px] text-amber-100">
                          {getEquipmentSpecialBadge(defWeaponB)}
                        </span>
                      )}
                    </span>
                    <span className="text-sky-200 inline-flex items-center gap-1">
                      <Shield className="w-3 h-3" />
                      {defArmorB ? defArmorB.name : '普段着'}
                      {defArmorB && getEquipmentSpecialBadge(defArmorB) && (
                        <span className="ml-0.5 px-1.5 rounded bg-sky-400/20 text-[11px] text-sky-100">
                          {getEquipmentSpecialBadge(defArmorB)}
                        </span>
                      )}
                    </span>
                    <span className="text-purple-200 truncate inline-flex items-center gap-1">
                      <Sparkles className="w-3 h-3" />
                      {atkSpellB ? atkSpellB.name : '魔力弾'}
                    </span>
                    <span className="text-indigo-200 truncate inline-flex items-center gap-1">
                      <Shield className="w-3 h-3 text-indigo-300" />
                      {defSpellB ? defSpellB.name : '基本障壁'}
                    </span>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* メッセージウィンドウ */}
        <div className="dq-window rounded-xl p-2.5 text-xs space-y-1 max-h-24 overflow-y-auto bg-[var(--bg-elevated)]">
          {b.logs.length === 0 ? (
            <div className="text-white font-bold">
              {b.isPvp ? `${playerB?.name} とバトルになった` : `${b.monster?.name} が勝負を挑んできた`}
            </div>
          ) : (
            b.logs.slice(-3).map((l, idx) => (
              <div key={idx} className="text-slate-100 leading-relaxed">
                <span className="text-[var(--text-gold)] font-bold tabular-nums">[R{l.round}]</span>{' '}
                <span className="inline-block px-1.5 py-0.5 rounded bg-[var(--bg-surface)] border border-slate-700 text-[11px] text-sky-200 mr-1">
                  {ATK_CMD_LABEL[l.atkCmd]} VS {DEF_CMD_LABEL[l.defCmd]}
                </span>
                {l.clashLabel && (
                  <span className="inline-block px-1.5 py-0.5 rounded bg-amber-400/20 border border-amber-300/60 text-[11px] font-bold text-amber-300 mr-1">
                    {l.clashLabel}
                  </span>
                )}
                <span>{l.note}</span>
                {l.damageToDefender > 0 && (
                  <span className="text-rose-300 font-bold ml-1 tabular-nums">(-{l.damageToDefender})</span>
                )}
                {l.damageToAttacker > 0 && (
                  <span className="text-amber-300 font-bold ml-1 tabular-nums">(反撃 -{l.damageToAttacker})</span>
                )}
              </div>
            ))
          )}
        </div>

        {/* 三すくみ相性早見ガイド */}
        <div className="bg-[var(--bg-elevated)] border border-slate-700 rounded-lg px-3 py-2 text-[11px] flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 text-slate-200">
          <span className="inline-flex items-center gap-1.5 flex-wrap justify-center">
            <strong className="text-rose-300">必殺とくぎ</strong> ＞{' '}
            <strong className="text-sky-300">ぼうぎょ</strong> ＞{' '}
            <strong className="text-blue-200">たたかう</strong> ＞{' '}
            <strong className="text-amber-300">カウンター</strong> ＞{' '}
            <strong className="text-rose-300">必殺とくぎ</strong>
          </span>
          <span className="text-slate-500">|</span>
          <span>
            <strong className="text-purple-300">じゅもん</strong>（防御/カウンター貫通・<strong className="text-violet-300">バリア</strong>に弱い）
          </span>
        </div>

        {/* コマンドウィンドウ */}
        {!canControl ? (
          <div className="text-center py-4 text-sm font-bold text-amber-200">
            {expectedActorName} はコマンドを選んでいます…
          </div>
        ) : !isWaitingForDef ? (
          <div className="space-y-2">
            <div className="text-xs font-bold text-[var(--text-gold)] flex items-center gap-1.5">
              <Zap className="w-4 h-4" />
              <span>{expectedActorName} の攻撃 — コマンドを選択</span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  {
                    cmd: 'ATTACK' as BattleAttackCommand,
                    label: 'たたかう',
                    Icon: Sword,
                    sub: '安定・相手のカウンターを潰す',
                    cls: 'from-sky-900 to-[var(--bg-surface)] border-sky-400',
                  },
                  {
                    cmd: 'SPECIAL' as BattleAttackCommand,
                    label: '必殺とくぎ',
                    Icon: Flame,
                    sub: '大威力・防御を砕く（反撃注意）',
                    cls: 'from-rose-900 to-[var(--bg-surface)] border-rose-400',
                  },
                  {
                    cmd: 'MAGIC' as BattleAttackCommand,
                    label: atkSpell?.name ?? '魔力弾',
                    Icon: Sparkles,
                    sub: 'MG依存・防御やカウンターを貫通',
                    cls: 'from-purple-900 to-[var(--bg-surface)] border-purple-400',
                  },
                  {
                    cmd: 'FLEE' as BattleAttackCommand,
                    label: 'にげる',
                    Icon: Wind,
                    sub: 'SP依存でバトルを離脱',
                    cls: 'from-slate-800 to-[var(--bg-surface)] border-slate-500',
                  },
                ]
              ).map(({ cmd, label, Icon, sub, cls }) => {
                const range = estimateCommandDamageRange(cmd, curAtkStats, curDefStats, atkSpell);
                return (
                  <button
                    key={cmd}
                    type="button"
                    onMouseEnter={() => setHoveredAtkCmd(cmd)}
                    onMouseLeave={() => setHoveredAtkCmd(null)}
                    onFocus={() => setHoveredAtkCmd(cmd)}
                    onBlur={() => setHoveredAtkCmd(null)}
                    onClick={() => {
                      setHoveredAtkCmd(null);
                      onDispatch({
                        type: 'BATTLE_ATTACK_CMD',
                        playerId: expectedActorId,
                        command: cmd,
                      });
                    }}
                    className={`dq-cmd p-2.5 rounded-xl bg-gradient-to-br ${cls} border text-left hover:brightness-125 transition active:scale-95 min-h-[60px]`}
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="font-dq font-black text-sm inline-flex items-center gap-1.5 text-white truncate">
                        <Icon className="w-4 h-4 shrink-0" />
                        {label}
                      </span>
                      {range && (
                        <span className="text-[11px] font-bold px-1.5 py-0.5 rounded bg-black/45 text-amber-200 tabular-nums shrink-0">
                          目安 {range.min}〜{range.max}
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-slate-300 mt-0.5">{sub}</div>
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="space-y-2">
            <div className="text-xs font-bold text-sky-300 flex items-center gap-1.5 flex-wrap">
              <Shield className="w-4 h-4" />
              <span>{expectedActorName} の防御ターン</span>
              {!b.isPvp && (
                <span className="ml-1 px-2 py-0.5 rounded bg-rose-700 border border-rose-300/80 text-white text-[11px]">
                  敵の気配：{b.pendingAtkCmd === 'MAGIC' ? '呪文の気配' : b.pendingAtkCmd === 'SPECIAL' ? '大技の構え' : '通常攻撃の構え'}
                </span>
              )}
            </div>
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  {
                    cmd: 'DEFEND' as BattleDefenseCommand,
                    label: 'ぼうぎょ',
                    Icon: Shield,
                    sub: '通常攻撃を大幅軽減',
                    cls: 'from-sky-900 to-[var(--bg-surface)] border-sky-400',
                  },
                  {
                    cmd: 'COUNTER' as BattleDefenseCommand,
                    label: 'カウンター',
                    Icon: Zap,
                    sub: '必殺技を倍返し（通常攻撃に弱い）',
                    cls: 'from-amber-900 to-[var(--bg-surface)] border-amber-400',
                  },
                  {
                    cmd: 'BARRIER' as BattleDefenseCommand,
                    label: defSpell?.name ?? 'マジックバリア',
                    Icon: Sparkles,
                    sub: '攻撃呪文を軽減＆反射',
                    cls: 'from-purple-900 to-[var(--bg-surface)] border-purple-400',
                  },
                  {
                    cmd: 'SURRENDER' as BattleDefenseCommand,
                    label: 'こうさん',
                    Icon: Flag,
                    sub: 'バトルを終了する',
                    cls: 'from-slate-800 to-[var(--bg-surface)] border-slate-500',
                  },
                ]
              ).map(({ cmd, label, Icon, sub, cls }) => (
                <button
                  key={cmd}
                  type="button"
                  onClick={() =>
                    onDispatch({
                      type: 'BATTLE_DEFENSE_CMD',
                      playerId: expectedActorId,
                      command: cmd,
                    })
                  }
                  className={`dq-cmd p-2.5 rounded-xl bg-gradient-to-br ${cls} border text-left hover:brightness-125 transition active:scale-95 min-h-[60px]`}
                >
                  <div className="font-dq font-black text-sm flex items-center gap-1.5 text-white">
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{label}</span>
                  </div>
                  <div className="text-[11px] text-slate-300 mt-0.5">{sub}</div>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
