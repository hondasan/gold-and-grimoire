import {
  ALL_CATALOG_ITEMS,
  getArmor,
  getAttackSpell,
  getDefenseSpell,
  getFieldItem,
  getFieldSpell,
  getWeapon,
  isShopPurchasable,
  ITEM_BY_ID,
  RARE_NONSHOP_ITEMS,
} from '../data/items';
import { ALL_JOB_IDS, isJobUnlocked, JOBS } from '../data/jobs';
import {
  GameEvent,
  GameState,
  JobId,
  LevelUpBannerInfo,
  PlayerMatchStats,
  PlayerState,
  PlayerStats,
  TreasureRewardState,
} from '../types/game';
import {
  calculatePlayerNetWorth,
  recalculateAllAreas,
} from './economy';
import { pickOne, randInt } from './rng';

export function getEffectiveStats(player: PlayerState): PlayerStats {
  const weapon = getWeapon(player.weaponId);
  const armor = getArmor(player.armorId);
  const darkMult = player.darkLordTurns > 0 ? 1.7 : 1.0;
  const prankMult = player.customTitle && player.customTitleTurns > 0 ? 0.95 : 1.0;

  const maxHp = Math.floor((player.stats.maxHp + (armor?.hpBonus ?? 0)) * darkMult);
  const hp = Math.min(maxHp, Math.max(0, player.stats.hp));
  const at = Math.floor((player.stats.at + (weapon?.atBonus ?? 0)) * darkMult * prankMult);
  const df = Math.floor((player.stats.df + (armor?.dfBonus ?? 0)) * darkMult);
  const mg = Math.floor(
    (player.stats.mg + (weapon?.mgBonus ?? 0) + (armor?.mgBonus ?? 0)) * darkMult,
  );
  const sp = Math.floor((player.stats.sp + (weapon?.spBonus ?? 0)) * darkMult);

  return { maxHp, hp, at, df, mg, sp };
}

export function expForNextLevel(level: number): number {
  return Math.floor(35 + level * 22 + level * level * 3);
}

export function getBattleEra(turnOrState: number | GameState): {
  era: 1 | 2 | 3;
  label: string;
  statMult: number;
  rewardMult: number;
  goldRewardMult: number;
  tierBoost: 0 | 1 | 2;
} {
  let era: 1 | 2 | 3 = 1;
  if (typeof turnOrState === 'number') {
    era = turnOrState >= 14 ? 3 : turnOrState >= 7 ? 2 : 1;
  } else {
    const state = turnOrState;
    if (state.settings.victoryMode === 'TARGET_NET_WORTH') {
      const alive = state.players.filter((p) => !p.isEliminated);
      const topWorth = alive.reduce(
        (maxW, p) => Math.max(maxW, calculatePlayerNetWorth(state, p.id)),
        0,
      );
      const ratio = topWorth / Math.max(1, state.settings.targetNetWorth);
      era = ratio >= 0.7 ? 3 : ratio >= 0.35 ? 2 : 1;
    } else {
      const ratio = state.turn / Math.max(1, state.settings.turnLimit);
      era = ratio >= 0.66 ? 3 : ratio >= 0.33 ? 2 : 1;
    }
  }

  if (era === 3) {
    return {
      era: 3,
      label: '終盤・覚醒敵',
      statMult: 1.55,
      rewardMult: 2.2,
      goldRewardMult: 1.3,
      tierBoost: 2,
    };
  }
  if (era === 2) {
    return {
      era: 2,
      label: '中盤・敵強化',
      statMult: 1.25,
      rewardMult: 1.5,
      goldRewardMult: 1.15,
      tierBoost: 1,
    };
  }
  return { era: 1, label: '序盤', statMult: 1.0, rewardMult: 1.0, goldRewardMult: 1.0, tierBoost: 0 };
}

export function getScaledMonsterLevelDisplay(
  baseTier: 1 | 2 | 3,
  turnOrState: number | GameState,
): number {
  const era = getBattleEra(turnOrState);
  return baseTier + (era.era === 1 ? 0 : era.era === 2 ? 2 : 4);
}

export interface EquipmentPurchasePreview {
  isAlreadyEquipped: boolean;
  currentEquippedId: string | null;
  currentEquippedName: string | null;
  tradeInRefund: number;
  netCost: number;
  powerDelta: number;
  dAt: number;
  dDf: number;
  dMg: number;
  dSp: number;
  dHp: number;
  spellDeltaText: string | null;
  verdict: 'EQUIPPED' | 'UPGRADE' | 'SIDEGRADE' | 'DOWNGRADE' | 'CONSUMABLE';
}

