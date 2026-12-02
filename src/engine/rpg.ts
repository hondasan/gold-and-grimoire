import {
  ALL_CATALOG_ITEMS,
  getArmor,
  getFieldItem,
  getFieldSpell,
  getWeapon,
  ITEM_BY_ID,
} from '../data/items';
import { isJobUnlocked, JOBS } from '../data/jobs';
import {
  GameEvent,
  GameState,
  JobId,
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
  const darkMult = player.darkLordTurns > 0 ? 1.6 : 1.0;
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
  return Math.floor(45 + level * 28 + level * level * 4);
}

export function calculateCombatPower(player: PlayerState): number {
  const eff = getEffectiveStats(player);
  return Math.round(
    eff.maxHp * 0.45 + eff.at * 2.4 + eff.df * 1.8 + eff.mg * 2.2 + eff.sp * 1.4,
  );
}

export function getPowerRank(power: number): {
  rank: 'D' | 'C' | 'B' | 'A' | 'S' | 'SS';
  badgeClass: string;
} {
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
  const candidates = ALL_CATALOG_ITEMS.filter((item) => {
    if ('tier' in item) return item.tier <= maxTier;
    return true;
  });
  const picked = pickOne(rng, candidates);
  rng = picked.nextState;
  const item = picked.value;
  const sellVal = Math.floor(item.price * 0.6);

  return {
    nextRng: rng,
    treasure: {
      playerId,
      itemId: item.id,
      goldAmount: 0,
      sellValue: sellVal,
      headline: item.name,
      description: item.flavor,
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
  let rng = state.rngState;
  player.exp += expGain;
  const logs = [...state.logs];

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
      if (awakenedStat === 'HP') dHp += 8;
      if (awakenedStat === 'AT') dAt += 2;
      if (awakenedStat === 'DF') dDf += 2;
      if (awakenedStat === 'MG') dMg += 2;
      if (awakenedStat === 'SP') dSp += 2;
    }

    player.stats.maxHp += dHp;
    player.stats.hp = getEffectiveStats(player).maxHp + dHp;
    player.stats.at += dAt;
    player.stats.df += dDf;
    player.stats.mg += dMg;
    player.stats.sp += dSp;

    const growthSummary = `HP+${dHp} AT+${dAt} DF+${dDf} MG+${dMg} SP+${dSp}`;
    logs.push(`${player.name}は Lv.${player.level} に上がった！ (${growthSummary})`);

    events.push({
      id: `evt_${state.seq}_lv_${player.id}_${player.level}`,
      type: awakenedStat ? 'BLOOD_AWAKENING' : 'LEVEL_UP',
      title: awakenedStat
        ? `血脈覚醒！ ${player.name} Lv.${player.level}`
        : `${player.name} レベルアップ！ Lv.${player.level}`,
      detail: awakenedStat
        ? `${growthSummary}（${awakenedStat}がさらに覚醒上昇！）`
        : growthSummary,
      actorId: player.id,
      accentColor: player.color,
      isCutin: Boolean(awakenedStat),
      floatingText: `Lv.${player.level} UP!`,
      tileId: player.positionTileId,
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
  events.push({
    id: `evt_${state.seq}_job_${playerId}`,
    type: 'JOB_CHANGED',
    title: `${player.name} 転職！`,
    detail: `新たな職業「${jobName}」に転職した！`,
    actorId: playerId,
    accentColor: player.color,
    isCutin: JOBS[targetJobId].tier === 'ULTIMATE',
  });

  return {
    ...state,
    players: state.players.map((p) =>
      p.id === playerId ? { ...p, jobId: targetJobId, masteredJobs: nextMastered } : p,
    ),
    logs: [...state.logs, `${player.name}は「${jobName}」へ転職した！`],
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

  const nextSpells = [...caster.fieldSpells];
  nextSpells.splice(spellIdx, 1);

  let nextState: GameState = {
    ...state,
    players: state.players.map((p) =>
      p.id === playerId ? { ...p, fieldSpells: nextSpells } : p,
    ),
  };

  const casterStats = getEffectiveStats(caster);
  const mageBoost = caster.jobId === 'MAGE' || caster.jobId === 'SAGE' ? 1.2 : 1.0;
  let rng = nextState.rngState;
  const logs = [...nextState.logs];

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
        });
        return nextState;
      }

      if (spell.effect === 'DAMAGE' || spell.effect === 'SEAL_MAGIC') {
        const dmg = Math.max(
          10,
          Math.floor((spell.power + casterStats.mg * 0.65) * mageBoost),
        );
        const newHp = Math.max(1, target.stats.hp - dmg);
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
        nextState = {
          ...nextState,
          players: nextState.players.map((p) =>
            p.id === target.id ? { ...p, diceLimitTurns: spell.power } : p,
          ),
          logs: [
            ...logs,
            `${caster.name}の【${spell.name}】！ ${target.name}は${spell.power}ターン移動が制限された！`,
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
          nextState = {
            ...nextState,
            logs: [...logs, `${caster.name}は【${spell.name}】を唱えたが、相手はアイテムを持っていなかった。`],
          };
        }
      } else if (spell.effect === 'TELEPORT_RANDOM') {
        const pickedTile = pickOne(rng, nextState.tileOrder);
        rng = pickedTile.nextState;
        const tileName = nextState.tiles[pickedTile.value]?.name ?? 'どこか';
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
      }
    }
  } else if (spell.effect === 'CURSE_SHOP' && targetTileId) {
    const tile = nextState.tiles[targetTileId];
    if (tile && (tile.type === 'SHOP' || tile.type === 'VACANT') && tile.ownerId) {
      const nextTiles = {
        ...nextState.tiles,
        [targetTileId]: { ...tile, cursedTurns: spell.power },
      };
      nextState = {
        ...nextState,
        tiles: nextTiles,
        logs: [
          ...logs,
          `${caster.name}の【${spell.name}】！ 「${tile.name}」に${spell.power}ターンの呪いがかかった！`,
        ],
      };
      nextState = { ...nextState, areas: recalculateAllAreas(nextState) };
    }
  } else if ((spell.effect === 'STOCK_BOOM' || spell.effect === 'STOCK_CRASH') && targetAreaId) {
    const area = nextState.areas[targetAreaId];
    if (area) {
      const delta = spell.effect === 'STOCK_BOOM' ? spell.power : -spell.power;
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
      if (nextTiles[id].ownerId === caster.id && (nextTiles[id].cursedTurns ?? 0) > 0) {
        nextTiles[id] = { ...nextTiles[id], cursedTurns: 0 };
      }
    }
    nextState = {
      ...nextState,
      tiles: nextTiles,
      players: nextState.players.map((p) =>
        p.id === caster.id
          ? { ...p, diceLimitTurns: 0, customTitle: null, customTitleTurns: 0 }
          : p,
      ),
      logs: [...logs, `${caster.name}は【${spell.name}】で自身の呪いと制限を浄化した！`],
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
    accentColor: '#8b5cf6',
    isCutin: true,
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
  });

  return nextState;
}

