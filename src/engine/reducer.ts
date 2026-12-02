import { CHANCE_CARDS } from '../data/chanceCards';
import { CHARACTER_MAP, PLAYER_COLORS } from '../data/characters';
import {
  getArmor,
  getFieldSpell,
  ITEM_BY_ID,
} from '../data/items';
import { MAP_BY_ID } from '../data/maps';
import {
  AreaState,
  AuctionState,
  BankPassContext,
  GameAction,
  GameEvent,
  GameState,
  JobId,
  LobbyPlayerSlot,
  LobbySettings,
  PlayerState,
  SuitMark,
  TileState,
} from '../types/game';
import {
  applyPvpRewardChoice,
  initMonsterBattle,
  initPvpBattle,
  resolveBattleExchange,
} from './battle';
import { getReachablePaths } from './board';
import {
  cashOutCasino,
  playCasinoStep,
  selectCasinoGame,
  startCasinoSession,
} from './casino';
import {
  applyNegotiationOffer,
  buyStockShares,
  calculatePlayerNetWorth,
  distributeDividends,
  getBuyout5xCost,
  getMaxInvestAmount,
  getShopFee,
  getVacantFacilityCost,
  getVacantFacilityName,
  recalculateAllAreas,
  sellStockShares,
} from './economy';
import { pickOne, randInt } from './rng';
import {
  acceptDarkLordContract,
  changePlayerJob,
  expForNextLevel,
  getEffectiveStats,
  grantExpAndLevelUp,
  shouldOfferDarkLord,
  useFieldItem,
  useFieldSpell,
} from './rpg';

const BASE_JOB_STATS: Record<JobId, PlayerState['stats']> = {
  WARRIOR: { maxHp: 75, hp: 75, at: 15, df: 11, mg: 5, sp: 10 },
  MAGE: { maxHp: 60, hp: 60, at: 8, df: 8, mg: 17, sp: 11 },
  THIEF: { maxHp: 65, hp: 65, at: 12, df: 9, mg: 7, sp: 17 },
  PRIEST: { maxHp: 70, hp: 70, at: 10, df: 12, mg: 13, sp: 10 },
  KNIGHT: { maxHp: 90, hp: 90, at: 15, df: 16, mg: 7, sp: 10 },
  BATTLEMASTER: { maxHp: 85, hp: 85, at: 19, df: 11, mg: 5, sp: 13 },
  SAGE: { maxHp: 70, hp: 70, at: 10, df: 11, mg: 20, sp: 12 },
  NINJA: { maxHp: 72, hp: 72, at: 15, df: 10, mg: 10, sp: 21 },
  BISHOP: { maxHp: 78, hp: 78, at: 10, df: 14, mg: 16, sp: 11 },
  HERO: { maxHp: 100, hp: 100, at: 18, df: 15, mg: 15, sp: 15 },
};

export function createInitialGameState(
  settings: LobbySettings,
  slots: LobbyPlayerSlot[],
  seed: number = Date.now(),
): GameState {
  const mapDef = MAP_BY_ID[settings.mapId];
  if (!mapDef) {
    throw new Error(`Unknown mapId: ${settings.mapId}`);
  }

  const bankTile = mapDef.tiles.find((t) => t.type === 'BANK') ?? mapDef.tiles[0];
  const tiles: Record<string, TileState> = {};
  const tileOrder: string[] = [];
  for (const t of mapDef.tiles) {
    tiles[t.id] = {
      ...t,
      neighbors: [...t.neighbors],
      shopValue: t.basePrice,
      ownerId: null,
      facilityType: null,
      cursedTurns: 0,
    };
    tileOrder.push(t.id);
  }

  const areas: Record<string, AreaState> = {};
  const areaOrder: string[] = [];
  for (const a of mapDef.areas) {
    areas[a.id] = {
      id: a.id,
      name: a.name,
      color: a.color,
      tileIds: [...a.tileIds],
      tradeDelta: 0,
      turnTradeDelta: 0,
      eventDelta: 0,
      stockPrice: 10,
      prevStockPrice: 10,
    };
    areaOrder.push(a.id);
  }

  const players: PlayerState[] = slots.slice(0, 4).map((slot, i) => {
    const job = slot.jobId;
    const baseStats = { ...BASE_JOB_STATS[job] };
    return {
      id: `p${i + 1}`,
      name: slot.name || CHARACTER_MAP[slot.characterId]?.name || `プレイヤー${i + 1}`,
      color: PLAYER_COLORS[i % PLAYER_COLORS.length],
      isCpu: slot.isCpu,
      isDisconnected: false,
      cpuDifficulty: slot.cpuDifficulty,
      cpuPersonality: slot.cpuPersonality,
      characterId: slot.characterId,
      customTitle: null,
      customTitleTurns: 0,
      jobId: job,
      masteredJobs: [job],
      level: 1,
      exp: 0,
      nextExp: expForNextLevel(1),
      stats: baseStats,
      cash: 1500,
      positionTileId: bankTile.id,
      prevTileId: null,
      marks: [],
      stocks: {},
      weaponId: null,
      armorId: null,
      attackSpellId: null,
      defenseSpellId: null,
      fieldSpells: [],
      items: ['it_twin_dice'],
      downTurns: 0,
      holidayTurns: 0,
      diceLimitTurns: 0,
      diceBoostCount: 1,
      shieldCharges: 0,
      halfPriceInvestReady: false,
      darkLordTurns: 0,
      isEliminated: false,
      reconnectToken: slot.reconnectToken,
    };
  });

  const initial: GameState = {
    version: 1,
    seq: 1,
    rngState: seed | 0 || 1234567,
    settings,
    mapId: mapDef.id,
    mapName: mapDef.name,
    diceMax: mapDef.diceMax,
    baseSalary: mapDef.baseSalary,
    turn: 1,
    currentPlayerIndex: 0,
    phase: 'PRE_ROLL',
    players,
    tiles,
    tileOrder,
    areas,
    areaOrder,
    logs: [`「${mapDef.name}」でゲームスタート！ 目標に向けて走り出そう！`],
    rolledDice: null,
    pathOptions: [],
    selectedPath: null,
    bankPass: null,
    pendingShop: null,
    pendingVacantTileId: null,
    pendingEquipShopType: null,
    pendingChanceCard: null,
    casino: null,
    battle: null,
    pvpRewardWinnerId: null,
    pvpRewardLoserId: null,
    negotiation: null,
    liquidation: null,
    auction: null,
    auctionQueue: [],
    darkLordOfferPlayerId: null,
    winnerId: null,
  };

  return {
    ...initial,
    areas: recalculateAllAreas(initial),
  };
}

function getCurrentPlayer(state: GameState): PlayerState {
  return state.players[state.currentPlayerIndex];
}

function chargeOrLiquidate(
  state: GameState,
  payerId: string,
  creditorId: string | null,
  amount: number,
  reason: string,
  postAction: 'RETURN_TO_SHOP_OR_END' | 'TURN_END',
): { paid: boolean; state: GameState } {
  const payer = state.players.find((p) => p.id === payerId);
  if (!payer) return { paid: true, state };
  if (amount <= 0) return { paid: true, state };

  if (payer.cash >= amount) {
    const nextPlayers = state.players.map((p) => {
      if (p.id === payerId) return { ...p, cash: p.cash - amount };
      if (creditorId && p.id === creditorId) return { ...p, cash: p.cash + amount };
      return p;
    });
    return {
      paid: true,
      state: { ...state, players: nextPlayers },
    };
  }

  return {
    paid: false,
    state: {
      ...state,
      phase: 'LIQUIDATION',
      liquidation: {
        playerId: payerId,
        owedAmount: amount,
        creditorId,
        reason,
        postAction,
      },
      logs: [
        ...state.logs,
        `【資金不足】${payer.name}は${reason} (${amount}G) の支払いができない！資産を売却してください。`,
      ],
    },
  };
}

function startNextAuctionIfQueued(state: GameState, events: GameEvent[]): GameState {
  if (state.auctionQueue.length === 0) {
    return advanceTurn(state, events);
  }
  const [nextItem, ...rest] = state.auctionQueue;
  const tile = state.tiles[nextItem.tileId];
  const activeOrder = state.players
    .filter((p) => !p.isEliminated && p.id !== nextItem.sellerId)
    .map((p) => p.id);

  if (!tile || activeOrder.length === 0) {
    return startNextAuctionIfQueued({ ...state, auctionQueue: rest }, events);
  }

  const startingBid = Math.max(100, Math.floor((tile.shopValue ?? tile.basePrice ?? 250) * 0.6));
  const auction: AuctionState = {
    tileId: nextItem.tileId,
    sellerId: nextItem.sellerId,
    startingBid,
    currentBid: startingBid,
    highestBidderId: null,
    passedPlayerIds: [],
    currentBidderIndex: 0,
    turnOrder: activeOrder,
  };

  events.push({
    id: `evt_${state.seq}_auction_start`,
    type: 'AUCTION_START',
    title: `競売開始！ 「${tile.name}」`,
    detail: `開始価格 ${startingBid}G でオークションが始まった！`,
    accentColor: '#f59e0b',
    isCutin: true,
  });

  return {
    ...state,
    phase: 'AUCTION',
    auction,
    auctionQueue: rest,
    logs: [...state.logs, `【競売開始】「${tile.name}」が開始価格 ${startingBid}G で出品された！`],
  };
}

