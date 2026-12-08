import { PRANK_TITLES } from '../data/characters';
import { getFieldItem, getFieldSpell, isShopPurchasable, ITEM_BY_ID } from '../data/items';
import { ALL_JOB_IDS, isJobUnlocked, JOBS } from '../data/jobs';
import {
  BattleAttackCommand,
  BattleDefenseCommand,
  CpuPersonality,
  GameAction,
  GameState,
  JobId,
  PlayerState,
  VacantFacilityType,
} from '../types/game';
import { getActiveBattleActorIds } from '../engine/battle';
import { getReachablePaths } from '../engine/board';
import {
  calculatePlayerNetWorth,
  getAreaChainCount,
  getInvestActualCost,
  getMaxInvestAmount,
  getShopFee,
  getShopPurchaseCost,
  getStockBuyUnitPrice,
  getVacantFacilityCost,
} from '../engine/economy';
import { getEffectiveStats } from '../engine/rpg';

function estimateCombatPower(p: PlayerState): number {
  const s = getEffectiveStats(p);
  return s.hp * 0.6 + s.at * 2.2 + s.df * 1.4 + s.mg * 2.0 + s.sp * 1.3;
}

const INHERIT_PRIORITY_BY_PERSONALITY: Record<CpuPersonality, JobId[]> = {
  INVESTOR: [
    'MERCHANT',
    'DRUID',
    'FORTUNE_TELLER',
    'SUPERSTAR',
    'BISHOP',
    'SAGE',
    'PIRATE',
    'LIQUID_METAL_SLIME',
    'HERO',
  ],
  FIGHTER: [
    'HERO',
    'GODHAND',
    'DRAGON',
    'DARK_KNIGHT',
    'KILLER_MACHINE',
    'BATTLEMASTER',
    'LIQUID_METAL_SLIME',
    'PALADIN',
    'KNIGHT',
    'MONSTER_MASTER',
    'WARRIOR',
  ],
  TRICKSTER: [
    'NINJA',
    'RANGER',
    'GADABOUT',
    'PIRATE',
    'THIEF',
    'FORTUNE_TELLER',
    'DANCER',
    'LIQUID_METAL_SLIME',
  ],
  BALANCED: [
    'HERO',
    'LIQUID_METAL_SLIME',
    'DRAGON',
    'MERCHANT',
    'DRUID',
    'PRIEST',
    'PALADIN',
    'ARMAMENTALIST',
    'BISHOP',
  ],
};

function pickBestInheritPassives(player: PlayerState): JobId[] {
  const candidates = player.masteredJobs.filter((jid) => jid !== player.jobId);
  if (candidates.length === 0) return [];
  const prio = INHERIT_PRIORITY_BY_PERSONALITY[player.cpuPersonality] ?? [];
  const sorted = [...candidates].sort((a, b) => {
    const idxA = prio.indexOf(a);
    const idxB = prio.indexOf(b);
    const rankA = idxA >= 0 ? idxA : 100;
    const rankB = idxB >= 0 ? idxB : 100;
    return rankA - rankB;
  });
  return sorted.slice(0, 2);
}

function sameJobList(a: JobId[] | undefined, b: JobId[]): boolean {
  const arr = a ?? [];
  return arr.length === b.length && arr.every((v, i) => v === b[i]);
}

