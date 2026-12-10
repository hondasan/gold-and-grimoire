import React, { useEffect, useRef, useState } from 'react';
import {
  Backpack,
  ChevronDown,
  ChevronUp,
  Coins,
  Crown,
  Eye,
  Minimize2,
  Shield,
  Sparkles,
  Store,
  Sword,
  Swords,
  Tag,
  Trophy,
  Wind,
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
import {
  CharacterPixelSprite,
  CoffinPixelSprite,
  MonsterPixelSprite,
} from '../PixelSprites';

const ATK_CMD_LABEL: Record<BattleAttackCommand, string> = {
  ATTACK: 'たたかう',
  SPECIAL: '必殺',
  MAGIC: 'じゅもん',
  FLEE: 'にげる',
};

const DEF_CMD_LABEL: Record<BattleDefenseCommand, string> = {
  DEFEND: 'ぼうぎょ',
  COUNTER: 'カウンター',
  BARRIER: 'バリア',
  SURRENDER: 'こうさん',
};

const ATK_CMD_HINT: Record<BattleAttackCommand, string> = {
  ATTACK: '安定ダメージ・カウンターに強い',
  SPECIAL: '大ダメージ・ぼうぎょを砕く（カウンター注意）',
  MAGIC: 'まりょく依存・ぼうぎょやカウンターを貫通',
  FLEE: 'すばやさ依存で バトルから にげだす',
};

const DEF_CMD_HINT: Record<BattleDefenseCommand, string> = {
  DEFEND: 'たたかうの ダメージを 大幅に けいげん',
  COUNTER: '相手の 必殺を ばいがえし（たたかうに弱い）',
  BARRIER: '相手の じゅもんを けいげん＆反射',
  SURRENDER: 'そのばで バトルを おわる',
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
  const [hoveredDefCmd, setHoveredDefCmd] = useState<BattleDefenseCommand | null>(null);
  const [showBattleDetails, setShowBattleDetails] = useState(false);
  const [spectatorMinimized, setSpectatorMinimized] = useState(false);
  const lastSeenBattleLogsRef = useRef<number>(0);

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
    setHoveredDefCmd(null);
    setShowBattleDetails(false);
    setSpectatorMinimized(false);
  }, [battleSessionKey]);

  const pendingAckType =
    state.phase === 'BATTLE_RESULT' &&
    state.battleResult &&
    controlledPlayerIds.includes(state.battleResult.ackPlayerId)
      ? ('ACK_BATTLE_RESULT' as const)
      : state.phase === 'PVP_REWARD_RESULT' &&
          state.pvpRewardSummary &&
          controlledPlayerIds.includes(state.pvpRewardSummary.ackPlayerId)
        ? ('ACK_PVP_REWARD_RESULT' as const)
        : null;
  const pendingAckPlayerId =
    pendingAckType === 'ACK_BATTLE_RESULT'
      ? state.battleResult?.ackPlayerId
      : pendingAckType === 'ACK_PVP_REWARD_RESULT'
        ? state.pvpRewardSummary?.ackPlayerId
        : undefined;

  useEffect(() => {
    if (!pendingAckType || !pendingAckPlayerId) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code !== 'Space' && e.code !== 'Enter') return;
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (document.querySelector('[data-dq-overlay="levelup"]')) return;
      e.preventDefault();
      onDispatch({ type: pendingAckType, playerId: pendingAckPlayerId });
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [pendingAckType, pendingAckPlayerId, onDispatch]);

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

  const renderCommandEffectOverlay = (opts: {
    keyVal: string | number;
    stage: 'IDLE' | 'LUNGE' | 'IMPACT';
    atkCmd: BattleAttackCommand;
    defCmd: BattleDefenseCommand;
    isCounterReverse: boolean;
  }) => {
    if (opts.stage !== 'IMPACT') return null;
    return (
      <div
        key={`clash_fx_${opts.keyVal}`}
        className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center"
      >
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
    );
  };

  // 0-A. バトル決着リザルト画面（戦場維持＋ドラクエ式メッセージ1窓）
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
    const totalGold = res.rewardGold + res.bountyGold;
    const bountySuffix =
      res.bountyGold > 0 ? `（うち懸賞金 ${res.bountyGold.toLocaleString()}G）` : '';
    const gainLine =
      totalGold > 0 && res.rewardExp > 0
        ? `▶ ${totalGold.toLocaleString()}G${bountySuffix} と ${res.rewardExp.toLocaleString()} の けいけんちを てにいれた！`
        : totalGold > 0
          ? `▶ ${totalGold.toLocaleString()}G${bountySuffix} を てにいれた！`
          : res.rewardExp > 0
            ? `▶ ${res.rewardExp.toLocaleString()} の けいけんちを てにいれた！`
            : null;

    const outcomeLine = res.endedByFlee
      ? `▶ ${atkP?.name ?? res.winnerName ?? ''} は にげだした！`
      : !res.isPvp && isAckWinner
        ? `▶ ${res.monsterName ?? res.loserName} を たおした！`
        : res.isPvp && isAckWinner
          ? `▶ ${res.winnerName} は ${res.loserName} に しょうりした！`
          : `▶ ${res.loserName} は たおれてしまった…`;

    const hpA = Math.max(0, res.finalHpA ?? atkP?.stats.hp ?? 0);
    const maxHpA = Math.max(1, res.finalMaxHpA ?? atkP?.stats.maxHp ?? 100);
    const hpB = Math.max(0, res.finalHpB ?? defP?.stats.hp ?? 0);
    const maxHpB = Math.max(1, res.finalMaxHpB ?? defP?.stats.maxHp ?? 100);
    const aIsLoser = Boolean(atkP && res.loserId === atkP.id && !res.endedByFlee);
    const bIsLoser = Boolean(!res.endedByFlee && res.loserId && res.loserId === res.defenderId);

    const handleAckResult = () => {
      if (!canAck) return;
      onDispatch({ type: 'ACK_BATTLE_RESULT', playerId: res.ackPlayerId });
    };

    return (
      <div className="fixed inset-0 z-50 bg-slate-950/85 flex items-center justify-center p-2 sm:p-4">
        <div className="dq-window rounded-2xl max-w-2xl w-full p-3.5 sm:p-5 space-y-2.5 bg-[#0b1120]">
          {/* ヘッダー */}
          <div className="flex items-center justify-between gap-2 border-b border-white/20 pb-2">
            <span className="font-dq font-black text-base sm:text-lg text-[#fde68a] truncate">
              {res.isPvp
                ? `${defP?.name ?? res.finalDefenderName ?? ''} との たいけつ`
                : `${res.monsterName ?? res.finalDefenderName ?? ''} せん`}
            </span>
            <div className="flex items-center gap-1.5 shrink-0">
              {!canAck && renderSpectatorBadgeAndMinimize()}
              <span className="font-dq px-2.5 py-1 rounded-lg bg-[#131c31] border border-white/40 text-xs font-black text-white">
                けっちゃく
              </span>
            </div>
          </div>

          {/* 上段：戦闘中と同じ2枠HPステータス */}
          <div className="grid grid-cols-2 gap-2">
            <div className="dq-window rounded-xl px-3 py-2 space-y-1">
              <div className="flex items-center justify-between gap-1.5">
                <span className="font-dq font-black text-xs sm:text-sm text-white truncate">
                  {atkP?.name ?? res.finalAttackerName}
                </span>
                {atkP && (
                  <span className="font-dq text-xs font-bold text-[#fde68a] shrink-0 tabular-nums">
                    Lv.{atkP.level}
                  </span>
                )}
              </div>
              <div className="flex items-baseline justify-between font-dq">
                <span className="text-xs font-black text-emerald-300">HP</span>
                <span className="text-base sm:text-lg font-black text-white tabular-nums">
                  {hpA} <span className="text-xs text-emerald-300">/ {maxHpA}</span>
                </span>
              </div>
              <BattleHpBar hp={hpA} maxHp={maxHpA} fillClass="bg-emerald-500" />
            </div>

            <div className="dq-window rounded-xl px-3 py-2 space-y-1">
              <div className="flex items-center justify-between gap-1.5">
                <span className="font-dq font-black text-xs sm:text-sm text-rose-200 truncate">
                  {defP ? defP.name : (res.monsterName ?? res.finalDefenderName)}
                </span>
                {defP && (
                  <span className="font-dq text-xs font-bold text-rose-300 shrink-0 tabular-nums">
                    Lv.{defP.level}
                  </span>
                )}
              </div>
              <div className="flex items-baseline justify-between font-dq">
                <span className="text-xs font-black text-rose-300">HP</span>
                <span className="text-base sm:text-lg font-black text-white tabular-nums">
                  {hpB} <span className="text-xs text-rose-300">/ {maxHpB}</span>
                </span>
              </div>
              <BattleHpBar hp={hpB} maxHp={maxHpB} fillClass="bg-rose-500" />
            </div>
          </div>

          {/* 中段：戦場ビューポート維持（勝者は生存／モンスター敗北時は消滅／プレイヤー敗者は棺桶） */}
          <div className="relative rounded-xl border-2 border-white/75 overflow-hidden bg-gradient-to-b from-indigo-950 via-slate-900 to-emerald-950 p-3 min-h-[168px] flex items-end">
            <div className="absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-emerald-950 via-emerald-900/60 to-transparent pointer-events-none" />
            <div className="relative z-10 w-full grid grid-cols-2 gap-4 items-end pt-8">
              <div className="flex flex-col items-center">
                {atkP &&
                  (aIsLoser || hpA <= 0 ? (
                    <CoffinPixelSprite size={58} ribbonColor={atkP.color} floatingSoul />
                  ) : (
                    <CharacterPixelSprite
                      characterId={atkP.characterId}
                      jobId={atkP.jobId}
                      playerColor={atkP.color}
                      isDarkLord={atkP.darkLordTurns > 0}
                      animated
                      size={68}
                    />
                  ))}
                <div className="w-16 h-2.5 rounded-full bg-black/55 -mt-1" />
              </div>

              <div className="flex flex-col items-center min-h-[76px] justify-end">
                {res.isPvp && defP ? (
                  <>
                    {bIsLoser || hpB <= 0 ? (
                      <CoffinPixelSprite size={58} ribbonColor={defP.color} floatingSoul />
                    ) : (
                      <CharacterPixelSprite
                        characterId={defP.characterId}
                        jobId={defP.jobId}
                        playerColor={defP.color}
                        isDarkLord={defP.darkLordTurns > 0}
                        animated
                        size={68}
                      />
                    )}
                    <div className="w-16 h-2.5 rounded-full bg-black/55 -mt-1" />
                  </>
                ) : !bIsLoser ? (
                  <>
                    {res.isFieldBoss ? (
                      <BossArtwork
                        bossId={res.defenderId}
                        spriteDefId={res.monsterDefId ?? 'm_ancient_dragon'}
                        name={res.monsterName ?? res.finalDefenderName}
                        size="battle"
                      />
                    ) : (
                      <MonsterPixelSprite
                        monsterId={res.monsterDefId ?? 'm_slime_knight'}
                        size={96}
                        className="drop-shadow-[0_8px_12px_rgba(0,0,0,0.85)]"
                      />
                    )}
                    <div className="w-20 h-2.5 rounded-full bg-black/55 -mt-1.5" />
                  </>
                ) : null}
              </div>
            </div>
          </div>

          {/* 下段：ドラクエ風メッセージ窓 1つに集約 */}
          <div
            role={canAck ? 'button' : undefined}
            tabIndex={canAck ? 0 : undefined}
            onClick={handleAckResult}
            onKeyDown={(e) => {
              if (canAck && (e.key === 'Enter' || e.key === ' ')) {
                e.preventDefault();
                handleAckResult();
              }
            }}
            className={`dq-window rounded-xl px-4 py-3 bg-[#0b1120] font-dq text-sm sm:text-base leading-relaxed space-y-1.5 ${
              canAck ? 'cursor-pointer hover:border-[#d4af37]' : ''
            }`}
          >
            <div className="text-white font-black">{outcomeLine}</div>
            {gainLine && (
              <div className="text-[#fde68a] font-black tabular-nums">{gainLine}</div>
            )}
            {res.droppedItemName && (
              <div className="text-[#fde68a] font-black">
                ▶ {res.droppedItemName} を てにいれた！
              </div>
            )}
            {!res.isPvp && !isAckWinner && !res.endedByFlee && (
              <div className="text-rose-300 font-bold">
                ▶ ぎんこうで 1ターン やすみになる…
              </div>
            )}
            <div className="flex justify-end pt-1">
              {canAck ? (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleAckResult();
                  }}
                  className="dq-cmd px-4 py-1.5 rounded-lg bg-[#131c31] hover:bg-slate-800 border-2 border-[#d4af37] text-[#fde68a] font-dq font-black text-sm inline-flex items-center gap-1 min-h-[40px] cursor-pointer"
                >
                  <span className="dq-cursor">▶</span>
                  <span>{res.isPvp && !res.endedByFlee ? '戦利品をえらぶ' : 'つぎへ'}</span>
                </button>
              ) : (
                <span className="font-dq text-xs font-bold text-slate-300">
                  {ackPlayer?.name ?? ''} が かくにんしています…
                </span>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // 0-B. PvP略奪レポート画面（ドラクエ風1窓シンプル構成）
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

    const handleAckPvpSummary = () => {
      if (!canAck) return;
      onDispatch({ type: 'ACK_PVP_REWARD_RESULT', playerId: sum.ackPlayerId });
    };

    return (
      <div className="fixed inset-0 z-50 bg-slate-950/85 flex items-center justify-center p-3">
        <div
          role={canAck ? 'button' : undefined}
          tabIndex={canAck ? 0 : undefined}
          onClick={handleAckPvpSummary}
          onKeyDown={(e) => {
            if (canAck && (e.key === 'Enter' || e.key === ' ')) {
              e.preventDefault();
              handleAckPvpSummary();
            }
          }}
          className={`dq-window rounded-xl max-w-lg w-full p-5 space-y-2.5 bg-[#0b1120] font-dq text-sm sm:text-base leading-relaxed ${
            canAck ? 'cursor-pointer hover:border-[#d4af37]' : ''
          }`}
        >
          {!canAck && (
            <div className="flex justify-end">{renderSpectatorBadgeAndMinimize()}</div>
          )}
          <div className="text-[#fde68a] font-black">▶ {sum.title}</div>
          <div className="text-white">{`▶ ${sum.detail}`}</div>
          <div className="flex justify-end pt-1">
            {canAck ? (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleAckPvpSummary();
                }}
                className="dq-cmd px-4 py-1.5 rounded-lg bg-[#131c31] hover:bg-slate-800 border-2 border-[#d4af37] text-[#fde68a] font-black text-sm inline-flex items-center gap-1 min-h-[40px] cursor-pointer"
              >
                <span className="dq-cursor">▶</span>
                <span>つぎへ</span>
              </button>
            ) : (
              <span className="text-xs font-bold text-slate-300">かくにんまち…</span>
            )}
          </div>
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
        className={`dq-window-gold rounded-2xl max-w-2xl w-full p-3.5 sm:p-5 space-y-2.5 max-h-[95vh] overflow-y-auto bg-[var(--bg-surface)] ${
          b.monster?.isFieldBoss ? 'border-rose-400 shadow-[0_0_30px_rgba(244,63,94,0.45)]' : ''
        }`}
      >
        {/* ヘッダー：バトル名・ラウンド・詳細切替 */}
        <div className="flex items-center justify-between gap-2 border-b border-white/20 pb-2">
          <div className="flex items-center gap-2 min-w-0">
            {b.monster?.isFieldBoss ? (
              <Crown className="w-5 h-5 shrink-0 text-rose-400" />
            ) : (
              <Swords className="w-5 h-5 shrink-0 text-[var(--text-gold)]" />
            )}
            <span className="font-dq font-black text-base sm:text-lg text-[var(--text-gold)] truncate">
              {b.isPvp
                ? `${playerB?.name ?? ''} との たいけつ！`
                : b.monster?.isFieldBoss
                  ? `${b.monster.name} が あらわれた！`
                  : `${b.monster?.name} が あらわれた！`}
            </span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {!isParticipant && renderSpectatorBadgeAndMinimize()}
            <span className="font-dq px-2.5 py-1 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-gold)]/50 text-xs font-black text-sky-300 tabular-nums">
              R{b.round}/{b.maxRounds}
            </span>
            <button
              type="button"
              onClick={() => setShowBattleDetails((v) => !v)}
              className={`min-h-[34px] px-2.5 rounded-lg border text-xs font-bold inline-flex items-center gap-1 cursor-pointer ${
                showBattleDetails
                  ? 'bg-amber-400 text-slate-950 border-white'
                  : 'bg-[var(--bg-elevated)] text-slate-200 border-slate-600 hover:bg-slate-800'
              }`}
            >
              <span>くわしく</span>
              {showBattleDetails ? (
                <ChevronUp className="w-3.5 h-3.5" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" />
              )}
            </button>
          </div>
        </div>

        {/* 上段：王道ドラクエ風 シンプルステータス窓（名前・Lv・HPのみ） */}
        <div className="grid grid-cols-2 gap-2">
          {/* 自分 / 先攻側 */}
          <div
            className={`dq-window rounded-xl px-3 py-2 space-y-1 ${
              atkActorId === playerA.id ? 'border-amber-300 ring-1 ring-amber-400/50' : ''
            }`}
          >
            <div className="flex items-center justify-between gap-1.5">
              <div className="flex items-center gap-1.5 min-w-0">
                <span className="font-dq font-black text-xs sm:text-sm text-white truncate">
                  {playerA.name}
                </span>
                <span className="font-dq text-xs font-bold text-amber-200 shrink-0 tabular-nums">
                  Lv.{playerA.level}
                </span>
              </div>
              {firstTurnId === playerA.id && (
                <span className="px-1.5 py-0.5 rounded bg-sky-500/30 border border-sky-300/70 text-xs font-bold text-sky-200 shrink-0">
                  先攻
                </span>
              )}
            </div>
            <div className="flex items-baseline justify-between font-dq">
              <span className="text-xs font-black text-emerald-300">HP</span>
              <span className="text-base sm:text-lg font-black text-white tabular-nums">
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

          {/* 相手（モンスター / ライバル） */}
          <div
            className={`dq-window rounded-xl px-3 py-2 space-y-1 ${
              playerB && atkActorId === playerB.id ? 'border-amber-300 ring-1 ring-amber-400/50' : ''
            }`}
          >
            <div className="flex items-center justify-between gap-1.5">
              <div className="flex items-center gap-1.5 min-w-0">
                <span className="font-dq font-black text-xs sm:text-sm text-rose-200 truncate">
                  {playerB ? playerB.name : b.monster?.name}
                </span>
                <span className="font-dq text-xs font-bold text-rose-300 shrink-0 tabular-nums">
                  Lv.{enemyLevel}
                </span>
              </div>
              {playerB && firstTurnId === playerB.id && (
                <span className="px-1.5 py-0.5 rounded bg-sky-500/30 border border-sky-300/70 text-xs font-bold text-sky-200 shrink-0">
                  先攻
                </span>
              )}
            </div>
            <div className="flex items-baseline justify-between font-dq">
              <span className="text-xs font-black text-rose-300">HP</span>
              <span className="text-base sm:text-lg font-black text-white tabular-nums">
                {statsB.hp} <span className="text-xs text-rose-300">/ {statsB.maxHp}</span>
              </span>
            </div>
            <BattleHpBar
              hp={statsB.hp}
              maxHp={statsB.maxHp}
              fillClass="bg-rose-500"
              previewDmg={previewOnB ? previewDmg : null}
            />
          </div>
        </div>

        {/* 詳細折りたたみパネル（「くわしく」押下時のみ表示） */}
        {showBattleDetails && (
          <div className="rounded-xl bg-[var(--bg-elevated)] border border-slate-700 p-2.5 space-y-2 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between font-bold text-sky-200">
                  <span>{playerA.name}（{JOBS[playerA.jobId].name}）</span>
                  <span className={`px-2 py-0.5 rounded text-xs font-black ${rankA.badgeClass}`}>
                    戦力 {powA} [{rankA.rank}]
                  </span>
                </div>
                {renderStatChips(statsA, statsB)}
                <div className="text-xs text-slate-200 flex flex-wrap gap-2">
                  <span>武器: {atkWeapon?.name ?? '素手'}</span>
                  <span>防具: {atkArmor?.name ?? '普段着'}</span>
                  <span>攻呪: {atkSpellA?.name ?? '魔力弾'}</span>
                  <span>防呪: {defSpellA?.name ?? '基本障壁'}</span>
                </div>
              </div>
              <div className="space-y-1.5">
                <div className="flex items-center justify-between font-bold text-rose-200">
                  <span>{playerB ? `${playerB.name}（${JOBS[playerB.jobId].name}）` : b.monster?.name}</span>
                  <span className={`px-2 py-0.5 rounded text-xs font-black border ${monsterRelCls}`}>
                    {monsterRelLabel}・戦力 {powB} [{rankB.rank}]
                  </span>
                </div>
                {renderStatChips(statsB, statsA)}
                {playerB && (
                  <div className="text-xs text-slate-200 flex flex-wrap gap-2">
                    <span>武器: {defWeaponB?.name ?? '素手'}</span>
                    <span>防具: {defArmorB?.name ?? '普段着'}</span>
                    <span>攻呪: {atkSpellB?.name ?? '魔力弾'}</span>
                    <span>防呪: {defSpellB?.name ?? '基本障壁'}</span>
                  </div>
                )}
              </div>
            </div>
            <div className="pt-1.5 border-t border-slate-700/80 text-center text-xs text-slate-200 flex flex-wrap items-center justify-center gap-x-2 gap-y-1">
              <span>
                <strong className="text-rose-300">必殺</strong> ＞{' '}
                <strong className="text-sky-300">ぼうぎょ</strong> ＞{' '}
                <strong className="text-blue-200">たたかう</strong> ＞{' '}
                <strong className="text-amber-300">カウンター</strong> ＞{' '}
                <strong className="text-rose-300">必殺</strong>
              </span>
              <span className="text-slate-500">|</span>
              <span>
                <strong className="text-purple-300">じゅもん</strong>（防御貫通・<strong className="text-violet-300">バリア</strong>に弱い）
              </span>
            </div>
          </div>
        )}

        {/* 中段：王道ドラクエ風 戦場ビューポート（スプライト対峙＋SVGエフェクトのみ） */}
        <div className="relative rounded-xl border-2 border-white/80 overflow-hidden bg-gradient-to-b from-indigo-950 via-slate-900 to-emerald-950 p-3 min-h-[168px] flex items-end">
          <div className="absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-emerald-950 via-emerald-900/60 to-transparent pointer-events-none" />

          {latestBattleLog &&
            clashStage !== 'IDLE' &&
            renderCommandEffectOverlay({
              keyVal: clashKey,
              stage: clashStage,
              atkCmd: latestBattleLog.atkCmd,
              defCmd: latestBattleLog.defCmd,
              isCounterReverse,
            })}

          <div className="relative z-10 w-full grid grid-cols-2 gap-4 items-end pt-10">
            {/* 左：プレイヤーA */}
            <div
              className={`relative flex flex-col items-center transition-transform duration-200 ${
                clashStage === 'LUNGE' && latestAttackerIsA
                  ? 'translate-x-4 -translate-y-1'
                  : clashStage === 'IMPACT' && latestDmgToA > 0
                    ? 'animate-battle-shake'
                    : ''
              }`}
            >
              {clashStage === 'IMPACT' && latestDmgToA > 0 && (
                <div className="animate-dq-dmg-pop pointer-events-none absolute -top-6 z-30 px-3 py-0.5 rounded-full bg-rose-600 border-2 border-white font-dq font-black text-base text-white shadow-lg tabular-nums">
                  {isCounterReverse && latestAttackerIsA ? '倍返し ' : ''}-{latestDmgToA}
                </div>
              )}
              {statsA.hp <= 0 ? (
                <CoffinPixelSprite size={58} ribbonColor={playerA.color} floatingSoul />
              ) : (
                <CharacterPixelSprite
                  characterId={playerA.characterId}
                  jobId={playerA.jobId}
                  playerColor={playerA.color}
                  isDarkLord={playerA.darkLordTurns > 0}
                  animated
                  size={68}
                />
              )}
              <div className="w-16 h-2.5 rounded-full bg-black/55 -mt-1" />
            </div>

            {/* 右：モンスター or プレイヤーB */}
            <div
              key={`opp_hit_${b.logs.length}`}
              className={`relative flex flex-col items-center transition-transform duration-200 ${
                clashStage === 'LUNGE' && !latestAttackerIsA
                  ? '-translate-x-4 -translate-y-1'
                  : clashStage === 'IMPACT' && latestDmgToB > 0
                    ? 'animate-battle-shake'
                    : ''
              }`}
            >
              {clashStage === 'IMPACT' && latestDmgToB > 0 && (
                <div className="animate-dq-dmg-pop pointer-events-none absolute -top-6 z-30 px-3 py-0.5 rounded-full bg-amber-400 border-2 border-white font-dq font-black text-base text-slate-950 shadow-lg tabular-nums">
                  {latestBattleLog?.isCrit ? 'かいしん ' : ''}-{latestDmgToB}
                </div>
              )}
              {b.isPvp && playerB ? (
                statsB.hp <= 0 ? (
                  <CoffinPixelSprite size={58} ribbonColor={playerB.color} floatingSoul />
                ) : (
                  <CharacterPixelSprite
                    characterId={playerB.characterId}
                    jobId={playerB.jobId}
                    playerColor={playerB.color}
                    isDarkLord={playerB.darkLordTurns > 0}
                    animated
                    size={68}
                  />
                )
              ) : b.monster?.isFieldBoss ? (
                <BossArtwork
                  bossId={b.defenderId}
                  spriteDefId={b.monster.spriteDefId ?? b.monster.defId}
                  name={b.monster.name}
                  size="battle"
                  className={clashStage === 'IMPACT' && latestDmgToB > 0 ? 'brightness-125' : ''}
                />
              ) : (
                <MonsterPixelSprite
                  monsterId={b.monster?.spriteDefId ?? b.monster?.defId ?? 'm_slime_knight'}
                  size={96}
                  className={`drop-shadow-[0_8px_12px_rgba(0,0,0,0.85)] ${
                    clashStage === 'IMPACT' && latestDmgToB > 0 ? 'brightness-150' : ''
                  }`}
                />
              )}
              <div className="w-20 h-2.5 rounded-full bg-black/55 -mt-1.5" />
            </div>
          </div>
        </div>

        {/* 下段1：ドラクエ風 黒紺＋白枠メッセージウィンドウ（行動テキストを一本化） */}
        <div className="dq-window rounded-xl px-4 py-3 bg-[#0b1120] font-dq text-sm sm:text-base leading-relaxed space-y-1 min-h-[76px]">
          {!latestBattleLog ? (
            <div className="text-white">
              ▶ {b.isPvp ? `${playerB?.name ?? ''} が しょうぶを いどんできた！` : `${b.monster?.name ?? ''} が あらわれた！`}
            </div>
          ) : (
            <>
              <div className="text-white">
                ▶ {latestAtkActorName} の{' '}
                <span className="text-[#fde68a] font-black">
                  {latestBattleLog.spellName
                    ? `じゅもん「${latestBattleLog.spellName}」`
                    : ATK_CMD_LABEL[latestBattleLog.atkCmd]}
                </span>
                ！
                <span className="text-slate-300 text-xs sm:text-sm ml-1.5">
                  （{latestDefActorName}：{DEF_CMD_LABEL[latestBattleLog.defCmd]}）
                </span>
              </div>
              <div className="text-[#fde68a] font-black tabular-nums">
                {latestBattleLog.damageToAttacker > 0 && latestBattleLog.damageToDefender === 0
                  ? `▶ カウンター！ ${latestAtkActorName} に ${latestBattleLog.damageToAttacker} のダメージ！`
                  : latestBattleLog.damageToDefender > 0
                    ? `▶ ${latestBattleLog.isCrit ? 'かいしんの いちげき！ ' : ''}${latestDefActorName} に ${latestBattleLog.damageToDefender} のダメージ！${
                        latestBattleLog.damageToAttacker > 0
                          ? `（反撃 ${latestBattleLog.damageToAttacker}）`
                          : ''
                      }`
                    : `▶ ${latestBattleLog.note}`}
              </div>
            </>
          )}
        </div>

        {/* 下段2：ドラクエ式 2×2テキストコマンドウィンドウ ＋ 1行ガイド */}
        {!canControl ? (
          <div className="dq-window rounded-xl py-4 text-center font-dq text-sm font-bold text-[#fde68a] bg-[#0b1120]">
            ▶ {expectedActorName} が コマンドを えらんでいます…
          </div>
        ) : !isWaitingForDef ? (
          <div className="dq-window rounded-xl p-3 bg-[#0b1120] space-y-2">
            <div className="font-dq text-xs sm:text-sm font-bold text-[#fde68a]">
              ▶ {expectedActorName} は どうする？
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {(
                [
                  { cmd: 'ATTACK' as BattleAttackCommand, label: 'たたかう' },
                  { cmd: 'SPECIAL' as BattleAttackCommand, label: '必殺' },
                  {
                    cmd: 'MAGIC' as BattleAttackCommand,
                    label: atkSpell ? `じゅもん(${atkSpell.name})` : 'じゅもん',
                  },
                  { cmd: 'FLEE' as BattleAttackCommand, label: 'にげる' },
                ]
              ).map(({ cmd, label }) => (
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
                  className="dq-cmd px-3 py-2.5 rounded-lg bg-[#131c31]/75 hover:bg-[#1e293b] border border-white/30 hover:border-[#d4af37] text-left font-dq font-black text-sm sm:text-base text-white flex items-center gap-1.5 min-h-[48px] cursor-pointer"
                >
                  <span className="dq-cursor text-[#fde68a] shrink-0">▶</span>
                  <span className="truncate">{label}</span>
                </button>
              ))}
            </div>
            <div className="min-h-[22px] pt-1 border-t border-white/15 text-xs text-slate-300 tabular-nums truncate">
              {hoveredAtkCmd ? (
                (() => {
                  const range = estimateCommandDamageRange(
                    hoveredAtkCmd,
                    curAtkStats,
                    curDefStats,
                    atkSpell,
                  );
                  return (
                    <span>
                      <span className="text-[#fde68a] font-bold">
                        [{ATK_CMD_LABEL[hoveredAtkCmd]}]
                      </span>{' '}
                      {range ? `予想 ${range.min}〜${range.max} ダメージ / ` : ''}
                      {ATK_CMD_HINT[hoveredAtkCmd]}
                    </span>
                  );
                })()
              ) : (
                <span>コマンドを えらんでください</span>
              )}
            </div>
          </div>
        ) : (
          <div className="dq-window rounded-xl p-3 bg-[#0b1120] space-y-2">
            <div className="font-dq text-xs sm:text-sm font-bold text-[#fde68a] flex items-center justify-between gap-2 flex-wrap">
              <span>▶ {expectedActorName} の まもり</span>
              {!b.isPvp && (
                <span className="px-2 py-0.5 rounded border border-rose-400 text-rose-300 text-xs">
                  敵は【{ATK_CMD_LABEL[b.pendingAtkCmd!]}】の構え！
                </span>
              )}
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {(
                [
                  { cmd: 'DEFEND' as BattleDefenseCommand, label: 'ぼうぎょ' },
                  { cmd: 'COUNTER' as BattleDefenseCommand, label: 'カウンター' },
                  {
                    cmd: 'BARRIER' as BattleDefenseCommand,
                    label: defSpell ? `バリア(${defSpell.name})` : 'バリア',
                  },
                  { cmd: 'SURRENDER' as BattleDefenseCommand, label: 'こうさん' },
                ]
              ).map(({ cmd, label }) => (
                <button
                  key={cmd}
                  type="button"
                  onMouseEnter={() => setHoveredDefCmd(cmd)}
                  onMouseLeave={() => setHoveredDefCmd(null)}
                  onFocus={() => setHoveredDefCmd(cmd)}
                  onBlur={() => setHoveredDefCmd(null)}
                  onClick={() => {
                    setHoveredDefCmd(null);
                    onDispatch({
                      type: 'BATTLE_DEFENSE_CMD',
                      playerId: expectedActorId,
                      command: cmd,
                    });
                  }}
                  className="dq-cmd px-3 py-2.5 rounded-lg bg-[#131c31]/75 hover:bg-[#1e293b] border border-white/30 hover:border-[#d4af37] text-left font-dq font-black text-sm sm:text-base text-white flex items-center gap-1.5 min-h-[48px] cursor-pointer"
                >
                  <span className="dq-cursor text-[#fde68a] shrink-0">▶</span>
                  <span className="truncate">{label}</span>
                </button>
              ))}
            </div>
            <div className="min-h-[22px] pt-1 border-t border-white/15 text-xs text-slate-300 truncate">
              {hoveredDefCmd ? (
                <span>
                  <span className="text-[#fde68a] font-bold">
                    [{DEF_CMD_LABEL[hoveredDefCmd]}]
                  </span>{' '}
                  {DEF_CMD_HINT[hoveredDefCmd]}
                </span>
              ) : (
                <span>まもりの コマンドを えらんでください</span>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