export function previewEquipmentPurchase(
  player: PlayerState,
  itemId: string,
): EquipmentPurchasePreview {
  const item = ITEM_BY_ID[itemId];
  if (!item) {
    return {
      isAlreadyEquipped: false,
      currentEquippedId: null,
      currentEquippedName: null,
      tradeInRefund: 0,
      netCost: 0,
      powerDelta: 0,
      dAt: 0,
      dDf: 0,
      dMg: 0,
      dSp: 0,
      dHp: 0,
      spellDeltaText: null,
      verdict: 'CONSUMABLE',
    };
  }

  const basePower = calculateCombatPower(player);
  const baseEff = getEffectiveStats(player);

  if (item.kind === 'WEAPON') {
    const cur = getWeapon(player.weaponId);
    const isAlreadyEquipped = player.weaponId === item.id;
    const tradeInRefund = cur && !isAlreadyEquipped ? Math.floor(cur.price * 0.5) : 0;
    const simPlayer: PlayerState = { ...player, weaponId: item.id };
    const simEff = getEffectiveStats(simPlayer);
    const powerDelta = calculateCombatPower(simPlayer) - basePower;
    return {
      isAlreadyEquipped,
      currentEquippedId: cur?.id ?? null,
      currentEquippedName: cur?.name ?? null,
      tradeInRefund,
      netCost: isAlreadyEquipped ? item.price : Math.max(0, item.price - tradeInRefund),
      powerDelta,
      dAt: simEff.at - baseEff.at,
      dDf: simEff.df - baseEff.df,
      dMg: simEff.mg - baseEff.mg,
      dSp: simEff.sp - baseEff.sp,
      dHp: simEff.maxHp - baseEff.maxHp,
      spellDeltaText: null,
      verdict: isAlreadyEquipped
        ? 'EQUIPPED'
        : powerDelta > 0
          ? 'UPGRADE'
          : powerDelta < 0
            ? 'DOWNGRADE'
            : 'SIDEGRADE',
    };
  }

  if (item.kind === 'ARMOR') {
    const cur = getArmor(player.armorId);
    const isAlreadyEquipped = player.armorId === item.id;
    const tradeInRefund = cur && !isAlreadyEquipped ? Math.floor(cur.price * 0.5) : 0;
    const simPlayer: PlayerState = { ...player, armorId: item.id };
    const simEff = getEffectiveStats(simPlayer);
    const powerDelta = calculateCombatPower(simPlayer) - basePower;
    return {
      isAlreadyEquipped,
      currentEquippedId: cur?.id ?? null,
      currentEquippedName: cur?.name ?? null,
      tradeInRefund,
      netCost: isAlreadyEquipped ? item.price : Math.max(0, item.price - tradeInRefund),
      powerDelta,
      dAt: simEff.at - baseEff.at,
      dDf: simEff.df - baseEff.df,
      dMg: simEff.mg - baseEff.mg,
      dSp: simEff.sp - baseEff.sp,
      dHp: simEff.maxHp - baseEff.maxHp,
      spellDeltaText: null,
      verdict: isAlreadyEquipped
        ? 'EQUIPPED'
        : powerDelta > 0
          ? 'UPGRADE'
          : powerDelta < 0
            ? 'DOWNGRADE'
            : 'SIDEGRADE',
    };
  }

  if (item.kind === 'ATTACK_SPELL') {
    const cur = getAttackSpell(player.attackSpellId);
    const isAlreadyEquipped = player.attackSpellId === item.id;
    const tradeInRefund = cur && !isAlreadyEquipped ? Math.floor(cur.price * 0.5) : 0;
    const curPow = cur?.power ?? 16;
    const diff = item.power - curPow;
    return {
      isAlreadyEquipped,
      currentEquippedId: cur?.id ?? null,
      currentEquippedName: cur?.name ?? '魔力弾(標準)',
      tradeInRefund,
      netCost: isAlreadyEquipped ? item.price : Math.max(0, item.price - tradeInRefund),
      powerDelta: diff,
      dAt: 0,
      dDf: 0,
      dMg: 0,
      dSp: 0,
      dHp: 0,
      spellDeltaText: `威力 ${curPow} → ${item.power} (${diff >= 0 ? `+${diff}` : diff})`,
      verdict: isAlreadyEquipped
        ? 'EQUIPPED'
        : diff > 0
          ? 'UPGRADE'
          : diff < 0
            ? 'DOWNGRADE'
            : 'SIDEGRADE',
    };
  }

  if (item.kind === 'DEFENSE_SPELL') {
    const cur = getDefenseSpell(player.defenseSpellId);
    const isAlreadyEquipped = player.defenseSpellId === item.id;
    const tradeInRefund = cur && !isAlreadyEquipped ? Math.floor(cur.price * 0.5) : 0;
    const curRed = Math.round((cur?.reductionRatio ?? 0.5) * 100);
    const nextRed = Math.round(item.reductionRatio * 100);
    const diff = nextRed - curRed;
    return {
      isAlreadyEquipped,
      currentEquippedId: cur?.id ?? null,
      currentEquippedName: cur?.name ?? '基本障壁(標準)',
      tradeInRefund,
      netCost: isAlreadyEquipped ? item.price : Math.max(0, item.price - tradeInRefund),
      powerDelta: diff,
      dAt: 0,
      dDf: 0,
      dMg: 0,
      dSp: 0,
      dHp: 0,
      spellDeltaText: `軽減 ${curRed}% → ${nextRed}% / 反射 ${Math.round(item.reflectRatio * 100)}%`,
      verdict: isAlreadyEquipped
        ? 'EQUIPPED'
        : diff > 0 || item.reflectRatio > (cur?.reflectRatio ?? 0)
          ? 'UPGRADE'
          : diff < 0
            ? 'DOWNGRADE'
            : 'SIDEGRADE',
    };
  }

  return {
    isAlreadyEquipped: false,
    currentEquippedId: null,
    currentEquippedName: null,
    tradeInRefund: 0,
    netCost: item.price,
    powerDelta: 0,
    dAt: 0,
    dDf: 0,
    dMg: 0,
    dSp: 0,
    dHp: 0,
    spellDeltaText: null,
    verdict: 'CONSUMABLE',
  };
}

export function calculateCombatPower(player: PlayerState): number {
  const eff = getEffectiveStats(player);
  return Math.round(
    eff.maxHp * 0.45 + eff.at * 2.4 + eff.df * 1.8 + eff.mg * 2.2 + eff.sp * 1.4,
  );
}

export function getPowerRank(power: number): {
  rank: 'D' | 'C' | 'B' | 'A' | 'S' | 'SS' | 'SSS' | 'EX';
  badgeClass: string;
} {
  if (power >= 480) {
    return {
      rank: 'EX',
      badgeClass: 'bg-gradient-to-r from-fuchsia-500 via-amber-300 to-cyan-300 text-slate-950 border border-white',
    };
  }
  if (power >= 340) {
    return {
      rank: 'SSS',
      badgeClass: 'bg-gradient-to-r from-rose-500 via-amber-400 to-yellow-300 text-slate-950 border border-white/80',
    };
  }
  if (power >= 240) return { rank: 'SS', badgeClass: 'bg-gradient-to-r from-amber-400 to-rose-500 text-white' };
  if (power >= 185) return { rank: 'S', badgeClass: 'bg-amber-500 text-slate-950' };
  if (power >= 140) return { rank: 'A', badgeClass: 'bg-rose-500 text-white' };
  if (power >= 105) return { rank: 'B', badgeClass: 'bg-sky-500 text-white' };
  if (power >= 75) return { rank: 'C', badgeClass: 'bg-emerald-500 text-white' };
  return { rank: 'D', badgeClass: 'bg-slate-500 text-white' };
}

export function rollRandomTreasure(
  state: GameState,
  playerId: string,
): { treasure: TreasureRewardState; nextRng: number } {
  const player = state.players.find((p) => p.id === playerId)!;
  let rng = state.rngState;

  // 超低確率のラッキーイベント：激レア「ドラゴンのさとり」「はぐれのさとり」
  const secretRoll = randInt(rng, 1, 100);
  rng = secretRoll.nextState;
  const secretChance = player.jobId === 'GADABOUT' ? 10 : 6;
  if (secretRoll.value <= secretChance) {
    const owned = new Set<JobId>([
      ...(player.unlockedSecretJobs ?? []),
      ...player.masteredJobs,
      player.jobId,
    ]);
    const unowned = (['DRAGON', 'LIQUID_METAL_SLIME', 'KILLER_MACHINE'] as JobId[]).filter(
      (j) => !owned.has(j),
    );
    const pool: JobId[] = unowned.length > 0 ? unowned : ['DRAGON', 'LIQUID_METAL_SLIME', 'KILLER_MACHINE'];
    const pickedJob = pickOne(rng, pool);
    rng = pickedJob.nextState;
    const jid = pickedJob.value;
    const isDragon = jid === 'DRAGON';
    const isKillerMachine = jid === 'KILLER_MACHINE';
    return {
      nextRng: rng,
      treasure: {
        playerId,
        itemId: null,
        secretJobId: jid,
        goldAmount: 0,
        sellValue: 1200,
        headline: isDragon
          ? '✨激レア！ ドラゴンのさとり'
          : isKillerMachine
            ? '🤖激レア！ キラーの設計図'
            : '✨激レア！ はぐれのさとり',
        description: isDragon
          ? '【超希少の転職書】Lv5以上で隠し職「ドラゴン」（全与ダメ+28%・被ダメ-10%・毎ターンHP12%回復・HP+25/AT+4）へ転職可！'
          : isKillerMachine
            ? '【超希少の設計図】Lv5以上で隠し職「キラーマシン」（追撃+25%・被ダメ-18%・AT+5/DF+8）へ転職可！'
            : '【超希少の転職書】Lv5以上で隠し職「はぐれメタル」（全被ダメ-35%・先攻+45%・EXP+35%・サラリー+10%）へ転職可！',
      },
    };
  }

  const typeRoll = randInt(rng, 1, 100);
  rng = typeRoll.nextState;

  if (typeRoll.value <= 20) {
    const goldRoll = randInt(rng, 4, 9);
    rng = goldRoll.nextState;
    const gold = goldRoll.value * 100;
    return {
      nextRng: rng,
      treasure: {
        playerId,
        itemId: null,
        goldAmount: gold,
        sellValue: gold,
        headline: `黄金の財宝 ${gold}G！`,
        description: `宝箱の中にはキラキラ輝く金貨 ${gold}G がぎっしり詰まっていた！`,
      },
    };
  }

  const maxTier = player.level >= 5 ? 3 : player.level >= 2 ? 2 : 1;
  const rareRoll = randInt(rng, 1, 100);
  rng = rareRoll.nextState;
  const rareChance = player.jobId === 'GADABOUT' ? 60 : 40;
  const rareMaxTier = player.level >= 5 ? 3 : player.level >= 3 ? 3 : 2;
  const rarePool = RARE_NONSHOP_ITEMS.filter((item) =>
    'tier' in item ? item.tier <= rareMaxTier : true,
  );

  let item = ALL_CATALOG_ITEMS[0];
  let isRarePick = false;
  if (rarePool.length > 0 && rareRoll.value <= rareChance) {
    const picked = pickOne(rng, rarePool);
    rng = picked.nextState;
    item = picked.value;
    isRarePick = true;
  } else {
    const candidates = ALL_CATALOG_ITEMS.filter((it) => {
      if ('exclusive' in it && it.exclusive) return false;
      if ('tier' in it) return it.tier <= maxTier;
      return true;
    });
    const picked = pickOne(rng, candidates);
    rng = picked.nextState;
    item = picked.value;
    isRarePick = !isShopPurchasable(item);
  }
  const sellVal = Math.floor(item.price * 0.6);

  return {
    nextRng: rng,
    treasure: {
      playerId,
      itemId: item.id,
      goldAmount: 0,
      sellValue: sellVal,
      headline: isRarePick ? `✨非売品レア！ ${item.name}` : item.name,
      description: isRarePick
        ? `【お店では買えないお宝！】${item.flavor}`
        : item.flavor,
    },
  };
}