function advanceTurn(state: GameState, events: GameEvent[]): GameState {
  if (state.winnerId || state.phase === 'GAME_OVER') return state;

  // もし競売キューが残っていれば競売へ
  if (state.auctionQueue.length > 0) {
    return startNextAuctionIfQueued(state, events);
  }

  // 生存者1人チェック
  const alive = state.players.filter((p) => !p.isEliminated);
  if (alive.length <= 1) {
    const winId = alive[0]?.id ?? state.players[0].id;
    events.push({
      id: `evt_${state.seq}_win_last`,
      type: 'GAME_WON',
      title: `決着！ ${alive[0]?.name ?? ''} の優勝！`,
      detail: '他のライバルが脱落し、最後の勝者となった！',
      actorId: winId,
      accentColor: '#f59e0b',
      isCutin: true,
    });
    return {
      ...state,
      phase: 'GAME_OVER',
      winnerId: winId,
    };
  }

  const prevPlayer = getCurrentPlayer(state);
  const logs = [...state.logs];

  // 現手番プレイヤー所有店の呪いカウントダウン
  let cursedChanged = false;
  const nextTiles = { ...state.tiles };
  for (const tid of state.tileOrder) {
    const tile = nextTiles[tid];
    if (tile.ownerId === prevPlayer.id && (tile.cursedTurns ?? 0) > 0) {
      const nextCurse = (tile.cursedTurns ?? 0) - 1;
      nextTiles[tid] = { ...tile, cursedTurns: nextCurse };
      cursedChanged = true;
    }
  }

  let nextPlayers = state.players.map((p) => {
    if (p.id !== prevPlayer.id) return p;
    return {
      ...p,
      holidayTurns: Math.max(0, p.holidayTurns - 1),
      diceLimitTurns: Math.max(0, p.diceLimitTurns - 1),
      diceBoostCount: 1,
      customTitleTurns: Math.max(0, p.customTitleTurns - 1),
      customTitle: p.customTitleTurns <= 1 ? null : p.customTitle,
      darkLordTurns: Math.max(0, p.darkLordTurns - 1),
    };
  });

  // エリアのターン取引変動値をリセット
  const nextAreas: Record<string, AreaState> = {};
  for (const aid of state.areaOrder) {
    nextAreas[aid] = { ...state.areas[aid], turnTradeDelta: 0 };
  }

  let nextIndex = state.currentPlayerIndex;
  let nextTurn = state.turn;
  let safety = 0;

  while (safety < 12) {
    safety += 1;
    nextIndex = (nextIndex + 1) % nextPlayers.length;
    if (nextIndex === 0) {
      nextTurn += 1;
      // ターン上限勝利チェック
      if (
        state.settings.victoryMode === 'TURN_LIMIT' &&
        nextTurn > state.settings.turnLimit
      ) {
        const tempState = { ...state, players: nextPlayers, tiles: nextTiles, areas: nextAreas };
        const ranked = alive
          .map((p) => ({ p, worth: calculatePlayerNetWorth(tempState, p.id) }))
          .sort((a, b) => b.worth - a.worth);
        const winner = ranked[0].p;
        events.push({
          id: `evt_${state.seq}_turn_limit_win`,
          type: 'GAME_WON',
          title: `規定ターン終了！ ${winner.name} の優勝！`,
          detail: `最終総資産 ${ranked[0].worth.toLocaleString()}G で堂々の1位！`,
          actorId: winner.id,
          accentColor: '#f59e0b',
          isCutin: true,
        });
        return {
          ...tempState,
          turn: state.settings.turnLimit,
          phase: 'GAME_OVER',
          winnerId: winner.id,
          logs: [...logs, `規定ターン到達！ ${winner.name}が総資産1位で優勝した！`],
        };
      }
    }

    const candidate = nextPlayers[nextIndex];
    if (candidate.isEliminated) continue;

    if (candidate.downTurns > 0) {
      const rem = candidate.downTurns - 1;
      const effMax = getEffectiveStats(candidate).maxHp;
      nextPlayers = nextPlayers.map((p, idx) =>
        idx === nextIndex
          ? {
              ...p,
              downTurns: rem,
              stats: rem === 0 ? { ...p.stats, hp: effMax } : p.stats,
            }
          : p,
      );
      logs.push(
        rem === 0
          ? `${candidate.name}は銀行で体力を全回復し、次ターンから復帰する！`
          : `${candidate.name}はダウン中のため行動休み（残り${rem}ターン）。`,
      );
      continue;
    }

    // 行動可能なプレイヤー発見
    break;
  }

  // 全員ダウン等でループ抜けた場合の安全弁
  if (nextPlayers[nextIndex].isEliminated || nextPlayers[nextIndex].downTurns > 0) {
    const firstAlive = nextPlayers.findIndex((p) => !p.isEliminated);
    nextIndex = firstAlive >= 0 ? firstAlive : 0;
    const effMax = getEffectiveStats(nextPlayers[nextIndex]).maxHp;
    nextPlayers = nextPlayers.map((p, idx) =>
      idx === nextIndex ? { ...p, downTurns: 0, stats: { ...p.stats, hp: effMax } } : p,
    );
  }

  // 行動開始プレイヤーの自然回復パッシブ
  const activeP = nextPlayers[nextIndex];
  const armor = getArmor(activeP.armorId);
  let regenRatio = 0;
  if (activeP.jobId === 'PRIEST') regenRatio += 0.1;
  if (activeP.jobId === 'BISHOP') regenRatio += 0.15;
  if (armor?.effect === 'REGEN') regenRatio += 0.08;
  if (regenRatio > 0) {
    const effMax = getEffectiveStats(activeP).maxHp;
    const healAmt = Math.max(2, Math.floor(effMax * regenRatio));
    nextPlayers = nextPlayers.map((p, idx) =>
      idx === nextIndex
        ? { ...p, stats: { ...p.stats, hp: Math.min(effMax, p.stats.hp + healAmt) } }
        : p,
    );
  }

  let nextState: GameState = {
    ...state,
    turn: nextTurn,
    currentPlayerIndex: nextIndex,
    players: nextPlayers,
    tiles: nextTiles,
    areas: nextAreas,
    logs,
    rolledDice: null,
    pathOptions: [],
    selectedPath: null,
    bankPass: null,
    pendingShop: null,
    pendingVacantTileId: null,
    pendingEquipShopType: null,
    pendingChanceCard: null,
    casino: null,
    battle: null,
    pvpRewardWinnerId: null,
    pvpRewardLoserId: null,
    negotiation: null,
    liquidation: null,
    auction: null,
    darkLordOfferPlayerId: null,
  };

  if (cursedChanged) {
    nextState = { ...nextState, areas: recalculateAllAreas(nextState) };
  }

  if (shouldOfferDarkLord(nextState, activeP.id)) {
    return {
      ...nextState,
      phase: 'DARK_LORD_OFFER',
      darkLordOfferPlayerId: activeP.id,
    };
  }

  return {
    ...nextState,
    phase: 'PRE_ROLL',
  };
}

