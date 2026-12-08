import { PRANK_TITLES } from '../data/characters';
import {
  getArmor,
  getAttackSpell,
  getDefenseSpell,
  getWeapon,
  isShopPurchasable,
  ITEM_BY_ID,
  RARE_NONSHOP_ITEMS,
} from '../data/items';
import { MONSTERS } from '../data/monsters';
import {
  BattleAttackCommand,
  BattleDefenseCommand,
  BattleState,
  GameEvent,
  GameState,
  PlayerState,
  PlayerStats,
} from '../types/game';
import { calculatePlayerNetWorth, recalculateAllAreas } from './economy';
import { pickOne, randInt } from './rng';
import {
  calculateCombatPower,
  getBattleEra,
  getEffectiveStats,
  grantExpAndLevelUp,
  hasInheritPassive,
  tryApplyCurseToTile,
  updatePlayerMatchStats,
} from './rpg';

function getCombatantStats(state: GameState, combatantId: string, battle: BattleState): PlayerStats {
  if (
    !battle.isPvp &&
    battle.monster &&
    (combatantId === battle.monster.defId || combatantId === battle.defenderId)
  ) {
    return battle.monster.stats;
  }
  const p = state.players.find((pl) => pl.id === combatantId);
  return p ? getEffectiveStats(p) : { maxHp: 50, hp: 50, at: 10, df: 10, mg: 10, sp: 10 };
}

function getCombatantName(state: GameState, combatantId: string, battle: BattleState): string {
  if (
    !battle.isPvp &&
    battle.monster &&
    (combatantId === battle.monster.defId || combatantId === battle.defenderId)
  ) {
    return battle.monster.name;
  }
  return state.players.find((pl) => pl.id === combatantId)?.name ?? '不明';
}

function isHumanInvolvedInBattle(state: GameState, battle: BattleState): boolean {
  const a = state.players.find((p) => p.id === battle.attackerId);
  const d = battle.isPvp ? state.players.find((p) => p.id === battle.defenderId) : null;
  return Boolean((a && !a.isCpu) || (d && !d.isCpu));
}

function pickCpuBattleAttackCmd(
  state: GameState,
  battle: BattleState,
  atkActorId: string,
  defActorId: string,
): { cmd: BattleAttackCommand; nextRng: number } {
  const atkP = state.players.find((p) => p.id === atkActorId);
  const eff = atkP ? getEffectiveStats(atkP) : null;
  const oppStats = getCombatantStats(state, defActorId, battle);
  let pool: BattleAttackCommand[] =
    eff && eff.mg > eff.at ? ['MAGIC', 'ATTACK', 'SPECIAL'] : ['ATTACK', 'SPECIAL', 'MAGIC'];

  if (atkP?.cpuDifficulty === 'HARD' && eff) {
    const canMagic = Boolean(atkP.attackSpellId) && eff.mg >= eff.at * 0.85;
    if (oppStats.hp <= Math.max(16, Math.floor(eff.at * 1.1))) {
      pool = ['ATTACK', 'ATTACK', 'SPECIAL', ...(canMagic ? (['MAGIC'] as const) : [])];
    } else if (canMagic && oppStats.df > oppStats.mg * 1.15) {
      pool = ['MAGIC', 'MAGIC', 'MAGIC', 'ATTACK', 'SPECIAL'];
    } else if (eff.at > oppStats.df * 1.2) {
      pool = ['SPECIAL', 'ATTACK', 'ATTACK', ...(canMagic ? (['MAGIC'] as const) : [])];
    }
  }
  const picked = pickOne(state.rngState, pool);
  return { cmd: picked.value, nextRng: picked.nextState };
}

function pickCpuBattleDefenseCmd(
  state: GameState,
  battle: BattleState,
  atkActorId: string,
  defActorId: string,
): { cmd: BattleDefenseCommand; nextRng: number } {
  const defP = state.players.find((p) => p.id === defActorId);
  const oppP = state.players.find((p) => p.id === atkActorId);
  const oppStats = getCombatantStats(state, atkActorId, battle);
  const defStats = getCombatantStats(state, defActorId, battle);

  if (defP?.cpuDifficulty === 'HARD') {
    const oppIsMage =
      oppStats.mg >= oppStats.at * 0.85 && (oppP ? Boolean(oppP.attackSpellId) : true);
    if (oppIsMage) {
      const picked = pickOne(state.rngState, [
        'BARRIER',
        'BARRIER',
        'BARRIER',
        'BARRIER',
        'BARRIER',
        'BARRIER',
        'BARRIER',
        'DEFEND',
        'DEFEND',
        'COUNTER',
        'DEFEND',
      ] as const);
      return { cmd: picked.value, nextRng: picked.nextState };
    }
    if (oppStats.at > oppStats.mg && (defStats.hp <= defStats.maxHp * 0.6 || oppStats.at >= 20)) {
      const picked = pickOne(state.rngState, [
        'COUNTER',
        'COUNTER',
        'COUNTER',
        'COUNTER',
        'COUNTER',
        'COUNTER',
        'DEFEND',
        'DEFEND',
        'DEFEND',
        'BARRIER',
        'DEFEND',
      ] as const);
      return { cmd: picked.value, nextRng: picked.nextState };
    }
  }

  const pool: readonly BattleDefenseCommand[] = battle.isPvp
    ? ['DEFEND', 'COUNTER', 'BARRIER']
    : ['DEFEND', 'COUNTER', 'BARRIER', 'DEFEND'];
  const picked = pickOne(state.rngState, pool);
  return { cmd: picked.value, nextRng: picked.nextState };
}

function autoResolveCpuBattleLoop(
  initialState: GameState,
  events: GameEvent[],
): GameState {
  let s = initialState;
  let guard = 0;

  while (s.phase === 'BATTLE' && s.battle && guard < 12) {
    guard += 1;
    const b = s.battle;
    const { atkActorId, defActorId } = getActiveBattleActorIds(b);

    let atkCmd = b.pendingAtkCmd;
    if (!atkCmd) {
      const atkRes = pickCpuBattleAttackCmd(s, b, atkActorId, defActorId);
      s = { ...s, rngState: atkRes.nextRng };
      atkCmd = atkRes.cmd;
    }

    const defRes = pickCpuBattleDefenseCmd(s, b, atkActorId, defActorId);
    s = { ...s, rngState: defRes.nextRng };
    const defCmd = defRes.cmd;

    s = resolveBattleExchange(s, atkCmd, defCmd, events);
  }

  // CPU同士のPvP報酬も自動で即時適用してTURN_ENDへ
  if (s.phase === 'PVP_REWARD' && s.pvpRewardWinnerId && s.pvpRewardLoserId) {
    const winner = s.players.find((p) => p.id === s.pvpRewardWinnerId);
    const loser = s.players.find((p) => p.id === s.pvpRewardLoserId);
    if (winner && loser && winner.isCpu && loser.isCpu) {
      const loserShops = s.tileOrder
        .map((id) => s.tiles[id])
        .filter((t) => t.ownerId === loser.id)
        .sort((a, b) => (b.shopValue ?? 250) - (a.shopValue ?? 250));
      const bestShop = loserShops[0];
      const shopHalfPrice = bestShop ? Math.floor((bestShop.shopValue ?? 250) * 0.5) : 999999;

      if (winner.cpuDifficulty === 'HARD' && bestShop && winner.cash >= shopHalfPrice + 100) {
        s = applyPvpRewardChoice(
          s,
          winner.id,
          'SHOP',
          { targetTileId: bestShop.id },
          events,
        );
      } else {
        const choicePick = pickOne(s.rngState, ['CASH', 'ITEM', 'PRANK_TITLE'] as const);
        s = { ...s, rngState: choicePick.nextState };
        const titlePick = pickOne(s.rngState, PRANK_TITLES);
        s = { ...s, rngState: titlePick.nextState };
        s = applyPvpRewardChoice(
          s,
          winner.id,
          loser.cash >= 250 ? choicePick.value : 'PRANK_TITLE',
          { prankTitle: titlePick.value },
          events,
        );
      }
    }
  }

  return s;
}

function getJobSpeedMult(player: PlayerState): number {
  const jobMult =
    player.jobId === 'LIQUID_METAL_SLIME'
      ? 1.45
      : player.jobId === 'KILLER_MACHINE'
        ? 1.25
        : player.jobId === 'NINJA' || player.jobId === 'RANGER'
          ? 1.2
          : player.jobId === 'GODHAND'
            ? 1.15
            : player.jobId === 'MARTIAL_ARTIST' || player.jobId === 'DANCER'
              ? 1.1
              : 1.0;
  const inheritMult =
    (hasInheritPassive(player, 'NINJA') ? 1.12 : 1.0) *
    (hasInheritPassive(player, 'RANGER') ? 1.1 : 1.0);
  return jobMult * inheritMult * (getWeapon(player.weaponId)?.effect === 'FIRST_STRIKE' ? 1.25 : 1.0);
}

export function initPvpBattle(
  state: GameState,
  attackerId: string,
  defenderId: string,
  events: GameEvent[],
): GameState {
  const a = state.players.find((p) => p.id === attackerId)!;
  const d = state.players.find((p) => p.id === defenderId)!;
  const aSp = getEffectiveStats(a).sp * getJobSpeedMult(a);
  const dSp = getEffectiveStats(d).sp * getJobSpeedMult(d);
  const firstId = aSp >= dSp ? a.id : d.id;
  const secondId = firstId === a.id ? d.id : a.id;

  const battle: BattleState = {
    isPvp: true,
    attackerId,
    defenderId,
    round: 1,
    maxRounds: 3,
    turnOrder: [firstId, secondId],
    currentAttackerSide: firstId === attackerId ? 'A' : 'B',
    pendingAtkCmd: null,
    logs: [],
    winnerId: null,
    loserId: null,
    endedByFlee: false,
    endedBySurrender: false,
  };

  const humanInvolved = !a.isCpu || !d.isCpu;
  events.push({
    id: `evt_${state.seq}_pvp_start`,
    type: 'BATTLE_START',
    title: `直接対決！ ${a.name} VS ${d.name}`,
    detail: `同じマスで激突！ 読み合いコマンドバトル開始！`,
    actorId: attackerId,
    targetId: defenderId,
    accentColor: '#dc2626',
    isCutin: humanInvolved,
  });

  const nextState: GameState = {
    ...state,
    phase: 'BATTLE',
    battle,
    logs: [...state.logs, `【直接対決】${a.name} と ${d.name} のバトルが始まった！`],
  };

  if (!humanInvolved) {
    return autoResolveCpuBattleLoop(nextState, events);
  }
  return nextState;
}