export function grantExpAndLevelUp(
  state: GameState,
  playerId: string,
  expGain: number,
  events: GameEvent[],
): GameState {
  if (expGain <= 0) return state;
  const idx = state.players.findIndex((p) => p.id === playerId);
  if (idx < 0) return state;

  let player = { ...state.players[idx], stats: { ...state.players[idx].stats } };
  const oldLevel = player.level;
  const oldPower = calculateCombatPower(player);
  const previouslyUnlocked = new Set(ALL_JOB_IDS.filter((jid) => isJobUnlocked(player, jid)));

  let rng = state.rngState;
  const effectiveExpGain =
    player.jobId === 'LIQUID_METAL_SLIME' ? Math.floor(expGain * 1.35) : expGain;
  player.exp += effectiveExpGain;
  const logs = [...state.logs];

  let totalDHp = 0;
  let totalDAt = 0;
  let totalDDf = 0;
  let totalDMg = 0;
  let totalDSp = 0;
  let anyAwakened: string | null = null;

  while (player.exp >= player.nextExp) {
    player.exp -= player.nextExp;
    player.level += 1;
    player.nextExp = expForNextLevel(player.level);

    const job = JOBS[player.jobId];
    const hpR = randInt(rng, job.growthRanges.hp[0], job.growthRanges.hp[1]);
    rng = hpR.nextState;
    const atR = randInt(rng, job.growthRanges.at[0], job.growthRanges.at[1]);
    rng = atR.nextState;
    const dfR = randInt(rng, job.growthRanges.df[0], job.growthRanges.df[1]);
    rng = dfR.nextState;
    const mgR = randInt(rng, job.growthRanges.mg[0], job.growthRanges.mg[1]);
    rng = mgR.nextState;
    const spR = randInt(rng, job.growthRanges.sp[0], job.growthRanges.sp[1]);
    rng = spR.nextState;

    let dHp = hpR.value;
    let dAt = atR.value;
    let dDf = dfR.value;
    let dMg = mgR.value;
    let dSp = spR.value;

    const wakeRoll = randInt(rng, 1, 100);
    rng = wakeRoll.nextState;
    let awakenedStat: string | null = null;
    if (wakeRoll.value <= 12) {
      const statPick = pickOne(rng, ['HP', 'AT', 'DF', 'MG', 'SP'] as const);
      rng = statPick.nextState;
      awakenedStat = statPick.value;
      anyAwakened = awakenedStat;
      if (awakenedStat === 'HP') dHp += 8;
      if (awakenedStat === 'AT') dAt += 2;
      if (awakenedStat === 'DF') dDf += 2;
      if (awakenedStat === 'MG') dMg += 2;
      if (awakenedStat === 'SP') dSp += 2;
    }

    player.stats.maxHp += dHp;
    player.stats.hp = getEffectiveStats(player).maxHp;
    player.stats.at += dAt;
    player.stats.df += dDf;
    player.stats.mg += dMg;
    player.stats.sp += dSp;

    totalDHp += dHp;
    totalDAt += dAt;
    totalDDf += dDf;
    totalDMg += dMg;
    totalDSp += dSp;

    const growthSummary = `HP+${dHp} AT+${dAt} DF+${dDf} MG+${dMg} SP+${dSp}`;
    logs.push(`${player.name}は Lv.${player.level} に上がった！ (${growthSummary})`);
  }

  if (player.level > oldLevel) {
    const newPower = calculateCombatPower(player);
    const unlockedJobNames = ALL_JOB_IDS.filter(
      (jid) => !previouslyUnlocked.has(jid) && isJobUnlocked(player, jid),
    ).map((jid) => JOBS[jid].name);

    const levelUpInfo: LevelUpBannerInfo = {
      playerId: player.id,
      playerName: player.name,
      characterId: player.characterId,
      playerColor: player.color,
      oldLevel,
      newLevel: player.level,
      dHp: totalDHp,
      dAt: totalDAt,
      dDf: totalDDf,
      dMg: totalDMg,
      dSp: totalDSp,
      powerDelta: newPower - oldPower,
      awakenedStat: anyAwakened,
      unlockedJobNames,
    };

    const totalSummary = `HP+${totalDHp} AT+${totalDAt} DF+${totalDDf} MG+${totalDMg} SP+${totalDSp}`;
    events.push({
      id: `evt_${state.seq}_lv_${player.id}_${player.level}`,
      type: anyAwakened ? 'BLOOD_AWAKENING' : 'LEVEL_UP',
      title: anyAwakened
        ? `血脈覚醒！ ${player.name} Lv.${player.level}`
        : `${player.name} レベルアップ！ Lv.${player.level}`,
      detail: anyAwakened
        ? `${totalSummary}（${anyAwakened}がさらに覚醒上昇！）`
        : totalSummary,
      actorId: player.id,
      accentColor: player.color,
      isCutin: Boolean(anyAwakened),
      floatingText: `Lv.${player.level} UP!`,
      tileId: player.positionTileId,
      levelUpInfo,
    });
  }

  const nextPlayers = state.players.map((p, i) => (i === idx ? player : p));
  return {
    ...state,
    rngState: rng,
    players: nextPlayers,
    logs,
  };
}

