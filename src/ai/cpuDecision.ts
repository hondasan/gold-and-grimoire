import { PRANK_TITLES } from '../data/characters';
import { getFieldItem, getFieldSpell, ITEM_BY_ID } from '../data/items';
import { ALL_JOB_IDS, isJobUnlocked } from '../data/jobs';
import {
  BattleAttackCommand,
  BattleDefenseCommand,
  GameAction,
  GameState,
  PlayerState,
  VacantFacilityType,
} from '../types/game';
import { getActiveBattleActorIds } from '../engine/battle';
import {
  calculatePlayerNetWorth,
  getAreaChainCount,
  getStockBuyUnitPrice,
  getVacantFacilityCost,
} from '../engine/economy';
import { getEffectiveStats } from '../engine/rpg';

function estimateCombatPower(p: PlayerState): number {
  const s = getEffectiveStats(p);
  return s.hp * 0.6 + s.at * 2.2 + s.df * 1.4 + s.mg * 2.0 + s.sp * 1.3;
}

export function computeCpuAction(state: GameState, playerId: string): GameAction | null {
  const player = state.players.find((p) => p.id === playerId);
  if (!player) return null;

  const diff = player.cpuDifficulty;
  const pers = player.cpuPersonality;
  const pseudoRand = ((state.rngState >>> 0) + state.seq * 31) % 100;

  switch (state.phase) {
    case 'DARK_LORD_OFFER': {
      // 最下位なら基本受諾する（EASYのみたまに断る）
      const accept = diff === 'EASY' ? pseudoRand < 70 : true;
      return { type: 'ACCEPT_DARK_LORD', playerId, accept };
    }

    case 'PRE_ROLL': {
      // 1. HPが減っていてエリクサーがあれば回復
      const eff = getEffectiveStats(player);
      if (player.stats.hp < eff.maxHp * 0.5 && player.items.includes('it_elixir')) {
        return { type: 'USE_FIELD_ITEM', playerId, itemId: 'it_elixir' };
      }
      // 2. 自分の店舗が呪われていたら浄化
      const hasCursedOwnShop = state.tileOrder.some(
        (id) => state.tiles[id].ownerId === playerId && (state.tiles[id].cursedTurns ?? 0) > 0,
      );
      if (hasCursedOwnShop && player.items.includes('it_holy_drop')) {
        return { type: 'USE_FIELD_ITEM', playerId, itemId: 'it_holy_drop' };
      }
      // 3. 魔王パワー使用
      if (player.darkLordTurns > 0 && pseudoRand < 55) {
        const targetArea = state.areaOrder.find((aid) =>
          state.areas[aid].tileIds.some((tid) => {
            const owner = state.tiles[tid].ownerId;
            return owner && owner !== playerId;
          }),
        );
        if (targetArea && pseudoRand < 35) {
          return {
            type: 'USE_DARK_LORD_POWER',
            playerId,
            power: 'CATASTROPHE',
            targetAreaId: targetArea,
          };
        }
        return { type: 'USE_DARK_LORD_POWER', playerId, power: 'ABYSS_DRAIN' };
      }

      // 4. ダイスブースト系アイテム
      if (player.diceLimitTurns === 0 && player.diceBoostCount === 1 && pseudoRand < 45) {
        if (player.items.includes('it_triple_dice')) {
          return { type: 'USE_FIELD_ITEM', playerId, itemId: 'it_triple_dice' };
        }
        if (player.items.includes('it_twin_dice')) {
          return { type: 'USE_FIELD_ITEM', playerId, itemId: 'it_twin_dice' };
        }
      }

      // 5. フィールド魔法使用（TRICKSTERやHARDは積極的）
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
            const rivalShop = state.tileOrder.find(
              (id) =>
                state.tiles[id].ownerId &&
                state.tiles[id].ownerId !== playerId &&
                (state.tiles[id].cursedTurns ?? 0) === 0,
            );
            if (rivalShop) {
              return { type: 'USE_FIELD_SPELL', playerId, spellId, targetTileId: rivalShop };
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

      // 6. 目標達成間近で銀行に向かえそう、かつ株で現金化できる場合（省略可・基本はダイス）
      return { type: 'ROLL_DICE', playerId };
    }

    case 'CHOOSING_PATH': {
      if (state.pathOptions.length === 0) return null;
      if (diff === 'EASY') {
        const idx = pseudoRand % state.pathOptions.length;
        return {
          type: 'CHOOSE_PATH',
          playerId,
          targetTileId: state.pathOptions[idx].targetTileId,
        };
      }

      const myWorth = calculatePlayerNetWorth(state, playerId);
      const readyToWin =
        state.settings.victoryMode === 'TARGET_NET_WORTH' &&
        myWorth >= state.settings.targetNetWorth;

      let bestOpt = state.pathOptions[0];
      let bestScore = -999999;

      for (const opt of state.pathOptions) {
        let score = 0;
        const tile = state.tiles[opt.targetTileId];

        if (opt.passedBank) {
          if (readyToWin) score += 50000;
          if (player.marks.length >= 4) score += 2000;
          else if (player.cash >= 300) score += 220;
        }

        // 未取得マークの獲得を評価
        for (const m of opt.passedMarks) {
          if (!player.marks.includes(m.mark)) score += 900;
        }

        // 関所コスト回避
        for (const cp of opt.passedCheckpoints) {
          score -= cp.fee * 1.3;
        }

        // 到着マス評価
        if (tile.type === 'SHOP') {
          if (!tile.ownerId) {
            if (player.cash >= (tile.basePrice ?? 250)) {
              const chain = tile.areaId ? getAreaChainCount(state, tile.areaId, playerId) : 0;
              score += 380 + chain * 260;
              if (pers === 'INVESTOR') score += 200;
            }
          } else if (tile.ownerId === playerId) {
            score += 240;
          } else {
            // 他人店舗：高額店回避、5倍買い狙いなら逆に行く
            const val = tile.shopValue ?? tile.basePrice ?? 250;
            if (player.cash >= val * 5 + 300 && diff === 'HARD') {
              score += 150;
            } else {
              score -= val * 0.45;
            }
          }
        } else if (tile.type === 'VACANT' && !tile.ownerId && player.cash >= 300) {
          score += 320;
        } else if (tile.type === 'STOCK' && player.cash >= 300) {
          score += pers === 'INVESTOR' ? 420 : 260;
        } else if (tile.type === 'MONSTER') {
          score += pers === 'FIGHTER' ? 380 : 120;
        } else if (tile.type === 'CHANCE') {
          score += 180;
        }

        // 同マス他プレイヤー（PvP発生チェック）
        const rival = state.players.find(
          (p) =>
            p.id !== playerId &&
            !p.isEliminated &&
            p.downTurns === 0 &&
            p.positionTileId === tile.id,
        );
        if (rival && tile.type !== 'BANK') {
          const myPow = estimateCombatPower(player);
          const rivPow = estimateCombatPower(rival);
          if (myPow > rivPow * 1.15) {
            score += pers === 'FIGHTER' ? 500 : 250;
          } else {
            score -= 220;
          }
        }

        if (score > bestScore) {
          bestScore = score;
          bestOpt = opt;
        }
      }

      return { type: 'CHOOSE_PATH', playerId, targetTileId: bestOpt.targetTileId };
    }

    case 'PASSING_BANK': {
      // まだ経験していない上位職・最上位職に転職できるなら優先的に転職
      const tierRank = (tier: 'BASIC' | 'ADVANCED' | 'ULTIMATE') =>
        tier === 'ULTIMATE' ? 3 : tier === 'ADVANCED' ? 2 : 1;
      const curRank = tierRank(
        player.jobId === 'HERO'
          ? 'ULTIMATE'
          : ['KNIGHT', 'BATTLEMASTER', 'SAGE', 'NINJA', 'BISHOP'].includes(player.jobId)
            ? 'ADVANCED'
            : 'BASIC',
      );
      const availableJobs = ALL_JOB_IDS.filter((jid) => {
        if (jid === player.jobId || player.masteredJobs.includes(jid)) return false;
        const jTier =
          jid === 'HERO'
            ? 'ULTIMATE'
            : ['KNIGHT', 'BATTLEMASTER', 'SAGE', 'NINJA', 'BISHOP'].includes(jid)
              ? 'ADVANCED'
              : 'BASIC';
        return tierRank(jTier) > curRank && isJobUnlocked(player, jid);
      });
      const bestUpgrade = availableJobs.find((jid) => jid === 'HERO') ?? availableJobs[0];
      if (bestUpgrade) {
        return { type: 'CHANGE_JOB', playerId, jobId: bestUpgrade };
      }

      // 株購入判定（現金を最低300Gは残す）
      if (state.bankPass?.canBuyStock && player.cash > 450) {
        const investBudget =
          pers === 'INVESTOR' ? Math.floor(player.cash * 0.65) : Math.floor(player.cash * 0.45);
        // 自分が店を多く持つエリア、または株価が高い期待エリアを優先
        const rankedAreas = [...state.areaOrder].sort((a, b) => {
          const myA = getAreaChainCount(state, a, playerId);
          const myB = getAreaChainCount(state, b, playerId);
          return myB - myA || state.areas[a].stockPrice - state.areas[b].stockPrice;
        });
        for (const aid of rankedAreas) {
          const area = state.areas[aid];
          const unit = getStockBuyUnitPrice(area, player);
          const curHold = player.stocks[aid] ?? 0;
          const maxCanBuy = Math.min(99 - curHold, Math.floor(investBudget / unit));
          const targetShares = maxCanBuy >= 10 ? 10 : maxCanBuy >= 5 ? 5 : 0;
          if (targetShares > 0 && player.cash - targetShares * unit >= 250) {
            return { type: 'BUY_STOCK', playerId, areaId: aid, shares: targetShares };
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
        const price = tile.basePrice ?? 250;
        if (player.cash >= price) {
          return { type: 'BUY_SHOP', playerId, tileId: tile.id };
        }
      } else if (ctx.mode === 'INVEST_OWN') {
        const budget = Math.max(0, player.cash - 180);
        const rawAmt = Math.min(ctx.maxInvestAmount, Math.floor(budget * 0.6));
        const amt = Math.floor(rawAmt / 50) * 50;
        if (amt >= 50) {
          return { type: 'INVEST_SHOP', playerId, tileId: tile.id, amount: amt };
        }
      } else if (ctx.mode === 'PAID_FEE_BUYOUT_OPTION') {
        if (player.cash >= ctx.buyoutCost + 200 && diff !== 'EASY') {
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
        if (shopType === 'ARMORY') return item.kind === 'WEAPON' || item.kind === 'ARMOR';
        return (
          item.kind === 'ATTACK_SPELL' ||
          item.kind === 'DEFENSE_SPELL' ||
          item.kind === 'FIELD_SPELL' ||
          item.kind === 'FIELD_ITEM'
        );
      });

      const budget = Math.max(0, player.cash - 220);
      const affordable = candidates
        .filter((item) => item.price <= budget)
        .sort((a, b) => b.price - a.price);

      for (const item of affordable) {
        if (item.kind === 'WEAPON') {
          const cur = player.weaponId ? ITEM_BY_ID[player.weaponId]?.price ?? 0 : 0;
          if (item.price > cur) return { type: 'BUY_EQUIPMENT', playerId, itemId: item.id };
        } else if (item.kind === 'ARMOR') {
          const cur = player.armorId ? ITEM_BY_ID[player.armorId]?.price ?? 0 : 0;
          if (item.price > cur) return { type: 'BUY_EQUIPMENT', playerId, itemId: item.id };
        } else if (item.kind === 'ATTACK_SPELL') {
          const cur = player.attackSpellId ? ITEM_BY_ID[player.attackSpellId]?.price ?? 0 : 0;
          if (item.price > cur) return { type: 'BUY_EQUIPMENT', playerId, itemId: item.id };
        } else if (item.kind === 'DEFENSE_SPELL') {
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

    case 'CASINO': {
      const c = state.casino;
      if (!c) return { type: 'CASINO_SKIP', playerId };
      if (c.step === 'SELECT_GAME') {
        if (player.cash < 150) return { type: 'CASINO_SKIP', playerId };
        const wager = Math.min(200, Math.floor(player.cash * 0.2));
        return { type: 'CASINO_SELECT_GAME', playerId, gameType: 'HIGH_LOW', wager };
      }
      if (c.step === 'PLAYING') {
        if (c.gameType === 'HIGH_LOW') {
          if ((c.streak ?? 0) >= 2) {
            return { type: 'CASINO_CASH_OUT', playerId };
          }
          const choice = (c.currentCard ?? 7) <= 7 ? 'HIGH' : 'LOW';
          return { type: 'CASINO_PLAY_STEP', playerId, choice };
        }
        if (c.gameType === 'ROULETTE') {
          return { type: 'CASINO_PLAY_STEP', playerId, choice: 'RED' };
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
        // HARDのCPUは少し読みやすい傾向
        let chosen: BattleDefenseCommand = defPool[pseudoRand % defPool.length];
        if (diff === 'HARD') {
          const atkP = state.players.find((p) => p.id === atkActorId);
          if (atkP && getEffectiveStats(atkP).mg > getEffectiveStats(atkP).at && pseudoRand < 55) {
            chosen = 'BARRIER';
          } else if (pseudoRand < 40) {
            chosen = 'COUNTER';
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
      // 受け取る価値 >= 渡す価値 × 0.95 なら承諾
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
      if (player.cash >= liq.owedAmount) {
        return { type: 'LIQUIDATE_CONFIRM', playerId };
      }
      // 1. 株売却
      const stockArea = Object.keys(player.stocks).find((aid) => (player.stocks[aid] ?? 0) > 0);
      if (stockArea) {
        return {
          type: 'LIQUIDATE_SELL_STOCK',
          playerId,
          areaId: stockArea,
          shares: Math.min(10, player.stocks[stockArea]),
        };
      }
      // 2. アイテム・装備売却
      if (player.items.length > 0) {
        return {
          type: 'LIQUIDATE_SELL_EQUIP',
          playerId,
          slot: 'ITEM',
          itemId: player.items[0],
        };
      }
      if (player.weaponId) {
        return { type: 'LIQUIDATE_SELL_EQUIP', playerId, slot: 'WEAPON' };
      }
      if (player.armorId) {
        return { type: 'LIQUIDATE_SELL_EQUIP', playerId, slot: 'ARMOR' };
      }
      // 3. 店舗売却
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