export function initMonsterBattle(
  state: GameState,
  playerId: string,
  tier: 1 | 2 | 3,
  events: GameEvent[],
): GameState {
  const era = getBattleEra(state);
  const effectiveTier = Math.min(3, tier + era.tierBoost) as 1 | 2 | 3;
  const pool = MONSTERS.filter((m) => m.tier === effectiveTier);
  const picked = pickOne(state.rngState, pool);
  const monster = picked.value;
  const scaledStats: PlayerStats = {
    maxHp: Math.round(monster.stats.maxHp * era.statMult),
    hp: Math.round(monster.stats.maxHp * era.statMult),
    at: Math.round(monster.stats.at * era.statMult),
    df: Math.round(monster.stats.df * era.statMult),
    mg: Math.round(monster.stats.mg * era.statMult),
    sp: Math.round(monster.stats.sp * era.statMult),
  };
  const scaledName = era.era === 3 ? `【覚醒】${monster.name}` : monster.name;
  const scaledGold = Math.round(monster.rewardGold * era.goldRewardMult);
  const scaledExp = Math.round(monster.rewardExp * era.rewardMult);

  const player = state.players.find((p) => p.id === playerId)!;
  const pSp = getEffectiveStats(player).sp * getJobSpeedMult(player);
  const firstId = pSp >= scaledStats.sp ? player.id : monster.id;
  const secondId = firstId === player.id ? monster.id : player.id;

  let rng = picked.nextState;
  let initialPendingAtk: BattleAttackCommand | null = null;
  if (firstId === monster.id) {
    const mAtk = pickOne(rng, monster.preferredCommands);
    rng = mAtk.nextState;
    initialPendingAtk = mAtk.value;
  }

  const battle: BattleState = {
    isPvp: false,
    attackerId: playerId,
    defenderId: monster.id,
    monster: {
      defId: monster.id,
      name: scaledName,
      stats: scaledStats,
      rewardGold: scaledGold,
      rewardExp: scaledExp,
      preferredCommands: [...monster.preferredCommands],
    },
    round: 1,
    maxRounds: 3,
    turnOrder: [firstId, secondId],
    currentAttackerSide: firstId === playerId ? 'A' : 'B',
    pendingAtkCmd: initialPendingAtk,
    logs: [],
    winnerId: null,
    loserId: null,
    endedByFlee: false,
    endedBySurrender: false,
  };

  events.push({
    id: `evt_${state.seq}_pve_start`,
    type: 'BATTLE_START',
    title: `${scaledName} が現れた！`,
    detail: `${era.label}・Tier${effectiveTier} モンスター（報酬 ${scaledGold}G / ${scaledExp}EXP）とのバトル！`,
    actorId: playerId,
    accentColor: '#f97316',
  });

  const nextState: GameState = {
    ...state,
    rngState: rng,
    phase: 'BATTLE',
    battle,
    logs: [...state.logs, `${player.name}は「${scaledName}」(${era.label})と戦闘になった！`],
  };

  if (player.isCpu) {
    return autoResolveCpuBattleLoop(nextState, events);
  }
  return nextState;
}

export function initFieldBossBattle(
  state: GameState,
  playerId: string,
  events: GameEvent[],
): GameState {
  const boss = state.fieldBoss;
  if (!boss) return initMonsterBattle(state, playerId, 3, events);

  const player = state.players.find((p) => p.id === playerId)!;
  const pSp = getEffectiveStats(player).sp * getJobSpeedMult(player);
  const firstId = pSp >= boss.stats.sp ? player.id : boss.bossId;
  const secondId = firstId === player.id ? boss.bossId : player.id;

  let rng = state.rngState;
  let initialPendingAtk: BattleAttackCommand | null = null;
  if (firstId === boss.bossId) {
    const mAtk = pickOne(rng, boss.preferredCommands);
    rng = mAtk.nextState;
    initialPendingAtk = mAtk.value;
  }

  const battle: BattleState = {
    isPvp: false,
    attackerId: playerId,
    defenderId: boss.bossId,
    monster: {
      defId: boss.bossId,
      spriteDefId: boss.spriteDefId,
      name: `【BOSS】${boss.name}`,
      tribe: boss.tribe,
      isFieldBoss: true,
      stats: { ...boss.stats },
      rewardGold: boss.rewardGold,
      rewardExp: boss.rewardExp,
      preferredCommands: [...boss.preferredCommands],
    },
    round: 1,
    maxRounds: 4,
    turnOrder: [firstId, secondId],
    currentAttackerSide: firstId === playerId ? 'A' : 'B',
    pendingAtkCmd: initialPendingAtk,
    logs: [],
    winnerId: null,
    loserId: null,
    endedByFlee: false,
    endedBySurrender: false,
  };

  events.push({
    id: `evt_${state.seq}_boss_start`,
    type: 'BATTLE_START',
    title: `👑 ${boss.name} に挑む！`,
    detail: `${boss.title}との決戦！（報酬 ${boss.rewardGold}G / ${boss.rewardExp}EXP / 激レア武具）`,
    actorId: playerId,
    accentColor: '#ef4444',
  });

  const nextState: GameState = {
    ...state,
    rngState: rng,
    phase: 'BATTLE',
    battle,
    logs: [...state.logs, `${player.name}はフィールドボス「${boss.name}」と戦闘に突入した！`],
  };

  if (player.isCpu) {
    return autoResolveCpuBattleLoop(nextState, events);
  }
  return nextState;
}

export function getActiveBattleActorIds(battle: BattleState): {
  atkActorId: string;
  defActorId: string;
} {
  if (battle.currentAttackerSide === 'A') {
    return { atkActorId: battle.attackerId, defActorId: battle.defenderId };
  }
  return { atkActorId: battle.defenderId, defActorId: battle.attackerId };
}