function applySecretJobFirstBonus(player: PlayerState, targetJobId: JobId): PlayerState {
  if (player.masteredJobs.includes(targetJobId) || player.jobId === targetJobId) {
    return player;
  }
  if (targetJobId === 'DRAGON') {
    const boosted: PlayerState = {
      ...player,
      stats: {
        ...player.stats,
        maxHp: player.stats.maxHp + 25,
        at: player.stats.at + 4,
      },
    };
    return {
      ...boosted,
      stats: { ...boosted.stats, hp: getEffectiveStats(boosted).maxHp },
    };
  }
  if (targetJobId === 'LIQUID_METAL_SLIME') {
    const boosted: PlayerState = {
      ...player,
      stats: {
        ...player.stats,
        df: player.stats.df + 15,
        sp: player.stats.sp + 15,
      },
    };
    return {
      ...boosted,
      stats: { ...boosted.stats, hp: getEffectiveStats(boosted).maxHp },
    };
  }
  if (targetJobId === 'KILLER_MACHINE') {
    const boosted: PlayerState = {
      ...player,
      stats: {
        ...player.stats,
        at: player.stats.at + 5,
        df: player.stats.df + 8,
      },
    };
    return {
      ...boosted,
      stats: { ...boosted.stats, hp: getEffectiveStats(boosted).maxHp },
    };
  }
  return player;
}

export function changePlayerJob(
  state: GameState,
  playerId: string,
  targetJobId: JobId,
  events: GameEvent[],
): GameState {
  const player = state.players.find((p) => p.id === playerId);
  if (!player || player.jobId === targetJobId) return state;
  if (!isJobUnlocked(player, targetJobId)) return state;

  const nextMastered = player.masteredJobs.includes(player.jobId)
    ? player.masteredJobs
    : [...player.masteredJobs, player.jobId];

  const jobName = JOBS[targetJobId].name;
  const isSpecialTier =
    JOBS[targetJobId].tier === 'ULTIMATE' || JOBS[targetJobId].tier === 'SECRET';
  events.push({
    id: `evt_${state.seq}_job_${playerId}_${targetJobId}`,
    type: 'JOB_CHANGED',
    title: `${player.name} ${JOBS[targetJobId].tier === 'SECRET' ? '覚醒転職！' : '転職！'}`,
    detail: `新たな職業「${jobName}」に転職した！`,
    actorId: playerId,
    accentColor: JOBS[targetJobId].tier === 'SECRET' ? '#f59e0b' : player.color,
    isCutin: isSpecialTier,
    impactLines: [`新職業: ${jobName}`],
    affectedPlayerImpacts: [{ playerId, text: `転職 ${jobName}`, color: '#a855f7' }],
  });

  return {
    ...state,
    players: state.players.map((p) => {
      if (p.id !== playerId) return p;
      const withBonus = applySecretJobFirstBonus(p, targetJobId);
      return { ...withBonus, jobId: targetJobId, masteredJobs: nextMastered };
    }),
    logs: [...state.logs, `${player.name}は「${jobName}」へ転職した！`],
  };
}

export function unlockAndTransformSecretJob(
  state: GameState,
  playerId: string,
  secretJobId: JobId,
  events: GameEvent[],
  immediateTransform = true,
): GameState {
  const player = state.players.find((p) => p.id === playerId);
  if (!player) return state;

  const unlocked = player.unlockedSecretJobs ?? [];
  const alreadyUnlocked = unlocked.includes(secretJobId);
  const nextUnlocked = alreadyUnlocked ? unlocked : [...unlocked, secretJobId];
  const jobName = JOBS[secretJobId].name;

  if (player.jobId === secretJobId || (alreadyUnlocked && player.level < 5)) {
    events.push({
      id: `evt_${state.seq}_secret_dup_${playerId}`,
      type: 'RARE_LOOT',
      title: `${jobName} の秘宝共鳴！`,
      detail:
        player.jobId === secretJobId
          ? `${player.name}はすでに「${jobName}」だったため、代わりに 1,000G を獲得した！`
          : `${player.name}はすでに「${jobName}」のさとりを解放済みだったため、共鳴ボーナス 1,000G を獲得した！`,
      actorId: playerId,
      accentColor: '#f59e0b',
      isCutin: true,
    });
    return {
      ...state,
      players: state.players.map((p) =>
        p.id === playerId ? { ...p, cash: p.cash + 1000, unlockedSecretJobs: nextUnlocked } : p,
      ),
      logs: [
        ...state.logs,
        `【幸運覚醒】${player.name}は${jobName}の秘宝と共鳴し、ボーナス +1,000G を得た！`,
      ],
    };
  }

  let nextState: GameState = {
    ...state,
    players: state.players.map((p) =>
      p.id === playerId ? { ...p, unlockedSecretJobs: nextUnlocked } : p,
    ),
  };

  if (immediateTransform && player.level >= 5) {
    nextState = changePlayerJob(nextState, playerId, secretJobId, events);
  } else {
    events.push({
      id: `evt_${state.seq}_secret_unlock_${playerId}_${secretJobId}`,
      type: 'RARE_LOOT',
      title: `隠し職「${jobName}」解放！`,
      detail: `${player.name}は「${jobName}」のさとりを解放した！（Lv5以上で銀行・ギルド支部から転職可能）`,
      actorId: playerId,
      accentColor: '#f59e0b',
      isCutin: true,
    });
    nextState = {
      ...nextState,
      logs: [
        ...nextState.logs,
        `【隠し職解放】${player.name}は「${jobName}」を解放した（Lv5以上で銀行・ギルド支部から転職可）。`,
      ],
    };
  }
  return nextState;
}

export function tryApplyCurseToTile(
  state: GameState,
  tileId: string,
  turns: number,
  rngState: number,
  events?: GameEvent[],
): { state: GameState; rngState: number; applied: boolean; blockedByKnight: boolean } {
  const tile = state.tiles[tileId];
  if (!tile || !tile.ownerId) {
    return { state, rngState, applied: false, blockedByKnight: false };
  }
  const owner = state.players.find((p) => p.id === tile.ownerId);
  let nextRng = rngState;
  if (owner?.jobId === 'KNIGHT') {
    const resistRoll = randInt(nextRng, 1, 100);
    nextRng = resistRoll.nextState;
    if (resistRoll.value <= 50) {
      events?.push({
        id: `evt_${state.seq}_knight_curse_resist_${tileId}`,
        type: 'INFO',
        title: `ナイトの鉄壁！呪いを無効化`,
        detail: `${owner.name}のパッシブで「${tile.name}」への呪いを弾いた！`,
        actorId: owner.id,
        tileId,
        accentColor: '#38bdf8',
      });
      return {
        state: {
          ...state,
          rngState: nextRng,
          logs: [
            ...state.logs,
            `【鉄壁の誓い】${owner.name}はナイトの加護で「${tile.name}」への呪いを無効化した！`,
          ],
        },
        rngState: nextRng,
        applied: false,
        blockedByKnight: true,
      };
    }
  }
  const nextTiles = {
    ...state.tiles,
    [tileId]: { ...tile, cursedTurns: Math.max(tile.cursedTurns ?? 0, turns) },
  };
  return {
    state: {
      ...state,
      rngState: nextRng,
      tiles: nextTiles,
    },
    rngState: nextRng,
    applied: true,
    blockedByKnight: false,
  };
}