function resolveLandingTile(
  state: GameState,
  playerId: string,
  tileId: string,
  events: GameEvent[],
): GameState {
  const player = state.players.find((p) => p.id === playerId)!;
  const tile = state.tiles[tileId];
  if (!tile) return advanceTurn(state, events);

  // 1. 銀行以外で他のアクティブプレイヤーと重なったら PvP 発生！
  if (tile.type !== 'BANK') {
    const rival = state.players.find(
      (p) =>
        p.id !== playerId &&
        !p.isEliminated &&
        p.downTurns === 0 &&
        p.positionTileId === tileId,
    );
    if (rival) {
      return initPvpBattle(state, playerId, rival.id, events);
    }
  }

  // 2. マス種別処理
  switch (tile.type) {
    case 'BANK': {
      // 銀行停止ボーナス：HP全回復
      const effMax = getEffectiveStats(player).maxHp;
      return {
        ...state,
        players: state.players.map((p) =>
          p.id === playerId ? { ...p, stats: { ...p.stats, hp: effMax } } : p,
        ),
        logs: [...state.logs, `${player.name}は銀行にぴったり止まり、HPが全回復した！`],
        phase: 'TURN_END',
      };
    }

    case 'SHOP': {
      if (!tile.ownerId) {
        return {
          ...state,
          phase: 'SHOP_ACTION',
          pendingShop: {
            tileId: tile.id,
            mode: 'BUY_EMPTY',
            feePaid: 0,
            maxInvestAmount: 0,
            buyoutCost: 0,
          },
        };
      }
      if (tile.ownerId === playerId) {
        const maxInv = getMaxInvestAmount(state, tile, playerId);
        if (maxInv <= 0) {
          return {
            ...state,
            logs: [...state.logs, `「${tile.name}」は現在これ以上増資できない。`],
            phase: 'TURN_END',
          };
        }
        return {
          ...state,
          phase: 'SHOP_ACTION',
          pendingShop: {
            tileId: tile.id,
            mode: 'INVEST_OWN',
            feePaid: 0,
            maxInvestAmount: maxInv,
            buyoutCost: 0,
          },
        };
      }
      // 他人の店：買い物料支払い
      const fee = getShopFee(state, tile, player.cash);
      const owner = state.players.find((p) => p.id === tile.ownerId);
      if (fee === 0) {
        return {
          ...state,
          logs: [
            ...state.logs,
            `${owner?.name ?? '相手'}は休業中のため、「${tile.name}」の買い物料は0Gだった！`,
          ],
          phase: 'TURN_END',
        };
      }

      const paidRes = chargeOrLiquidate(
        state,
        playerId,
        tile.ownerId,
        fee,
        `「${tile.name}」の買い物料`,
        'RETURN_TO_SHOP_OR_END',
      );
      let nextState = paidRes.state;
      if (!paidRes.paid) {
        return {
          ...nextState,
          pendingShop: {
            tileId: tile.id,
            mode: 'PAID_FEE_BUYOUT_OPTION',
            feePaid: fee,
            maxInvestAmount: 0,
            buyoutCost: getBuyout5xCost(tile),
          },
        };
      }

      events.push({
        id: `evt_${state.seq}_shop_paid`,
        type: 'SHOP_PAID',
        title: `買い物料 ${fee}G 支払い`,
        detail: `${player.name} → ${owner?.name ?? ''}（${tile.name}）`,
        actorId: playerId,
        targetId: tile.ownerId,
        accentColor: '#ef4444',
      });
      nextState = {
        ...nextState,
        logs: [...nextState.logs, `${player.name}は「${tile.name}」で ${fee}G の買い物料を支払った！`],
      };

      if (tile.areaId) {
        nextState = distributeDividends(nextState, tile.areaId, fee, events);
      }

      const buyoutCost = getBuyout5xCost(tile);
      const updatedPayer = nextState.players.find((p) => p.id === playerId)!;
      if (updatedPayer.cash >= buyoutCost) {
        return {
          ...nextState,
          phase: 'SHOP_ACTION',
          pendingShop: {
            tileId: tile.id,
            mode: 'PAID_FEE_BUYOUT_OPTION',
            feePaid: fee,
            maxInvestAmount: 0,
            buyoutCost,
          },
        };
      }
      return { ...nextState, phase: 'TURN_END' };
    }

    case 'VACANT': {
      if (!tile.ownerId) {
        return {
          ...state,
          phase: 'VACANT_BUILD',
          pendingVacantTileId: tile.id,
        };
      }
      if (tile.ownerId === playerId) {
        if (tile.facilityType === 'ARCANE_TOWER') {
          const effMax = getEffectiveStats(player).maxHp;
          const nextTiles = { ...state.tiles };
          for (const tid of state.tileOrder) {
            if (nextTiles[tid].ownerId === playerId && (nextTiles[tid].cursedTurns ?? 0) > 0) {
              nextTiles[tid] = { ...nextTiles[tid], cursedTurns: 0 };
            }
          }
          let nextState: GameState = {
            ...state,
            tiles: nextTiles,
            players: state.players.map((p) =>
              p.id === playerId ? { ...p, stats: { ...p.stats, hp: effMax } } : p,
            ),
            logs: [...state.logs, `${player.name}は自分の魔導塔でHP全回復＆呪いを浄化した！`],
            phase: 'TURN_END',
          };
          nextState = { ...nextState, areas: recalculateAllAreas(nextState) };
          return nextState;
        }
        if (tile.facilityType === 'GUILD_BRANCH') {
          return {
            ...state,
            phase: 'PASSING_BANK',
            bankPass: {
              salaryPaid: 0,
              expGained: 0,
              completedLap: false,
              isStoppedOnBank: true,
              canBuyStock: true,
              canChangeJob: true,
              remainingSteps: 0,
            },
            logs: [...state.logs, `${player.name}はギルド支部に到着！株購入と転職が可能です。`],
          };
        }
        return {
          ...state,
          logs: [...state.logs, `${player.name}は自分の施設「${tile.name}」に到着した。`],
          phase: 'TURN_END',
        };
      }

      // 他人の空き地施設
      const fee = getShopFee(state, tile, player.cash);
      let nextState = state;
      if (fee > 0) {
        const paidRes = chargeOrLiquidate(
          state,
          playerId,
          tile.ownerId,
          fee,
          `「${tile.name}」の施設料`,
          'RETURN_TO_SHOP_OR_END',
        );
        nextState = paidRes.state;
        if (!paidRes.paid) return nextState;
        nextState = {
          ...nextState,
          logs: [...nextState.logs, `${player.name}は「${tile.name}」で ${fee}G 支払った！`],
        };
      }

      const buyoutCost = getBuyout5xCost(tile);
      const updatedPayer = nextState.players.find((p) => p.id === playerId)!;
      if (updatedPayer.cash >= buyoutCost) {
        return {
          ...nextState,
          phase: 'SHOP_ACTION',
          pendingShop: {
            tileId: tile.id,
            mode: 'PAID_FEE_BUYOUT_OPTION',
            feePaid: fee,
            maxInvestAmount: 0,
            buyoutCost,
          },
        };
      }
      return { ...nextState, phase: 'TURN_END' };
    }

    case 'STOCK': {
      return {
        ...state,
        phase: 'PASSING_BANK',
        bankPass: {
          salaryPaid: 0,
          expGained: 0,
          completedLap: false,
          isStoppedOnBank: true,
          canBuyStock: true,
          canChangeJob: false,
          remainingSteps: 0,
        },
        logs: [...state.logs, `${player.name}は証券取引所に到着！お好きな株を購入できます。`],
      };
    }

    case 'CHANCE': {
      const cardPick = pickOne(state.rngState, CHANCE_CARDS);
      events.push({
        id: `evt_${state.seq}_chance`,
        type: 'CHANCE_DRAWN',
        title: `チャンス！【${cardPick.value.title}】`,
        detail: cardPick.value.description,
        actorId: playerId,
        accentColor: '#eab308',
        isCutin: true,
      });
      return {
        ...state,
        rngState: cardPick.nextState,
        phase: 'CHANCE_EVENT',
        pendingChanceCard: cardPick.value,
      };
    }

    case 'CASINO': {
      return {
        ...state,
        phase: 'CASINO',
        casino: startCasinoSession(playerId),
        logs: [...state.logs, `${player.name}はカジノにやってきた！`],
      };
    }

    case 'MONSTER': {
      return initMonsterBattle(state, playerId, tile.monsterTier ?? 1, events);
    }

    case 'ARMORY':
    case 'ARCANE_SHOP': {
      return {
        ...state,
        phase: 'EQUIPMENT_SHOP',
        pendingEquipShopType: tile.type,
        logs: [...state.logs, `${player.name}は「${tile.name}」に入店した。`],
      };
    }

    case 'HOLIDAY': {
      const effMax = getEffectiveStats(player).maxHp;
      return {
        ...state,
        players: state.players.map((p) =>
          p.id === playerId
            ? {
                ...p,
                holidayTurns: 2,
                cash: p.cash + 150,
                stats: { ...p.stats, hp: effMax },
              }
            : p,
        ),
        logs: [
          ...state.logs,
          `${player.name}は休日マスでリフレッシュ！ HP全回復＋150G獲得（次の自番までお店お休み）。`,
        ],
        phase: 'TURN_END',
      };
    }

    case 'MARK':
    case 'WARP':
    default: {
      return {
        ...state,
        phase: 'TURN_END',
      };
    }
  }
}