export function resolveBattleExchange(
  state: GameState,
  atkCmd: BattleAttackCommand,
  defCmd: BattleDefenseCommand,
  events: GameEvent[],
): GameState {
  if (!state.battle) return state;
  const battle = { ...state.battle, logs: [...state.battle.logs] };
  let rng = state.rngState;
  const { atkActorId, defActorId } = getActiveBattleActorIds(battle);

  const atkStats = getCombatantStats(state, atkActorId, battle);
  const defStats = getCombatantStats(state, defActorId, battle);
  const atkName = getCombatantName(state, atkActorId, battle);
  const defName = getCombatantName(state, defActorId, battle);

  const atkPlayer = state.players.find((p) => p.id === atkActorId) ?? null;
  const defPlayer = state.players.find((p) => p.id === defActorId) ?? null;
  const atkWeapon = atkPlayer ? getWeapon(atkPlayer.weaponId) : null;
  const defArmor = defPlayer ? getArmor(defPlayer.armorId) : null;
  const atkSpell = atkPlayer ? getAttackSpell(atkPlayer.attackSpellId) : null;
  const defSpell = defPlayer ? getDefenseSpell(defPlayer.defenseSpellId) : null;

  let dmgToDef = 0;
  let dmgToAtk = 0;
  let healAtk = 0;
  let healDef = 0;
  let stolenCashByAtk = 0;
  let curseCashDrain = 0;
  let atkCashSpent = 0;
  let defGoldInsurance = 0;
  let note = '';
  let clashLabel = '';
  let isCrit = false;
  let effectiveTag: string | null = null;
  let usedSpellName: string | undefined;
  let endedByFlee = false;
  let endedBySurrender = false;

  if (defCmd === 'SURRENDER') {
    endedBySurrender = true;
    clashLabel = '🏳 こうさん';
    note = `${defName}は降参した！`;
  } else if (atkCmd === 'FLEE') {
    const fleeBonus =
      (atkPlayer && (atkPlayer.jobId === 'THIEF' || atkPlayer.jobId === 'NINJA') ? 20 : 0) +
      (atkPlayer?.jobId === 'RANGER' ? 15 : 0) +
      (atkPlayer && hasInheritPassive(atkPlayer, 'THIEF') ? 10 : 0);
    const rate =
      atkPlayer?.jobId === 'LIQUID_METAL_SLIME'
        ? 95
        : Math.min(90, Math.max(25, 50 + (atkStats.sp - defStats.sp) * 2 + fleeBonus));
    const roll = randInt(rng, 1, 100);
    rng = roll.nextState;
    if (roll.value <= rate) {
      endedByFlee = true;
      clashLabel = '💨 逃走成功';
      note = `${atkName}は素早く戦場から逃走した！`;
    } else {
      clashLabel = '⛔ 逃走失敗';
      note = `${atkName}の逃走は失敗した！`;
    }
  } else {
    const varRoll = randInt(rng, 92, 108);
    rng = varRoll.nextState;
    let variance = varRoll.value / 100;

    let baseJobBuffMult = 1.0;
    let slayerAdditiveBonus = 0;
    let jobCritBonus = 0;
    if (atkPlayer) {
      if (atkPlayer.jobId === 'WARRIOR' && atkCmd === 'SPECIAL') baseJobBuffMult *= 1.15;
      if (atkPlayer.jobId === 'MARTIAL_ARTIST' && (atkCmd === 'ATTACK' || atkCmd === 'SPECIAL')) {
        baseJobBuffMult *= 1.1;
        jobCritBonus += 15;
      }
      if (atkPlayer.jobId === 'BATTLEMASTER' && (atkCmd === 'ATTACK' || atkCmd === 'SPECIAL')) {
        baseJobBuffMult *= 1.2;
      }
      if (atkPlayer.jobId === 'GODHAND' && (atkCmd === 'ATTACK' || atkCmd === 'SPECIAL')) {
        baseJobBuffMult *= 1.3;
        jobCritBonus += 25;
      }
      if (atkPlayer.jobId === 'ARMAMENTALIST') {
        baseJobBuffMult *= 1.15;
      }
      if (
        (atkPlayer.jobId === 'MAGE' ||
          atkPlayer.jobId === 'SAGE' ||
          atkPlayer.jobId === 'DRUID' ||
          atkPlayer.jobId === 'LIQUID_METAL_SLIME') &&
        atkCmd === 'MAGIC'
      ) {
        baseJobBuffMult *=
          atkPlayer.jobId === 'DRUID'
            ? 1.42
            : atkPlayer.jobId === 'SAGE'
              ? 1.25
              : atkPlayer.jobId === 'MAGE'
                ? 1.2
                : 1.15;
      }
      if (atkPlayer.jobId === 'HERO') {
        baseJobBuffMult *= 1.25;
        jobCritBonus += 15;
      }
      if (atkPlayer.jobId === 'DRAGON') {
        baseJobBuffMult *= 1.28;
        jobCritBonus += 20;
      }
      if (atkPlayer.jobId === 'DANCER') {
        jobCritBonus += 10;
      }
      if (atkPlayer.jobId === 'PIRATE' && (atkCmd === 'ATTACK' || atkCmd === 'SPECIAL')) {
        baseJobBuffMult *= 1.15;
      }
      if (atkPlayer.jobId === 'RANGER' && (atkCmd === 'ATTACK' || atkCmd === 'SPECIAL')) {
        baseJobBuffMult *= 1.14;
      }
      if (atkPlayer.jobId === 'MONSTER_MASTER') {
        if (!battle.isPvp && battle.monster) {
          baseJobBuffMult *= 1.25;
        }
        if (atkCmd === 'ATTACK' || atkCmd === 'SPECIAL') {
          baseJobBuffMult *= 1.1;
        }
      }
      if (atkPlayer.jobId === 'FORTUNE_TELLER' && atkCmd === 'MAGIC') {
        baseJobBuffMult *= 1.2;
      }
      if (atkPlayer.jobId === 'DARK_KNIGHT') {
        baseJobBuffMult *= 1.26;
        jobCritBonus += 15;
      }
      // 継承パッシブ攻撃・会心補正
      if (hasInheritPassive(atkPlayer, 'WARRIOR') && atkCmd === 'SPECIAL') {
        baseJobBuffMult *= 1.08;
      }
      if (hasInheritPassive(atkPlayer, 'MAGE') && atkCmd === 'MAGIC') {
        baseJobBuffMult *= 1.1;
      }
      if (hasInheritPassive(atkPlayer, 'MARTIAL_ARTIST')) {
        jobCritBonus += 8;
      }
      if (hasInheritPassive(atkPlayer, 'DANCER')) {
        jobCritBonus += 5;
      }
      if (
        hasInheritPassive(atkPlayer, 'BATTLEMASTER') &&
        (atkCmd === 'ATTACK' || atkCmd === 'SPECIAL')
      ) {
        baseJobBuffMult *= 1.1;
      }
      if (hasInheritPassive(atkPlayer, 'SAGE') && atkCmd === 'MAGIC') {
        baseJobBuffMult *= 1.12;
      }
      if (hasInheritPassive(atkPlayer, 'ARMAMENTALIST')) {
        baseJobBuffMult *= 1.08;
      }
      if (hasInheritPassive(atkPlayer, 'MONSTER_MASTER') && !battle.isPvp && battle.monster) {
        baseJobBuffMult *= 1.15;
      }
      if (hasInheritPassive(atkPlayer, 'HERO')) {
        baseJobBuffMult *= 1.1;
      }
      if (
        hasInheritPassive(atkPlayer, 'GODHAND') &&
        (atkCmd === 'ATTACK' || atkCmd === 'SPECIAL')
      ) {
        baseJobBuffMult *= 1.12;
        jobCritBonus += 10;
      }
      if (hasInheritPassive(atkPlayer, 'DRUID') && atkCmd === 'MAGIC') {
        baseJobBuffMult *= 1.16;
      }
      if (hasInheritPassive(atkPlayer, 'DRAGON')) {
        baseJobBuffMult *= 1.12;
      }
      if ((atkPlayer.attackBuffTurns ?? 0) > 0) {
        baseJobBuffMult *= 1.25;
      }
      if (
        (atkPlayer.jobId === 'HERO' || atkWeapon?.effect === 'DARK_LORD_SLAYER') &&
        defPlayer &&
        defPlayer.darkLordTurns > 0
      ) {
        slayerAdditiveBonus += atkPlayer.jobId === 'HERO' ? 0.4 : 0.3;
      }
      if (atkWeapon?.effect === 'UNDERDOG_POWER') {
        const missingRatio = 1 - Math.min(1, atkStats.hp / Math.max(1, atkStats.maxHp));
        slayerAdditiveBonus += missingRatio * 0.6;
      }
      if (atkWeapon?.effect === 'FIRST_STRIKE' && battle.round === 1) {
        slayerAdditiveBonus += 0.25;
      }
      if (atkWeapon?.effect === 'SPECIAL_BOOST' && atkCmd === 'SPECIAL') {
        slayerAdditiveBonus += 0.3;
      }
      if (atkWeapon?.effect === 'WEALTH_BLADE') {
        slayerAdditiveBonus += (Math.min(3000, Math.max(0, atkPlayer.cash)) / 3000) * 0.35;
      }
      if (atkWeapon?.effect === 'FREEZE_STRIKE' && atkCmd !== 'MAGIC') {
        slayerAdditiveBonus += 0.15;
      }
      if (atkWeapon?.effect === 'BERSERK_BLADE') {
        if (atkCmd === 'SPECIAL') {
          jobCritBonus += 25;
        }
        if (atkCmd !== 'MAGIC' && defCmd === 'DEFEND') {
          slayerAdditiveBonus += 0.2;
        }
      }
      if (atkWeapon?.effect === 'MAOU_DRAGON_BLADE') {
        if (atkCmd === 'SPECIAL') {
          slayerAdditiveBonus += 0.25;
        }
        if (atkCmd !== 'MAGIC') {
          jobCritBonus += 30;
        }
      }
      if (atkWeapon?.effect === 'DRAGON_SLAYER') {
        const isDragonTarget =
          defPlayer?.jobId === 'DRAGON' || battle.monster?.tribe === 'DRAGON';
        if (isDragonTarget) {
          slayerAdditiveBonus += 0.7;
          effectiveTag = 'ドラゴン特攻!';
        }
      }
      if (atkWeapon?.effect === 'METAL_SLAYER') {
        const isMetalTarget =
          defPlayer?.jobId === 'LIQUID_METAL_SLIME' || battle.monster?.tribe === 'METAL';
        if (isMetalTarget) {
          slayerAdditiveBonus += 0.65;
          effectiveTag = 'メタル特攻!';
        }
      }
      if (atkWeapon?.effect === 'BOSS_SLAYER') {
        const isBossTarget =
          Boolean(battle.monster?.isFieldBoss) || Boolean(defPlayer && defPlayer.darkLordTurns > 0);
        if (isBossTarget) {
          slayerAdditiveBonus += 0.55;
          effectiveTag = 'ボス特攻!';
        }
      }
      if (atkWeapon?.effect === 'GIANT_KILLER') {
        const atkPow = calculateCombatPower(atkPlayer);
        const defPow = defPlayer
          ? calculateCombatPower(defPlayer)
          : Math.round(
              defStats.maxHp * 0.45 +
                defStats.at * 2.4 +
                defStats.df * 1.8 +
                defStats.mg * 2.2 +
                defStats.sp * 1.4,
            );
        const isLowerWorth = defPlayer
          ? calculatePlayerNetWorth(state, atkPlayer.id) < calculatePlayerNetWorth(state, defPlayer.id)
          : false;
        if (atkPow < defPow || isLowerWorth) {
          slayerAdditiveBonus += 0.4;
          effectiveTag = effectiveTag ?? '格上特効!';
        }
      }
      if (atkWeapon?.effect === 'EXECUTIONER' && defStats.hp <= Math.floor(defStats.maxHp * 0.45)) {
        slayerAdditiveBonus += 0.45;
        effectiveTag = effectiveTag ?? '処刑の一撃!';
      }
      if (atkWeapon?.effect === 'COMBO_STORM') {
        slayerAdditiveBonus += (battle.round - 1) * 0.18;
      }
      if (atkWeapon?.effect === 'BARRIER_BREAKER') {
        slayerAdditiveBonus += 0.15;
      }
      if (atkWeapon?.effect === 'MARK_HUNTER') {
        const missingMarks = Math.max(0, 4 - atkPlayer.marks.length);
        if (missingMarks > 0) {
          slayerAdditiveBonus += missingMarks * 0.08;
        }
      }
    }

    let critMult = 1.0;
    if (atkWeapon?.effect === 'GAMBLE_STRIKE' && atkCmd !== 'MAGIC') {
      const gambleRoll = randInt(rng, 50, 240);
      rng = gambleRoll.nextState;
      variance = gambleRoll.value / 100;
    } else if (
      atkCmd !== 'MAGIC' &&
      (atkWeapon?.effect === 'CRIT_BOOST' ||
        atkWeapon?.effect === 'TRIPLE_BREAKER' ||
        atkWeapon?.effect === 'MAOU_DRAGON_BLADE' ||
        jobCritBonus > 0)
    ) {
      const critChance =
        (atkWeapon?.effect === 'CRIT_BOOST' || atkWeapon?.effect === 'TRIPLE_BREAKER' ? 28 : 0) +
        jobCritBonus;
      const critRoll = randInt(rng, 1, 100);
      rng = critRoll.nextState;
      if (critRoll.value <= Math.min(85, critChance)) {
        critMult = 1.3;
        isCrit = true;
      }
    }

    const atkJobMult = baseJobBuffMult * (1 + Math.min(0.8, slayerAdditiveBonus)) * critMult;

    const isMetalSlayerHit =
      atkWeapon?.effect === 'METAL_SLAYER' &&
      (defPlayer?.jobId === 'LIQUID_METAL_SLIME' || battle.monster?.tribe === 'METAL');
    let defJobReduce =
      defPlayer?.jobId === 'LIQUID_METAL_SLIME'
        ? isMetalSlayerHit
          ? 1.0
          : 0.65
        : defPlayer?.jobId === 'KILLER_MACHINE'
          ? 0.82
          : defPlayer?.jobId === 'HERO'
            ? 0.8
            : defPlayer?.jobId === 'PALADIN'
              ? 0.85
              : defPlayer?.jobId === 'DRAGON' || defPlayer?.jobId === 'FORTUNE_TELLER'
                ? 0.9
                : defPlayer?.jobId === 'DANCER' && atkCmd !== 'MAGIC'
                  ? 0.88
                  : 1.0;
    if (defPlayer) {
      if (hasInheritPassive(defPlayer, 'DANCER') && atkCmd !== 'MAGIC') defJobReduce *= 0.94;
      if (hasInheritPassive(defPlayer, 'PALADIN')) defJobReduce *= 0.92;
      if (hasInheritPassive(defPlayer, 'HERO')) defJobReduce *= 0.92;
      if (hasInheritPassive(defPlayer, 'LIQUID_METAL_SLIME')) defJobReduce *= 0.88;
    }
    if (defArmor?.effect === 'MAOU_DARK_ARMOR') {
      defJobReduce *= 0.82;
    }
    const isPierce =
      atkWeapon?.effect === 'PIERCE_DF' ||
      atkWeapon?.effect === 'TRIPLE_BREAKER' ||
      atkWeapon?.effect === 'MAOU_DRAGON_BLADE' ||
      atkWeapon?.effect === 'BARRIER_BREAKER' ||
      isMetalSlayerHit ||
      (atkCmd === 'MAGIC' && (atkSpell?.effect === 'JUDGEMENT' || atkSpell?.effect === 'MEDROA'));
    const isDarkKnightOrGodhandPierce =
      (atkPlayer?.jobId === 'GODHAND' || atkPlayer?.jobId === 'DARK_KNIGHT') && atkCmd !== 'MAGIC';
    const effectiveDf = isPierce
      ? defStats.df * 0.55
      : isDarkKnightOrGodhandPierce
        ? defStats.df * 0.85
        : defStats.df;
    const counterBoost = defArmor?.effect === 'COUNTER_BOOST' ? 1.45 : 1.0;

    if (atkCmd === 'ATTACK') {
      const baseDmg = Math.max(6, (atkStats.at * 1.45 - effectiveDf * 0.65) * atkJobMult * variance);
      if (defCmd === 'DEFEND') {
        const knightRed = defPlayer?.jobId === 'KNIGHT' ? 0.35 : 0.5;
        const knightInheritRed = defPlayer && hasInheritPassive(defPlayer, 'KNIGHT') ? 0.88 : 1.0;
        const barrierBreakRed = atkWeapon?.effect === 'BARRIER_BREAKER' ? 0.85 : knightRed;
        const spikeGuardRed =
          defArmor?.effect === 'SPIKE_SHIELD' || defArmor?.effect === 'MAOU_DARK_ARMOR' ? 0.85 : 1.0;
        dmgToDef = Math.max(
          3,
          Math.floor(baseDmg * barrierBreakRed * knightInheritRed * spikeGuardRed * defJobReduce),
        );
        clashLabel = atkWeapon?.effect === 'BARRIER_BREAKER' ? '💥 ガード貫通!' : '🛡 ぼうぎょ軽減';
        note = `${defName}の防御が通常攻撃を軽減！`;
      } else if (defCmd === 'COUNTER') {
        dmgToDef = Math.max(8, Math.floor(baseDmg * 1.2 * defJobReduce));
        clashLabel = '⚔️ カウンター潰し!!';
        note = `${atkName}の通常攻撃がカウンターを潰した！`;
      } else {
        dmgToDef = Math.max(6, Math.floor(baseDmg * defJobReduce));
        clashLabel = isCrit ? '⚡ かいしんのいちげき!!' : '⚔️ 通常こうげき';
        note = `${atkName}の${isCrit ? '会心の通常攻撃' : '通常攻撃'}がヒット！`;
      }
    } else if (atkCmd === 'SPECIAL') {
      const baseSpecial = Math.max(
        10,
        (atkStats.at * 2.15 - effectiveDf * 0.55) * atkJobMult * variance,
      );
      if (defCmd === 'COUNTER') {
        const knightBoost =
          (defPlayer?.jobId === 'KNIGHT' ? 1.25 : 1.0) *
          (defPlayer && hasInheritPassive(defPlayer, 'KNIGHT') ? 1.12 : 1.0);
        if (atkWeapon?.effect === 'COUNTER_BREAKER') {
          dmgToAtk = Math.max(
            5,
            Math.floor(baseSpecial * 1.35 * knightBoost * counterBoost * 0.4),
          );
          dmgToDef = Math.max(10, Math.floor(baseSpecial * 0.65 * defJobReduce));
          clashLabel = '🔨 カウンター粉砕!!';
          note = `${atkName}の豪撃が${defName}のカウンターをへし折った！`;
        } else {
          dmgToAtk = Math.max(12, Math.floor(baseSpecial * 1.35 * knightBoost * counterBoost));
          clashLabel = '⚡ 倍返しカウンター!!';
          note = `${defName}のカウンターが必殺技を完全返り討ち！！`;
        }
      } else if (defCmd === 'DEFEND') {
        dmgToDef = Math.max(12, Math.floor(baseSpecial * 1.35 * defJobReduce));
        clashLabel = '💥 ガード粉砕!!';
        note = `${atkName}の必殺技が防御を粉砕した！`;
      } else {
        dmgToDef = Math.max(10, Math.floor(baseSpecial * defJobReduce));
        clashLabel = isCrit ? '💥 かいしん必殺!!' : '💥 必殺炸裂!!';
        note = `${atkName}の必殺技が炸裂！`;
      }
    } else if (atkCmd === 'MAGIC') {
      const spellPower = atkSpell?.power ?? 16;
      const spellName = atkSpell?.name ?? '魔力弾';
      usedSpellName = spellName;
      let extraMagic = 0;
      if (atkSpell?.effect === 'GRAVITY') {
        extraMagic = Math.floor(defStats.hp * 0.22);
      } else if (atkSpell?.effect === 'MONEY_METEOR' && atkPlayer && atkPlayer.cash > 0) {
        atkCashSpent = Math.min(150, atkPlayer.cash);
        extraMagic = Math.floor(atkCashSpent * 0.35);
      } else if (atkSpell?.effect === 'MEDROA') {
        extraMagic = Math.floor(defStats.mg * 0.3 + 12);
        effectiveTag = effectiveTag ?? '❄️🔥メドローア消滅!';
      } else if (atkSpell?.effect === 'MADANTE') {
        extraMagic = Math.floor(atkStats.maxHp * 0.12);
        effectiveTag = effectiveTag ?? '✨究極マダンテ!';
      }
      const baseMagic = Math.max(
        10,
        (atkStats.mg * 1.3 + spellPower + extraMagic) * atkJobMult * variance,
      );
      if (defCmd === 'BARRIER' && !atkSpell?.ignoreBarrier && atkWeapon?.effect !== 'BARRIER_BREAKER') {
        const red = defSpell?.reductionRatio ?? 0.65;
        const refl = (defSpell?.reflectRatio ?? 0.2) * counterBoost;
        dmgToDef = Math.max(2, Math.floor(baseMagic * (1 - red) * defJobReduce));
        dmgToAtk = Math.max(2, Math.floor(baseMagic * refl));
        if (defSpell?.absorbHealRatio) {
          healDef += Math.max(3, Math.floor((baseMagic - dmgToDef) * defSpell.absorbHealRatio));
        }
        clashLabel = '🔮 魔法軽減＆反射!!';
        note = `${defName}の${defSpell?.name ?? '魔法障壁'}が【${spellName}】を軽減＆反射！`;
      } else {
        const armorMagicRed = defArmor?.effect === 'MAGIC_GUARD' ? 0.8 : 1.0;
        dmgToDef = Math.max(10, Math.floor(baseMagic * armorMagicRed * defJobReduce));
        clashLabel =
          atkSpell?.ignoreBarrier || atkWeapon?.effect === 'BARRIER_BREAKER'
            ? '✨ 障壁貫通魔法!!'
            : '✨ 魔法直撃!!';
        note = `${atkName}が【${spellName}】を放った！`;
      }

      if (atkSpell?.lifestealRatio && dmgToDef > 0) {
        healAtk += Math.floor(dmgToDef * atkSpell.lifestealRatio);
      }
    }

    if (
      dmgToDef > 0 &&
      (atkCmd === 'ATTACK' || atkCmd === 'SPECIAL') &&
      (atkWeapon?.effect === 'DOUBLE_STRIKE' ||
        atkPlayer?.jobId === 'KILLER_MACHINE' ||
        (atkPlayer && hasInheritPassive(atkPlayer, 'KILLER_MACHINE')))
    ) {
      const followRate =
        atkWeapon?.effect === 'DOUBLE_STRIKE' && atkPlayer?.jobId === 'KILLER_MACHINE'
          ? 0.4
          : atkWeapon?.effect === 'DOUBLE_STRIKE'
            ? atkPlayer && hasInheritPassive(atkPlayer, 'KILLER_MACHINE')
              ? 0.4
              : 0.35
            : atkPlayer?.jobId === 'KILLER_MACHINE'
              ? 0.25
              : 0.12;
      const bonusHit = Math.max(4, Math.floor(dmgToDef * followRate));
      dmgToDef += bonusHit;
      note += ` (連撃追撃 +${bonusHit}!)`;
    }
    if (dmgToDef > 0 && atkWeapon?.effect === 'CURSE_BLADE' && atkCmd !== 'MAGIC') {
      dmgToDef += 8;
      if (defPlayer && defPlayer.cash > 0) {
        curseCashDrain = Math.min(100, defPlayer.cash);
        note += ` (+8呪撃 / -${curseCashDrain}G!)`;
      } else {
        note += ' (+8呪撃!)';
      }
    }
    if (battle.isPvp) {
      const defCap = Math.max(
        1,
        Math.floor(defStats.maxHp * (atkCmd === 'SPECIAL' && isCrit ? 0.85 : 0.75)),
      );
      if (dmgToDef > defCap) {
        dmgToDef = defCap;
      }
      const atkCap = Math.max(1, Math.floor(atkStats.maxHp * 0.75));
      if (dmgToAtk > atkCap) {
        dmgToAtk = atkCap;
      }
    }
    if (
      dmgToDef > 0 &&
      (atkWeapon?.effect === 'LIFESTEAL' ||
        atkWeapon?.effect === 'TRIPLE_BREAKER' ||
        atkWeapon?.effect === 'MAOU_DRAGON_BLADE' ||
        atkPlayer?.jobId === 'DARK_KNIGHT' ||
        (atkPlayer && hasInheritPassive(atkPlayer, 'DARK_KNIGHT')))
    ) {
      const rate =
        atkWeapon?.effect === 'MAOU_DRAGON_BLADE'
          ? 0.25
          : atkWeapon?.effect === 'LIFESTEAL' || atkWeapon?.effect === 'TRIPLE_BREAKER'
            ? 0.2
            : atkPlayer?.jobId === 'DARK_KNIGHT'
              ? 0.18
              : 0.08;
      healAtk += Math.max(3, Math.floor(dmgToDef * rate));
    }
    if (effectiveTag && dmgToDef > 0) {
      note = `${effectiveTag} ${note}`;
    }
    if (dmgToDef > 0 && atkPlayer) {
      if (atkWeapon?.effect === 'GOLD_STEAL') {
        stolenCashByAtk = Math.min(250, dmgToDef * 3);
      }
      if (atkPlayer.jobId === 'PIRATE' && defPlayer && atkCmd !== 'MAGIC') {
        stolenCashByAtk += Math.min(80, Math.max(0, dmgToDef * 2));
      }
      if (defPlayer) {
        stolenCashByAtk = Math.min(stolenCashByAtk, Math.max(0, defPlayer.cash));
      }
      if (stolenCashByAtk > 0) {
        note += ` (+${stolenCashByAtk}G強奪!)`;
      }
    }
    if (
      dmgToDef > 0 &&
      (defArmor?.effect === 'THORNS' || defArmor?.effect === 'SPIKE_SHIELD') &&
      atkCmd !== 'MAGIC'
    ) {
      const thornRatio = defArmor.effect === 'SPIKE_SHIELD' ? 0.25 : 0.15;
      const freezeHalve = atkWeapon?.effect === 'FREEZE_STRIKE' ? 0.5 : 1.0;
      dmgToAtk += Math.max(3, Math.floor(dmgToDef * thornRatio * freezeHalve));
      if (battle.isPvp) {
        const atkCap = Math.max(1, Math.floor(atkStats.maxHp * 0.75));
        if (dmgToAtk > atkCap) {
          dmgToAtk = atkCap;
        }
      }
    }
    if (dmgToDef > 0 && defArmor?.effect === 'GOLD_GUARD' && defPlayer) {
      defGoldInsurance = 60;
    }
  }

  let nextPlayers = [...state.players];
  if (atkCashSpent > 0 || stolenCashByAtk > 0 || defGoldInsurance > 0 || curseCashDrain > 0) {
    nextPlayers = nextPlayers.map((p) => {
      let cash = p.cash;
      if (p.id === atkActorId) cash = Math.max(0, cash - atkCashSpent) + stolenCashByAtk;
      if (defPlayer && p.id === defPlayer.id) {
        cash = Math.max(0, cash - stolenCashByAtk - curseCashDrain) + defGoldInsurance;
      }
      return cash === p.cash ? p : { ...p, cash };
    });
  }
  let nextMonster = battle.monster
    ? { ...battle.monster, stats: { ...battle.monster.stats } }
    : undefined;

  const endureNotes: string[] = [];
  const applyHpDelta = (id: string, delta: number): number => {
    if (nextMonster && (id === nextMonster.defId || id === battle.defenderId)) {
      const nextHp = Math.max(0, Math.min(nextMonster.stats.maxHp, nextMonster.stats.hp + delta));
      nextMonster.stats.hp = nextHp;
      return nextHp;
    }
    const idx = nextPlayers.findIndex((p) => p.id === id);
    if (idx < 0) return 0;
    const p = nextPlayers[idx];
    const effMax = getEffectiveStats(p).maxHp;
    let nextHp = Math.max(0, Math.min(effMax, p.stats.hp + delta));
    const defEffEffect = getArmor(p.armorId)?.effect;
    if (
      delta < 0 &&
      (defEffEffect === 'ENDURE_GUARD' || defEffEffect === 'MAOU_DARK_ARMOR') &&
      p.stats.hp >= Math.ceil(effMax * 0.5) &&
      p.stats.hp + delta <= 0
    ) {
      nextHp = 1;
      endureNotes.push(`${p.name}が気合いでHP1で踏みとどまった！`);
    }
    nextPlayers[idx] = { ...p, stats: { ...p.stats, hp: nextHp } };
    return nextHp;
  };

  if (healAtk > 0) applyHpDelta(atkActorId, healAtk);
  if (healDef > 0) applyHpDelta(defActorId, healDef);
  const defHpAfter = dmgToDef > 0 ? applyHpDelta(defActorId, -dmgToDef) : defStats.hp;
  const atkHpAfter = dmgToAtk > 0 ? applyHpDelta(atkActorId, -dmgToAtk) : atkStats.hp;
  if (endureNotes.length > 0) {
    note = `${note} (${endureNotes.join(' / ')})`;
  }

  battle.logs.push({
    round: battle.round,
    attackerId: atkActorId,
    defenderId: defActorId,
    atkCmd,
    defCmd,
    damageToDefender: dmgToDef,
    damageToAttacker: dmgToAtk,
    note,
    isCrit,
    clashLabel,
    spellName: usedSpellName,
    effectiveTag,
  });

  const humanInvolved = isHumanInvolvedInBattle(state, battle);
  if (humanInvolved) {
    events.push({
      id: `evt_${state.seq}_clash_${battle.round}_${battle.currentAttackerSide}`,
      type: 'BATTLE_CLASH',
      title: atkCmd === 'MAGIC' && atkSpell ? `魔法発動【${atkSpell.name}】` : `${atkName} の攻撃！`,
      detail: note,
      actorId: atkActorId,
      targetId: defActorId,
      accentColor: dmgToAtk > dmgToDef ? '#f59e0b' : '#ef4444',
      isCutin: atkCmd === 'SPECIAL' || atkCmd === 'MAGIC' || dmgToAtk >= 12,
    });
  }

  let winnerId: string | null = null;
  let loserId: string | null = null;

  if (endedBySurrender) {
    winnerId = atkActorId;
    loserId = defActorId;
  } else if (defHpAfter <= 0) {
    winnerId = atkActorId;
    loserId = defActorId;
  } else if (atkHpAfter <= 0) {
    winnerId = defActorId;
    loserId = atkActorId;
  } else if (!endedByFlee) {
    const firstActor = battle.turnOrder[0];
    const secondActor = battle.turnOrder[1];
    if (atkActorId === firstActor) {
      battle.currentAttackerSide = secondActor === battle.attackerId ? 'A' : 'B';
      battle.pendingAtkCmd = null;
      if (!battle.isPvp && nextMonster && secondActor === nextMonster.defId) {
        const mAtk = pickOne(rng, nextMonster.preferredCommands);
        rng = mAtk.nextState;
        battle.pendingAtkCmd = mAtk.value;
      }
      return {
        ...state,
        rngState: rng,
        players: nextPlayers,
        battle: { ...battle, monster: nextMonster },
      };
    } else if (battle.round < battle.maxRounds) {
      battle.round += 1;
      battle.currentAttackerSide = firstActor === battle.attackerId ? 'A' : 'B';
      battle.pendingAtkCmd = null;
      if (!battle.isPvp && nextMonster && firstActor === nextMonster.defId) {
        const mAtk = pickOne(rng, nextMonster.preferredCommands);
        rng = mAtk.nextState;
        battle.pendingAtkCmd = mAtk.value;
      }
      return {
        ...state,
        rngState: rng,
        players: nextPlayers,
        battle: { ...battle, monster: nextMonster },
      };
    } else {
      const pAHp = getCombatantStats(
        { ...state, players: nextPlayers },
        battle.attackerId,
        { ...battle, monster: nextMonster },
      );
      const pBHp = getCombatantStats(
        { ...state, players: nextPlayers },
        battle.defenderId,
        { ...battle, monster: nextMonster },
      );
      const ratioA = pAHp.hp / Math.max(1, pAHp.maxHp);
      const ratioB = pBHp.hp / Math.max(1, pBHp.maxHp);
      if (ratioA >= ratioB) {
        winnerId = battle.attackerId;
        loserId = battle.defenderId;
      } else {
        winnerId = battle.defenderId;
        loserId = battle.attackerId;
      }
    }
  }

  let nextState: GameState = {
    ...state,
    rngState: rng,
    players: nextPlayers,
    battle: {
      ...battle,
      monster: nextMonster,
      winnerId,
      loserId,
      endedByFlee,
      endedBySurrender,
    },
  };

  const dmgSummary =
    dmgToDef > 0
      ? `${defName}に ${dmgToDef} ダメージ！`
      : dmgToAtk > 0
        ? `${atkName}に ${dmgToAtk} の反撃ダメージ！`
        : note;

  const postStatsA = getCombatantStats(
    { ...state, players: nextPlayers },
    battle.attackerId,
    { ...battle, monster: nextMonster },
  );
  const postStatsB = getCombatantStats(
    { ...state, players: nextPlayers },
    battle.defenderId,
    { ...battle, monster: nextMonster },
  );

  const finalClashFields = {
    finalAtkCmd: atkCmd,
    finalDefCmd: defCmd,
    finalClashLabel: clashLabel,
    finalAttackerName: atkName,
    finalDefenderName: defName,
    damageToDefender: dmgToDef,
    damageToAttacker: dmgToAtk,
    finalAttackerId: atkActorId,
    finalDefenderId: defActorId,
    finalSpellName: usedSpellName ?? null,
    finalIsCrit: isCrit,
    finalEffectiveTag: effectiveTag,
    monsterDefId: battle.monster?.spriteDefId ?? battle.monster?.defId,
    monsterName: battle.monster?.name,
    isFieldBoss: Boolean(battle.monster?.isFieldBoss),
    finalHpA: postStatsA.hp,
    finalMaxHpA: postStatsA.maxHp,
    finalHpB: postStatsB.hp,
    finalMaxHpB: postStatsB.maxHp,
  };

  if (endedByFlee) {
    const playerA = nextState.players.find((p) => p.id === battle.attackerId)!;
    if (humanInvolved) {
      const ackId = !playerA.isCpu ? playerA.id : battle.defenderId;
      return {
        ...nextState,
        battle: null,
        phase: 'BATTLE_RESULT',
        battleResult: {
          isPvp: battle.isPvp,
          attackerId: battle.attackerId,
          defenderId: battle.defenderId,
          winnerId: null,
          loserId: null,
          winnerName: '',
          loserName: '',
          lastLogNote: note,
          damageSummary: 'バトルから離脱した',
          rewardGold: 0,
          rewardExp: 0,
          droppedItemName: null,
          bountyGold: 0,
          endedByFlee: true,
          loserInCoffin: false,
          ...finalClashFields,
          ackPlayerId: ackId,
        },
        lastBannerText: `💨 ${note}`,
        logs: [...nextState.logs, `バトル終了：${note}`],
      };
    }
    return {
      ...nextState,
      battle: null,
      phase: 'TURN_END',
      lastBannerText: `💨 ${note}`,
      logs: [...nextState.logs, `バトル終了：${note}`],
    };
  }

  // PvE 決着
  if (!battle.isPvp && battle.monster) {
    const player = nextState.players.find((p) => p.id === battle.attackerId)!;
    let rewardGold = 0;
    let rewardExp = 0;
    let droppedItemName: string | null = null;

    if (winnerId === player.id) {
      const mmMult = player.jobId === 'MONSTER_MASTER' ? 1.25 : 1.0;
      const thiefMult =
        player.jobId === 'THIEF'
          ? 1.15
          : hasInheritPassive(player, 'THIEF')
            ? 1.08
            : 1.0;
      rewardGold = Math.round(battle.monster.rewardGold * mmMult * thiefMult);
      let expMult = 1.0;
      if (player.jobId === 'WARRIOR') expMult *= 1.15;
      if (getWeapon(player.weaponId)?.effect === 'EXP_BOOST') expMult *= 1.5;
      if (getArmor(player.armorId)?.effect === 'EXP_ARMOR') expMult *= 1.35;
      rewardExp = Math.round(battle.monster.rewardExp * expMult);
      const mDef = MONSTERS.find((m) => m.id === battle.monster!.defId);
      let bonusText = `${rewardGold}G / ${rewardExp}EXP`;
      let droppedId: string | null = null;
      const dropRoll = randInt(nextState.rngState, 1, 100);
      nextState.rngState = dropRoll.nextState;

      const dropChance =
        player.jobId === 'GADABOUT'
          ? 55
          : hasInheritPassive(player, 'GADABOUT')
            ? 50
            : 45;
      const rareRoll = randInt(nextState.rngState, 1, 100);
      nextState.rngState = rareRoll.nextState;
      const rareChance = battle.monster.isFieldBoss
        ? 100
        : (mDef?.tier ?? 1) >= 3
          ? 25
          : (mDef?.tier ?? 1) === 2
            ? 15
            : 8;

      if (rareRoll.value <= rareChance && RARE_NONSHOP_ITEMS.length > 0) {
        const maxRareTier =
          battle.monster.isFieldBoss || (mDef?.tier ?? 1) >= 3 || player.level >= 5 ? 3 : 2;
        const rarePool = RARE_NONSHOP_ITEMS.filter((it) => {
          if (battle.monster?.isFieldBoss) {
            return 'tier' in it && it.tier === 3;
          }
          return 'tier' in it ? it.tier <= maxRareTier : true;
        });
        if (rarePool.length > 0) {
          const dp = pickOne(nextState.rngState, rarePool);
          nextState.rngState = dp.nextState;
          droppedId = dp.value.id;
        }
      } else if (mDef && dropRoll.value <= dropChance) {
        const dropPool = [...mDef.dropItemIds, ...mDef.dropWeaponIds, ...mDef.dropArmorIds];
        if (dropPool.length > 0) {
          const dp = pickOne(nextState.rngState, dropPool);
          nextState.rngState = dp.nextState;
          droppedId = dp.value;
        }
      }

      let rareLootName: string | null = null;
      nextState = {
        ...nextState,
        players: nextState.players.map((p) => {
          if (p.id !== player.id) return p;
          const updated: PlayerState = { ...p, cash: p.cash + rewardGold };
          if (p.jobId === 'BATTLEMASTER' || p.jobId === 'GODHAND') {
            const maxHp = getEffectiveStats(updated).maxHp;
            const healRate = p.jobId === 'GODHAND' ? 0.25 : 0.15;
            updated.stats = {
              ...updated.stats,
              hp: Math.min(maxHp, updated.stats.hp + Math.floor(maxHp * healRate)),
            };
          }
          if (droppedId) {
            const dropped = ITEM_BY_ID[droppedId];
            if (dropped && !isShopPurchasable(dropped)) {
              rareLootName = dropped.name;
            }
            if (dropped?.kind === 'FIELD_ITEM') {
              if (updated.items.length < 8) {
                updated.items = [...updated.items, droppedId];
                droppedItemName = dropped.name;
                bonusText += ` ＋ ${dropped.name}`;
              } else {
                const sellG = Math.floor(dropped.price * 0.25);
                updated.cash += sellG;
                droppedItemName = `${dropped.name}(換金+${sellG}G)`;
                bonusText += ` ＋ ${dropped.name}(売却+${sellG}G)`;
              }
            } else if (dropped?.kind === 'WEAPON') {
              const curW = updated.weaponId ? ITEM_BY_ID[updated.weaponId] : null;
              if (!curW || dropped.price > curW.price) {
                const tradeIn = curW ? Math.floor(curW.price * 0.5) : 0;
                updated.weaponId = droppedId;
                updated.cash += tradeIn;
                droppedItemName = tradeIn > 0 ? `${dropped.name}(装備更新・下取+${tradeIn}G)` : `${dropped.name}(装備)`;
                bonusText += ` ＋ ${droppedItemName}`;
              } else {
                const sellG = Math.floor(dropped.price * 0.25);
                updated.cash += sellG;
                droppedItemName = `${dropped.name}(換金+${sellG}G)`;
                bonusText += ` ＋ ${dropped.name}(売却+${sellG}G)`;
              }
            } else if (dropped?.kind === 'ARMOR') {
              const curA = updated.armorId ? ITEM_BY_ID[updated.armorId] : null;
              if (!curA || dropped.price > curA.price) {
                const tradeIn = curA ? Math.floor(curA.price * 0.5) : 0;
                updated.armorId = droppedId;
                updated.cash += tradeIn;
                droppedItemName = tradeIn > 0 ? `${dropped.name}(装備更新・下取+${tradeIn}G)` : `${dropped.name}(装備)`;
                bonusText += ` ＋ ${droppedItemName}`;
              } else {
                const sellG = Math.floor(dropped.price * 0.25);
                updated.cash += sellG;
                droppedItemName = `${dropped.name}(換金+${sellG}G)`;
                bonusText += ` ＋ ${dropped.name}(売却+${sellG}G)`;
              }
            } else if (dropped?.kind === 'ATTACK_SPELL') {
              const curS = updated.attackSpellId ? ITEM_BY_ID[updated.attackSpellId] : null;
              if (!curS || dropped.price > curS.price) {
                const tradeIn = curS ? Math.floor(curS.price * 0.5) : 0;
                updated.attackSpellId = droppedId;
                updated.cash += tradeIn;
                droppedItemName = `${dropped.name}(呪文習得${tradeIn > 0 ? `・下取+${tradeIn}G` : ''})`;
                bonusText += ` ＋ ${droppedItemName}`;
              } else {
                const sellG = Math.floor(dropped.price * 0.25);
                updated.cash += sellG;
                droppedItemName = `${dropped.name}(換金+${sellG}G)`;
                bonusText += ` ＋ ${dropped.name}(売却+${sellG}G)`;
              }
            } else if (dropped?.kind === 'DEFENSE_SPELL') {
              const curS = updated.defenseSpellId ? ITEM_BY_ID[updated.defenseSpellId] : null;
              if (!curS || dropped.price > curS.price) {
                const tradeIn = curS ? Math.floor(curS.price * 0.5) : 0;
                updated.defenseSpellId = droppedId;
                updated.cash += tradeIn;
                droppedItemName = `${dropped.name}(呪文習得${tradeIn > 0 ? `・下取+${tradeIn}G` : ''})`;
                bonusText += ` ＋ ${droppedItemName}`;
              } else {
                const sellG = Math.floor(dropped.price * 0.25);
                updated.cash += sellG;
                droppedItemName = `${dropped.name}(換金+${sellG}G)`;
                bonusText += ` ＋ ${dropped.name}(売却+${sellG}G)`;
              }
            } else if (dropped) {
              const sellG = Math.floor(dropped.price * 0.25);
              updated.cash += sellG;
              droppedItemName = `${dropped.name}(換金+${sellG}G)`;
              bonusText += ` ＋ ${dropped.name}(売却+${sellG}G)`;
            }
          }
          return updated;
        }),
        logs: [
          ...nextState.logs,
          `${player.name}は「${battle.monster.name}」に勝利！ (${bonusText})`,
        ],
      };
      const curPosTile = nextState.tiles[player.positionTileId];
      if (curPosTile?.raidedMonsterTier) {
        nextState = {
          ...nextState,
          tiles: {
            ...nextState.tiles,
            [player.positionTileId]: { ...curPosTile, raidedMonsterTier: null },
          },
        };
      }
      const bossSlain = Boolean(battle.monster.isFieldBoss);
      if (bossSlain) {
        nextState = {
          ...nextState,
          fieldBoss: null,
        };
        events.push({
          id: `evt_${state.seq}_boss_defeated`,
          type: 'FIELD_BOSS_DEFEATED',
          title: `👑 フィールドボス討伐！`,
          detail: `${player.name}が「${battle.monster.name}」を見事撃破し、${bonusText} を獲得！`,
          actorId: player.id,
          accentColor: '#f59e0b',
          isCutin: true,
          tileId: player.positionTileId,
          bossId: battle.monster.defId,
          bossName: battle.monster.name,
          bossSpriteDefId: battle.monster.spriteDefId ?? battle.monster.defId,
        });
      }
      if (rareLootName) {
        events.push({
          id: `evt_${state.seq}_rare_drop`,
          type: 'RARE_LOOT',
          title: `激レア戦利品！`,
          detail: `${player.name}は非売品「${rareLootName}」を手に入れた！`,
          actorId: player.id,
          accentColor: '#f59e0b',
          isCutin: !player.isCpu,
        });
      }
      nextState = grantExpAndLevelUp(nextState, player.id, rewardExp, events);
      nextState = updatePlayerMatchStats(nextState, player.id, (s) => ({
        ...s,
        battleWins: s.battleWins + 1,
        monsterWins: s.monsterWins + 1,
      }));
    } else {
      rewardExp = 30;
      const bankId =
        nextState.tileOrder.find((id) => nextState.tiles[id].type === 'BANK') ??
        nextState.tileOrder[0];
      nextState = {
        ...nextState,
        players: nextState.players.map((p) =>
          p.id === player.id
            ? {
                ...p,
                downTurns: p.stats.hp <= 0 ? 1 : 0,
                positionTileId: p.stats.hp <= 0 ? bankId : p.positionTileId,
                prevTileId: null,
              }
            : p,
        ),
        logs: [...nextState.logs, `${player.name}は「${battle.monster.name}」に敗北した…。`],
      };
      nextState = grantExpAndLevelUp(nextState, player.id, rewardExp, events);
      nextState = updatePlayerMatchStats(nextState, player.id, (s) => ({
        ...s,
        battleLosses: s.battleLosses + 1,
      }));
    }

    const won = winnerId === player.id;
    events.push({
      id: `evt_${state.seq}_pve_end`,
      type: 'BATTLE_END',
      title: won ? `モンスター討伐成功！` : `モンスターに敗北…`,
      detail: `${battle.monster.name}との戦いが決着！`,
      actorId: player.id,
      accentColor: won ? '#10b981' : '#64748b',
      floatingText: won ? `討伐 +${rewardGold}G!` : '敗北…',
      tileId: player.positionTileId,
      impactLines: won
        ? [
            `+${rewardGold}G`,
            `+${rewardExp} EXP`,
            ...(droppedItemName ? [`🎁${droppedItemName}`] : []),
          ]
        : [`+${rewardExp} EXP`, '敗北…'],
      affectedPlayerImpacts: won
        ? [{ playerId: player.id, text: `討伐 +${rewardGold}G`, color: '#10b981' }]
        : [{ playerId: player.id, text: '戦闘敗北', color: '#f43f5e' }],
    });

    if (humanInvolved) {
      const updatedPlayerAfterPve = nextState.players.find((p) => p.id === player.id);
      return {
        ...nextState,
        battle: null,
        phase: 'BATTLE_RESULT',
        lastBannerText: won
          ? `🏆 ${player.name} が ${battle.monster.name} を撃破！`
          : `💀 ${player.name} は ${battle.monster.name} に敗北…`,
        battleResult: {
          isPvp: false,
          attackerId: player.id,
          defenderId: battle.monster.defId,
          winnerId,
          loserId,
          winnerName: won ? player.name : battle.monster.name,
          loserName: won ? battle.monster.name : player.name,
          lastLogNote: note,
          damageSummary: dmgSummary,
          rewardGold,
          rewardExp,
          droppedItemName,
          bountyGold: 0,
          endedByFlee: false,
          loserInCoffin: !won && Boolean(updatedPlayerAfterPve && updatedPlayerAfterPve.stats.hp <= 0),
          ...finalClashFields,
          ackPlayerId: player.id,
        },
      };
    }

    return {
      ...nextState,
      battle: null,
      phase: 'TURN_END',
      lastBannerText: won
        ? `⚔️ ${player.name} が ${battle.monster.name} に勝利！ (+${rewardGold}G)`
        : `💀 ${player.name} は ${battle.monster.name} に敗北 (1ターン休み)`,
    };
  }

  // PvP 決着
  if (battle.isPvp && winnerId && loserId) {
    const winner = nextState.players.find((p) => p.id === winnerId)!;
    const loser = nextState.players.find((p) => p.id === loserId)!;

    let bountyText = '';
    let bountyCash = 0;
    const baseBountyExp = loser.darkLordTurns > 0 ? 250 : 160;
    let pvpExpMult = 1.0;
    if (winner.jobId === 'WARRIOR') pvpExpMult *= 1.15;
    if (getWeapon(winner.weaponId)?.effect === 'EXP_BOOST') pvpExpMult *= 1.5;
    if (getArmor(winner.armorId)?.effect === 'EXP_ARMOR') pvpExpMult *= 1.35;
    const bountyExp = Math.round(baseBountyExp * pvpExpMult);
    if (loser.darkLordTurns > 0) {
      bountyCash = Math.min(1200, Math.max(300, Math.floor(loser.cash * 0.25)));
      bountyText = `【魔王討伐懸賞金 ${bountyCash.toLocaleString()}G ＆ ${bountyExp}EXP 獲得！】`;
    }

    const bankId =
      nextState.tileOrder.find((id) => nextState.tiles[id].type === 'BANK') ??
      nextState.tileOrder[0];

    nextState = {
      ...nextState,
      players: nextState.players.map((p) => {
        if (p.id === winner.id) {
          return { ...p, cash: p.cash + bountyCash };
        }
        if (p.id === loser.id) {
          const wasDarkLord = p.darkLordTurns > 0;
          return {
            ...p,
            cash: p.cash - (wasDarkLord ? Math.min(p.cash, bountyCash) : 0),
            downTurns: p.stats.hp <= 0 ? 1 : 0,
            positionTileId: p.stats.hp <= 0 ? bankId : p.positionTileId,
            prevTileId: null,
            darkLordTurns: 0,
            darkLordElapsedTurns: 0,
            pendingDarkLordGearReclaim: wasDarkLord ? true : p.pendingDarkLordGearReclaim,
          };
        }
        return p;
      }),
      logs: [
        ...nextState.logs,
        `【決着】${winner.name}が${loser.name}との直接対決に勝利！ ${bountyText}`,
      ],
    };

    nextState = grantExpAndLevelUp(nextState, winner.id, bountyExp, events);
    nextState = grantExpAndLevelUp(nextState, loser.id, 40, events);
    nextState = updatePlayerMatchStats(nextState, winner.id, (s) => ({
      ...s,
      battleWins: s.battleWins + 1,
      pvpWins: s.pvpWins + 1,
    }));
    nextState = updatePlayerMatchStats(nextState, loser.id, (s) => ({
      ...s,
      battleLosses: s.battleLosses + 1,
    }));

    events.push({
      id: `evt_${state.seq}_pvp_end`,
      type: 'BATTLE_END',
      title: `${winner.name} 勝利！`,
      detail: `${loser.name}に勝利し、戦利品を選択する！ ${bountyText}`,
      actorId: winner.id,
      targetId: loser.id,
      accentColor: winner.color,
      floatingText: `${winner.name} 勝利!`,
      tileId: winner.positionTileId,
      impactLines: [
        `勝者 ${winner.name}`,
        ...(bountyCash > 0 ? [`賞金 +${bountyCash}G`] : []),
        `+${bountyExp} EXP`,
      ],
      affectedPlayerImpacts: [
        { playerId: winner.id, text: `⚔PvP勝利 +${bountyExp}EXP`, color: '#10b981' },
        { playerId: loser.id, text: '⚔PvP敗北', color: '#f43f5e' },
      ],
    });

    if (humanInvolved) {
      const ackId = !winner.isCpu ? winner.id : loser.id;
      const loserAfterPvp = nextState.players.find((p) => p.id === loser.id);
      return {
        ...nextState,
        battle: null,
        phase: 'BATTLE_RESULT',
        pvpRewardWinnerId: winner.id,
        pvpRewardLoserId: loser.id,
        lastBannerText: `🏆 直接対決決着！ ${winner.name} が ${loser.name} に勝利！`,
        battleResult: {
          isPvp: true,
          attackerId: battle.attackerId,
          defenderId: battle.defenderId,
          winnerId: winner.id,
          loserId: loser.id,
          winnerName: winner.name,
          loserName: loser.name,
          lastLogNote: note,
          damageSummary: dmgSummary,
          rewardGold: 0,
          rewardExp: bountyExp,
          droppedItemName: null,
          bountyGold: bountyCash,
          endedByFlee: false,
          loserInCoffin: Boolean(loserAfterPvp && loserAfterPvp.stats.hp <= 0),
          ...finalClashFields,
          ackPlayerId: ackId,
        },
      };
    }

    return {
      ...nextState,
      battle: null,
      phase: 'PVP_REWARD',
      pvpRewardWinnerId: winner.id,
      pvpRewardLoserId: loser.id,
      lastBannerText: `⚔️ ${winner.name} が ${loser.name} に勝利！`,
    };
  }

  return {
    ...nextState,
    battle: null,
    phase: 'TURN_END',
  };
}