export function useFieldSpell(
  state: GameState,
  playerId: string,
  spellId: string,
  targetPlayerId: string | undefined,
  targetTileId: string | undefined,
  targetAreaId: string | undefined,
  events: GameEvent[],
): GameState {
  const caster = state.players.find((p) => p.id === playerId);
  const spell = getFieldSpell(spellId);
  if (!caster || !spell) return state;

  const spellIdx = caster.fieldSpells.indexOf(spellId);
  if (spellIdx < 0) return state;

  if (spell.effect === 'WARP_TO_SHOP' && (!targetTileId || !state.tiles[targetTileId])) {
    return state;
  }
  if (spell.effect === 'SUMMON_MONSTER') {
    const tgt = targetTileId ? state.tiles[targetTileId] : null;
    if (!tgt || tgt.type !== 'SHOP' || !tgt.ownerId || tgt.ownerId === caster.id) {
      return state;
    }
  }
  if (spell.effect === 'CURSE_SHOP') {
    const tgt = targetTileId ? state.tiles[targetTileId] : null;
    if (!tgt || (tgt.type !== 'SHOP' && tgt.type !== 'VACANT') || !tgt.ownerId) {
      return state;
    }
  }

  const nextSpells = [...caster.fieldSpells];
  nextSpells.splice(spellIdx, 1);

  let nextState: GameState = {
    ...state,
    players: state.players.map((p) =>
      p.id === playerId ? { ...p, fieldSpells: nextSpells } : p,
    ),
  };

  const casterStats = getEffectiveStats(caster);
  const mageBoost =
    caster.jobId === 'DRUID'
      ? 1.42
      : caster.jobId === 'DRAGON'
        ? 1.38
        : caster.jobId === 'HERO' || caster.jobId === 'SAGE'
          ? 1.25
          : caster.jobId === 'DARK_KNIGHT'
            ? 1.22
            : caster.jobId === 'MAGE' || caster.jobId === 'FORTUNE_TELLER'
              ? 1.2
              : caster.jobId === 'ARMAMENTALIST'
                ? 1.15
                : 1.0;
  let rng = nextState.rngState;
  const logs = [...nextState.logs];
  const impactLines: string[] = [];
  const affectedPlayerImpacts: { playerId: string; text: string; color: string }[] = [];

  const checkShield = (target: PlayerState): boolean => target.shieldCharges > 0;

  if (spell.needsTargetPlayer && targetPlayerId) {
    const target = nextState.players.find((p) => p.id === targetPlayerId);
    if (target && target.id !== caster.id && !target.isEliminated) {
      if (spell.effect !== 'SEAL_MAGIC' && checkShield(target)) {
        nextState = {
          ...nextState,
          players: nextState.players.map((p) =>
            p.id === target.id ? { ...p, shieldCharges: p.shieldCharges - 1 } : p,
          ),
          logs: [
            ...logs,
            `${caster.name}の「${spell.name}」は ${target.name} の身代わり人形によって防がれた！`,
          ],
        };
        events.push({
          id: `evt_${state.seq}_spell_blocked`,
          type: 'SPELL_CAST',
          title: `${spell.name} 防御！`,
          detail: `${target.name}の身代わり人形が魔法を無効化した！`,
          actorId: caster.id,
          targetId: target.id,
          accentColor: '#64748b',
          impactLines: [`${target.name}: 身代わり防御!`],
          affectedPlayerImpacts: [{ playerId: target.id, text: '🛡 身代わり防御', color: '#60a5fa' }],
        });
        return nextState;
      }

      if (spell.effect === 'DAMAGE' || spell.effect === 'SEAL_MAGIC') {
        const rawDmg = Math.max(
          10,
          Math.floor((spell.power + casterStats.mg * 0.65) * mageBoost),
        );
        const targetReduce =
          target.jobId === 'LIQUID_METAL_SLIME'
            ? 0.45
            : target.jobId === 'KILLER_MACHINE'
              ? 0.75
              : target.jobId === 'HERO'
                ? 0.8
                : target.jobId === 'RANGER'
                  ? 0.85
                  : target.jobId === 'DRAGON' || target.jobId === 'FORTUNE_TELLER'
                    ? 0.9
                    : 1.0;
        const dmg = Math.max(5, Math.floor(rawDmg * targetReduce));
        const newHp = Math.max(1, target.stats.hp - dmg);
        impactLines.push(`${target.name}: HP -${dmg} (残${newHp})`);
        affectedPlayerImpacts.push({ playerId: target.id, text: `💔 -${dmg} HP`, color: '#f87171' });
        if (spell.effect === 'SEAL_MAGIC' && target.shieldCharges > 0) {
          impactLines.push(`${target.name}: 護符解除`);
        }
        nextState = {
          ...nextState,
          players: nextState.players.map((p) =>
            p.id === target.id
              ? {
                  ...p,
                  stats: { ...p.stats, hp: newHp },
                  shieldCharges: spell.effect === 'SEAL_MAGIC' ? 0 : p.shieldCharges,
                }
              : p,
          ),
          logs: [
            ...logs,
            `${caster.name}の【${spell.name}】！ ${target.name}に ${dmg} ダメージ！`,
          ],
        };
      } else if (spell.effect === 'BIND_DICE') {
        const bindTurns =
          target.jobId === 'RANGER' ? Math.max(1, Math.floor(spell.power / 2)) : spell.power;
        impactLines.push(`${target.name}: ダイス最大3 (${bindTurns}ターン)`);
        affectedPlayerImpacts.push({
          playerId: target.id,
          text: `⛓ 移動制限${bindTurns}T`,
          color: '#fb923c',
        });
        nextState = {
          ...nextState,
          players: nextState.players.map((p) =>
            p.id === target.id ? { ...p, diceLimitTurns: bindTurns } : p,
          ),
          logs: [
            ...logs,
            `${caster.name}の【${spell.name}】！ ${target.name}は${bindTurns}ターン移動が制限された！`,
          ],
        };
      } else if (spell.effect === 'STEAL_ITEM') {
        if (target.items.length > 0) {
          const picked = pickOne(rng, target.items);
          rng = picked.nextState;
          const stolenId = picked.value;
          const tItems = [...target.items];
          tItems.splice(tItems.indexOf(stolenId), 1);
          const itemName = ITEM_BY_ID[stolenId]?.name ?? 'アイテム';
          impactLines.push(`${target.name} → ${caster.name}: 「${itemName}」強奪`);
          affectedPlayerImpacts.push({ playerId: target.id, text: `🎒 -${itemName}`, color: '#f87171' });
          affectedPlayerImpacts.push({ playerId: caster.id, text: `🎒 +${itemName}`, color: '#34d399' });
          nextState = {
            ...nextState,
            rngState: rng,
            players: nextState.players.map((p) => {
              if (p.id === target.id) return { ...p, items: tItems };
              if (p.id === caster.id) return { ...p, items: [...p.items, stolenId] };
              return p;
            }),
            logs: [
              ...logs,
              `${caster.name}の【${spell.name}】！ ${target.name}から「${itemName}」を奪った！`,
            ],
          };
        } else {
          impactLines.push(`${target.name}: 所持アイテムなし`);
          nextState = {
            ...nextState,
            logs: [...logs, `${caster.name}は【${spell.name}】を唱えたが、相手はアイテムを持っていなかった。`],
          };
        }
      } else if (spell.effect === 'TELEPORT_RANDOM') {
        const pickedTile = pickOne(rng, nextState.tileOrder);
        rng = pickedTile.nextState;
        const tileName = nextState.tiles[pickedTile.value]?.name ?? 'どこか';
        impactLines.push(`${target.name}: 「${tileName}」へ強制転移`);
        affectedPlayerImpacts.push({ playerId: target.id, text: `🌀 強制ワープ`, color: '#c084fc' });
        nextState = {
          ...nextState,
          rngState: rng,
          players: nextState.players.map((p) =>
            p.id === target.id
              ? { ...p, positionTileId: pickedTile.value, prevTileId: null }
              : p,
          ),
          logs: [
            ...logs,
            `${caster.name}の【${spell.name}】！ ${target.name}は「${tileName}」へ飛ばされた！`,
          ],
        };
      } else if (spell.effect === 'DRAIN_CASH') {
        const stolenCash = Math.floor(target.cash * (spell.power / 100));
        impactLines.push(`${target.name}: -${stolenCash}G / ${caster.name}: +${stolenCash}G`);
        affectedPlayerImpacts.push({ playerId: target.id, text: `💸 -${stolenCash}G`, color: '#f87171' });
        affectedPlayerImpacts.push({ playerId: caster.id, text: `💰 +${stolenCash}G`, color: '#fbbf24' });
        nextState = {
          ...nextState,
          players: nextState.players.map((p) => {
            if (p.id === target.id) return { ...p, cash: p.cash - stolenCash };
            if (p.id === caster.id) return { ...p, cash: p.cash + stolenCash };
            return p;
          }),
          logs: [
            ...logs,
            `${caster.name}の【${spell.name}】！ ${target.name}から ${stolenCash}G を吸収した！`,
          ],
        };
      } else if (spell.effect === 'SWAP_POSITION') {
        const casterPos = caster.positionTileId;
        const targetPos = target.positionTileId;
        impactLines.push(`${caster.name} ⇄ ${target.name} 位置入れ替え`);
        affectedPlayerImpacts.push({ playerId: target.id, text: `🔄 場所入れ替え`, color: '#38bdf8' });
        affectedPlayerImpacts.push({ playerId: caster.id, text: `🔄 場所入れ替え`, color: '#38bdf8' });
        nextState = {
          ...nextState,
          players: nextState.players.map((p) => {
            if (p.id === caster.id) return { ...p, positionTileId: targetPos, prevTileId: null };
            if (p.id === target.id) return { ...p, positionTileId: casterPos, prevTileId: null };
            return p;
          }),
          logs: [
            ...logs,
            `${caster.name}の【${spell.name}】！ ${target.name}と盤面位置が強制入れ替わった！`,
          ],
        };
      }
    }
  } else if (spell.effect === 'TAX_STORM') {
    const active = nextState.players.filter((p) => !p.isEliminated && p.id !== caster.id);
    const ranked = active
      .map((p) => ({ p, worth: calculatePlayerNetWorth(nextState, p.id) }))
      .sort((a, b) => b.worth - a.worth);
    const topRival = ranked[0]?.p;
    if (topRival) {
      const cut = Math.min(600, Math.floor(topRival.cash * (spell.power / 100)));
      impactLines.push(`${topRival.name}: -${cut}G / ${caster.name}: +${cut}G`);
      affectedPlayerImpacts.push({ playerId: topRival.id, text: `💸 課税 -${cut}G`, color: '#f87171' });
      affectedPlayerImpacts.push({ playerId: caster.id, text: `💰 +${cut}G`, color: '#fbbf24' });
      nextState = {
        ...nextState,
        players: nextState.players.map((p) => {
          if (p.id === topRival.id) return { ...p, cash: p.cash - cut };
          if (p.id === caster.id) return { ...p, cash: p.cash + cut };
          return p;
        }),
        logs: [
          ...logs,
          `${caster.name}の【${spell.name}】！ ${topRival.name}から ${cut}G を強制決算で徴収した！`,
        ],
      };
    }
  } else if (spell.effect === 'MAX_DICE') {
    impactLines.push(`${caster.name}: 次サイコロ最大値固定`);
    affectedPlayerImpacts.push({ playerId: caster.id, text: `🎲 最大値固定`, color: '#38bdf8' });
    nextState = {
      ...nextState,
      players: nextState.players.map((p) =>
        p.id === caster.id ? { ...p, fixedMaxDiceTurns: 1 } : p,
      ),
      logs: [
        ...logs,
        `${caster.name}は【${spell.name}】を詠唱！ このターンのサイコロ出目が最大値に固定された！`,
      ],
    };
  } else if (spell.effect === 'CURSE_SHOP' && targetTileId) {
    const tile = nextState.tiles[targetTileId];
    if (tile && (tile.type === 'SHOP' || tile.type === 'VACANT') && tile.ownerId) {
      const ownerP = nextState.players.find((p) => p.id === tile.ownerId);
      const curseTurns = ownerP?.jobId === 'FORTUNE_TELLER' ? Math.max(1, spell.power - 1) : spell.power;
      const curseRes = tryApplyCurseToTile(nextState, targetTileId, curseTurns, nextState.rngState, events);
      nextState = curseRes.state;
      if (curseRes.applied) {
        impactLines.push(`「${tile.name}」: ${curseTurns}T呪い (料金半減＆株価↓)`);
        affectedPlayerImpacts.push({ playerId: tile.ownerId, text: `店舗呪い`, color: '#c084fc' });
        nextState = {
          ...nextState,
          logs: [
            ...nextState.logs,
            `${caster.name}の【${spell.name}】！ 「${tile.name}」に${curseTurns}ターンの呪いがかかった！`,
          ],
        };
        nextState = { ...nextState, areas: recalculateAllAreas(nextState) };
      } else if (curseRes.blockedByKnight) {
        impactLines.push(`「${tile.name}」: ナイトの加護で呪い無効！`);
      }
    }
  } else if (spell.effect === 'SUMMON_MONSTER' && targetTileId) {
    const tile = nextState.tiles[targetTileId];
    if (tile && tile.type === 'SHOP' && tile.ownerId && tile.ownerId !== caster.id) {
      const prevOwner = nextState.players.find((p) => p.id === tile.ownerId);
      const nextTiles = {
        ...nextState.tiles,
        [targetTileId]: {
          ...tile,
          ownerId: null,
          shopValue: tile.basePrice ?? 250,
          cursedTurns: 0,
          raidedMonsterTier: 2 as const,
        },
      };
      impactLines.push(
        `「${tile.name}」(${prevOwner?.name ?? '他家'}): 所有権剥奪＆魔物占拠！`,
      );
      if (prevOwner) {
        affectedPlayerImpacts.push({
          playerId: prevOwner.id,
          text: `👹 店舗強奪・魔物出現`,
          color: '#f87171',
        });
      }
      nextState = {
        ...nextState,
        tiles: nextTiles,
        logs: [
          ...logs,
          `${caster.name}の【${spell.name}】！ 「${tile.name}」に魔物が召喚され、${prevOwner?.name ?? ''}の所有権が消滅した！`,
        ],
      };
      nextState = { ...nextState, areas: recalculateAllAreas(nextState) };
    }
  } else if (spell.effect === 'WARP_TO_SHOP' && targetTileId) {
    const tile = nextState.tiles[targetTileId];
    if (tile) {
      impactLines.push(`${caster.name}: 「${tile.name}」へ転移！`);
      affectedPlayerImpacts.push({ playerId: caster.id, text: `🪽 ワープ移動`, color: '#38bdf8' });
      nextState = {
        ...nextState,
        players: nextState.players.map((p) =>
          p.id === caster.id ? { ...p, positionTileId: tile.id, prevTileId: null } : p,
        ),
        logs: [
          ...logs,
          `${caster.name}の【${spell.name}】！ 「${tile.name}」へバシルーラでワープした！`,
        ],
      };
    }
  } else if (spell.effect === 'OOMPH_BUFF') {
    impactLines.push(`${caster.name}: 闘気+25%火力 (${spell.power}ターン)`);
    affectedPlayerImpacts.push({ playerId: caster.id, text: `🔥 闘気+25%`, color: '#f97316' });
    nextState = {
      ...nextState,
      players: nextState.players.map((p) =>
        p.id === caster.id
          ? { ...p, attackBuffTurns: Math.max(p.attackBuffTurns ?? 0, spell.power) }
          : p,
      ),
      logs: [
        ...logs,
        `${caster.name}は【${spell.name}】を唱えた！ ${spell.power}ターンの間バトル与ダメ+25%！`,
      ],
    };
  } else if (spell.effect === 'GOLD_RAIN') {
    const ownShopCount = nextState.tileOrder.filter(
      (tid) => nextState.tiles[tid].type === 'SHOP' && nextState.tiles[tid].ownerId === caster.id,
    ).length;
    const gain = 200 + ownShopCount * spell.power;
    impactLines.push(`${caster.name}: +${gain}G 獲得 (店舗${ownShopCount}軒)`);
    affectedPlayerImpacts.push({ playerId: caster.id, text: `💰 +${gain}G`, color: '#fbbf24' });
    nextState = {
      ...nextState,
      players: nextState.players.map((p) =>
        p.id === caster.id ? { ...p, cash: p.cash + gain } : p,
      ),
      logs: [
        ...logs,
        `${caster.name}の【${spell.name}】！ 黄金の雨が降り注ぎ +${gain}G を獲得した！`,
      ],
    };
  } else if ((spell.effect === 'STOCK_BOOM' || spell.effect === 'STOCK_CRASH') && targetAreaId) {
    const area = nextState.areas[targetAreaId];
    if (area) {
      const delta = spell.effect === 'STOCK_BOOM' ? spell.power : -spell.power;
      impactLines.push(`「${area.name}」株価 ${delta > 0 ? `+${delta}G` : `${delta}G`}`);
      nextState = {
        ...nextState,
        areas: {
          ...nextState.areas,
          [targetAreaId]: { ...area, eventDelta: area.eventDelta + delta },
        },
        logs: [
          ...logs,
          `${caster.name}の【${spell.name}】！ 「${area.name}」の市場が大きく動いた！`,
        ],
      };
      nextState = { ...nextState, areas: recalculateAllAreas(nextState) };
    }
  } else if (spell.effect === 'DISPEL_SELF') {
    const nextTiles = { ...nextState.tiles };
    for (const id of nextState.tileOrder) {
      if (
        nextTiles[id].ownerId === caster.id &&
        ((nextTiles[id].cursedTurns ?? 0) > 0 || nextTiles[id].raidedMonsterTier)
      ) {
        nextTiles[id] = { ...nextTiles[id], cursedTurns: 0, raidedMonsterTier: null };
      }
    }
    impactLines.push(`${caster.name}: 呪い・駐留魔物・デバフ全浄化`);
    affectedPlayerImpacts.push({ playerId: caster.id, text: `全浄化`, color: '#34d399' });
    nextState = {
      ...nextState,
      tiles: nextTiles,
      players: nextState.players.map((p) =>
        p.id === caster.id
          ? { ...p, diceLimitTurns: 0, customTitle: null, customTitleTurns: 0 }
          : p,
      ),
      logs: [...logs, `${caster.name}は【${spell.name}】で自身の呪いと駐留魔物を浄化した！`],
    };
    nextState = { ...nextState, areas: recalculateAllAreas(nextState) };
  }

  events.push({
    id: `evt_${state.seq}_spell_${spell.id}`,
    type: 'SPELL_CAST',
    title: `魔法発動【${spell.name}】`,
    detail: `${caster.name}が「${spell.name}」を発動！`,
    actorId: caster.id,
    targetId: targetPlayerId,
    tileId: targetTileId,
    accentColor: '#8b5cf6',
    isCutin: true,
    impactLines: impactLines.length > 0 ? impactLines : undefined,
    affectedPlayerImpacts: affectedPlayerImpacts.length > 0 ? affectedPlayerImpacts : undefined,
  });

  return nextState;
}