export function reduceGameState(
  state: GameState,
  action: GameAction,
): { state: GameState; events: GameEvent[] } {
  const events: GameEvent[] = [];
  if (state.phase === 'GAME_OVER') return { state, events };

  const currentPlayer = getCurrentPlayer(state);

  // 競売中は手番以外のプレイヤーも入札可能
  if (action.type === 'AUCTION_BID' || action.type === 'AUCTION_PASS') {
    if (state.phase !== 'AUCTION' || !state.auction) return { state, events };
    const auc = state.auction;
    const expectedBidderId = auc.turnOrder[auc.currentBidderIndex];
    if (action.playerId !== expectedBidderId) return { state, events };

    let nextAuc = { ...auc, passedPlayerIds: [...auc.passedPlayerIds] };
    const bidder = state.players.find((p) => p.id === action.playerId)!;
    const logs = [...state.logs];

    if (action.type === 'AUCTION_BID') {
      const minNext = auc.highestBidderId ? auc.currentBid + 50 : auc.startingBid;
      if (action.amount < minNext || bidder.cash < action.amount) {
        return { state, events };
      }
      nextAuc.currentBid = action.amount;
      nextAuc.highestBidderId = bidder.id;
      logs.push(`${bidder.name}が ${action.amount}G で入札！`);
    } else {
      nextAuc.passedPlayerIds.push(bidder.id);
      logs.push(`${bidder.name}は競売をパスした。`);
    }

    const activeBidders = nextAuc.turnOrder.filter(
      (id) => !nextAuc.passedPlayerIds.includes(id),
    );

    if (
      activeBidders.length === 0 ||
      (activeBidders.length === 1 && nextAuc.highestBidderId === activeBidders[0])
    ) {
      // 競売終了
      const tile = state.tiles[nextAuc.tileId];
      if (nextAuc.highestBidderId) {
        const winner = state.players.find((p) => p.id === nextAuc.highestBidderId)!;
        const nextPlayers = state.players.map((p) =>
          p.id === winner.id ? { ...p, cash: p.cash - nextAuc.currentBid } : p,
        );
        const nextTiles = {
          ...state.tiles,
          [tile.id]: { ...tile, ownerId: winner.id },
        };
        events.push({
          id: `evt_${state.seq}_auc_won`,
          type: 'AUCTION_WON',
          title: `競売落札！ ${winner.name}`,
          detail: `「${tile.name}」を ${nextAuc.currentBid}G で落札！`,
          actorId: winner.id,
          accentColor: winner.color,
        });
        const settled: GameState = {
          ...state,
          seq: state.seq + 1,
          players: nextPlayers,
          tiles: nextTiles,
          auction: null,
          logs: [...logs, `【落札】${winner.name}が「${tile.name}」を ${nextAuc.currentBid}G で手に入れた！`],
        };
        return { state: startNextAuctionIfQueued(settled, events), events };
      } else {
        const settled: GameState = {
          ...state,
          seq: state.seq + 1,
          auction: null,
          logs: [...logs, `「${tile.name}」は入札者なしで流れ、空き店舗となった。`],
        };
        return { state: startNextAuctionIfQueued(settled, events), events };
      }
    }

    // 次の入札者を探す
    let nextIdx = (nextAuc.currentBidderIndex + 1) % nextAuc.turnOrder.length;
    while (nextAuc.passedPlayerIds.includes(nextAuc.turnOrder[nextIdx])) {
      nextIdx = (nextIdx + 1) % nextAuc.turnOrder.length;
    }
    nextAuc.currentBidderIndex = nextIdx;

    return {
      state: { ...state, seq: state.seq + 1, auction: nextAuc, logs },
      events,
    };
  }

  // 交渉応答は相手プレイヤーが行う
  if (action.type === 'RESPOND_NEGOTIATION') {
    if (state.phase !== 'NEGOTIATION' || !state.negotiation) return { state, events };
    if (action.playerId !== state.negotiation.toPlayerId) return { state, events };

    if (action.accept) {
      const nextState = applyNegotiationOffer(state, state.negotiation);
      return {
        state: {
          ...nextState,
          seq: state.seq + 1,
          phase: 'PRE_ROLL',
          negotiation: null,
        },
        events,
      };
    }
    return {
      state: {
        ...state,
        seq: state.seq + 1,
        phase: 'PRE_ROLL',
        negotiation: null,
        logs: [...state.logs, `交渉は不成立に終わった。`],
      },
      events,
    };
  }

  // バトル中の防衛コマンドは「現在の防衛側プレイヤー」が行う
  if (action.type === 'BATTLE_DEFENSE_CMD') {
    if (state.phase !== 'BATTLE' || !state.battle || !state.battle.pendingAtkCmd) {
      return { state, events };
    }
    const defActorId =
      state.battle.currentAttackerSide === 'A'
        ? state.battle.defenderId
        : state.battle.attackerId;
    if (action.playerId !== defActorId) return { state, events };

    let nextState = resolveBattleExchange(
      state,
      state.battle.pendingAtkCmd,
      action.command,
      events,
    );
    if (nextState.phase === 'TURN_END') {
      nextState = advanceTurn(nextState, events);
    }
    return { state: { ...nextState, seq: state.seq + 1 }, events };
  }

  if (action.type === 'BATTLE_ATTACK_CMD') {
    if (state.phase !== 'BATTLE' || !state.battle || state.battle.pendingAtkCmd) {
      return { state, events };
    }
    const atkActorId =
      state.battle.currentAttackerSide === 'A'
        ? state.battle.attackerId
        : state.battle.defenderId;
    if (action.playerId !== atkActorId) return { state, events };

    // 相手がモンスターの場合、即座にモンスター防衛コマンドを選んで解決する
    if (!state.battle.isPvp && state.battle.monster) {
      const mRoll = pickOne(state.rngState, ['DEFEND', 'COUNTER', 'BARRIER', 'DEFEND'] as const);
      let nextState = resolveBattleExchange(
        { ...state, rngState: mRoll.nextState },
        action.command,
        mRoll.value,
        events,
      );
      if (nextState.phase === 'TURN_END') {
        nextState = advanceTurn(nextState, events);
      }
      return { state: { ...nextState, seq: state.seq + 1 }, events };
    }

    // PvPで相手が待機中の場合
    return {
      state: {
        ...state,
        seq: state.seq + 1,
        battle: {
          ...state.battle,
          pendingAtkCmd: action.command,
        },
      },
      events,
    };
  }

  if (action.type === 'PVP_REWARD_CHOICE') {
    if (state.phase !== 'PVP_REWARD' || action.playerId !== state.pvpRewardWinnerId) {
      return { state, events };
    }
    let nextState = applyPvpRewardChoice(
      state,
      action.playerId,
      action.choice,
      {
        prankTitle: action.prankTitle,
        targetItemId: action.targetItemId,
        targetTileId: action.targetTileId,
      },
      events,
    );
    nextState = advanceTurn(nextState, events);
    return { state: { ...nextState, seq: state.seq + 1 }, events };
  }

  // 以降のアクションは現在の手番プレイヤーのみ実行可能
  if (action.playerId !== currentPlayer.id) {
    return { state, events };
  }

  switch (action.type) {
    case 'ACCEPT_DARK_LORD': {
      if (state.phase !== 'DARK_LORD_OFFER') return { state, events };
      let nextState: GameState = { ...state, darkLordOfferPlayerId: null };
      if (action.accept) {
        nextState = acceptDarkLordContract(nextState, action.playerId, events);
      } else {
        nextState = {
          ...nextState,
          logs: [...nextState.logs, `${currentPlayer.name}は漆黒の契約を見送った。`],
        };
      }
      return {
        state: { ...nextState, seq: state.seq + 1, phase: 'PRE_ROLL' },
        events,
      };
    }

    case 'SELL_STOCK': {
      if (state.phase !== 'PRE_ROLL') return { state, events };
      const nextState = sellStockShares(
        state,
        action.playerId,
        action.areaId,
        action.shares,
        events,
      );
      return { state: { ...nextState, seq: state.seq + 1 }, events };
    }

    case 'PROPOSE_NEGOTIATION': {
      if (state.phase !== 'PRE_ROLL') return { state, events };
      return {
        state: {
          ...state,
          seq: state.seq + 1,
          phase: 'NEGOTIATION',
          negotiation: action.offer,
          logs: [...state.logs, `${currentPlayer.name}がトレード交渉を提案した！`],
        },
        events,
      };
    }

    case 'USE_FIELD_SPELL': {
      if (state.phase !== 'PRE_ROLL') return { state, events };
      const nextState = useFieldSpell(
        state,
        action.playerId,
        action.spellId,
        action.targetPlayerId,
        action.targetTileId,
        action.targetAreaId,
        events,
      );
      return { state: { ...nextState, seq: state.seq + 1 }, events };
    }

    case 'USE_FIELD_ITEM': {
      if (state.phase !== 'PRE_ROLL') return { state, events };
      const item = ITEM_BY_ID[action.itemId];
      const nextState = useFieldItem(
        state,
        action.playerId,
        action.itemId,
        action.targetTileId,
        events,
      );
      // 次元の鍵は即着地イベント発動
      if (item?.kind === 'FIELD_ITEM' && item.effect === 'WARP_ANY_SHOP' && action.targetTileId) {
        let landed = resolveLandingTile(nextState, action.playerId, action.targetTileId, events);
        if (landed.phase === 'TURN_END') landed = advanceTurn(landed, events);
        return { state: { ...landed, seq: state.seq + 1 }, events };
      }
      return { state: { ...nextState, seq: state.seq + 1 }, events };
    }

    case 'USE_DARK_LORD_POWER': {
      if (state.phase !== 'PRE_ROLL' || currentPlayer.darkLordTurns <= 0) {
        return { state, events };
      }
      if (action.power === 'CATASTROPHE' && action.targetAreaId) {
        const area = state.areas[action.targetAreaId];
        if (!area) return { state, events };
        const nextTiles = { ...state.tiles };
        for (const tid of area.tileIds) {
          if (nextTiles[tid].ownerId && nextTiles[tid].ownerId !== currentPlayer.id) {
            nextTiles[tid] = { ...nextTiles[tid], cursedTurns: 3 };
          }
        }
        let nextState: GameState = {
          ...state,
          tiles: nextTiles,
          logs: [
            ...state.logs,
            `【魔王奥義】${currentPlayer.name}のカタストロフィ！ 「${area.name}」のライバル店舗すべてに呪いが降り注いだ！`,
          ],
        };
        nextState = { ...nextState, areas: recalculateAllAreas(nextState) };
        events.push({
          id: `evt_${state.seq}_dl_catastrophe`,
          type: 'SPELL_CAST',
          title: `魔王奥義【カタストロフィ】`,
          detail: `${area.name} が闇の呪いに包まれた！`,
          actorId: currentPlayer.id,
          accentColor: '#9333ea',
          isCutin: true,
        });
        return { state: { ...nextState, seq: state.seq + 1 }, events };
      }

      if (action.power === 'ABYSS_DRAIN') {
        let gained = 0;
        const nextPlayers = state.players.map((p) => {
          if (p.id === currentPlayer.id || p.isEliminated) return p;
          const cut = Math.floor(p.cash * 0.08);
          gained += cut;
          return { ...p, cash: p.cash - cut };
        });
        const finalPlayers = nextPlayers.map((p) =>
          p.id === currentPlayer.id ? { ...p, cash: p.cash + gained } : p,
        );
        events.push({
          id: `evt_${state.seq}_dl_drain`,
          type: 'SPELL_CAST',
          title: `魔王奥義【アビス・ドレイン】`,
          detail: `全員から合計 ${gained}G を吸収した！`,
          actorId: currentPlayer.id,
          accentColor: '#9333ea',
          isCutin: true,
        });
        return {
          state: {
            ...state,
            seq: state.seq + 1,
            players: finalPlayers,
            logs: [...state.logs, `【魔王奥義】${currentPlayer.name}が全員から合計 ${gained}G を吸収した！`],
          },
          events,
        };
      }
      return { state, events };
    }

    case 'ROLL_DICE': {
      if (state.phase !== 'PRE_ROLL') return { state, events };
      let diceCount = currentPlayer.darkLordTurns > 0 ? 3 : currentPlayer.diceBoostCount;
      let maxRoll: number = state.diceMax;
      if (currentPlayer.diceLimitTurns > 0) {
        diceCount = 1;
        maxRoll = 2;
      }

      let rng = state.rngState;
      const rolls: number[] = [];
      for (let i = 0; i < diceCount; i++) {
        const r = randInt(rng, 1, maxRoll);
        rng = r.nextState;
        rolls.push(r.value);
      }
      const totalSteps = rolls.reduce((a, b) => a + b, 0);

      const holidayMap: Record<string, boolean> = {};
      for (const p of state.players) {
        holidayMap[p.id] = p.holidayTurns > 0;
      }

      const options = getReachablePaths(
        state.tiles,
        currentPlayer.positionTileId,
        currentPlayer.prevTileId,
        totalSteps,
        currentPlayer.id,
        holidayMap,
      );

      events.push({
        id: `evt_${state.seq}_dice`,
        type: 'DICE_ROLLED',
        title: `ダイス結果：${rolls.join(' + ')} = ${totalSteps}`,
        detail: `${currentPlayer.name}は ${totalSteps} 歩進む！`,
        actorId: currentPlayer.id,
        accentColor: currentPlayer.color,
      });

      return {
        state: {
          ...state,
          seq: state.seq + 1,
          rngState: rng,
          phase: 'CHOOSING_PATH',
          rolledDice: rolls,
          pathOptions: options,
          logs: [...state.logs, `${currentPlayer.name}がサイコロを振り「${totalSteps}」が出た！`],
        },
        events,
      };
    }

    case 'CHOOSE_PATH': {
      if (state.phase !== 'CHOOSING_PATH') return { state, events };
      const chosen =
        state.pathOptions.find((o) => o.targetTileId === action.targetTileId) ??
        state.pathOptions[0];
      if (!chosen) return { state, events };

      const prevTile =
        chosen.path.length >= 2 ? chosen.path[chosen.path.length - 2] : currentPlayer.prevTileId;

      // マーク回収
      const newMarks: SuitMark[] = [...currentPlayer.marks];
      const gainedMarks: SuitMark[] = [];
      for (const m of chosen.passedMarks) {
        if (!newMarks.includes(m.mark)) {
          newMarks.push(m.mark);
          gainedMarks.push(m.mark);
        }
      }

      let nextState: GameState = {
        ...state,
        players: state.players.map((p) =>
          p.id === currentPlayer.id
            ? {
                ...p,
                positionTileId: chosen.targetTileId,
                prevTileId: prevTile,
                marks: newMarks,
              }
            : p,
        ),
        selectedPath: chosen,
        pathOptions: [],
        logs: [
          ...state.logs,
          `${currentPlayer.name}は「${state.tiles[chosen.targetTileId].name}」へ移動した。`,
        ],
      };

      for (const gm of gainedMarks) {
        events.push({
          id: `evt_${state.seq}_mark_${gm}`,
          type: 'MARK_GAINED',
          title: `マーク獲得！`,
          detail: `${currentPlayer.name}が「${gm}」のマークを手に入れた！`,
          actorId: currentPlayer.id,
          accentColor: '#3b82f6',
        });
      }

      // 関所通過料支払い
      for (const cp of chosen.passedCheckpoints) {
        const res = chargeOrLiquidate(
          nextState,
          currentPlayer.id,
          cp.ownerId,
          cp.fee,
          `関所「${state.tiles[cp.tileId].name}」の通行料`,
          'TURN_END',
        );
        nextState = res.state;
        if (!res.paid) {
          return { state: { ...nextState, seq: state.seq + 1 }, events };
        }
        nextState = {
          ...nextState,
          logs: [
            ...nextState.logs,
            `${currentPlayer.name}は関所通過料 ${cp.fee}G を支払った！`,
          ],
        };
      }

      // 銀行通過または銀行停止処理
      if (chosen.passedBank) {
        const updatedPlayer = nextState.players.find((p) => p.id === currentPlayer.id)!;
        const hasAll4 = updatedPlayer.marks.length >= 4;
        const isStoppedOnBank = nextState.tiles[chosen.targetTileId].type === 'BANK';

        let salaryPaid = 0;
        let expGained = 0;
        if (hasAll4) {
          const shopTotal = Object.values(nextState.tiles)
            .filter((t) => t.ownerId === currentPlayer.id)
            .reduce((s, t) => s + (t.shopValue ?? t.basePrice ?? 250), 0);
          const bishopBonus = updatedPlayer.jobId === 'BISHOP' ? 1.15 : 1.0;
          salaryPaid = Math.floor((nextState.baseSalary + shopTotal * 0.1 + updatedPlayer.level * 50) * bishopBonus);
          expGained = 95;

          nextState = {
            ...nextState,
            players: nextState.players.map((p) =>
              p.id === currentPlayer.id
                ? { ...p, cash: p.cash + salaryPaid, marks: [] }
                : p,
            ),
            logs: [
              ...nextState.logs,
              `【サラリー】${currentPlayer.name}は4マークを揃えて銀行で ${salaryPaid}G ＋ ${expGained}EXP を獲得！`,
            ],
          };
          events.push({
            id: `evt_${state.seq}_salary`,
            type: 'SALARY_PAID',
            title: `サラリー支給！ +${salaryPaid}G`,
            detail: `${currentPlayer.name}が4マーク達成ボーナスを獲得！`,
            actorId: currentPlayer.id,
            accentColor: '#10b981',
            isCutin: true,
          });
          nextState = grantExpAndLevelUp(nextState, currentPlayer.id, expGained, events);
        }

        // 目標総資産モードの勝利判定（銀行通過・停止時）
        if (nextState.settings.victoryMode === 'TARGET_NET_WORTH') {
          const worth = calculatePlayerNetWorth(nextState, currentPlayer.id);
          if (worth >= nextState.settings.targetNetWorth) {
            events.push({
              id: `evt_${state.seq}_win_bank`,
              type: 'GAME_WON',
              title: `目標達成＆銀行帰還！ ${currentPlayer.name} の勝利！`,
              detail: `総資産 ${worth.toLocaleString()}G で見事目標を達成し優勝した！`,
              actorId: currentPlayer.id,
              accentColor: '#f59e0b',
              isCutin: true,
            });
            return {
              state: {
                ...nextState,
                seq: state.seq + 1,
                phase: 'GAME_OVER',
                winnerId: currentPlayer.id,
                logs: [
                  ...nextState.logs,
                  `【勝利！】${currentPlayer.name}が目標資産(${nextState.settings.targetNetWorth.toLocaleString()}G)を達成し銀行へ帰還！`,
                ],
              },
              events,
            };
          }
        }

        const bankCtx: BankPassContext = {
          salaryPaid,
          expGained,
          completedLap: hasAll4,
          isStoppedOnBank,
          canBuyStock: true,
          canChangeJob: true,
          remainingSteps: 0,
          remainingPathEndTileId: chosen.targetTileId,
        };

        return {
          state: {
            ...nextState,
            seq: state.seq + 1,
            phase: 'PASSING_BANK',
            bankPass: bankCtx,
          },
          events,
        };
      }

      // 銀行を通過しない場合、即座に到着マスを解決
      let landed = resolveLandingTile(nextState, currentPlayer.id, chosen.targetTileId, events);
      if (landed.phase === 'TURN_END') {
        landed = advanceTurn(landed, events);
      }
      return { state: { ...landed, seq: state.seq + 1 }, events };
    }

    case 'BUY_STOCK': {
      if (state.phase !== 'PASSING_BANK' || !state.bankPass?.canBuyStock) {
        return { state, events };
      }
      const nextState = buyStockShares(
        state,
        action.playerId,
        action.areaId,
        action.shares,
        events,
      );
      return { state: { ...nextState, seq: state.seq + 1 }, events };
    }

    case 'CHANGE_JOB': {
      if (state.phase !== 'PASSING_BANK' || !state.bankPass?.canChangeJob) {
        return { state, events };
      }
      const nextState = changePlayerJob(state, action.playerId, action.jobId, events);
      return { state: { ...nextState, seq: state.seq + 1 }, events };
    }

    case 'FINISH_BANK_PASS': {
      if (state.phase !== 'PASSING_BANK' || !state.bankPass) return { state, events };
      const endTileId = state.bankPass.remainingPathEndTileId ?? currentPlayer.positionTileId;
      const wasBankStop = state.bankPass.isStoppedOnBank;
      const base: GameState = { ...state, bankPass: null };

      if (wasBankStop && state.tiles[endTileId]?.type !== 'BANK') {
        // 株マスやギルド支部停止時はそのままターン終了
        return { state: { ...advanceTurn(base, events), seq: state.seq + 1 }, events };
      }

      let landed = resolveLandingTile(base, action.playerId, endTileId, events);
      if (landed.phase === 'TURN_END') {
        landed = advanceTurn(landed, events);
      }
      return { state: { ...landed, seq: state.seq + 1 }, events };
    }

    case 'BUY_SHOP': {
      if (state.phase !== 'SHOP_ACTION' || !state.pendingShop) return { state, events };
      const tile = state.tiles[action.tileId];
      if (!tile || tile.ownerId || tile.id !== state.pendingShop.tileId) {
        return { state, events };
      }
      const price = tile.basePrice ?? 250;
      if (currentPlayer.cash < price) return { state, events };

      const nextTiles = {
        ...state.tiles,
        [tile.id]: { ...tile, ownerId: currentPlayer.id, shopValue: price },
      };
      const nextPlayers = state.players.map((p) =>
        p.id === currentPlayer.id ? { ...p, cash: p.cash - price } : p,
      );
      events.push({
        id: `evt_${state.seq}_buy_shop`,
        type: 'SHOP_BOUGHT',
        title: `お店購入！「${tile.name}」`,
        detail: `${currentPlayer.name}が ${price}G で購入した`,
        actorId: currentPlayer.id,
        accentColor: currentPlayer.color,
      });

      const nextState = advanceTurn(
        {
          ...state,
          players: nextPlayers,
          tiles: nextTiles,
          pendingShop: null,
          logs: [...state.logs, `${currentPlayer.name}は「${tile.name}」を ${price}G で購入した！`],
        },
        events,
      );
      return { state: { ...nextState, seq: state.seq + 1 }, events };
    }

    case 'INVEST_SHOP': {
      if (state.phase !== 'SHOP_ACTION' || !state.pendingShop) return { state, events };
      const tile = state.tiles[action.tileId];
      if (!tile || tile.ownerId !== currentPlayer.id) return { state, events };

      const maxInv = getMaxInvestAmount(state, tile, currentPlayer.id);
      const investAmt = Math.min(action.amount, maxInv);
      if (investAmt <= 0) return { state, events };

      const cost = currentPlayer.halfPriceInvestReady
        ? Math.floor(investAmt * 0.5)
        : investAmt;
      if (currentPlayer.cash < cost) return { state, events };

      const newShopVal = (tile.shopValue ?? tile.basePrice ?? 250) + investAmt;
      const nextTiles = {
        ...state.tiles,
        [tile.id]: { ...tile, shopValue: newShopVal },
      };
      const nextPlayers = state.players.map((p) =>
        p.id === currentPlayer.id
          ? { ...p, cash: p.cash - cost, halfPriceInvestReady: false }
          : p,
      );

      let updatedState: GameState = {
        ...state,
        players: nextPlayers,
        tiles: nextTiles,
        pendingShop: null,
        logs: [
          ...state.logs,
          `${currentPlayer.name}は「${tile.name}」に ${investAmt}G 増資した！(支払 ${cost}G)`,
        ],
      };
      updatedState = { ...updatedState, areas: recalculateAllAreas(updatedState) };

      events.push({
        id: `evt_${state.seq}_invest`,
        type: 'SHOP_INVESTED',
        title: `増資完了！「${tile.name}」`,
        detail: `店舗価値が ${newShopVal}G にアップ！（株価も上昇）`,
        actorId: currentPlayer.id,
        accentColor: '#10b981',
      });

      return { state: { ...advanceTurn(updatedState, events), seq: state.seq + 1 }, events };
    }

    case 'BUYOUT_SHOP_5X': {
      if (state.phase !== 'SHOP_ACTION' || !state.pendingShop) return { state, events };
      const tile = state.tiles[action.tileId];
      if (!tile || !tile.ownerId || tile.ownerId === currentPlayer.id) {
        return { state, events };
      }
      const buyoutCost = getBuyout5xCost(tile);
      if (currentPlayer.cash < buyoutCost) return { state, events };

      const prevOwnerId = tile.ownerId;
      const nextPlayers = state.players.map((p) => {
        if (p.id === currentPlayer.id) return { ...p, cash: p.cash - buyoutCost };
        if (p.id === prevOwnerId) return { ...p, cash: p.cash + buyoutCost };
        return p;
      });
      const nextTiles = {
        ...state.tiles,
        [tile.id]: { ...tile, ownerId: currentPlayer.id, cursedTurns: 0 },
      };

      events.push({
        id: `evt_${state.seq}_5x`,
        type: 'SHOP_5X_BUYOUT',
        title: `5倍買い成立！！`,
        detail: `${currentPlayer.name}が「${tile.name}」を ${buyoutCost}G で買収！`,
        actorId: currentPlayer.id,
        targetId: prevOwnerId,
        accentColor: '#f59e0b',
        isCutin: true,
      });

      let updatedState: GameState = {
        ...state,
        players: nextPlayers,
        tiles: nextTiles,
        pendingShop: null,
        logs: [
          ...state.logs,
          `【5倍買い】${currentPlayer.name}が「${tile.name}」を ${buyoutCost}G で強制買収した！`,
        ],
      };
      updatedState = { ...updatedState, areas: recalculateAllAreas(updatedState) };
      return { state: { ...advanceTurn(updatedState, events), seq: state.seq + 1 }, events };
    }

    case 'SKIP_SHOP_ACTION': {
      if (state.phase !== 'SHOP_ACTION') return { state, events };
      const nextState = advanceTurn({ ...state, pendingShop: null }, events);
      return { state: { ...nextState, seq: state.seq + 1 }, events };
    }

    case 'BUILD_VACANT': {
      if (state.phase !== 'VACANT_BUILD' || action.tileId !== state.pendingVacantTileId) {
        return { state, events };
      }
      const tile = state.tiles[action.tileId];
      if (!tile || tile.ownerId) return { state, events };
      const cost = getVacantFacilityCost(action.facilityType);
      if (currentPlayer.cash < cost) return { state, events };

      const facName = getVacantFacilityName(action.facilityType);
      const nextPlayers = state.players.map((p) =>
        p.id === currentPlayer.id ? { ...p, cash: p.cash - cost } : p,
      );
      const nextTiles = {
        ...state.tiles,
        [tile.id]: {
          ...tile,
          ownerId: currentPlayer.id,
          facilityType: action.facilityType,
          basePrice: cost,
          shopValue: cost,
        },
      };

      events.push({
        id: `evt_${state.seq}_vacant`,
        type: 'VACANT_BUILT',
        title: `空き地建築！`,
        detail: `${currentPlayer.name}が「${facName}」を建設した！`,
        actorId: currentPlayer.id,
        accentColor: currentPlayer.color,
      });

      const nextState = advanceTurn(
        {
          ...state,
          players: nextPlayers,
          tiles: nextTiles,
          pendingVacantTileId: null,
          logs: [...state.logs, `${currentPlayer.name}は空き地に「${facName}」(${cost}G)を建設した！`],
        },
        events,
      );
      return { state: { ...nextState, seq: state.seq + 1 }, events };
    }

    case 'SKIP_VACANT_BUILD': {
      if (state.phase !== 'VACANT_BUILD') return { state, events };
      const nextState = advanceTurn({ ...state, pendingVacantTileId: null }, events);
      return { state: { ...nextState, seq: state.seq + 1 }, events };
    }

    case 'BUY_EQUIPMENT': {
      if (state.phase !== 'EQUIPMENT_SHOP') return { state, events };
      const item = ITEM_BY_ID[action.itemId];
      if (!item || currentPlayer.cash < item.price) return { state, events };

      let refund = 0;
      const updated = { ...currentPlayer, cash: currentPlayer.cash - item.price };

      if (item.kind === 'WEAPON') {
        if (updated.weaponId) {
          refund = Math.floor((ITEM_BY_ID[updated.weaponId]?.price ?? 0) * 0.5);
        }
        updated.weaponId = item.id;
      } else if (item.kind === 'ARMOR') {
        if (updated.armorId) {
          refund = Math.floor((ITEM_BY_ID[updated.armorId]?.price ?? 0) * 0.5);
        }
        updated.armorId = item.id;
      } else if (item.kind === 'ATTACK_SPELL') {
        updated.attackSpellId = item.id;
      } else if (item.kind === 'DEFENSE_SPELL') {
        updated.defenseSpellId = item.id;
      } else if (item.kind === 'FIELD_SPELL') {
        if (updated.fieldSpells.length >= 6) return { state, events };
        updated.fieldSpells = [...updated.fieldSpells, item.id];
      } else if (item.kind === 'FIELD_ITEM') {
        if (updated.items.length >= 8) return { state, events };
        updated.items = [...updated.items, item.id];
      }

      updated.cash += refund;
      const nextPlayers = state.players.map((p) => (p.id === updated.id ? updated : p));
      return {
        state: {
          ...state,
          seq: state.seq + 1,
          players: nextPlayers,
          logs: [
            ...state.logs,
            `${currentPlayer.name}は「${item.name}」(${item.price}G)を購入した！${
              refund > 0 ? ` (下取り +${refund}G)` : ''
            }`,
          ],
        },
        events,
      };
    }

    case 'CLOSE_EQUIPMENT_SHOP': {
      if (state.phase !== 'EQUIPMENT_SHOP') return { state, events };
      const nextState = advanceTurn({ ...state, pendingEquipShopType: null }, events);
      return { state: { ...nextState, seq: state.seq + 1 }, events };
    }

    case 'ACK_CHANCE_CARD': {
      if (state.phase !== 'CHANCE_EVENT' || !state.pendingChanceCard) {
        return { state, events };
      }
      const card = state.pendingChanceCard;
      let nextState: GameState = { ...state, pendingChanceCard: null };
      let rng = nextState.rngState;
      const logs = [...nextState.logs, `【チャンス】${currentPlayer.name}: 「${card.title}」`];

      switch (card.effect) {
        case 'GAIN_CASH': {
          const shopCount = nextState.tileOrder.filter(
            (id) => nextState.tiles[id].ownerId === currentPlayer.id,
          ).length;
          const amount = card.id === 'cc_25' ? Math.max(200, shopCount * 80) : card.value;
          nextState.players = nextState.players.map((p) =>
            p.id === currentPlayer.id ? { ...p, cash: p.cash + amount } : p,
          );
          if (card.id === 'cc_30') {
            nextState = grantExpAndLevelUp(nextState, currentPlayer.id, 80, events);
          }
          break;
        }
        case 'LOSE_CASH': {
          const paid = chargeOrLiquidate(
            { ...nextState, logs },
            currentPlayer.id,
            null,
            card.value,
            card.title,
            'TURN_END',
          );
          if (!paid.paid) {
            return { state: { ...paid.state, seq: state.seq + 1 }, events };
          }
          nextState = paid.state;
          break;
        }
        case 'ALL_DIVIDEND': {
          const totalShares = Object.values(currentPlayer.stocks).reduce((a, b) => a + b, 0);
          const bonus = totalShares * card.value;
          nextState.players = nextState.players.map((p) =>
            p.id === currentPlayer.id ? { ...p, cash: p.cash + bonus } : p,
          );
          logs.push(`保有株数 ${totalShares}株 × ${card.value}G = ${bonus}G を受け取った！`);
          break;
        }
        case 'STOCK_SURGE':
        case 'STOCK_DROP': {
          const picked = pickOne(rng, nextState.areaOrder);
          rng = picked.nextState;
          const area = nextState.areas[picked.value];
          const delta = card.effect === 'STOCK_SURGE' ? card.value : -card.value;
          nextState.areas = {
            ...nextState.areas,
            [area.id]: { ...area, eventDelta: area.eventDelta + delta },
          };
          nextState.areas = recalculateAllAreas(nextState);
          logs.push(`「${area.name}」の株価が変動した！`);
          break;
        }
        case 'FREE_STOCKS': {
          const picked = pickOne(rng, nextState.areaOrder);
          rng = picked.nextState;
          const aid = picked.value;
          nextState.players = nextState.players.map((p) =>
            p.id === currentPlayer.id
              ? {
                  ...p,
                  stocks: {
                    ...p.stocks,
                    [aid]: Math.min(99, (p.stocks[aid] ?? 0) + card.value),
                  },
                }
              : p,
          );
          logs.push(`「${nextState.areas[aid].name}」の株を${card.value}株獲得！`);
          break;
        }
        case 'HALF_INVEST': {
          nextState.players = nextState.players.map((p) =>
            p.id === currentPlayer.id ? { ...p, halfPriceInvestReady: true } : p,
          );
          break;
        }
        case 'WARP_BANK': {
          const bankId =
            nextState.tileOrder.find((id) => nextState.tiles[id].type === 'BANK') ??
            nextState.tileOrder[0];
          nextState.players = nextState.players.map((p) =>
            p.id === currentPlayer.id
              ? { ...p, positionTileId: bankId, prevTileId: null }
              : p,
          );
          break;
        }
        case 'GAIN_MARK': {
          const missing = (['SPADE', 'HEART', 'DIAMOND', 'CLUB'] as SuitMark[]).filter(
            (m) => !currentPlayer.marks.includes(m),
          );
          if (missing.length > 0) {
            const mp = pickOne(rng, missing);
            rng = mp.nextState;
            nextState.players = nextState.players.map((p) =>
              p.id === currentPlayer.id ? { ...p, marks: [...p.marks, mp.value] } : p,
            );
            logs.push(`「${mp.value}」のマークを獲得！`);
          }
          break;
        }
        case 'HEAL_ALL': {
          nextState.players = nextState.players.map((p) => {
            const maxHp = getEffectiveStats(p).maxHp;
            return {
              ...p,
              cash: p.cash + (card.value > 1 ? card.value : 0),
              stats: { ...p.stats, hp: maxHp },
            };
          });
          break;
        }
        case 'CLEANSE_CURSES': {
          const nextTiles = { ...nextState.tiles };
          for (const tid of nextState.tileOrder) {
            if ((nextTiles[tid].cursedTurns ?? 0) > 0) {
              nextTiles[tid] = { ...nextTiles[tid], cursedTurns: 0 };
            }
          }
          nextState.tiles = nextTiles;
          nextState.areas = recalculateAllAreas(nextState);
          break;
        }
        case 'FORCE_MONSTER': {
          nextState = { ...nextState, rngState: rng, logs };
          const battled = initMonsterBattle(
            nextState,
            currentPlayer.id,
            card.value === 2 ? 2 : 1,
            events,
          );
          return { state: { ...battled, seq: state.seq + 1 }, events };
        }
        case 'TAX_RICH': {
          const active = nextState.players.filter((p) => !p.isEliminated);
          const ranked = active
            .map((p) => ({ p, worth: calculatePlayerNetWorth(nextState, p.id) }))
            .sort((a, b) => b.worth - a.worth);
          const richest = ranked[0]?.p;
          if (richest && active.length > 1) {
            const tax = Math.floor(richest.cash * 0.1);
            const share = Math.floor(tax / (active.length - 1));
            nextState.players = nextState.players.map((p) => {
              if (p.id === richest.id) return { ...p, cash: p.cash - tax };
              if (!p.isEliminated) return { ...p, cash: p.cash + share };
              return p;
            });
            logs.push(`${richest.name}から ${tax}G 徴収し、他全員に ${share}G ずつ分配！`);
          }
          break;
        }
        case 'SWAP_RANDOM_POS': {
          const others = nextState.players.filter(
            (p) => p.id !== currentPlayer.id && !p.isEliminated,
          );
          if (others.length > 0) {
            const picked = pickOne(rng, others);
            rng = picked.nextState;
            const target = picked.value;
            const myPos = currentPlayer.positionTileId;
            const targetPos = target.positionTileId;
            nextState.players = nextState.players.map((p) => {
              if (p.id === currentPlayer.id) {
                return { ...p, positionTileId: targetPos, prevTileId: null };
              }
              if (p.id === target.id) {
                return { ...p, positionTileId: myPos, prevTileId: null };
              }
              return p;
            });
            logs.push(`${currentPlayer.name}と${target.name}の場所が入れ替わった！`);
          }
          break;
        }
        case 'GAIN_EXP': {
          nextState = { ...nextState, rngState: rng, logs };
          nextState = grantExpAndLevelUp(nextState, currentPlayer.id, card.value, events);
          const done = advanceTurn(nextState, events);
          return { state: { ...done, seq: state.seq + 1 }, events };
        }
        case 'GAIN_FIELD_SPELL': {
          const allFieldIds = Object.values(ITEM_BY_ID)
            .filter((i) => i.kind === 'FIELD_SPELL')
            .map((i) => i.id);
          const spPick = pickOne(rng, allFieldIds);
          rng = spPick.nextState;
          const spell = getFieldSpell(spPick.value)!;
          if (currentPlayer.fieldSpells.length < 6) {
            nextState.players = nextState.players.map((p) =>
              p.id === currentPlayer.id
                ? { ...p, fieldSpells: [...p.fieldSpells, spell.id] }
                : p,
            );
            logs.push(`フィールド魔法「${spell.name}」を手に入れた！`);
          }
          break;
        }
      }

      nextState = { ...nextState, rngState: rng, logs };
      const done = advanceTurn(nextState, events);
      return { state: { ...done, seq: state.seq + 1 }, events };
    }

    case 'CASINO_SELECT_GAME': {
      if (state.phase !== 'CASINO') return { state, events };
      const nextState = selectCasinoGame(state, action.playerId, action.gameType, action.wager);
      if (nextState.phase === 'TURN_END') {
        return { state: { ...advanceTurn(nextState, events), seq: state.seq + 1 }, events };
      }
      return { state: { ...nextState, seq: state.seq + 1 }, events };
    }

    case 'CASINO_PLAY_STEP': {
      if (state.phase !== 'CASINO') return { state, events };
      const nextState = playCasinoStep(state, action.playerId, action.choice, events);
      return { state: { ...nextState, seq: state.seq + 1 }, events };
    }

    case 'CASINO_CASH_OUT':
    case 'CASINO_SKIP': {
      if (state.phase !== 'CASINO') return { state, events };
      const nextState = cashOutCasino(state, action.playerId, events);
      return { state: { ...advanceTurn(nextState, events), seq: state.seq + 1 }, events };
    }

    case 'LIQUIDATE_SELL_STOCK': {
      if (state.phase !== 'LIQUIDATION' || !state.liquidation) return { state, events };
      const nextState = sellStockShares(
        state,
        action.playerId,
        action.areaId,
        action.shares,
        events,
      );
      return { state: { ...nextState, seq: state.seq + 1 }, events };
    }

    case 'LIQUIDATE_SELL_EQUIP': {
      if (state.phase !== 'LIQUIDATION' || !state.liquidation) return { state, events };
      const p = state.players.find((pl) => pl.id === action.playerId);
      if (!p) return { state, events };
      let targetId: string | null = null;
      const nextP = { ...p };

      if (action.slot === 'WEAPON' && p.weaponId) {
        targetId = p.weaponId;
        nextP.weaponId = null;
      } else if (action.slot === 'ARMOR' && p.armorId) {
        targetId = p.armorId;
        nextP.armorId = null;
      } else if (action.slot === 'ATTACK_SPELL' && p.attackSpellId) {
        targetId = p.attackSpellId;
        nextP.attackSpellId = null;
      } else if (action.slot === 'DEFENSE_SPELL' && p.defenseSpellId) {
        targetId = p.defenseSpellId;
        nextP.defenseSpellId = null;
      } else if (action.slot === 'ITEM' && action.itemId) {
        const idx = p.items.indexOf(action.itemId);
        if (idx >= 0) {
          targetId = action.itemId;
          nextP.items = [...p.items];
          nextP.items.splice(idx, 1);
        }
      }
      if (!targetId) return { state, events };
      const val = Math.floor((ITEM_BY_ID[targetId]?.price ?? 200) * 0.6);
      nextP.cash += val;

      return {
        state: {
          ...state,
          seq: state.seq + 1,
          players: state.players.map((pl) => (pl.id === p.id ? nextP : pl)),
          logs: [...state.logs, `${p.name}は「${ITEM_BY_ID[targetId]?.name ?? ''}」を ${val}G で売却した。`],
        },
        events,
      };
    }

    case 'LIQUIDATE_SELL_SHOP': {
      if (state.phase !== 'LIQUIDATION' || !state.liquidation) return { state, events };
      const tile = state.tiles[action.tileId];
      if (!tile || tile.ownerId !== action.playerId) return { state, events };

      const proceeds = Math.floor((tile.shopValue ?? tile.basePrice ?? 250) * 0.75);
      const nextTiles = {
        ...state.tiles,
        [tile.id]: { ...tile, ownerId: null, cursedTurns: 0 },
      };
      const nextPlayers = state.players.map((p) =>
        p.id === action.playerId ? { ...p, cash: p.cash + proceeds } : p,
      );
      let nextState: GameState = {
        ...state,
        players: nextPlayers,
        tiles: nextTiles,
        auctionQueue: [...state.auctionQueue, { tileId: tile.id, sellerId: action.playerId }],
        logs: [
          ...state.logs,
          `${currentPlayer.name}は「${tile.name}」を ${proceeds}G で手放した（競売行き）。`,
        ],
      };
      nextState = { ...nextState, areas: recalculateAllAreas(nextState) };
      return { state: { ...nextState, seq: state.seq + 1 }, events };
    }

    case 'LIQUIDATE_CONFIRM': {
      if (state.phase !== 'LIQUIDATION' || !state.liquidation) return { state, events };
      const liq = state.liquidation;
      const payer = state.players.find((p) => p.id === liq.playerId)!;
      const canPay = payer.cash >= liq.owedAmount;

      let nextState: GameState = {
        ...state,
        liquidation: null,
        pendingShop: null,
      };

      if (canPay) {
        nextState.players = nextState.players.map((p) => {
          if (p.id === payer.id) return { ...p, cash: p.cash - liq.owedAmount };
          if (liq.creditorId && p.id === liq.creditorId) {
            return { ...p, cash: p.cash + liq.owedAmount };
          }
          return p;
        });
        nextState.logs = [
          ...nextState.logs,
          `${payer.name}は資金を捻出し、${liq.owedAmount}G を完済した！`,
        ];
      } else {
        // まだ払えないが、まだ売れる資産が残っていないか最終チェック
        const paidAvailable = Math.max(0, payer.cash);
        const bankId =
          nextState.tileOrder.find((id) => nextState.tiles[id].type === 'BANK') ??
          nextState.tileOrder[0];

        if (nextState.settings.bankruptcyMode === 'ELIMINATE') {
          nextState.players = nextState.players.map((p) => {
            if (p.id === payer.id) return { ...p, cash: 0, isEliminated: true };
            if (liq.creditorId && p.id === liq.creditorId) {
              return { ...p, cash: p.cash + paidAvailable };
            }
            return p;
          });
          nextState.logs = [...nextState.logs, `【破産脱落】${payer.name}は破産し、ゲームから脱落した！`];
        } else {
          // REVIVE モード
          nextState.players = nextState.players.map((p) => {
            if (p.id === payer.id) {
              return {
                ...p,
                cash: 400,
                positionTileId: bankId,
                prevTileId: null,
              };
            }
            if (liq.creditorId && p.id === liq.creditorId) {
              return { ...p, cash: p.cash + paidAvailable };
            }
            return p;
          });
          nextState.logs = [
            ...nextState.logs,
            `【破産＆再起】${payer.name}は支払えず銀行へ帰還！ 支援金 400G を受けて再出発する！`,
          ];
        }
      }

      const done = advanceTurn(nextState, events);
      return { state: { ...done, seq: state.seq + 1 }, events };
    }

    case 'END_TURN': {
      if (state.phase === 'PRE_ROLL' || state.phase === 'TURN_END') {
        const done = advanceTurn(state, events);
        return { state: { ...done, seq: state.seq + 1 }, events };
      }
      return { state, events };
    }

    default:
      return { state, events };
  }
}