export function applyPvpRewardChoice(
  state: GameState,
  winnerId: string,
  choice: 'CASH' | 'ITEM' | 'SHOP' | 'PRANK_TITLE',
  options: {
    prankTitle?: string;
    targetItemId?: string;
    targetTileId?: string;
    stealSlot?: 'WEAPON' | 'ARMOR' | 'ITEM';
    equipStolen?: boolean;
  },
  events: GameEvent[],
): GameState {
  const loserId = state.pvpRewardLoserId;
  const winner = state.players.find((p) => p.id === winnerId);
  const loser = state.players.find((p) => p.id === loserId);
  if (!winner || !loser) {
    return {
      ...state,
      phase: 'TURN_END',
      pvpRewardWinnerId: null,
      pvpRewardLoserId: null,
    };
  }

  let nextState = { ...state };
  const logs = [...nextState.logs];
  let summaryTitle = '';
  let summaryDetail = '';

  if (choice === 'CASH') {
    const ratio = winner.jobId === 'THIEF' || winner.jobId === 'NINJA' ? 0.35 : 0.25;
    const stolen = Math.min(800, Math.floor(loser.cash * ratio));
    nextState.players = nextState.players.map((p) => {
      if (p.id === winner.id) return { ...p, cash: p.cash + stolen };
      if (p.id === loser.id) return { ...p, cash: p.cash - stolen };
      return p;
    });
    summaryTitle = `資金強奪！ ${stolen.toLocaleString()}G`;
    summaryDetail = `${winner.name} が ${loser.name} の所持金から ${stolen.toLocaleString()}G を奪い取った！`;
    logs.push(summaryDetail);
  } else if (choice === 'ITEM') {
    let stolenName = '何もなかった';
    let lootNote = '';
    const nextPlayers = nextState.players.map((p) => ({ ...p }));
    const wObj = nextPlayers.find((p) => p.id === winner.id)!;
    const lObj = nextPlayers.find((p) => p.id === loser.id)!;

    const wantSlot =
      options.stealSlot ??
      (options.targetItemId
        ? 'ITEM'
        : lObj.weaponId
          ? 'WEAPON'
          : lObj.armorId
            ? 'ARMOR'
            : 'ITEM');

    if (wantSlot === 'ITEM' && (options.targetItemId || lObj.items.length > 0)) {
      const targetId =
        options.targetItemId && lObj.items.includes(options.targetItemId)
          ? options.targetItemId
          : lObj.items[0];
      if (targetId) {
        lObj.items = lObj.items.filter(
          (i, idx, arr) => i !== targetId || idx !== arr.indexOf(targetId),
        );
        wObj.items = [...wObj.items, targetId];
        stolenName = ITEM_BY_ID[targetId]?.name ?? 'アイテム';
      }
    } else if (wantSlot === 'WEAPON' && lObj.weaponId) {
      const stolenId = lObj.weaponId;
      const stolenItem = ITEM_BY_ID[stolenId];
      stolenName = stolenItem?.name ?? '武器';
      const curPrice = wObj.weaponId ? ITEM_BY_ID[wObj.weaponId]?.price ?? 0 : 0;
      const shouldEquip =
        options.equipStolen !== undefined
          ? options.equipStolen && wObj.weaponId !== stolenId
          : (stolenItem?.price ?? 0) > curPrice || !wObj.weaponId;

      if (shouldEquip) {
        const tradeIn = wObj.weaponId ? Math.floor(curPrice * 0.5) : 0;
        wObj.weaponId = stolenId;
        wObj.cash += tradeIn;
        lootNote = tradeIn > 0 ? `（装備変更＆旧武器下取り +${tradeIn}G）` : '（新規装備）';
      } else {
        const sellG = Math.floor((stolenItem?.price ?? 300) * 0.5);
        wObj.cash += sellG;
        lootNote = `（即換金 +${sellG}G）`;
      }
      lObj.weaponId = null;
    } else if (wantSlot === 'ARMOR' && lObj.armorId) {
      const stolenId = lObj.armorId;
      const stolenItem = ITEM_BY_ID[stolenId];
      stolenName = stolenItem?.name ?? '防具';
      const curPrice = wObj.armorId ? ITEM_BY_ID[wObj.armorId]?.price ?? 0 : 0;
      const shouldEquip =
        options.equipStolen !== undefined
          ? options.equipStolen && wObj.armorId !== stolenId
          : (stolenItem?.price ?? 0) > curPrice || !wObj.armorId;

      if (shouldEquip) {
        const tradeIn = wObj.armorId ? Math.floor(curPrice * 0.5) : 0;
        wObj.armorId = stolenId;
        wObj.cash += tradeIn;
        lootNote = tradeIn > 0 ? `（装備変更＆旧防具下取り +${tradeIn}G）` : '（新規装備）';
      } else {
        const sellG = Math.floor((stolenItem?.price ?? 300) * 0.5);
        wObj.cash += sellG;
        lootNote = `（即換金 +${sellG}G）`;
      }
      lObj.armorId = null;
    } else if (lObj.weaponId) {
      const stolenId = lObj.weaponId;
      const stolenItem = ITEM_BY_ID[stolenId];
      stolenName = stolenItem?.name ?? '武器';
      const sellG = Math.floor((stolenItem?.price ?? 300) * 0.5);
      wObj.cash += sellG;
      lObj.weaponId = null;
      lootNote = `（換金 +${sellG}G）`;
    } else if (lObj.armorId) {
      const stolenId = lObj.armorId;
      const stolenItem = ITEM_BY_ID[stolenId];
      stolenName = stolenItem?.name ?? '防具';
      const sellG = Math.floor((stolenItem?.price ?? 300) * 0.5);
      wObj.cash += sellG;
      lObj.armorId = null;
      lootNote = `（換金 +${sellG}G）`;
    } else if (lObj.items.length > 0) {
      const id = lObj.items[0];
      lObj.items = lObj.items.slice(1);
      wObj.items = [...wObj.items, id];
      stolenName = ITEM_BY_ID[id]?.name ?? 'アイテム';
    } else {
      const fallback = Math.min(600, Math.floor(lObj.cash * 0.2));
      lObj.cash -= fallback;
      wObj.cash += fallback;
      stolenName = `${fallback}G`;
    }
    nextState.players = nextPlayers;
    summaryTitle = `装備・アイテム強奪！`;
    summaryDetail = `${winner.name} が ${loser.name} から「${stolenName}」を奪った！${lootNote}`;
    logs.push(summaryDetail);
  } else if (choice === 'SHOP') {
    const ownedTiles = nextState.tileOrder.filter((id) => nextState.tiles[id].ownerId === loser.id);
    const chosenId =
      options.targetTileId && nextState.tiles[options.targetTileId]?.ownerId === loser.id
        ? options.targetTileId
        : ownedTiles[0];
    if (chosenId) {
      const tile = nextState.tiles[chosenId];
      const price = Math.floor((tile.shopValue ?? 250) * 0.5);
      if (winner.cash >= price) {
        nextState.players = nextState.players.map((p) => {
          if (p.id === winner.id) return { ...p, cash: p.cash - price };
          if (p.id === loser.id) return { ...p, cash: p.cash + price };
          return p;
        });
        nextState.tiles = {
          ...nextState.tiles,
          [chosenId]: { ...tile, ownerId: winner.id },
        };
        const curseRes = tryApplyCurseToTile(nextState, chosenId, 2, nextState.rngState, events);
        nextState = { ...curseRes.state, rngState: curseRes.rngState };
        nextState.areas = recalculateAllAreas(nextState);
        summaryTitle = `店舗強襲！ 「${tile.name}」`;
        summaryDetail = `${winner.name} が ${loser.name} の「${tile.name}」を半額 (${price}G) で強制買収した！`;
      } else {
        const curseRes = tryApplyCurseToTile(nextState, chosenId, 3, nextState.rngState, events);
        nextState = { ...curseRes.state, rngState: curseRes.rngState };
        nextState.areas = recalculateAllAreas(nextState);
        if (curseRes.applied) {
          summaryTitle = `店舗呪い！ 「${tile.name}」`;
          summaryDetail = `${winner.name} が「${tile.name}」に3ターンの呪いをかけた！`;
        } else {
          summaryTitle = `呪い無効化！ 「${tile.name}」`;
          summaryDetail = `${loser.name}のナイトの加護が「${tile.name}」への呪いを弾いた！`;
        }
      }
      logs.push(summaryDetail);
    } else {
      const fallback = Math.floor(loser.cash * 0.25);
      nextState.players = nextState.players.map((p) => {
        if (p.id === winner.id) return { ...p, cash: p.cash + fallback };
        if (p.id === loser.id) return { ...p, cash: p.cash - fallback };
        return p;
      });
      summaryTitle = `資金奪取！ ${fallback}G`;
      summaryDetail = `${loser.name}は店を持っていなかったため、${winner.name} が ${fallback}G を奪った！`;
      logs.push(summaryDetail);
    }
  } else if (choice === 'PRANK_TITLE') {
    const title = options.prankTitle || 'おサイフ係';
    nextState.players = nextState.players.map((p) =>
      p.id === loser.id ? { ...p, customTitle: title, customTitleTurns: 5 } : p,
    );
    summaryTitle = `新二つ名「${title}」付与！`;
    summaryDetail = `${winner.name} が ${loser.name} の二つ名を5ターンの間「${title}」に変更した！（AT-5%）`;
    logs.push(summaryDetail);
    events.push({
      id: `evt_${state.seq}_prank_${loser.id}`,
      type: 'PRANK_TITLE',
      title: `新二つ名「${title}」爆誕！`,
      detail: `${loser.name}は5ターンの間「${title}」と呼ばれることになった！`,
      actorId: winner.id,
      targetId: loser.id,
      accentColor: '#ec4899',
      isCutin: !winner.isCpu || !loser.isCpu,
    });
  }

  // 魔王敗北後に戦利品選択が終わった際、奪われなかった魔王装備を回収し元の装備へ復元する
  nextState = {
    ...nextState,
    players: nextState.players.map((p) => {
      if (!p.pendingDarkLordGearReclaim) return p;
      const restored: PlayerState = {
        ...p,
        weaponId: p.darkLordSavedWeaponId ?? null,
        armorId: p.darkLordSavedArmorId ?? null,
        darkLordSavedWeaponId: null,
        darkLordSavedArmorId: null,
        pendingDarkLordGearReclaim: false,
      };
      const maxHp = getEffectiveStats(restored).maxHp;
      return {
        ...restored,
        stats: { ...restored.stats, hp: Math.min(maxHp, restored.stats.hp) },
      };
    }),
  };

  const humanInvolved = !winner.isCpu || !loser.isCpu;
  if (humanInvolved) {
    const ackId = !loser.isCpu ? loser.id : winner.id;
    return {
      ...nextState,
      logs,
      phase: 'PVP_REWARD_RESULT',
      pvpRewardWinnerId: null,
      pvpRewardLoserId: null,
      lastBannerText: `📢 ${summaryDetail}`,
      pvpRewardSummary: {
        winnerId: winner.id,
        loserId: loser.id,
        winnerName: winner.name,
        loserName: loser.name,
        title: summaryTitle,
        detail: summaryDetail,
        accentColor: winner.color,
        ackPlayerId: ackId,
      },
    };
  }

  return {
    ...nextState,
    logs,
    phase: 'TURN_END',
    pvpRewardWinnerId: null,
    pvpRewardLoserId: null,
    lastBannerText: `⚔️ ${summaryDetail}`,
  };
}