export function useFieldItem(
  state: GameState,
  playerId: string,
  itemId: string,
  targetTileId: string | undefined,
  events: GameEvent[],
): GameState {
  const player = state.players.find((p) => p.id === playerId);
  const item = getFieldItem(itemId);
  if (!player || !item) return state;

  const idx = player.items.indexOf(itemId);
  if (idx < 0) return state;
  const nextItems = [...player.items];
  nextItems.splice(idx, 1);

  let nextState: GameState = {
    ...state,
    players: state.players.map((p) =>
      p.id === playerId ? { ...p, items: nextItems } : p,
    ),
  };

  const effStats = getEffectiveStats(player);
  const logs = [...nextState.logs];

  switch (item.effect) {
    case 'DOUBLE_DICE':
      nextState = {
        ...nextState,
        players: nextState.players.map((p) =>
          p.id === playerId ? { ...p, diceBoostCount: Math.max(p.diceBoostCount, 2) } : p,
        ),
        logs: [...logs, `${player.name}は「${item.name}」を使用！ このターン2個ダイス！`],
      };
      break;
    case 'TRIPLE_DICE':
      nextState = {
        ...nextState,
        players: nextState.players.map((p) =>
          p.id === playerId ? { ...p, diceBoostCount: 3 } : p,
        ),
        logs: [...logs, `${player.name}は「${item.name}」を使用！ このターン3個ダイス！`],
      };
      break;
    case 'WARP_ANY_SHOP':
      if (targetTileId && nextState.tiles[targetTileId]) {
        nextState = {
          ...nextState,
          players: nextState.players.map((p) =>
            p.id === playerId
              ? { ...p, positionTileId: targetTileId, prevTileId: null }
              : p,
          ),
          logs: [
            ...logs,
            `${player.name}は「${item.name}」で「${nextState.tiles[targetTileId].name}」へ転移した！`,
          ],
        };
      }
      break;
    case 'HEAL_FULL':
      nextState = {
        ...nextState,
        players: nextState.players.map((p) =>
          p.id === playerId
            ? { ...p, stats: { ...p.stats, hp: effStats.maxHp } }
            : p,
        ),
        logs: [...logs, `${player.name}は「${item.name}」でHPを全回復した！`],
      };
      break;
    case 'CURE_CURSE': {
      const nextTiles = { ...nextState.tiles };
      for (const tid of nextState.tileOrder) {
        if (nextTiles[tid].ownerId === playerId && (nextTiles[tid].cursedTurns ?? 0) > 0) {
          nextTiles[tid] = { ...nextTiles[tid], cursedTurns: 0 };
        }
      }
      nextState = {
        ...nextState,
        tiles: nextTiles,
        players: nextState.players.map((p) =>
          p.id === playerId ? { ...p, diceLimitTurns: 0 } : p,
        ),
        logs: [...logs, `${player.name}は「${item.name}」で店舗の呪いをすべて浄化した！`],
      };
      nextState = { ...nextState, areas: recalculateAllAreas(nextState) };
      break;
    }
    case 'SHIELD':
      nextState = {
        ...nextState,
        players: nextState.players.map((p) =>
          p.id === playerId ? { ...p, shieldCharges: p.shieldCharges + 1 } : p,
        ),
        logs: [...logs, `${player.name}は「${item.name}」をセットし、妨害を1回防ぐ態勢を取った！`],
      };
      break;
    case 'STOCK_COUPON':
      nextState = {
        ...nextState,
        players: nextState.players.map((p) =>
          p.id === playerId ? { ...p, halfPriceInvestReady: true } : p,
        ),
        logs: [...logs, `${player.name}は「${item.name}」を使用！ 次の増資が半額になる！`],
      };
      break;
    case 'LUCKY_COIN':
      nextState = {
        ...nextState,
        players: nextState.players.map((p) =>
          p.id === playerId ? { ...p, cash: p.cash + 350 } : p,
        ),
        logs: [...logs, `${player.name}は「${item.name}」を使用し、350Gを手に入れた！`],
      };
      break;
    case 'SMOKE_BOMB':
      nextState = {
        ...nextState,
        players: nextState.players.map((p) =>
          p.id === playerId
            ? { ...p, diceLimitTurns: 0, customTitle: null, customTitleTurns: 0 }
            : p,
        ),
        logs: [...logs, `${player.name}は「${item.name}」でデバフとイタズラ称号を解除した！`],
      };
      break;
    case 'EXP_CRYSTAL':
      nextState = {
        ...nextState,
        logs: [...logs, `${player.name}は「${item.name}」から 120EXP を吸収した！`],
      };
      nextState = grantExpAndLevelUp(nextState, playerId, 120, events);
      break;
  }

  events.push({
    id: `evt_${state.seq}_item_${item.id}`,
    type: 'ITEM_USED',
    title: `アイテム使用：${item.name}`,
    detail: `${player.name}が「${item.name}」を使った！`,
    actorId: playerId,
    accentColor: '#0ea5e9',
    tileId: player.positionTileId,
    impactLines: [item.name],
    affectedPlayerImpacts: [{ playerId, text: `🎒${item.name}`, color: '#38bdf8' }],
  });

  return nextState;
}