export function computeCpuAction(state: GameState, playerId: string): GameAction | null {
  const player = state.players.find((p) => p.id === playerId);
  if (!player) return null;

  const diff = player.cpuDifficulty;
  const pers = player.cpuPersonality;
  const pseudoRand = ((state.rngState >>> 0) + state.seq * 31) % 100;

  switch (state.phase) {
    case 'DARK_LORD_OFFER': {
      const accept = diff === 'EASY' ? pseudoRand < 70 : true;
      return { type: 'ACCEPT_DARK_LORD', playerId, accept };
    }

    case 'PRE_ROLL': {
      // 継承パッシブの最適化（既に最適なら発行しない）
      const desiredInherit = pickBestInheritPassives(player);
      if (!sameJobList(player.equippedInheritJobIds, desiredInherit)) {
        return { type: 'SET_INHERIT_PASSIVES', playerId, jobIds: desiredInherit };
      }

      const eff = getEffectiveStats(player);
      if (player.stats.hp < eff.maxHp * 0.5 && player.items.includes('it_elixir')) {
        return { type: 'USE_FIELD_ITEM', playerId, itemId: 'it_elixir' };
      }
      const hasCursedOwnShop = state.tileOrder.some(
        (id) => state.tiles[id].ownerId === playerId && (state.tiles[id].cursedTurns ?? 0) > 0,
      );
      if (hasCursedOwnShop && player.items.includes('it_holy_drop')) {
        return { type: 'USE_FIELD_ITEM', playerId, itemId: 'it_holy_drop' };
      }
      const dlUsesLeft =
        player.darkLordPowerUsesLeft ?? (player.darkLordPowerUsed ? 0 : 2);
      if (player.darkLordTurns > 0 && dlUsesLeft > 0 && pseudoRand < 60) {
        const rivalShops = state.tileOrder
          .map((tid) => state.tiles[tid])
          .filter((t) => t.type === 'SHOP' && t.ownerId && t.ownerId !== playerId)
          .sort((a, b) => (b.shopValue ?? b.basePrice ?? 250) - (a.shopValue ?? a.basePrice ?? 250));
        const targetArea = state.areaOrder.find((aid) =>
          state.areas[aid].tileIds.some((tid) => {
            const owner = state.tiles[tid].ownerId;
            return owner && owner !== playerId;
          }),
        );
        if (rivalShops.length > 0 && pseudoRand < 22) {
          return {
            type: 'USE_DARK_LORD_POWER',
            playerId,
            power: 'MONSTER_RAID',
            targetTileId: rivalShops[0].id,
          };
        }
        if (targetArea && pseudoRand < 38) {
          return {
            type: 'USE_DARK_LORD_POWER',
            playerId,
            power: 'CATASTROPHE',
            targetAreaId: targetArea,
          };
        }
        if (pseudoRand < 48) {
          return { type: 'USE_DARK_LORD_POWER', playerId, power: 'CHAOS_HARASS' };
        }
        if (pseudoRand < 55) {
          return { type: 'USE_DARK_LORD_POWER', playerId, power: 'GRAVITY_PRISON' };
        }
        return { type: 'USE_DARK_LORD_POWER', playerId, power: 'ABYSS_DRAIN' };
      }

      if (player.diceLimitTurns === 0 && player.diceBoostCount === 1 && pseudoRand < 45) {
        if (player.items.includes('it_triple_dice')) {
          return { type: 'USE_FIELD_ITEM', playerId, itemId: 'it_triple_dice' };
        }
        if (player.items.includes('it_twin_dice')) {
          return { type: 'USE_FIELD_ITEM', playerId, itemId: 'it_twin_dice' };
        }
      }

      if (diff === 'HARD' && player.cash < 1200) {
        for (const aid of state.areaOrder) {
          const held = player.stocks[aid] ?? 0;
          if (held < 10) continue;
          const area = state.areas[aid];
          if (!area) continue;
          const areaTiles = area.tileIds.map((id) => state.tiles[id]).filter(Boolean);
          const avgBase =
            areaTiles.reduce((sum, t) => sum + (t.basePrice ?? 250), 0) /
            Math.max(1, areaTiles.length);
          const baselineStock = Math.max(15, Math.floor(avgBase / 11));
          const myChains = getAreaChainCount(state, aid, playerId);
          // 自店舗を増資した後の高値売り抜け、または十分値上がりした株の利益確定
          const isHighPrice =
            area.stockPrice >= Math.floor(baselineStock * 1.25) ||
            (myChains > 0 && area.stockPrice >= baselineStock + 6);
          if (isHighPrice && area.turnTradeDelta >= 0) {
            return { type: 'SELL_STOCK', playerId, areaId: aid, shares: held };
          }
        }
      }

      const spellThreshold = pers === 'TRICKSTER' ? 65 : diff === 'HARD' ? 45 : 25;
      if (player.fieldSpells.length > 0 && pseudoRand < spellThreshold) {
        const spellId = player.fieldSpells[0];
        const spell = getFieldSpell(spellId);
        if (spell) {
          const rivals = state.players
            .filter((p) => p.id !== playerId && !p.isEliminated)
            .sort((a, b) => calculatePlayerNetWorth(state, b.id) - calculatePlayerNetWorth(state, a.id));
          const topRival = rivals[0];

          if (spell.needsTargetPlayer && topRival) {
            return {
              type: 'USE_FIELD_SPELL',
              playerId,
              spellId,
              targetPlayerId: topRival.id,
            };
          }
          if (spell.needsTargetTile) {
            if (spell.effect === 'WARP_TO_SHOP') {
              const targetShop =
                state.tileOrder.find(
                  (id) => state.tiles[id].type === 'SHOP' && !state.tiles[id].ownerId,
                ) ?? state.tileOrder.find((id) => state.tiles[id].type === 'BANK');
              if (targetShop) {
                return { type: 'USE_FIELD_SPELL', playerId, spellId, targetTileId: targetShop };
              }
            } else {
              const rivalShop = state.tileOrder.find(
                (id) =>
                  state.tiles[id].type === 'SHOP' &&
                  state.tiles[id].ownerId &&
                  state.tiles[id].ownerId !== playerId &&
                  (spell.effect === 'SUMMON_MONSTER' || (state.tiles[id].cursedTurns ?? 0) === 0),
              );
              if (rivalShop) {
                return { type: 'USE_FIELD_SPELL', playerId, spellId, targetTileId: rivalShop };
              }
            }
          }
          if (spell.needsTargetArea) {
            const myHoldAreas = Object.keys(player.stocks).filter(
              (aid) => (player.stocks[aid] ?? 0) > 0,
            );
            const targetAreaId =
              spell.effect === 'STOCK_BOOM'
                ? myHoldAreas[0] ?? state.areaOrder[0]
                : state.areaOrder.find((a) => !myHoldAreas.includes(a)) ?? state.areaOrder[0];
            return { type: 'USE_FIELD_SPELL', playerId, spellId, targetAreaId };
          }
          if (!spell.needsTargetPlayer && !spell.needsTargetTile && !spell.needsTargetArea) {
            return { type: 'USE_FIELD_SPELL', playerId, spellId };
          }
        }
      }

      return { type: 'ROLL_DICE', playerId };
    }

    case 'MOVING': {
      const sm = state.stepMove;
      if (!sm || sm.validNextTileIds.length === 0) return null;
      if (sm.validNextTileIds.length === 1) {
        return { type: 'STEP_FORWARD', playerId, nextTileId: sm.validNextTileIds[0] };
      }

      if (diff === 'EASY') {
        const chosen = sm.validNextTileIds[pseudoRand % sm.validNextTileIds.length];
        return { type: 'STEP_FORWARD', playerId, nextTileId: chosen };
      }

      const holidayMap: Record<string, boolean> = {};
      for (const p of state.players) holidayMap[p.id] = p.holidayTurns > 0;

      const myWorth = calculatePlayerNetWorth(state, playerId);
      const isTargetMode = state.settings.victoryMode === 'TARGET_NET_WORTH';
      const nearGoal =
        isTargetMode && myWorth >= Math.floor(state.settings.targetNetWorth * 0.9);
      const readyToWin = isTargetMode && myWorth >= state.settings.targetNetWorth;

      // HARD CPU用: 目標（銀行または未取得マーク）までの最短距離BFS
      const distToGoal: Record<string, number> = {};
      if (diff === 'HARD' && (nearGoal || player.marks.length >= 4)) {
        const goalIds = state.tileOrder.filter((tid) => {
          const t = state.tiles[tid];
          if (!t) return false;
          if (player.marks.length >= 4 || readyToWin) return t.type === 'BANK';
          return t.type === 'MARK' && t.mark && !player.marks.includes(t.mark);
        });
        const queue: string[] = [];
        for (const gid of goalIds) {
          distToGoal[gid] = 0;
          queue.push(gid);
        }
        while (queue.length > 0) {
          const cur = queue.shift()!;
          const d = distToGoal[cur];
          for (const prevId of state.tileOrder) {
            if (distToGoal[prevId] !== undefined) continue;
            if (state.tiles[prevId]?.neighbors.includes(cur)) {
              distToGoal[prevId] = d + 1;
              queue.push(prevId);
            }
          }
        }
      }

      let bestNext = sm.validNextTileIds[0];
      let bestScore = -999999;

      // 銀行へ通常の道路で到達可能かチェック（孤島にいるか判定）
      const bankReachableByRoad = (() => {
        const seen = new Set<string>([player.positionTileId]);
        const q = [player.positionTileId];
        while (q.length > 0) {
          const cur = q.shift()!;
          if (state.tiles[cur]?.type === 'BANK') return true;
          for (const n of state.tiles[cur]?.neighbors ?? []) {
            if (!seen.has(n)) {
              seen.add(n);
              q.push(n);
            }
          }
        }
        return false;
      })();

      for (const nextId of sm.validNextTileIds) {
        const nextTile = state.tiles[nextId];
        const isExactStopWarp =
          sm.remainingSteps <= 1 &&
          nextTile?.type === 'WARP' &&
          Boolean(nextTile.warpTargetId) &&
          Boolean(state.tiles[nextTile.warpTargetId!]);
        const stopPos = isExactStopWarp ? nextTile.warpTargetId! : nextId;

        const subOpts =
          sm.remainingSteps <= 1
            ? [
                {
                  targetTileId: stopPos,
                  path: isExactStopWarp
                    ? [player.positionTileId, nextId, stopPos]
                    : [player.positionTileId, nextId],
                  passedBank: nextTile?.type === 'BANK',
                  passedMarks:
                    nextTile?.type === 'MARK' && nextTile.mark
                      ? [{ tileId: nextTile.id, mark: nextTile.mark }]
                      : [],
                  passedCheckpoints: [],
                  usedWarp: isExactStopWarp,
                },
              ]
            : getReachablePaths(
                state.tiles,
                nextId,
                player.positionTileId,
                sm.remainingSteps - 1,
                playerId,
                holidayMap,
              );

        let dirBest = -999999;
        for (const opt of subOpts) {
          let score = 0;
          const tile = state.tiles[opt.targetTileId];
          if (opt.passedBank || nextTile?.type === 'BANK') {
            if (readyToWin) score += 50000;
            else if (nearGoal && player.marks.length >= 4) score += 15000;
            if (player.marks.length >= 4) score += 2200;
            else if (player.cash >= 300) score += 250;
          }
          if (diff === 'HARD' && (nearGoal || player.marks.length >= 4)) {
            const d = distToGoal[opt.targetTileId];
            if (d !== undefined) {
              score += Math.max(0, 20 - d) * (nearGoal ? 450 : 180);
            }
          }
          if (opt.usedWarp && !bankReachableByRoad && (readyToWin || player.marks.length >= 4)) {
            score += 18000;
          }
          for (const m of opt.passedMarks) {
            if (!player.marks.includes(m.mark)) score += 900;
          }
          if (nextTile?.type === 'MARK' && nextTile.mark && !player.marks.includes(nextTile.mark)) {
            score += 900;
          }
          for (const cp of opt.passedCheckpoints) score -= cp.fee * 1.3;

          if (tile?.type === 'SHOP') {
            if (!tile.ownerId && player.cash >= (tile.basePrice ?? 250)) {
              const chain = tile.areaId ? getAreaChainCount(state, tile.areaId, playerId) : 0;
              score += 380 + chain * 260;
            } else if (tile.ownerId === playerId) {
              score += 240;
            } else if (tile.ownerId) {
              const estFee = getShopFee(state, tile, player.cash, player);
              const dangerMult = diff === 'HARD' && nearGoal ? 1.5 : 0.7;
              score -= Math.max((tile.shopValue ?? 250) * 0.4, estFee * dangerMult);
            }
          } else if (
            tile?.type === 'VACANT' &&
            !tile.ownerId &&
            player.cash >= getVacantFacilityCost('CHECKPOINT')
          ) {
            score += 320;
          } else if (tile?.type === 'STOCK' && player.cash >= 300) {
            score += 260;
          } else if (tile?.type === 'MONSTER') {
            score += pers === 'FIGHTER' ? 380 : 140;
          }
          const rival = state.players.find(
            (p) => p.id !== playerId && !p.isEliminated && p.downTurns === 0 && p.positionTileId === tile?.id,
          );
          if (rival && tile?.type !== 'BANK') {
            score += estimateCombatPower(player) > estimateCombatPower(rival) * 1.1 ? 300 : -200;
          }
          if (score > dirBest) dirBest = score;
        }

        if (dirBest > bestScore) {
          bestScore = dirBest;
          bestNext = nextId;
        }
      }

      return { type: 'STEP_FORWARD', playerId, nextTileId: bestNext };
    }

    case 'PASSING_BANK': {
      // 0. 継承パッシブを最適化
      const desiredInherit = pickBestInheritPassives(player);
      if (!sameJobList(player.equippedInheritJobIds, desiredInherit)) {
        return { type: 'SET_INHERIT_PASSIVES', playerId, jobIds: desiredInherit };
      }

      // 1. 現在職をマスター済み（JLv5）なら未マスターの上位職へ転職（例外：解放済み隠し職は即時可）
      if (state.bankPass?.canChangeJob) {
        const tierRank = (tier: 'BASIC' | 'ADVANCED' | 'ULTIMATE' | 'SECRET') =>
          tier === 'SECRET' ? 4 : tier === 'ULTIMATE' ? 3 : tier === 'ADVANCED' ? 2 : 1;
        const curRank = tierRank(JOBS[player.jobId].tier);
        const curMastered = player.masteredJobs.includes(player.jobId);
        const availableJobs = ALL_JOB_IDS.filter((jid) => {
          if (jid === player.jobId || player.masteredJobs.includes(jid)) return false;
          if (!isJobUnlocked(player, jid)) return false;
          if (JOBS[jid].tier === 'SECRET') return true;
          return curMastered && tierRank(JOBS[jid].tier) > curRank;
        });
        const bestUpgrade =
          availableJobs.find((jid) => JOBS[jid].tier === 'SECRET') ??
          availableJobs.find((jid) => JOBS[jid].tier === 'ULTIMATE') ??
          availableJobs[0];
        if (bestUpgrade) {
          return { type: 'CHANGE_JOB', playerId, jobId: bestUpgrade };
        }
      }

      // 2. 王道いたストムーブ：株を買ってから増資！（自店舗があるエリアの株を優先購入）
      if (state.bankPass?.canBuyStock && player.cash > 420) {
        const investBudget =
          pers === 'INVESTOR' ? Math.floor(player.cash * 0.58) : Math.floor(player.cash * 0.38);
        const rankedAreas = [...state.areaOrder].sort((a, b) => {
          const myA = getAreaChainCount(state, a, playerId);
          const myB = getAreaChainCount(state, b, playerId);
          return myB - myA || state.areas[a].stockPrice - state.areas[b].stockPrice;
        });
        for (const aid of rankedAreas) {
          const area = state.areas[aid];
          const unit = getStockBuyUnitPrice(area, player);
          const curHold = player.stocks[aid] ?? 0;
          if (curHold >= 25 && diff !== 'HARD') continue;
          const maxCanBuy = Math.min(99 - curHold, Math.floor(investBudget / unit));
          const targetShares = maxCanBuy >= 10 ? 10 : maxCanBuy >= 5 ? 5 : 0;
          if (targetShares > 0 && player.cash - targetShares * unit >= 250) {
            return { type: 'BUY_STOCK', playerId, areaId: aid, shares: targetShares };
          }
        }
      }

      // 3. 銀行での自店舗増資（株を保有しているエリアの店舗を優先増資）
      if (state.bankPass?.canInvestOwnShop && !state.bankPass.hasBankInvested && player.cash > 650) {
        const ownShops = state.tileOrder
          .map((id) => state.tiles[id])
          .filter((t) => t.ownerId === playerId && getMaxInvestAmount(state, t, playerId) >= 100)
          .sort(
            (a, b) =>
              (b.areaId ? player.stocks[b.areaId] ?? 0 : 0) -
              (a.areaId ? player.stocks[a.areaId] ?? 0 : 0),
          );
        const ownShop = ownShops[0];
        if (ownShop) {
          const maxInv = getMaxInvestAmount(state, ownShop, playerId);
          const amt = Math.min(maxInv, 200);
          if (player.cash - getInvestActualCost(amt, player) >= 220) {
            return { type: 'INVEST_SHOP', playerId, tileId: ownShop.id, amount: amt };
          }
        }
      }

      return { type: 'FINISH_BANK_PASS', playerId };
    }

    case 'SHOP_ACTION': {
      const ctx = state.pendingShop;
      if (!ctx) return { type: 'SKIP_SHOP_ACTION', playerId };
      const tile = state.tiles[ctx.tileId];
      if (!tile) return { type: 'SKIP_SHOP_ACTION', playerId };

      if (ctx.mode === 'BUY_EMPTY') {
        const price = getShopPurchaseCost(tile, player);
        if (player.cash >= price) {
          return { type: 'BUY_SHOP', playerId, tileId: tile.id };
        }
      } else if (ctx.mode === 'INVEST_OWN') {
        const budget = Math.max(0, player.cash - 180);
        const rawAmt = Math.min(ctx.maxInvestAmount, Math.floor(budget * 0.6));
        const amt = Math.floor(rawAmt / 50) * 50;
        if (amt >= 50 && player.cash >= getInvestActualCost(amt, player)) {
          return { type: 'INVEST_SHOP', playerId, tileId: tile.id, amount: amt };
        }
      } else if (ctx.mode === 'PAID_FEE_BUYOUT_OPTION') {
        const isRivalReach =
          diff === 'HARD' &&
          tile.type === 'SHOP' &&
          tile.ownerId &&
          tile.areaId &&
          state.areas[tile.areaId] &&
          state.areas[tile.areaId].tileIds.length >= 2 &&
          getAreaChainCount(state, tile.areaId, tile.ownerId) >=
            state.areas[tile.areaId].tileIds.length - 1;
        const safetyMargin = isRivalReach ? 80 : 200;
        if (player.cash >= ctx.buyoutCost + safetyMargin && diff !== 'EASY') {
          return { type: 'BUYOUT_SHOP_5X', playerId, tileId: tile.id };
        }
      }
      return { type: 'SKIP_SHOP_ACTION', playerId };
    }

    case 'VACANT_BUILD': {
      const tid = state.pendingVacantTileId;
      if (!tid) return { type: 'SKIP_VACANT_BUILD', playerId };
      const options: VacantFacilityType[] = [
        'CHECKPOINT',
        'ARCANE_TOWER',
        'GUILD_BRANCH',
        'TAX_OFFICE',
      ];
      const preferred =
        pers === 'INVESTOR'
          ? 'GUILD_BRANCH'
          : pers === 'FIGHTER'
            ? 'ARCANE_TOWER'
            : options[pseudoRand % options.length];
      if (player.cash >= getVacantFacilityCost(preferred)) {
        return { type: 'BUILD_VACANT', playerId, tileId: tid, facilityType: preferred };
      }
      const affordable = options.find((f) => player.cash >= getVacantFacilityCost(f));
      if (affordable) {
        return { type: 'BUILD_VACANT', playerId, tileId: tid, facilityType: affordable };
      }
      return { type: 'SKIP_VACANT_BUILD', playerId };
    }

    case 'EQUIPMENT_SHOP': {
      const shopType = state.pendingEquipShopType;
      const candidates = Object.values(ITEM_BY_ID).filter((item) => {
        if (!isShopPurchasable(item)) return false;
        if (shopType === 'ARMORY') return item.kind === 'WEAPON' || item.kind === 'ARMOR';
        return (
          item.kind === 'ATTACK_SPELL' ||
          item.kind === 'DEFENSE_SPELL' ||
          item.kind === 'FIELD_SPELL' ||
          item.kind === 'FIELD_ITEM'
        );
      });

      const budget = Math.max(0, player.cash - 220);
      const getRefund = (id: string | null) =>
        id ? Math.floor((ITEM_BY_ID[id]?.price ?? 0) * 0.5) : 0;
      const affordable = candidates
        .filter((item) => {
          let refund = 0;
          if (item.kind === 'WEAPON' && player.weaponId !== item.id) refund = getRefund(player.weaponId);
          if (item.kind === 'ARMOR' && player.armorId !== item.id) refund = getRefund(player.armorId);
          if (item.kind === 'ATTACK_SPELL' && player.attackSpellId !== item.id) refund = getRefund(player.attackSpellId);
          if (item.kind === 'DEFENSE_SPELL' && player.defenseSpellId !== item.id) refund = getRefund(player.defenseSpellId);
          return Math.max(0, item.price - refund) <= budget;
        })
        .sort((a, b) => b.price - a.price);

      for (const item of affordable) {
        if (item.kind === 'WEAPON' && player.weaponId !== item.id) {
          const cur = player.weaponId ? ITEM_BY_ID[player.weaponId]?.price ?? 0 : 0;
          if (item.price > cur) return { type: 'BUY_EQUIPMENT', playerId, itemId: item.id };
        } else if (item.kind === 'ARMOR' && player.armorId !== item.id) {
          const cur = player.armorId ? ITEM_BY_ID[player.armorId]?.price ?? 0 : 0;
          if (item.price > cur) return { type: 'BUY_EQUIPMENT', playerId, itemId: item.id };
        } else if (item.kind === 'ATTACK_SPELL' && player.attackSpellId !== item.id) {
          const cur = player.attackSpellId ? ITEM_BY_ID[player.attackSpellId]?.price ?? 0 : 0;
          if (item.price > cur) return { type: 'BUY_EQUIPMENT', playerId, itemId: item.id };
        } else if (item.kind === 'DEFENSE_SPELL' && player.defenseSpellId !== item.id) {
          const cur = player.defenseSpellId ? ITEM_BY_ID[player.defenseSpellId]?.price ?? 0 : 0;
          if (item.price > cur) return { type: 'BUY_EQUIPMENT', playerId, itemId: item.id };
        } else if (item.kind === 'FIELD_SPELL' && player.fieldSpells.length < 4) {
          if (pseudoRand < 50) return { type: 'BUY_EQUIPMENT', playerId, itemId: item.id };
        } else if (item.kind === 'FIELD_ITEM' && player.items.length < 5) {
          if (pseudoRand < 55) return { type: 'BUY_EQUIPMENT', playerId, itemId: item.id };
        }
      }
      return { type: 'CLOSE_EQUIPMENT_SHOP', playerId };
    }

    case 'CHANCE_EVENT': {
      return { type: 'ACK_CHANCE_CARD', playerId };
    }

    case 'TREASURE_EVENT': {
      const tr = state.treasure;
      if (!tr) return { type: 'RESOLVE_TREASURE', playerId, mode: 'SELL' };
      if (tr.secretJobId) return { type: 'RESOLVE_TREASURE', playerId, mode: 'EQUIP_OR_KEEP' };
      if (!tr.itemId) return { type: 'RESOLVE_TREASURE', playerId, mode: 'EQUIP_OR_KEEP' };
      const item = ITEM_BY_ID[tr.itemId];
      if (!item) return { type: 'RESOLVE_TREASURE', playerId, mode: 'SELL' };
      if (item.kind === 'WEAPON') {
        const cur = player.weaponId ? ITEM_BY_ID[player.weaponId]?.price ?? 0 : 0;
        return { type: 'RESOLVE_TREASURE', playerId, mode: item.price > cur ? 'EQUIP_OR_KEEP' : 'SELL' };
      }
      if (item.kind === 'ARMOR') {
        const cur = player.armorId ? ITEM_BY_ID[player.armorId]?.price ?? 0 : 0;
        return { type: 'RESOLVE_TREASURE', playerId, mode: item.price > cur ? 'EQUIP_OR_KEEP' : 'SELL' };
      }
      return { type: 'RESOLVE_TREASURE', playerId, mode: 'EQUIP_OR_KEEP' };
    }

    case 'BATTLE_RESULT': {
      return { type: 'ACK_BATTLE_RESULT', playerId };
    }

    case 'PVP_REWARD_RESULT': {
      return { type: 'ACK_PVP_REWARD_RESULT', playerId };
    }

    case 'CASINO': {
      const c = state.casino;
      if (!c) return { type: 'CASINO_SKIP', playerId };
      if (c.step === 'SELECT_GAME') {
        if (player.cash < 150) return { type: 'CASINO_SKIP', playerId };
        const wager = Math.min(200, Math.floor(player.cash * 0.2));
        const games = ['HIGH_LOW', 'ROULETTE', 'MONSTER_RACE', 'SLIME_SLOT'] as const;
        const picked = games[pseudoRand % games.length];
        return { type: 'CASINO_SELECT_GAME', playerId, gameType: picked, wager };
      }
      if (c.step === 'PLAYING') {
        if (c.gameType === 'HIGH_LOW') {
          if ((c.streak ?? 0) >= 2) {
            return { type: 'CASINO_CASH_OUT', playerId };
          }
          const cur = c.currentCard ?? 7;
          const choice = cur <= 7 ? 'HIGH' : 'LOW';
          return { type: 'CASINO_PLAY_STEP', playerId, choice };
        }
        if (c.gameType === 'ROULETTE') {
          return { type: 'CASINO_PLAY_STEP', playerId, choice: 'RED' };
        }
        if (c.gameType === 'SLIME_SLOT') {
          return { type: 'CASINO_PLAY_STEP', playerId, choice: 'SPIN' };
        }
        return { type: 'CASINO_PLAY_STEP', playerId, choice: 'SLIME' };
      }
      return { type: 'CASINO_CASH_OUT', playerId };
    }

    case 'BATTLE': {
      const b = state.battle;
      if (!b) return null;
      const { atkActorId, defActorId } = getActiveBattleActorIds(b);

      if (!b.pendingAtkCmd && playerId === atkActorId) {
        const eff = getEffectiveStats(player);
        const cmdPool: BattleAttackCommand[] =
          eff.mg > eff.at
            ? ['MAGIC', 'MAGIC', 'ATTACK', 'SPECIAL']
            : pers === 'FIGHTER'
              ? ['SPECIAL', 'ATTACK', 'SPECIAL', 'MAGIC']
              : ['ATTACK', 'SPECIAL', 'MAGIC'];
        const chosen =
          eff.hp < eff.maxHp * 0.2 && pseudoRand < 40
            ? 'FLEE'
            : cmdPool[pseudoRand % cmdPool.length];
        return { type: 'BATTLE_ATTACK_CMD', playerId, command: chosen };
      }

      if (b.pendingAtkCmd && playerId === defActorId) {
        const defPool: BattleDefenseCommand[] = ['DEFEND', 'COUNTER', 'BARRIER'];
        let chosen: BattleDefenseCommand = defPool[pseudoRand % defPool.length];
        if (diff === 'HARD') {
          const atkP = state.players.find((p) => p.id === atkActorId);
          const atkEff = atkP ? getEffectiveStats(atkP) : b.monster?.stats ?? null;
          const defEff = getEffectiveStats(player);
          const oppIsMage =
            atkEff &&
            atkEff.mg >= atkEff.at * 0.85 &&
            (atkP ? Boolean(atkP.attackSpellId) : true);
          if (oppIsMage && pseudoRand < 65) {
            chosen = 'BARRIER';
          } else if (
            atkEff &&
            atkEff.at > atkEff.mg &&
            (defEff.hp <= defEff.maxHp * 0.6 || atkEff.at >= 20) &&
            pseudoRand < 55
          ) {
            chosen = 'COUNTER';
          } else if (pseudoRand < 45) {
            chosen = 'DEFEND';
          }
        }
        return { type: 'BATTLE_DEFENSE_CMD', playerId, command: chosen };
      }
      return null;
    }

    case 'PVP_REWARD': {
      const loser = state.players.find((p) => p.id === state.pvpRewardLoserId);
      if (!loser) return { type: 'PVP_REWARD_CHOICE', playerId, choice: 'CASH' };
      const loserShops = state.tileOrder.filter((id) => state.tiles[id].ownerId === loser.id);
      if (loserShops.length > 0 && player.cash >= (state.tiles[loserShops[0]].shopValue ?? 300) * 0.5) {
        return {
          type: 'PVP_REWARD_CHOICE',
          playerId,
          choice: 'SHOP',
          targetTileId: loserShops[0],
        };
      }
      if (loser.cash >= 300) {
        return { type: 'PVP_REWARD_CHOICE', playerId, choice: 'CASH' };
      }
      if (pers === 'TRICKSTER' || pseudoRand < 30) {
        return {
          type: 'PVP_REWARD_CHOICE',
          playerId,
          choice: 'PRANK_TITLE',
          prankTitle: PRANK_TITLES[pseudoRand % PRANK_TITLES.length],
        };
      }
      return { type: 'PVP_REWARD_CHOICE', playerId, choice: 'CASH' };
    }

    case 'NEGOTIATION': {
      const offer = state.negotiation;
      if (!offer || offer.toPlayerId !== playerId) return null;
      const valTiles = (ids: string[]) =>
        ids.reduce((s, id) => s + (state.tiles[id]?.shopValue ?? 250), 0);
      const valItems = (ids: string[]) =>
        ids.reduce((s, id) => s + (getFieldItem(id)?.price ?? 200), 0);

      const gainVal = offer.offerCash + valTiles(offer.offerTileIds) + valItems(offer.offerItemIds);
      const loseVal =
        offer.requestCash + valTiles(offer.requestTileIds) + valItems(offer.requestItemIds);
      const accept = gainVal >= loseVal * 0.95 && player.cash >= offer.requestCash;
      return { type: 'RESPOND_NEGOTIATION', playerId, accept };
    }

    case 'LIQUIDATION': {
      const liq = state.liquidation;
      if (!liq || liq.playerId !== playerId) return null;
      const short = Math.max(0, liq.owedAmount - player.cash);
      if (short === 0) {
        return { type: 'LIQUIDATE_CONFIRM', playerId };
      }
      const stockArea = Object.keys(player.stocks).find((aid) => (player.stocks[aid] ?? 0) > 0);
      if (stockArea) {
        const held = player.stocks[stockArea] ?? 0;
        const unitPrice = Math.max(1, state.areas[stockArea]?.stockPrice ?? 10);
        const neededShares = Math.max(1, Math.ceil(short / unitPrice));
        return {
          type: 'LIQUIDATE_SELL_STOCK',
          playerId,
          areaId: stockArea,
          shares: Math.min(held, neededShares),
        };
      }
      if (player.items.length > 0) {
        return {
          type: 'LIQUIDATE_SELL_EQUIP',
          playerId,
          slot: 'ITEM',
          itemId: player.items[0],
        };
      }
      if (player.attackSpellId) {
        return { type: 'LIQUIDATE_SELL_EQUIP', playerId, slot: 'ATTACK_SPELL' };
      }
      if (player.defenseSpellId) {
        return { type: 'LIQUIDATE_SELL_EQUIP', playerId, slot: 'DEFENSE_SPELL' };
      }
      if (player.weaponId) {
        return { type: 'LIQUIDATE_SELL_EQUIP', playerId, slot: 'WEAPON' };
      }
      if (player.armorId) {
        return { type: 'LIQUIDATE_SELL_EQUIP', playerId, slot: 'ARMOR' };
      }
      const ownShop = state.tileOrder.find((id) => state.tiles[id].ownerId === playerId);
      if (ownShop) {
        return { type: 'LIQUIDATE_SELL_SHOP', playerId, tileId: ownShop };
      }
      return { type: 'LIQUIDATE_CONFIRM', playerId };
    }

    case 'AUCTION': {
      const auc = state.auction;
      if (!auc) return null;
      const tile = state.tiles[auc.tileId];
      const fairValue = tile?.shopValue ?? tile?.basePrice ?? 250;
      const nextBid = auc.highestBidderId ? auc.currentBid + 50 : auc.startingBid;
      const maxWilling = Math.floor(fairValue * (diff === 'HARD' ? 1.1 : 0.95));
      if (nextBid <= maxWilling && player.cash >= nextBid + 150) {
        return { type: 'AUCTION_BID', playerId, amount: nextBid };
      }
      return { type: 'AUCTION_PASS', playerId };
    }

    case 'TURN_END': {
      return { type: 'END_TURN', playerId };
    }

    default:
      return null;
  }
}