export function shouldOfferDarkLord(state: GameState, playerId: string): boolean {
  if (state.turn < 6) return false;
  const active = state.players.filter((p) => !p.isEliminated);
  if (active.length < 3) return false;
  if (active.some((p) => p.darkLordTurns > 0)) return false;

  const target = active.find((p) => p.id === playerId);
  if (!target) return false;

  const worths = active.map((p) => ({
    id: p.id,
    worth: calculatePlayerNetWorth(state, p.id),
  }));
  worths.sort((a, b) => a.worth - b.worth);
  const lowest = worths[0];
  const highest = worths[worths.length - 1];
  if (lowest.id !== playerId) return false;
  return highest.worth > 0 && lowest.worth <= highest.worth * 0.6;
}

export function acceptDarkLordContract(
  state: GameState,
  playerId: string,
  events: GameEvent[],
): GameState {
  const player = state.players.find((p) => p.id === playerId);
  if (!player) return state;

  const nextPlayers = state.players.map((p) =>
    p.id === playerId
      ? {
          ...p,
          darkLordTurns: 4,
          stats: { ...p.stats, hp: Math.floor(p.stats.maxHp * 1.6) },
        }
      : p,
  );

  events.push({
    id: `evt_${state.seq}_darklord_${playerId}`,
    type: 'DARK_LORD_RISE',
    title: `漆黒の契約発動！ 魔王 ${player.name} 降臨！`,
    detail: '4ターンの間、全ステータス1.6倍＆ダイス3個＆魔王専用魔法が解放された！',
    actorId: playerId,
    accentColor: '#9333ea',
    isCutin: true,
  });

  return {
    ...state,
    players: nextPlayers,
    logs: [
      ...state.logs,
      `【大逆転イベント】${player.name}が漆黒の契約を結び、4ターンの間「魔王」と化した！`,
    ],
  };
}