export function shouldOfferDarkLord(state: GameState, playerId: string): boolean {
  if (state.turn < 12) return false;
  const active = state.players.filter((p) => !p.isEliminated);
  if (active.length < 3) return false;
  if (active.some((p) => p.darkLordTurns > 0)) return false;

  const target = active.find((p) => p.id === playerId);
  if (!target || target.darkLordUsed) return false;

  const worths = active.map((p) => ({
    id: p.id,
    worth: calculatePlayerNetWorth(state, p.id),
  }));
  worths.sort((a, b) => a.worth - b.worth);
  const lowest = worths[0];
  const highest = worths[worths.length - 1];
  if (lowest.id !== playerId) return false;
  return highest.worth >= 4500 && lowest.worth <= highest.worth * 0.55;
}

export function createDefaultPlayerMatchStats(initialWorth = 1500): PlayerMatchStats {
  return {
    battleWins: 0,
    pvpWins: 0,
    monsterWins: 0,
    battleLosses: 0,
    shopsBought: 0,
    maxFeeCollected: 0,
    peakNetWorth: initialWorth,
  };
}

export function createInitialMatchStats(players: PlayerState[]): Record<string, PlayerMatchStats> {
  return Object.fromEntries(players.map((p) => [p.id, createDefaultPlayerMatchStats(p.cash)]));
}

export function updatePlayerMatchStats(
  state: GameState,
  playerId: string | null | undefined,
  updater: (prev: PlayerMatchStats) => PlayerMatchStats,
): GameState {
  if (!playerId) return state;
  const base = state.matchStats ?? createInitialMatchStats(state.players);
  const current = base[playerId] ?? createDefaultPlayerMatchStats();
  return {
    ...state,
    matchStats: {
      ...base,
      [playerId]: updater(current),
    },
  };
}

export function recordNetWorthSnapshot(state: GameState): GameState {
  const worthByPlayerId: Record<string, number> = {};
  let nextStats = state.matchStats ?? createInitialMatchStats(state.players);
  for (const p of state.players) {
    const worth = calculatePlayerNetWorth(state, p.id);
    worthByPlayerId[p.id] = worth;
    const prev = nextStats[p.id] ?? createDefaultPlayerMatchStats(worth);
    if (worth > prev.peakNetWorth) {
      nextStats = {
        ...nextStats,
        [p.id]: { ...prev, peakNetWorth: worth },
      };
    }
  }
  const history = [...(state.netWorthHistory ?? [])];
  const point = { turn: state.turn, worthByPlayerId };
  if (history.length > 0 && history[history.length - 1].turn === state.turn) {
    history[history.length - 1] = point;
  } else {
    history.push(point);
  }
  return {
    ...state,
    netWorthHistory: history,
    matchStats: nextStats,
  };
}

export function acceptDarkLordContract(
  state: GameState,
  playerId: string,
  events: GameEvent[],
): GameState {
  const player = state.players.find((p) => p.id === playerId);
  if (!player) return state;

  const tribute = Math.max(0, Math.floor(player.cash * 0.3));
  const nextPlayers = state.players.map((p) => {
    if (p.id !== playerId) return p;
    const transformed: PlayerState = {
      ...p,
      cash: p.cash - tribute,
      darkLordTurns: 3,
      darkLordElapsedTurns: 0,
      darkLordSavedWeaponId: p.weaponId ?? null,
      darkLordSavedArmorId: p.armorId ?? null,
      pendingDarkLordGearReclaim: false,
      weaponId: 'w_shin_maou_gouryuuken',
      armorId: 'a_shin_maou_dark_armor',
      darkLordUsed: true,
      darkLordPowerUsed: false,
      darkLordPowerUsesLeft: 2,
    };
    const effMax = getEffectiveStats(transformed).maxHp;
    return {
      ...transformed,
      stats: { ...transformed.stats, hp: effMax },
    };
  });

  events.push({
    id: `evt_${state.seq}_darklord_${playerId}`,
    type: 'DARK_LORD_RISE',
    title: `漆黒の契約発動！ 魔王 ${player.name} 降臨！`,
    detail: `供物 ${tribute}G を捧げ、全ステ1.7倍＆「真魔豪龍剣」「真魔皇の黒鎧」装備＆2ダイス＆毎ターン回復＆魔王奥義(最大2回)解放！`,
    actorId: playerId,
    accentColor: '#9333ea',
    isCutin: true,
  });

  return {
    ...state,
    players: nextPlayers,
    logs: [
      ...state.logs,
      `【魔王降臨】${player.name}が「真魔豪龍剣」と「真魔皇の黒鎧」を纏い魔王へと覚醒した！`,
    ],
  };
}
