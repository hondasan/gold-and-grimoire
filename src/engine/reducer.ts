import { FIELD_BOSSES } from '../data/fieldBosses';
import { CHANCE_CARDS } from '../data/chanceCards';
import { CHARACTER_MAP, PLAYER_COLORS } from '../data/characters';
import {
  ARMORS,
  FIELD_ITEMS,
  getArmor,
  getFieldSpell,
  getWeapon,
  isShopPurchasable,
  ITEM_BY_ID,
  WEAPONS,
} from '../data/items';
import { MAP_BY_ID } from '../data/maps';
import { sanitizePlayerName } from '../network/onlineRoomLogic';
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
  initFieldBossBattle,
  initMonsterBattle,
  initPvpBattle,
  resolveBattleExchange,
} from './battle';
import { getValidNextTiles } from './board';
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
  getAreaChainCount,
  getBuyout5xCost,
  getChainMultiplier,
  getInvestActualCost,
  getMaxInvestAmount,
  getShopFee,
  getShopPurchaseCost,
  getVacantFacilityCost,
  getVacantFacilityName,
  recalculateAllAreas,
  sellStockShares,
} from './economy';
import { pickOne, randInt } from './rng';
import {
  acceptDarkLordContract,
  changePlayerJob,
  createInitialMatchStats,
  expForNextLevel,
  getBattleEra,
  getEffectiveStats,
  grantExpAndLevelUp,
  hasInheritPassive,
  previewEquipmentPurchase,
  recordNetWorthSnapshot,
  rollRandomTreasure,
  sanitizeInheritPassives,
  shouldOfferDarkLord,
  tryApplyCurseToTile,
  unlockAndTransformSecretJob,
  updatePlayerMatchStats,
  useFieldItem,
  useFieldSpell,
} from './rpg';

const BASE_JOB_STATS: Record<JobId, PlayerState['stats']> = {
  WARRIOR: { maxHp: 75, hp: 75, at: 15, df: 11, mg: 5, sp: 10 },
  MAGE: { maxHp: 60, hp: 60, at: 8, df: 8, mg: 17, sp: 11 },
  THIEF: { maxHp: 65, hp: 65, at: 12, df: 9, mg: 7, sp: 17 },
  PRIEST: { maxHp: 70, hp: 70, at: 10, df: 12, mg: 13, sp: 10 },
  MARTIAL_ARTIST: { maxHp: 72, hp: 72, at: 16, df: 9, mg: 4, sp: 16 },
  MERCHANT: { maxHp: 70, hp: 70, at: 11, df: 11, mg: 9, sp: 11 },
  GADABOUT: { maxHp: 68, hp: 68, at: 10, df: 9, mg: 11, sp: 14 },
  KNIGHT: { maxHp: 90, hp: 90, at: 15, df: 16, mg: 7, sp: 10 },
  BATTLEMASTER: { maxHp: 85, hp: 85, at: 19, df: 11, mg: 5, sp: 13 },
  SAGE: { maxHp: 70, hp: 70, at: 10, df: 11, mg: 20, sp: 12 },
  NINJA: { maxHp: 72, hp: 72, at: 15, df: 10, mg: 10, sp: 21 },
  BISHOP: { maxHp: 78, hp: 78, at: 10, df: 14, mg: 16, sp: 11 },
  ARMAMENTALIST: { maxHp: 82, hp: 82, at: 16, df: 13, mg: 15, sp: 13 },
  PALADIN: { maxHp: 94, hp: 94, at: 14, df: 18, mg: 12, sp: 10 },
  SUPERSTAR: { maxHp: 78, hp: 78, at: 11, df: 12, mg: 14, sp: 16 },
  HERO: { maxHp: 100, hp: 100, at: 18, df: 15, mg: 15, sp: 15 },
  GODHAND: { maxHp: 102, hp: 102, at: 22, df: 15, mg: 8, sp: 18 },
  DRUID: { maxHp: 80, hp: 80, at: 11, df: 13, mg: 24, sp: 15 },
  DARK_KNIGHT: { maxHp: 96, hp: 96, at: 20, df: 14, mg: 19, sp: 15 },
  DANCER: { maxHp: 66, hp: 66, at: 12, df: 9, mg: 10, sp: 17 },
  PIRATE: { maxHp: 86, hp: 86, at: 17, df: 12, mg: 8, sp: 14 },
  RANGER: { maxHp: 80, hp: 80, at: 15, df: 12, mg: 10, sp: 18 },
  MONSTER_MASTER: { maxHp: 88, hp: 88, at: 17, df: 13, mg: 10, sp: 13 },
  FORTUNE_TELLER: { maxHp: 74, hp: 74, at: 9, df: 11, mg: 19, sp: 13 },
  DRAGON: { maxHp: 120, hp: 120, at: 24, df: 16, mg: 16, sp: 15 },
  LIQUID_METAL_SLIME: { maxHp: 82, hp: 82, at: 14, df: 28, mg: 14, sp: 30 },
  KILLER_MACHINE: { maxHp: 104, hp: 104, at: 25, df: 22, mg: 10, sp: 21 },
};

const STARTER_GEAR: Partial<
  Record<JobId, { weaponId?: string; attackSpellId?: string; defenseSpellId?: string }>
> = {
  WARRIOR: { weaponId: 'w_iron_blade' },
  MAGE: { attackSpellId: 'as_hell_flame' },
  THIEF: { weaponId: 'w_shadow_dagger' },
  PRIEST: { defenseSpellId: 'ds_arc_barrier' },
  MARTIAL_ARTIST: { weaponId: 'w_shadow_dagger' },
  MERCHANT: { weaponId: 'w_iron_blade' },
  GADABOUT: { attackSpellId: 'as_hell_flame' },
  DANCER: { weaponId: 'w_shadow_dagger' },
};

const MARK_SYMBOL: Record<SuitMark, string> = {
  SPADE: '♠',
  HEART: '♥',
  DIAMOND: '♦',
  CLUB: '♣',
};

export function createInitialGameState(
  settings: LobbySettings,
  slots: LobbyPlayerSlot[],
  seed: number = Date.now(),
  options?: { randomizeTurnOrder?: boolean },
): GameState {
  const mapDef = MAP_BY_ID[settings.mapId];
  if (!mapDef) {
    throw new Error(`Unknown mapId: ${settings.mapId}`);
  }

  let rng = seed | 0 || 1234567;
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

  // マップ傾向プリセットの安全適用（店舗・銀行・マーク・ワープ・武具屋は絶対保護）
  const preset = settings.mapCustomPreset ?? 'STANDARD';
  if (preset !== 'STANDARD') {
    const swappableSet = new Set([
      'CHANCE',
      'MONSTER',
      'TREASURE',
      'CASINO',
      'HOLIDAY',
      'VACANT',
    ]);
    const swappableIds = tileOrder.filter((id) => swappableSet.has(tiles[id].type));
    const candidates = swappableIds.filter((id) => {
      const tp = tiles[id].type;
      if (preset === 'TREASURE_RICH') return tp !== 'TREASURE';
      if (preset === 'MONSTER_RICH') return tp !== 'MONSTER';
      return tp !== 'CASINO' && tp !== 'CHANCE';
    });
    for (let i = candidates.length - 1; i > 0; i--) {
      const r = randInt(rng, 0, i);
      rng = r.nextState;
      const tmp = candidates[i];
      candidates[i] = candidates[r.value];
      candidates[r.value] = tmp;
    }
    const replaceCount = Math.min(
      candidates.length,
      Math.min(4, Math.max(2, Math.floor(swappableIds.length * 0.5))),
    );
    for (let i = 0; i < replaceCount; i++) {
      const tid = candidates[i];
      if (preset === 'TREASURE_RICH') {
        tiles[tid] = {
          ...tiles[tid],
          type: 'TREASURE',
          name: '幸運の宝箱',
          monsterTier: undefined,
        };
      } else if (preset === 'MONSTER_RICH') {
        tiles[tid] = {
          ...tiles[tid],
          type: 'MONSTER',
          name: '魔物の巣窟',
          monsterTier: i % 2 === 0 ? 1 : 2,
        };
      } else if (preset === 'CHAOS_RICH') {
        if (i % 2 === 0) {
          tiles[tid] = {
            ...tiles[tid],
            type: 'CASINO',
            name: '出張カジノ',
            monsterTier: undefined,
          };
        } else {
          tiles[tid] = {
            ...tiles[tid],
            type: 'CHANCE',
            name: '運命の広場',
            monsterTier: undefined,
          };
        }
      }
    }
  }

  const areas: Record<string, AreaState> = {};
  const areaOrder: string[] = [];
  for (const a of mapDef.areas) {
    areas[a.id] = {
      id: a.id,
      name: a.name,
      color: a.color,
      tileIds: [...a.tileIds],
      labelX: a.labelX,
      labelY: a.labelY,
      tradeDelta: 0,
      turnTradeDelta: 0,
      eventDelta: 0,
      stockPrice: 12,
      prevStockPrice: 12,
    };
    areaOrder.push(a.id);
  }

  const players: PlayerState[] = slots.slice(0, 4).map((slot, i) => {
    const job = slot.jobId;
    const baseStats = { ...BASE_JOB_STATS[job] };
    const starter = STARTER_GEAR[job] ?? {};
    return {
      id: `p${i + 1}`,
      name: sanitizePlayerName(
        slot.name,
        CHARACTER_MAP[slot.characterId]?.name || `プレイヤー${i + 1}`,
      ),
      color: PLAYER_COLORS[i % PLAYER_COLORS.length],
      isCpu: slot.isCpu,
      isDisconnected: false,
      cpuDifficulty: slot.cpuDifficulty,
      cpuPersonality: slot.cpuPersonality,
      characterId: slot.characterId,
      customTitle: null,
      customTitleTurns: 0,
      jobId: job,
      masteredJobs: [],
      jobExpByJobId: { [job]: 0 },
      jobLevelByJobId: { [job]: 1 },
      equippedInheritJobIds: [],
      unlockedSecretJobs: [],
      level: 1,
      exp: 0,
      nextExp: expForNextLevel(1),
      stats: baseStats,
      cash: 1500,
      positionTileId: bankTile.id,
      prevTileId: null,
      marks: [],
      stocks: {},
      weaponId: starter.weaponId ?? null,
      armorId: null,
      attackSpellId: starter.attackSpellId ?? null,
      defenseSpellId: starter.defenseSpellId ?? null,
      fieldSpells: [],
      items: ['it_twin_dice'],
      downTurns: 0,
      holidayTurns: 0,
      diceLimitTurns: 0,
      diceBoostCount: 1,
      shieldCharges: 0,
      halfPriceInvestReady: false,
      darkLordTurns: 0,
      darkLordUsed: false,
      darkLordPowerUsed: false,
      darkLordPowerUsesLeft: 0,
      attackBuffTurns: 0,
      fixedMaxDiceTurns: 0,
      isEliminated: false,
      reconnectToken: slot.reconnectToken,
    };
  });

  if (options?.randomizeTurnOrder !== false && players.length > 1) {
    for (let i = players.length - 1; i > 0; i--) {
      const r = randInt(rng, 0, i);
      rng = r.nextState;
      const tmp = players[i];
      players[i] = players[r.value];
      players[r.value] = tmp;
    }
  }

  const orderSummary = players.map((p, idx) => `${idx + 1}.${p.name}`).join(' → ');

  const initial: GameState = {
    version: 3,
    seq: 1,
    rngState: rng,
    settings,
    mapId: mapDef.id,
    mapName: mapDef.name,
    canvasWidth: mapDef.canvasWidth,
    canvasHeight: mapDef.canvasHeight,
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
    logs: [`「${mapDef.name}」でゲームスタート！ 行動順: ${orderSummary}`],
    lastBannerText: `${players[0].name} が1番手！ サイコロを振ろう`,
    rolledDice: null,
    stepMove: null,
    bankPass: null,
    pendingShop: null,
    pendingVacantTileId: null,
    pendingEquipShopType: null,
    pendingChanceCard: null,
    treasure: null,
    casino: null,
    battle: null,
    battleResult: null,
    pvpRewardWinnerId: null,
    pvpRewardLoserId: null,
    pvpRewardSummary: null,
    negotiation: null,
    liquidation: null,
    auction: null,
    auctionQueue: [],
    darkLordOfferPlayerId: null,
    winnerId: null,
    matchStats: createInitialMatchStats(players),
    netWorthHistory: [
      {
        turn: 1,
        worthByPlayerId: Object.fromEntries(players.map((p) => [p.id, p.cash])),
      },
    ],
  };

  return {
    ...initial,
    areas: recalculateAllAreas(initial),
  };
}

function getCurrentPlayer(state: GameState): PlayerState {
  return state.players[state.currentPlayerIndex];
}

function checkAndEmitMonopoly(
  state: GameState,
  areaId: string | undefined,
  ownerId: string,
  events: GameEvent[],
) {
  if (!areaId || !state.areas[areaId]) return;
  const area = state.areas[areaId];
  const chain = getAreaChainCount(state, areaId, ownerId);
  if (chain > 0 && chain === area.tileIds.length) {
    const owner = state.players.find((p) => p.id === ownerId);
    if (!owner) return;
    const mult = getChainMultiplier(area.tileIds.length);
    events.push({
      id: `evt_${state.seq}_monopoly_${areaId}`,
      type: 'AREA_MONOPOLY',
      title: `エリア独占達成！`,
      detail: `${owner.name}が「${area.name}」を完全独占！（買い物料${mult.toFixed(1)}倍＆株価+15%）`,
      actorId: ownerId,
      accentColor: area.color,
      isCutin: true,
    });
  }
}

function chargeOrLiquidate(
  state: GameState,
  payerId: string,
  creditorId: string | null,
  amount: number,
  reason: string,
  postAction: 'RETURN_TO_SHOP_OR_END' | 'TURN_END',
  sourceAreaId: string | null = null,
): { paid: boolean; state: GameState } {
  const payer = state.players.find((p) => p.id === payerId);
  if (!payer || amount <= 0) return { paid: true, state };

  if (payer.cash >= amount) {
    const nextPlayers = state.players.map((p) => {
      if (p.id === payerId) return { ...p, cash: p.cash - amount };
      if (creditorId && p.id === creditorId) return { ...p, cash: p.cash + amount };
      return p;
    });
    let nextState: GameState = { ...state, players: nextPlayers };
    if (creditorId && creditorId !== payerId) {
      nextState = updatePlayerMatchStats(nextState, creditorId, (s) => ({
        ...s,
        maxFeeCollected: Math.max(s.maxFeeCollected, amount),
      }));
    }
    return {
      paid: true,
      state: nextState,
    };
  }

  return {
    paid: false,
    state: {
      ...state,
      phase: 'LIQUIDATION',
      stepMove: null,
      liquidation: {
        playerId: payerId,
        owedAmount: amount,
        creditorId,
        reason,
        sourceAreaId,
        postAction,
      },
      lastBannerText: `${payer.name} は資金不足！資産を売却して ${amount}G を支払おう`,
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
    lastBannerText: `【競売】「${tile.name}」オークション開始！`,
    logs: [...state.logs, `【競売開始】「${tile.name}」が開始価格 ${startingBid}G で出品された！`],
  };
}

function advanceTurn(state: GameState, events: GameEvent[]): GameState {
  if (state.winnerId || state.phase === 'GAME_OVER') return state;

  if (state.auctionQueue.length > 0) {
    return startNextAuctionIfQueued(state, events);
  }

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
    return recordNetWorthSnapshot({
      ...state,
      phase: 'GAME_OVER',
      winnerId: winId,
      lastBannerText: `🏆 ${alive[0]?.name ?? ''} の優勝！！`,
    });
  }

  const prevPlayer = getCurrentPlayer(state);
  const logs = [...state.logs];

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

  let nextRng = state.rngState;
  let nextPlayers = state.players.map((p) => {
    if (p.id !== prevPlayer.id) return p;
    let darkExpired = false;
    let nextDarkTurns = p.darkLordTurns;
    let nextElapsed = p.darkLordElapsedTurns ?? 0;
    let nextWeaponId = p.weaponId;
    let nextArmorId = p.armorId;
    let nextSavedWeapon = p.darkLordSavedWeaponId;
    let nextSavedArmor = p.darkLordSavedArmorId;

    if (p.darkLordTurns > 0) {
      nextElapsed += 1;
      if (nextElapsed < 3) {
        nextDarkTurns = Math.max(1, 3 - nextElapsed);
      } else {
        const revertRoll = randInt(nextRng, 1, 100);
        nextRng = revertRoll.nextState;
        if (revertRoll.value <= 50) {
          darkExpired = true;
          nextDarkTurns = 0;
          nextElapsed = 0;
          nextWeaponId = p.darkLordSavedWeaponId ?? null;
          nextArmorId = p.darkLordSavedArmorId ?? null;
          nextSavedWeapon = null;
          nextSavedArmor = null;
        } else {
          nextDarkTurns = 1;
        }
      }
    }

    const revertedCandidate: PlayerState = {
      ...p,
      darkLordTurns: nextDarkTurns,
      darkLordElapsedTurns: nextElapsed,
      weaponId: nextWeaponId,
      armorId: nextArmorId,
      darkLordSavedWeaponId: nextSavedWeapon,
      darkLordSavedArmorId: nextSavedArmor,
    };
    const revertedEffMax = getEffectiveStats(revertedCandidate).maxHp;
    const nextHp = darkExpired
      ? Math.max(1, Math.min(revertedEffMax, Math.floor(p.stats.hp * 0.5)))
      : p.stats.hp;
    const nextDiceLimit = darkExpired
      ? Math.max(1, p.diceLimitTurns)
      : Math.max(0, p.diceLimitTurns - 1);

    if (darkExpired) {
      logs.push(
        `【契約満了】${p.name}の魔王変身が解け、「真魔豪龍剣」「真魔皇の黒鎧」が消滅！元の装備へ戻り反動でHP半減＆次ターンダイス制限！`,
      );
      events.push({
        id: `evt_${state.seq}_dl_recoil_${p.id}`,
        type: 'DARK_LORD_REVERT',
        title: `✨ ${p.name} の魔王変身が解除！`,
        detail: `真魔豪龍剣＆真魔皇の黒鎧は消滅し元の装備へ復帰！反動でHP半減＆次ターン移動制限を受けた！`,
        actorId: p.id,
        accentColor: '#9333ea',
        isCutin: true,
      });
    }
    return {
      ...revertedCandidate,
      holidayTurns: Math.max(0, p.holidayTurns - 1),
      diceLimitTurns: nextDiceLimit,
      diceBoostCount: 1,
      attackBuffTurns: Math.max(0, (p.attackBuffTurns ?? 0) - 1),
      fixedMaxDiceTurns: 0,
      customTitleTurns: Math.max(0, p.customTitleTurns - 1),
      customTitle: p.customTitleTurns <= 1 ? null : p.customTitle,
      stats: { ...p.stats, hp: nextHp },
    };
  });

  const nextAreas: Record<string, AreaState> = {};
  for (const aid of state.areaOrder) {
    nextAreas[aid] = { ...state.areas[aid], turnTradeDelta: 0 };
  }

  let nextIndex = state.currentPlayerIndex;
  let nextTurn = state.turn;
  let roundAdvanced = false;
  let safety = 0;

  while (safety < 12) {
    safety += 1;
    nextIndex = (nextIndex + 1) % nextPlayers.length;
    if (nextIndex === 0) {
      nextTurn += 1;
      roundAdvanced = true;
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
        return recordNetWorthSnapshot({
          ...tempState,
          turn: state.settings.turnLimit,
          phase: 'GAME_OVER',
          winnerId: winner.id,
          lastBannerText: `🏆 規定ターン終了！ ${winner.name} の優勝！`,
          logs: [...logs, `規定ターン到達！ ${winner.name}が総資産1位で優勝した！`],
        });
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

    break;
  }

  if (nextPlayers[nextIndex].isEliminated || nextPlayers[nextIndex].downTurns > 0) {
    const firstAlive = nextPlayers.findIndex((p) => !p.isEliminated);
    nextIndex = firstAlive >= 0 ? firstAlive : 0;
    const effMax = getEffectiveStats(nextPlayers[nextIndex]).maxHp;
    nextPlayers = nextPlayers.map((p, idx) =>
      idx === nextIndex ? { ...p, downTurns: 0, stats: { ...p.stats, hp: effMax } } : p,
    );
  }

  if (roundAdvanced) {
    for (const aid of state.areaOrder) {
      const a = nextAreas[aid];
      if (a.tradeDelta > 0) {
        nextAreas[aid] = { ...a, tradeDelta: a.tradeDelta - 1 };
      } else if (a.tradeDelta < 0) {
        nextAreas[aid] = { ...a, tradeDelta: a.tradeDelta + 1 };
      }
    }
  }

  const activeP = nextPlayers[nextIndex];
  const armor = getArmor(activeP.armorId);
  let regenRatio = 0;
  if (activeP.jobId === 'PRIEST' || activeP.jobId === 'PALADIN' || activeP.jobId === 'DRUID') {
    regenRatio += 0.1;
  }
  if (activeP.jobId === 'BISHOP' || activeP.jobId === 'HERO') regenRatio += 0.15;
  if (activeP.jobId === 'DRAGON') regenRatio += 0.12;
  if (hasInheritPassive(activeP, 'PRIEST')) regenRatio += 0.05;
  if (hasInheritPassive(activeP, 'DRAGON')) regenRatio += 0.06;
  if (activeP.darkLordTurns > 0) regenRatio += 0.12;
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
  if (armor?.effect === 'TURN_INCOME') {
    nextPlayers = nextPlayers.map((p, idx) =>
      idx === nextIndex ? { ...p, cash: p.cash + 80 } : p,
    );
    logs.push(`【装備効果】${activeP.name}は「${armor.name}」の加護で +80G を獲得！`);
  }

  // 遊び人のきまぐれラック（18%の確率で小さなラッキー発動）
  if (activeP.jobId === 'GADABOUT') {
    const luckRoll = randInt(nextRng, 1, 100);
    nextRng = luckRoll.nextState;
    if (luckRoll.value <= 18) {
      const bonusPick = randInt(nextRng, 1, 3);
      nextRng = bonusPick.nextState;
      if (bonusPick.value === 1) {
        const goldFound = 100 + (nextRng % 5) * 20;
        nextPlayers = nextPlayers.map((p, idx) =>
          idx === nextIndex ? { ...p, cash: p.cash + goldFound } : p,
        );
        logs.push(`【きまぐれラック】${activeP.name}は道端でキラキラした金貨 ${goldFound}G を拾った！`);
      } else if (bonusPick.value === 2) {
        const effMax = getEffectiveStats(activeP).maxHp;
        nextPlayers = nextPlayers.map((p, idx) =>
          idx === nextIndex ? { ...p, stats: { ...p.stats, hp: effMax } } : p,
        );
        logs.push(`【きまぐれラック】${activeP.name}はお昼寝でHPが全回復した！`);
      } else {
        nextPlayers = nextPlayers.map((p, idx) =>
          idx === nextIndex ? { ...p, exp: p.exp + 35 } : p,
        );
        logs.push(`【きまぐれラック】${activeP.name}は不思議なひらめきで +35EXP を得た！`);
      }
    }
  }

  let nextFieldBoss = state.fieldBoss ?? null;
  let bossLeaveBanner: string | null = null;
  if (roundAdvanced) {
    if (!nextFieldBoss && nextTurn >= 6) {
      const spawnRoll = randInt(nextRng, 1, 100);
      nextRng = spawnRoll.nextState;
      if (spawnRoll.value <= 20) {
        const candidateTiles = state.tileOrder.filter((tid) => state.tiles[tid].type !== 'BANK');
        if (candidateTiles.length > 0) {
          const tilePick = pickOne(nextRng, candidateTiles);
          nextRng = tilePick.nextState;
          const bossPick = pickOne(nextRng, FIELD_BOSSES);
          nextRng = bossPick.nextState;
          const quotePick = pickOne(nextRng, bossPick.value.spawnQuotes);
          nextRng = quotePick.nextState;
          const era = getBattleEra({
            ...state,
            turn: nextTurn,
            players: nextPlayers,
            tiles: nextTiles,
            areas: nextAreas,
          });
          const b = bossPick.value;
          const scaledStats = {
            maxHp: Math.round(b.baseStats.maxHp * era.statMult),
            hp: Math.round(b.baseStats.maxHp * era.statMult),
            at: Math.round(b.baseStats.at * era.statMult),
            df: Math.round(b.baseStats.df * era.statMult),
            mg: Math.round(b.baseStats.mg * era.statMult),
            sp: Math.round(b.baseStats.sp * era.statMult),
          };
          nextFieldBoss = {
            bossId: b.id,
            name: b.name,
            title: b.title,
            tribe: b.tribe,
            spriteDefId: b.spriteDefId,
            tileId: tilePick.value,
            turnsActive: 0,
            stats: scaledStats,
            rewardGold: Math.round(b.rewardGold * era.goldRewardMult),
            rewardExp: Math.round(b.rewardExp * era.rewardMult),
            preferredCommands: [...b.preferredCommands],
            lastSpeech: quotePick.value,
          };
          const spawnTile = nextTiles[tilePick.value];
          events.push({
            id: `evt_${state.seq}_fb_spawn_${b.id}`,
            type: 'FIELD_BOSS_SPAWN',
            title: `👑 フィールドボス「${b.name}」出現！`,
            detail: `${spawnTile?.name ?? '盤面'} に降臨！ ${quotePick.value}`,
            actorId: activeP.id,
            accentColor: '#ef4444',
            isCutin: true,
            tileId: tilePick.value,
            bossId: b.id,
            bossName: b.name,
            bossSpriteDefId: b.spriteDefId,
          });
          logs.push(`【BOSS出現】${spawnTile?.name ?? ''}に${b.name}が現れた！ ${quotePick.value}`);
        }
      }
    } else if (nextFieldBoss) {
      const def = FIELD_BOSSES.find((b) => b.id === nextFieldBoss!.bossId);
      const nextActiveTurns = nextFieldBoss.turnsActive + 1;
      const leaveRoll = randInt(nextRng, 1, 100);
      nextRng = leaveRoll.nextState;
      if (nextActiveTurns >= 3 && leaveRoll.value <= 40) {
        const leavePool = def?.leaveQuotes?.length ? def.leaveQuotes : [`「興が冷めた…また相まみえよう！」`];
        const leavePick = pickOne(nextRng, leavePool);
        nextRng = leavePick.nextState;
        const leaveMsg = leavePick.value;
        events.push({
          id: `evt_${state.seq}_fb_leave`,
          type: 'FIELD_BOSS_LEAVE',
          title: `💨 ${nextFieldBoss.name} が捨て台詞を残して帰還！`,
          detail: leaveMsg,
          actorId: activeP.id,
          accentColor: '#6366f1',
          isCutin: true,
          tileId: nextFieldBoss.tileId,
          bossId: nextFieldBoss.bossId,
          bossName: nextFieldBoss.name,
          bossSpriteDefId: nextFieldBoss.spriteDefId,
          impactLines: [`${nextFieldBoss.name} は戦場を去った！`],
        });
        logs.push(`【BOSS帰還】${nextFieldBoss.name}：「${leaveMsg}」 戦場を去った！`);
        bossLeaveBanner = `💨 ${nextFieldBoss.name}：「${leaveMsg}」`;
        nextFieldBoss = null;
      } else if (def) {
        const actPick = pickOne(nextRng, def.actionQuotes);
        nextRng = actPick.nextState;
        const chosenAct = actPick.value;
        const bossImpacts: string[] = [];
        const bossPlayerImpacts: { playerId: string; text: string; color: string }[] = [];
        if (chosenAct.effect === 'DAMAGE_ALL') {
          const dmgRoll = randInt(nextRng, 12, 18);
          nextRng = dmgRoll.nextState;
          nextPlayers = nextPlayers.map((p) => {
            if (p.isEliminated) return p;
            const nextHp = Math.max(1, p.stats.hp - dmgRoll.value);
            bossImpacts.push(`${p.name}: HP -${dmgRoll.value} (残${nextHp})`);
            bossPlayerImpacts.push({
              playerId: p.id,
              text: `🔥 -${dmgRoll.value} HP`,
              color: '#f87171',
            });
            return { ...p, stats: { ...p.stats, hp: nextHp } };
          });
        } else if (chosenAct.effect === 'CURSE_SHOP') {
          const ownedIds = state.tileOrder.filter(
            (tid) => nextTiles[tid].ownerId && nextTiles[tid].type === 'SHOP',
          );
          if (ownedIds.length > 0) {
            const tp = pickOne(nextRng, ownedIds);
            nextRng = tp.nextState;
            const targetShop = nextTiles[tp.value];
            const ownerP = nextPlayers.find((p) => p.id === targetShop.ownerId);
            const tempState: GameState = { ...state, players: nextPlayers, tiles: nextTiles, logs };
            const curseRes = tryApplyCurseToTile(tempState, tp.value, 2, nextRng, events);
            nextRng = curseRes.rngState;
            nextTiles[tp.value] = curseRes.state.tiles[tp.value];
            if (curseRes.state.logs.length > logs.length) {
              logs.push(...curseRes.state.logs.slice(logs.length));
            }
            if (curseRes.applied) {
              cursedChanged = true;
              bossImpacts.push(`「${targetShop.name}」(${ownerP?.name ?? ''}): 2ターン呪い`);
              if (ownerP) {
                bossPlayerImpacts.push({ playerId: ownerP.id, text: `店舗呪い`, color: '#c084fc' });
              }
            } else if (curseRes.blockedByKnight) {
              bossImpacts.push(`「${targetShop.name}」: ナイトの加護で呪い無効`);
            }
          } else {
            bossImpacts.push('対象店舗なし (不発)');
          }
        } else if (chosenAct.effect === 'STOCK_SHAKE' && state.areaOrder.length > 0) {
          const ap = pickOne(nextRng, state.areaOrder);
          nextRng = ap.nextState;
          const deltaPick = pickOne(nextRng, [-4, -3, 3, 4]);
          nextRng = deltaPick.nextState;
          const aid = ap.value;
          nextAreas[aid] = { ...nextAreas[aid], eventDelta: nextAreas[aid].eventDelta + deltaPick.value };
          bossImpacts.push(
            `「${nextAreas[aid].name}」株価 ${deltaPick.value > 0 ? `+${deltaPick.value}G` : `${deltaPick.value}G`}`,
          );
        } else if (chosenAct.effect === 'DRAIN_GOLD') {
          nextPlayers = nextPlayers.map((p) => {
            if (p.isEliminated) return p;
            const cut = Math.min(Math.max(0, p.cash), 90);
            bossImpacts.push(`${p.name}: -${cut}G`);
            bossPlayerImpacts.push({ playerId: p.id, text: `💸 -${cut}G`, color: '#fbbf24' });
            return { ...p, cash: p.cash - cut };
          });
        }
        nextFieldBoss = {
          ...nextFieldBoss,
          turnsActive: nextActiveTurns,
          lastSpeech: chosenAct.quote,
        };
        events.push({
          id: `evt_${state.seq}_fb_act`,
          type: 'FIELD_BOSS_ACTION',
          title: `👑 ${nextFieldBoss.name} の妨害！`,
          detail: chosenAct.quote,
          actorId: activeP.id,
          accentColor: '#dc2626',
          isCutin: true,
          tileId: nextFieldBoss.tileId,
          bossId: nextFieldBoss.bossId,
          bossName: nextFieldBoss.name,
          bossSpriteDefId: nextFieldBoss.spriteDefId,
          impactLines: bossImpacts.length > 0 ? bossImpacts : undefined,
          affectedPlayerImpacts: bossPlayerImpacts.length > 0 ? bossPlayerImpacts : undefined,
        });
        logs.push(
          `【BOSS妨害】${nextFieldBoss.name}: ${chosenAct.quote}${bossImpacts.length > 0 ? ` [${bossImpacts.join(' / ')}]` : ''}`,
        );
      }
    }
  }

  let nextState: GameState = {
    ...state,
    rngState: nextRng,
    turn: nextTurn,
    currentPlayerIndex: nextIndex,
    players: nextPlayers,
    tiles: nextTiles,
    areas: nextAreas,
    fieldBoss: nextFieldBoss,
    logs,
    lastBannerText: bossLeaveBanner ?? `${activeP.name} のターン！ サイコロを振ろう`,
    rolledDice: null,
    stepMove: null,
    bankPass: null,
    pendingShop: null,
    pendingVacantTileId: null,
    pendingEquipShopType: null,
    pendingChanceCard: null,
    treasure: null,
    casino: null,
    battle: null,
    battleResult: null,
    pvpRewardWinnerId: null,
    pvpRewardLoserId: null,
    pvpRewardSummary: null,
    negotiation: null,
    liquidation: null,
    auction: null,
    darkLordOfferPlayerId: null,
  };

  if (cursedChanged || roundAdvanced) {
    nextState = { ...nextState, areas: recalculateAllAreas(nextState) };
  }
  if (roundAdvanced) {
    nextState = recordNetWorthSnapshot(nextState);
  }

  if (shouldOfferDarkLord(nextState, activeP.id)) {
    return {
      ...nextState,
      phase: 'DARK_LORD_OFFER',
      darkLordOfferPlayerId: activeP.id,
      lastBannerText: `😈 ${activeP.name} に漆黒の契約者が現れた！`,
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

  // 0. フィールドボス滞在マスにピッタリ止まったらボス戦！
  if (state.fieldBoss && state.fieldBoss.tileId === tileId) {
    return initFieldBossBattle(state, playerId, events);
  }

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
      const battled = initPvpBattle(state, playerId, rival.id, events);
      return {
        ...battled,
        lastBannerText: `⚔️ ${player.name} と ${rival.name} が直接対決！`,
      };
    }
  }

  // 2. マス種別処理
  switch (tile.type) {
    case 'BANK': {
      const effMax = getEffectiveStats(player).maxHp;
      return {
        ...state,
        players: state.players.map((p) =>
          p.id === playerId ? { ...p, stats: { ...p.stats, hp: effMax } } : p,
        ),
        lastBannerText: `🏦 ${player.name} は銀行でHP全回復！`,
        logs: [...state.logs, `${player.name}は銀行にぴったり止まり、HPが全回復した！`],
        phase: 'TURN_END',
      };
    }

    case 'SHOP': {
      if (tile.raidedMonsterTier) {
        const battled = initMonsterBattle(state, playerId, tile.raidedMonsterTier, events);
        return {
          ...battled,
          lastBannerText: `👹 「${tile.name}」を占拠中の魔物と遭遇！`,
        };
      }
      if (!tile.ownerId) {
        return {
          ...state,
          phase: 'SHOP_ACTION',
          lastBannerText: `🏪 ${player.name} は空き店舗「${tile.name}」に到着！`,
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
            lastBannerText: `🏪 「${tile.name}」はこれ以上増資できない`,
            logs: [...state.logs, `「${tile.name}」は現在これ以上増資できない。`],
            phase: 'TURN_END',
          };
        }
        return {
          ...state,
          phase: 'SHOP_ACTION',
          lastBannerText: `🏗 ${player.name} は自分のお店「${tile.name}」に到着！増資チャンス`,
          pendingShop: {
            tileId: tile.id,
            mode: 'INVEST_OWN',
            feePaid: 0,
            maxInvestAmount: maxInv,
            buyoutCost: 0,
          },
        };
      }

      const fee = getShopFee(state, tile, player.cash, player);
      const owner = state.players.find((p) => p.id === tile.ownerId);
      if (fee === 0) {
        return {
          ...state,
          lastBannerText: `🌴 ${owner?.name ?? '相手'}は休業中！買い物料は0G`,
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
        tile.areaId ?? null,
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
        floatingText: `-${fee}G`,
        tileId: tile.id,
        impactLines: [
          `${player.name} -${fee}G`,
          ...(owner ? [`${owner.name} +${fee}G`] : []),
        ],
        affectedPlayerImpacts: [
          { playerId, text: `-${fee}G 買い物料`, color: '#f43f5e' },
          ...(owner ? [{ playerId: owner.id, text: `+${fee}G 売上`, color: '#10b981' }] : []),
        ],
      });
      nextState = {
        ...nextState,
        lastBannerText: `💸 ${player.name} が「${tile.name}」で ${fee}G 支払い！`,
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
          lastBannerText: `🏗 ${player.name} は空き地に到着！施設を建てよう`,
        };
      }
      if (tile.ownerId === playerId) {
        if (tile.facilityType === 'ARCANE_TOWER') {
          const effMax = getEffectiveStats(player).maxHp;
          const nextTiles = { ...state.tiles };
          for (const tid of state.tileOrder) {
            if (
              nextTiles[tid].ownerId === playerId &&
              ((nextTiles[tid].cursedTurns ?? 0) > 0 || nextTiles[tid].raidedMonsterTier)
            ) {
              nextTiles[tid] = { ...nextTiles[tid], cursedTurns: 0, raidedMonsterTier: null };
            }
          }
          let nextState: GameState = {
            ...state,
            tiles: nextTiles,
            players: state.players.map((p) =>
              p.id === playerId ? { ...p, stats: { ...p.stats, hp: effMax } } : p,
            ),
            lastBannerText: `${player.name} は魔導塔で全回復＆呪い・魔物浄化！`,
            logs: [...state.logs, `${player.name}は自分の魔導塔でHP全回復＆呪い・駐留魔物を浄化した！`],
            phase: 'TURN_END',
          };
          nextState = { ...nextState, areas: recalculateAllAreas(nextState) };
          return nextState;
        }
        if (tile.facilityType === 'GUILD_BRANCH') {
          return {
            ...state,
            phase: 'PASSING_BANK',
            lastBannerText: `🛡 ${player.name} はギルド支部に到着！株購入・増資・転職が可能`,
            bankPass: {
              salaryPaid: 0,
              expGained: 0,
              completedLap: false,
              isStoppedOnBank: true,
              canBuyStock: true,
              canChangeJob: true,
              canInvestOwnShop: true,
              canBuyEquipment: true,
              hasBankInvested: false,
              remainingSteps: 0,
            },
            logs: [...state.logs, `${player.name}はギルド支部に到着！株購入と転職が可能です。`],
          };
        }
        return {
          ...state,
          lastBannerText: `🏠 ${player.name} は自分の施設に到着`,
          logs: [...state.logs, `${player.name}は自分の施設「${tile.name}」に到着した。`],
          phase: 'TURN_END',
        };
      }

      const fee = getShopFee(state, tile, player.cash, player);
      let nextState = state;
      const facOwner = state.players.find((p) => p.id === tile.ownerId);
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
        events.push({
          id: `evt_${state.seq}_vacant_fee`,
          type: 'SHOP_PAID',
          title: `施設利用料 ${fee}G 支払い`,
          detail: `${player.name} → ${facOwner?.name ?? ''}（${tile.name}）`,
          actorId: playerId,
          targetId: tile.ownerId,
          accentColor: '#ef4444',
          floatingText: `-${fee}G`,
          tileId: tile.id,
          impactLines: [
            `${player.name} -${fee}G`,
            ...(facOwner ? [`${facOwner.name} +${fee}G`] : []),
          ],
          affectedPlayerImpacts: [
            { playerId, text: `-${fee}G 施設料`, color: '#f43f5e' },
            ...(facOwner
              ? [{ playerId: facOwner.id, text: `+${fee}G 収入`, color: '#10b981' }]
              : []),
          ],
        });
        nextState = {
          ...nextState,
          lastBannerText: `💸 ${player.name} が施設料 ${fee}G を支払い！`,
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
        lastBannerText: `📈 ${player.name} は証券取引所に到着！株を購入しよう`,
        bankPass: {
          salaryPaid: 0,
          expGained: 0,
          completedLap: false,
          isStoppedOnBank: true,
          canBuyStock: true,
          canChangeJob: false,
          canInvestOwnShop: false,
          canBuyEquipment: false,
          hasBankInvested: false,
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
        tileId: tile.id,
        impactLines: [cardPick.value.title],
      });
      return {
        ...state,
        rngState: cardPick.nextState,
        phase: 'CHANCE_EVENT',
        pendingChanceCard: cardPick.value,
        lastBannerText: `🃏 ${player.name} がチャンスカードを引いた！`,
      };
    }

    case 'CASINO': {
      return {
        ...state,
        phase: 'CASINO',
        casino: startCasinoSession(playerId),
        lastBannerText: `🎰 ${player.name} がカジノに挑戦！`,
        logs: [...state.logs, `${player.name}はカジノにやってきた！`],
      };
    }

    case 'MONSTER': {
      const battled = initMonsterBattle(state, playerId, tile.monsterTier ?? 1, events);
      return {
        ...battled,
        lastBannerText:
          battled.phase === 'BATTLE'
            ? `⚔️ ${player.name} がモンスターと遭遇！`
            : battled.lastBannerText,
      };
    }

    case 'TREASURE': {
      const rolled = rollRandomTreasure(state, playerId);
      const nextState: GameState = {
        ...state,
        rngState: rolled.nextRng,
        phase: 'TREASURE_EVENT',
        treasure: rolled.treasure,
        lastBannerText: `🎁 ${player.name} が宝箱を見つけた！`,
        logs: [...state.logs, `${player.name}は宝箱を見つけた！（${rolled.treasure.headline}）`],
      };
      events.push({
        id: `evt_${state.seq}_treasure`,
        type: 'INFO',
        title: '宝箱発見！',
        detail: `${player.name}: ${rolled.treasure.headline}`,
        actorId: playerId,
        floatingText: '🎁 宝箱!',
        tileId: tile.id,
      });
      return nextState;
    }

    case 'ARMORY':
    case 'ARCANE_SHOP': {
      return {
        ...state,
        phase: 'EQUIPMENT_SHOP',
        pendingEquipShopType: tile.type,
        lastBannerText: `🗡 ${player.name} が「${tile.name}」に入店！`,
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
        lastBannerText: `🌴 ${player.name} は休日でリフレッシュ！ (+150G & 全回復)`,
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

  // 競売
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
          floatingText: `落札 -${nextAuc.currentBid}G`,
          tileId: tile.id,
        });
        let settled: GameState = {
          ...state,
          seq: state.seq + 1,
          players: nextPlayers,
          tiles: nextTiles,
          auction: null,
          logs: [...logs, `【落札】${winner.name}が「${tile.name}」を ${nextAuc.currentBid}G で手に入れた！`],
        };
        settled = { ...settled, areas: recalculateAllAreas(settled) };
        checkAndEmitMonopoly(settled, tile.areaId, winner.id, events);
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

  // 交渉応答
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
          lastBannerText: '🤝 トレード交渉が成立した！',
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
        lastBannerText: '交渉は不成立に終わった…',
        logs: [...state.logs, `交渉は不成立に終わった。`],
      },
      events,
    };
  }

  // バトル防衛コマンド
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

  // バトル攻撃コマンド
  if (action.type === 'BATTLE_ATTACK_CMD') {
    if (state.phase !== 'BATTLE' || !state.battle || state.battle.pendingAtkCmd) {
      return { state, events };
    }
    const atkActorId =
      state.battle.currentAttackerSide === 'A'
        ? state.battle.attackerId
        : state.battle.defenderId;
    if (action.playerId !== atkActorId) return { state, events };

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

  if (action.type === 'ACK_BATTLE_RESULT') {
    if (state.phase !== 'BATTLE_RESULT' || !state.battleResult) return { state, events };
    if (action.playerId !== state.battleResult.ackPlayerId) return { state, events };

    const res = state.battleResult;
    const base: GameState = { ...state, battleResult: null };
    if (res.isPvp && !res.endedByFlee && res.winnerId && res.loserId) {
      return {
        state: {
          ...base,
          seq: state.seq + 1,
          phase: 'PVP_REWARD',
          pvpRewardWinnerId: res.winnerId,
          pvpRewardLoserId: res.loserId,
          lastBannerText: `🏆 ${res.winnerName} が戦利品を選択中…`,
        },
        events,
      };
    }
    const done = advanceTurn(base, events);
    return { state: { ...done, seq: state.seq + 1 }, events };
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
        stealSlot: action.stealSlot,
        equipStolen: action.equipStolen,
      },
      events,
    );
    if (nextState.phase === 'TURN_END') {
      nextState = advanceTurn(nextState, events);
    }
    return { state: { ...nextState, seq: state.seq + 1 }, events };
  }

  if (action.type === 'ACK_PVP_REWARD_RESULT') {
    if (state.phase !== 'PVP_REWARD_RESULT' || !state.pvpRewardSummary) {
      return { state, events };
    }
    if (action.playerId !== state.pvpRewardSummary.ackPlayerId) return { state, events };
    const done = advanceTurn({ ...state, pvpRewardSummary: null }, events);
    return { state: { ...done, seq: state.seq + 1 }, events };
  }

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
        state: {
          ...nextState,
          seq: state.seq + 1,
          phase: 'PRE_ROLL',
          lastBannerText: `${currentPlayer.name} のターン！ サイコロを振ろう`,
        },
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
          lastBannerText: `🤝 ${currentPlayer.name} がトレード交渉を提案！`,
          logs: [...state.logs, `${currentPlayer.name}がトレード交渉を提案した！`],
        },
        events,
      };
    }

    case 'USE_FIELD_SPELL': {
      if (state.phase !== 'PRE_ROLL') return { state, events };
      const spell = ITEM_BY_ID[action.spellId];
      const nextState = useFieldSpell(
        state,
        action.playerId,
        action.spellId,
        action.targetPlayerId,
        action.targetTileId,
        action.targetAreaId,
        events,
      );
      if (
        spell?.kind === 'FIELD_SPELL' &&
        spell.effect === 'WARP_TO_SHOP' &&
        action.targetTileId &&
        nextState.players.find((p) => p.id === action.playerId)?.positionTileId ===
          action.targetTileId
      ) {
        let landed = resolveLandingTile(nextState, action.playerId, action.targetTileId, events);
        if (landed.phase === 'TURN_END') landed = advanceTurn(landed, events);
        return { state: { ...landed, seq: state.seq + 1 }, events };
      }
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
      if (item?.kind === 'FIELD_ITEM' && item.effect === 'WARP_ANY_SHOP' && action.targetTileId) {
        let landed = resolveLandingTile(nextState, action.playerId, action.targetTileId, events);
        if (landed.phase === 'TURN_END') landed = advanceTurn(landed, events);
        return { state: { ...landed, seq: state.seq + 1 }, events };
      }
      return { state: { ...nextState, seq: state.seq + 1 }, events };
    }

    case 'USE_DARK_LORD_POWER': {
      const usesLeft =
        currentPlayer.darkLordPowerUsesLeft ?? (currentPlayer.darkLordPowerUsed ? 0 : 2);
      if (
        state.phase !== 'PRE_ROLL' ||
        currentPlayer.darkLordTurns <= 0 ||
        usesLeft <= 0
      ) {
        return { state, events };
      }
      const nextUses = usesLeft - 1;
      const nextUsedFlag = nextUses <= 0;
      const impactLines: string[] = [];
      const affectedPlayerImpacts: { playerId: string; text: string; color: string }[] = [];

      if (action.power === 'CATASTROPHE') {
        const targetAreaId =
          action.targetAreaId ??
          state.areaOrder.find((aid) =>
            state.areas[aid].tileIds.some((tid) => {
              const o = state.tiles[tid].ownerId;
              return o && o !== currentPlayer.id;
            }),
          ) ??
          state.areaOrder[0];
        const area = targetAreaId ? state.areas[targetAreaId] : undefined;
        if (!area) return { state, events };
        let workingState: GameState = {
          ...state,
          players: state.players.map((p) =>
            p.id === currentPlayer.id
              ? { ...p, darkLordPowerUsesLeft: nextUses, darkLordPowerUsed: nextUsedFlag }
              : p,
          ),
        };
        let workingRng = state.rngState;
        let cursedCount = 0;
        let blockedCount = 0;
        for (const tid of area.tileIds) {
          if (workingState.tiles[tid].ownerId && workingState.tiles[tid].ownerId !== currentPlayer.id) {
            const res = tryApplyCurseToTile(workingState, tid, 3, workingRng, events);
            workingState = res.state;
            workingRng = res.rngState;
            if (res.applied) cursedCount += 1;
            if (res.blockedByKnight) blockedCount += 1;
          }
        }
        impactLines.push(`「${area.name}」の他家店舗 ${cursedCount}軒に3Tの呪い`);
        if (blockedCount > 0) {
          impactLines.push(`ナイトの加護で ${blockedCount}軒の呪いを無効化`);
        }
        let nextState: GameState = {
          ...workingState,
          rngState: workingRng,
          lastBannerText: `カタストロフィ！「${area.name}」の店舗が呪われた！(残${nextUses}回)`,
          logs: [
            ...workingState.logs,
            `【魔王奥義 (残${nextUses}回)】${currentPlayer.name}のカタストロフィ！ 「${area.name}」のライバル店舗(${cursedCount}軒)に呪いが降り注いだ！`,
          ],
        };
        nextState = { ...nextState, areas: recalculateAllAreas(nextState) };
        events.push({
          id: `evt_${state.seq}_dl_catastrophe`,
          type: 'SPELL_CAST',
          title: `魔王奥義【カタストロフィ】`,
          detail: `${area.name} が闇の呪いに包まれた！（残り使用回数 ${nextUses}/2）`,
          actorId: currentPlayer.id,
          accentColor: '#9333ea',
          isCutin: true,
          impactLines,
        });
        return { state: { ...nextState, seq: state.seq + 1 }, events };
      }

      if (action.power === 'ABYSS_DRAIN') {
        let gained = 0;
        const nextPlayers = state.players.map((p) => {
          if (p.id === currentPlayer.id || p.isEliminated) return p;
          const cut = Math.min(500, Math.floor(p.cash * 0.06));
          gained += cut;
          impactLines.push(`${p.name}: -${cut}G`);
          affectedPlayerImpacts.push({ playerId: p.id, text: `💸 -${cut}G`, color: '#f87171' });
          return { ...p, cash: p.cash - cut };
        });
        impactLines.push(`${currentPlayer.name}: +${gained}G 吸収`);
        affectedPlayerImpacts.push({ playerId: currentPlayer.id, text: `💰 +${gained}G`, color: '#fbbf24' });
        const finalPlayers = nextPlayers.map((p) =>
          p.id === currentPlayer.id
            ? {
                ...p,
                cash: p.cash + gained,
                darkLordPowerUsesLeft: nextUses,
                darkLordPowerUsed: nextUsedFlag,
              }
            : p,
        );
        events.push({
          id: `evt_${state.seq}_dl_drain`,
          type: 'SPELL_CAST',
          title: `魔王のわざ【やみのいぶき】`,
          detail: `全員から合計 ${gained}G を吸い取った！（残り使用回数 ${nextUses}/2）`,
          actorId: currentPlayer.id,
          accentColor: '#9333ea',
          isCutin: true,
          impactLines,
          affectedPlayerImpacts,
        });
        return {
          state: {
            ...state,
            seq: state.seq + 1,
            players: finalPlayers,
            lastBannerText: `😈 やみのいぶき！全員から ${gained}G を奪った！`,
            logs: [
              ...state.logs,
              `【魔王のわざ (残${nextUses}回)】${currentPlayer.name}が全員から合計 ${gained}G を吸い取った！`,
            ],
          },
          events,
        };
      }

      if (action.power === 'MONSTER_RAID') {
        const rivalShops = state.tileOrder
          .map((tid) => state.tiles[tid])
          .filter((t) => t.type === 'SHOP' && t.ownerId && t.ownerId !== currentPlayer.id)
          .sort((a, b) => (b.shopValue ?? b.basePrice ?? 250) - (a.shopValue ?? a.basePrice ?? 250));
        const targetTile =
          (action.targetTileId ? state.tiles[action.targetTileId] : null) ?? rivalShops[0] ?? null;
        if (
          !targetTile ||
          targetTile.type !== 'SHOP' ||
          !targetTile.ownerId ||
          targetTile.ownerId === currentPlayer.id
        ) {
          return { state, events };
        }
        const prevOwner = state.players.find((p) => p.id === targetTile.ownerId);
        const prevValue = targetTile.shopValue ?? targetTile.basePrice ?? 250;
        const reducedValue = Math.max(100, Math.floor(prevValue * 0.75));
        let nextState: GameState = {
          ...state,
          tiles: {
            ...state.tiles,
            [targetTile.id]: {
              ...targetTile,
              shopValue: reducedValue,
              raidedMonsterTier: 2 as const,
            },
          },
          players: state.players.map((p) =>
            p.id === currentPlayer.id
              ? { ...p, darkLordPowerUsesLeft: nextUses, darkLordPowerUsed: nextUsedFlag }
              : p,
          ),
        };
        const curseRes = tryApplyCurseToTile(nextState, targetTile.id, 3, nextState.rngState, events);
        nextState = { ...curseRes.state, rngState: curseRes.rngState };
        impactLines.push(
          `「${targetTile.name}」(${prevOwner?.name ?? ''}): 価値-25%＆魔物駐留${curseRes.applied ? '＆3T呪い' : '（呪いはナイトが防いだ）'}！`,
        );
        if (prevOwner) {
          affectedPlayerImpacts.push({
            playerId: prevOwner.id,
            text: `「${targetTile.name}」強襲`,
            color: '#f87171',
          });
        }
        nextState = {
          ...nextState,
          lastBannerText: `魔物強襲！「${targetTile.name}」の価値が下がり魔物が居座った！`,
          logs: [
            ...nextState.logs,
            `【魔王奥義・魔物強襲 (残${nextUses}回)】${currentPlayer.name}が「${targetTile.name}」に魔物を放ち、店舗価値が ${prevValue}G→${reducedValue}G に低下＆魔物駐留！`,
          ],
        };
        nextState = { ...nextState, areas: recalculateAllAreas(nextState) };
        events.push({
          id: `evt_${state.seq}_dl_raid`,
          type: 'SPELL_CAST',
          title: `魔王奥義【魔物強襲】`,
          detail: `「${targetTile.name}」に強敵を駐留させ店舗価値を-25%した！（残${nextUses}/2）`,
          actorId: currentPlayer.id,
          targetId: prevOwner?.id,
          tileId: targetTile.id,
          accentColor: '#dc2626',
          isCutin: true,
          impactLines,
          affectedPlayerImpacts,
        });
        return { state: { ...nextState, seq: state.seq + 1 }, events };
      }

      if (action.power === 'GRAVITY_PRISON') {
        const nextPlayers = state.players.map((p) => {
          if (p.id === currentPlayer.id) {
            return { ...p, darkLordPowerUsesLeft: nextUses, darkLordPowerUsed: nextUsedFlag };
          }
          if (p.isEliminated) return p;
          const nextHp = Math.max(1, p.stats.hp - 15);
          impactLines.push(`${p.name}: HP -15 (残${nextHp}) ＋ 1T移動制限`);
          affectedPlayerImpacts.push({
            playerId: p.id,
            text: `⛓ 移動制限 & -15HP`,
            color: '#fb923c',
          });
          return {
            ...p,
            diceLimitTurns: Math.max(p.diceLimitTurns, 1),
            stats: { ...p.stats, hp: nextHp },
          };
        });
        events.push({
          id: `evt_${state.seq}_dl_gravity`,
          type: 'SPELL_CAST',
          title: `魔王のわざ【重力獄】`,
          detail: `他プレイヤー全員に15ダメ＆次ターン移動制限(最大3)！（残${nextUses}/2）`,
          actorId: currentPlayer.id,
          accentColor: '#7c3aed',
          isCutin: true,
          impactLines,
          affectedPlayerImpacts,
        });
        return {
          state: {
            ...state,
            seq: state.seq + 1,
            players: nextPlayers,
            lastBannerText: `⛓ 重力獄！ライバル全員が重い重力に縛られた！`,
            logs: [
              ...state.logs,
              `【魔王のわざ (残${nextUses}回)】${currentPlayer.name}の重力獄！ 全ライバルに15ダメージ＋次ターンダイス制限！`,
            ],
          },
          events,
        };
      }

      if (action.power === 'CHAOS_HARASS') {
        let rng = state.rngState;
        const chaosRoll = randInt(rng, 1, 4);
        rng = chaosRoll.nextState;
        let nextTiles = { ...state.tiles };
        let nextAreas = { ...state.areas };
        let nextPlayers = state.players.map((p) =>
          p.id === currentPlayer.id
            ? { ...p, darkLordPowerUsesLeft: nextUses, darkLordPowerUsed: nextUsedFlag }
            : p,
        );
        let chaosDesc = '';

        const rivalShops = state.tileOrder
          .map((tid) => nextTiles[tid])
          .filter((t) => t.type === 'SHOP' && t.ownerId && t.ownerId !== currentPlayer.id);

        if (chaosRoll.value === 1 && rivalShops.length > 0) {
          const picked = pickOne(rng, rivalShops);
          rng = picked.nextState;
          const rt = picked.value;
          const prevOwner = nextPlayers.find((p) => p.id === rt.ownerId);
          nextTiles[rt.id] = {
            ...rt,
            ownerId: null,
            shopValue: rt.basePrice ?? 250,
            cursedTurns: 0,
            raidedMonsterTier: 2,
          };
          chaosDesc = `「${rt.name}」の所有権を吹き飛ばし魔物を配置！`;
          impactLines.push(`「${rt.name}」(${prevOwner?.name ?? ''}): 所有権剥奪＆魔物召喚`);
          if (prevOwner) {
            affectedPlayerImpacts.push({ playerId: prevOwner.id, text: `👹 店舗強奪`, color: '#f87171' });
          }
        } else if (chaosRoll.value === 2 && state.areaOrder.length > 0) {
          const ap = pickOne(rng, state.areaOrder);
          rng = ap.nextState;
          const aid = ap.value;
          nextAreas = {
            ...nextAreas,
            [aid]: { ...nextAreas[aid], eventDelta: nextAreas[aid].eventDelta - 5 },
          };
          chaosDesc = `「${nextAreas[aid].name}」の株価を暴落させた！`;
          impactLines.push(`「${nextAreas[aid].name}」株価 -5G 暴落`);
        } else if (chaosRoll.value === 3) {
          let totalStolen = 0;
          nextPlayers = nextPlayers.map((p) => {
            if (p.id === currentPlayer.id || p.isEliminated) return p;
            const cut = Math.min(Math.max(0, p.cash), 100);
            totalStolen += cut;
            impactLines.push(`${p.name}: -${cut}G 恐慌徴収`);
            affectedPlayerImpacts.push({ playerId: p.id, text: `💸 -${cut}G`, color: '#f87171' });
            return { ...p, cash: p.cash - cut };
          });
          nextPlayers = nextPlayers.map((p) =>
            p.id === currentPlayer.id ? { ...p, cash: p.cash + totalStolen } : p,
          );
          impactLines.push(`${currentPlayer.name}: +${totalStolen}G`);
          affectedPlayerImpacts.push({
            playerId: currentPlayer.id,
            text: `💰 +${totalStolen}G`,
            color: '#fbbf24',
          });
          chaosDesc = `全員から恐怖の年貢 合計${totalStolen}G を奪った！`;
        } else {
          nextPlayers = nextPlayers.map((p) => {
            if (p.id === currentPlayer.id || p.isEliminated) return p;
            impactLines.push(`${p.name}: 1Tダイス制限`);
            affectedPlayerImpacts.push({ playerId: p.id, text: `⛓ 移動制限`, color: '#fb923c' });
            return { ...p, diceLimitTurns: Math.max(p.diceLimitTurns, 1) };
          });
          if (rivalShops.length > 0) {
            const sp = pickOne(rng, rivalShops);
            rng = sp.nextState;
            const curseRes = tryApplyCurseToTile(
              { ...state, tiles: nextTiles, players: nextPlayers, rngState: rng },
              sp.value.id,
              2,
              rng,
              events,
            );
            rng = curseRes.rngState;
            nextTiles = curseRes.state.tiles;
            if (curseRes.applied) {
              impactLines.push(`「${sp.value.name}」: 2Tの呪い`);
            } else if (curseRes.blockedByKnight) {
              impactLines.push(`「${sp.value.name}」: ナイトの加護で呪い無効`);
            }
          }
          chaosDesc = `全員を足止めし、ランダムな店を呪った！`;
        }

        let nextState: GameState = {
          ...state,
          rngState: rng,
          tiles: nextTiles,
          areas: nextAreas,
          players: nextPlayers,
          lastBannerText: `🃏 混沌の悪戯！${chaosDesc}`,
          logs: [
            ...state.logs,
            `【魔王・ランダム嫌がらせ (残${nextUses}回)】${currentPlayer.name}の混沌の悪戯！ ${chaosDesc}`,
          ],
        };
        nextState = { ...nextState, areas: recalculateAllAreas(nextState) };
        events.push({
          id: `evt_${state.seq}_dl_chaos`,
          type: 'SPELL_CAST',
          title: `魔王のわざ【混沌の悪戯】`,
          detail: `${chaosDesc}（残${nextUses}/2）`,
          actorId: currentPlayer.id,
          accentColor: '#e11d48',
          isCutin: true,
          impactLines,
          affectedPlayerImpacts,
        });
        return { state: { ...nextState, seq: state.seq + 1 }, events };
      }

      return { state, events };
    }

    case 'ROLL_DICE': {
      if (state.phase !== 'PRE_ROLL') return { state, events };
      let diceCount = currentPlayer.darkLordTurns > 0 ? 2 : currentPlayer.diceBoostCount;
      let maxRoll: number = state.diceMax;
      if (currentPlayer.diceLimitTurns > 0) {
        diceCount = 1;
        maxRoll = 3;
      }

      let rng = state.rngState;
      const eqWeapon = getWeapon(currentPlayer.weaponId);
      const eqArmor = getArmor(currentPlayer.armorId);
      const diceBonusNotes: string[] = [];

      if (currentPlayer.diceLimitTurns <= 0) {
        if (currentPlayer.jobId === 'DANCER') {
          const dancerChance = Math.min(25, Math.floor(getEffectiveStats(currentPlayer).sp / 2));
          const danceRoll = randInt(rng, 1, 100);
          rng = danceRoll.nextState;
          if (danceRoll.value <= dancerChance) {
            diceCount += 1;
            diceBonusNotes.push('踊り子:ステップ+1個');
          }
        }
        if (eqWeapon?.effect === 'LUCKY_DICE') {
          const lr = randInt(rng, 1, 100);
          rng = lr.nextState;
          if (lr.value <= 25) {
            diceCount += 1;
            diceBonusNotes.push(`${eqWeapon.name}:ダイス+1`);
          }
        }
        if (eqArmor?.effect === 'DICE_BOOTS') {
          const dr = randInt(rng, 1, 100);
          rng = dr.nextState;
          if (dr.value <= 20) {
            diceCount += 1;
            diceBonusNotes.push(`${eqArmor.name}:ダイス+1`);
          }
        }
      }

      let bonusSteps = 0;
      if (eqWeapon?.effect === 'WIND_STEP') {
        const wr = randInt(rng, 1, 100);
        rng = wr.nextState;
        if (wr.value <= 30) {
          bonusSteps = 2;
          diceBonusNotes.push(`${eqWeapon.name}:歩数+2`);
        }
      }

      const rolls: number[] = [];
      for (let i = 0; i < diceCount; i++) {
        if (currentPlayer.fixedMaxDiceTurns > 0) {
          rolls.push(maxRoll);
        } else {
          const r = randInt(rng, 1, maxRoll);
          rng = r.nextState;
          rolls.push(r.value);
        }
      }
      const totalSteps = rolls.reduce((a, b) => a + b, 0) + bonusSteps;
      const diceBonusSuffix =
        diceBonusNotes.length > 0 ? ` (${diceBonusNotes.join('・')}発動!)` : '';
      const validNext = getValidNextTiles(
        state.tiles,
        currentPlayer.positionTileId,
        currentPlayer.prevTileId,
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
          phase: 'MOVING',
          rolledDice: rolls,
          stepMove: {
            remainingSteps: totalSteps,
            validNextTileIds: validNext,
            trail: [currentPlayer.positionTileId],
            awaitingBranchChoice: validNext.length > 1,
          },
          lastBannerText:
            validNext.length > 1
              ? `🧭 ${currentPlayer.name}：出目 ${totalSteps}${diceBonusSuffix}！進む方向を選ぼう`
              : `🎲 ${currentPlayer.name}：出目 ${totalSteps}${diceBonusSuffix}！移動開始`,
          logs: [
            ...state.logs,
            `${currentPlayer.name}がサイコロを振り「${totalSteps}」が出た！${diceBonusSuffix}`,
          ],
        },
        events,
      };
    }

    case 'STEP_FORWARD': {
      if (state.phase !== 'MOVING' || !state.stepMove) return { state, events };
      if (!state.stepMove.validNextTileIds.includes(action.nextTileId)) {
        return { state, events };
      }

      const oldPos = currentPlayer.positionTileId;
      const steppedTile = state.tiles[action.nextTileId];
      if (!steppedTile) return { state, events };

      const remaining = state.stepMove.remainingSteps - 1;
      let finalPos = steppedTile.id;
      let nextPrevTile: string | null = oldPos;
      let trail = [...state.stepMove.trail, steppedTile.id];

      let nextState: GameState = {
        ...state,
        players: state.players.map((p) =>
          p.id === currentPlayer.id
            ? { ...p, positionTileId: finalPos, prevTileId: nextPrevTile }
            : p,
        ),
      };

      events.push({
        id: `evt_${state.seq}_step_${remaining}`,
        type: 'PLAYER_MOVED',
        title: `${steppedTile.name}`,
        detail: `${currentPlayer.name} 移動 (残り${remaining}歩)`,
        actorId: currentPlayer.id,
        tileId: steppedTile.id,
      });

      // マーク獲得（通過・停止共通）
      if (steppedTile.type === 'MARK' && steppedTile.mark) {
        const curP = nextState.players.find((p) => p.id === currentPlayer.id)!;
        const isMarkHunter = getWeapon(curP.weaponId)?.effect === 'MARK_HUNTER';
        if (isMarkHunter) {
          nextState = {
            ...nextState,
            players: nextState.players.map((p) =>
              p.id === currentPlayer.id ? { ...p, cash: p.cash + 150 } : p,
            ),
            logs: [
              ...nextState.logs,
              `${currentPlayer.name}は紋章狩りの細剣の効果でマーク通過 +150G を獲得！`,
            ],
          };
        }
        const curPAfter = nextState.players.find((p) => p.id === currentPlayer.id)!;
        if (!curPAfter.marks.includes(steppedTile.mark)) {
          nextState = {
            ...nextState,
            players: nextState.players.map((p) =>
              p.id === currentPlayer.id
                ? { ...p, marks: [...p.marks, steppedTile.mark!] }
                : p,
            ),
            logs: [
              ...nextState.logs,
              `${currentPlayer.name}が「${MARK_SYMBOL[steppedTile.mark]}」のマークを手に入れた！`,
            ],
          };
          events.push({
            id: `evt_${state.seq}_mark_${steppedTile.mark}`,
            type: 'MARK_GAINED',
            title: `マーク獲得！`,
            detail: `${currentPlayer.name}が「${MARK_SYMBOL[steppedTile.mark]}」を獲得！`,
            actorId: currentPlayer.id,
            accentColor: '#3b82f6',
            floatingText: `${MARK_SYMBOL[steppedTile.mark]} GET!`,
            tileId: steppedTile.id,
            impactLines: [`${MARK_SYMBOL[steppedTile.mark]} マーク (${currentPlayer.marks.length + 1}/4)`],
            affectedPlayerImpacts: [
              {
                playerId: currentPlayer.id,
                text: `${MARK_SYMBOL[steppedTile.mark]} マーク獲得`,
                color: '#38bdf8',
              },
            ],
          });
        }
      }

      // ワープ発動（ピッタリ停止時のみ発動・通過時は素通り）
      if (
        remaining === 0 &&
        steppedTile.type === 'WARP' &&
        steppedTile.warpTargetId &&
        nextState.tiles[steppedTile.warpTargetId]
      ) {
        finalPos = steppedTile.warpTargetId;
        nextPrevTile = null;
        trail = [...trail, finalPos];
        nextState = {
          ...nextState,
          players: nextState.players.map((p) =>
            p.id === currentPlayer.id
              ? { ...p, positionTileId: finalPos, prevTileId: null }
              : p,
          ),
          logs: [
            ...nextState.logs,
            `${currentPlayer.name}はワープで「${nextState.tiles[finalPos].name}」へ転移した！`,
          ],
        };
        events.push({
          id: `evt_${state.seq}_warp`,
          type: 'INFO',
          title: 'ワープ！',
          detail: `${nextState.tiles[finalPos].name} へ転移`,
          actorId: currentPlayer.id,
          floatingText: '🌀 ワープ!',
          tileId: finalPos,
        });
      }

      // 他人の関所を通過（remaining > 0）したら通行料徴収（停止時は resolveLandingTile に任せて二重徴収を防止）
      const actualTile = nextState.tiles[finalPos];
      if (
        remaining > 0 &&
        actualTile.type === 'VACANT' &&
        actualTile.facilityType === 'CHECKPOINT' &&
        actualTile.ownerId &&
        actualTile.ownerId !== currentPlayer.id
      ) {
        const owner = nextState.players.find((p) => p.id === actualTile.ownerId);
        const toll = getShopFee(nextState, actualTile, currentPlayer.cash, currentPlayer);
        if (owner && toll > 0) {
          const tollRes = chargeOrLiquidate(
            nextState,
            currentPlayer.id,
            owner.id,
            toll,
            `関所「${actualTile.name}」の通行料`,
            'TURN_END',
          );
          nextState = tollRes.state;
          if (!tollRes.paid) {
            return { state: { ...nextState, seq: state.seq + 1 }, events };
          }
          events.push({
            id: `evt_${state.seq}_toll`,
            type: 'SHOP_PAID',
            title: `関所通行料 ${toll}G`,
            detail: `${currentPlayer.name} → ${owner.name}（${actualTile.name}）`,
            actorId: currentPlayer.id,
            targetId: owner.id,
            accentColor: '#ef4444',
            floatingText: `-${toll}G 関所`,
            tileId: actualTile.id,
            impactLines: [`${currentPlayer.name} -${toll}G`, `${owner.name} +${toll}G`],
            affectedPlayerImpacts: [
              { playerId: currentPlayer.id, text: `-${toll}G 関所`, color: '#f43f5e' },
              { playerId: owner.id, text: `+${toll}G 関所料`, color: '#10b981' },
            ],
          });
          nextState = {
            ...nextState,
            logs: [...nextState.logs, `${currentPlayer.name}は関所通過料 ${toll}G を支払った！`],
          };
        }
      }

      // 銀行を通過または停止したら即座に銀行窓口へ
      if (actualTile.type === 'BANK') {
        const updatedPlayer = nextState.players.find((p) => p.id === currentPlayer.id)!;
        const hasAll4 = updatedPlayer.marks.length >= 4;
        const isStoppedOnBank = remaining === 0;

        let salaryPaid = 0;
        let expGained = 0;
        if (hasAll4) {
          const shopTotal = Object.values(nextState.tiles)
            .filter((t) => t.ownerId === currentPlayer.id)
            .reduce((s, t) => s + (t.shopValue ?? t.basePrice ?? 250), 0);
          const salaryJobBonus =
            (updatedPlayer.jobId === 'LIQUID_METAL_SLIME'
              ? 1.1
              : updatedPlayer.jobId === 'HERO'
                ? 1.2
                : updatedPlayer.jobId === 'BISHOP'
                  ? 1.15
                  : updatedPlayer.jobId === 'SUPERSTAR'
                    ? 1.1
                    : 1.0) * (hasInheritPassive(updatedPlayer, 'BISHOP') ? 1.08 : 1.0);
          const darkPenalty = updatedPlayer.darkLordTurns > 0 ? 0.75 : 1.0;
          const salaryCrownMult =
            getArmor(updatedPlayer.armorId)?.effect === 'SALARY_CROWN' ? 1.15 : 1.0;
          const alivePlayers = nextState.players.filter((p) => !p.isEliminated);
          const myWorth = calculatePlayerNetWorth(nextState, updatedPlayer.id);
          const myRank =
            1 +
            alivePlayers.filter((p) => calculatePlayerNetWorth(nextState, p.id) > myWorth).length;
          const rubberBandMult =
            myRank <= 1
              ? 1.0
              : myRank >= alivePlayers.length
                ? 1.15
                : myRank === 2
                  ? 1.04
                  : myRank === 3
                    ? 1.08
                    : 1.15;
          salaryPaid = Math.floor(
            (nextState.baseSalary + shopTotal * 0.12 + updatedPlayer.level * 35) *
              salaryJobBonus *
              salaryCrownMult *
              darkPenalty *
              rubberBandMult,
          );
          expGained = 160;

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
            floatingText: `+${salaryPaid}G!`,
            tileId: actualTile.id,
            impactLines: [`収入 +${salaryPaid}G`, `+${expGained} EXP`, '周回達成!'],
            affectedPlayerImpacts: [
              { playerId: currentPlayer.id, text: `給料 +${salaryPaid}G`, color: '#10b981' },
            ],
          });
          nextState = grantExpAndLevelUp(nextState, currentPlayer.id, expGained, events);
        }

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
              state: recordNetWorthSnapshot({
                ...nextState,
                seq: state.seq + 1,
                stepMove: null,
                phase: 'GAME_OVER',
                winnerId: currentPlayer.id,
                lastBannerText: `🏆 ${currentPlayer.name} が目標達成で優勝！！`,
                logs: [
                  ...nextState.logs,
                  `【勝利！】${currentPlayer.name}が目標資産(${nextState.settings.targetNetWorth.toLocaleString()}G)を達成し銀行へ帰還！`,
                ],
              }),
              events,
            };
          }
        }

        const hasOwnShop = Object.values(nextState.tiles).some(
          (t) =>
            t.ownerId === currentPlayer.id &&
            getMaxInvestAmount(nextState, t, currentPlayer.id) > 0,
        );

        const bankCtx: BankPassContext = {
          salaryPaid,
          expGained,
          completedLap: hasAll4,
          isStoppedOnBank,
          canBuyStock: true,
          canChangeJob: true,
          canInvestOwnShop: hasOwnShop,
          canBuyEquipment: true,
          hasBankInvested: false,
          remainingSteps: remaining,
        };

        return {
          state: {
            ...nextState,
            seq: state.seq + 1,
            phase: 'PASSING_BANK',
            stepMove:
              remaining > 0
                ? {
                    remainingSteps: remaining,
                    validNextTileIds: getValidNextTiles(nextState.tiles, finalPos, nextPrevTile),
                    trail,
                    awaitingBranchChoice: false,
                  }
                : null,
            bankPass: bankCtx,
            lastBannerText: `🏦 ${currentPlayer.name} 銀行到着！株・増資・転職・装備の窓口`,
          },
          events,
        };
      }

      // 残り歩数が0なら到着マス処理
      if (remaining <= 0) {
        const cleared: GameState = {
          ...nextState,
          stepMove: null,
          logs: [...nextState.logs, `${currentPlayer.name}は「${actualTile.name}」に到着した。`],
        };
        let landed = resolveLandingTile(cleared, currentPlayer.id, finalPos, events);
        return { state: { ...landed, seq: state.seq + 1 }, events };
      }

      // 残り歩数あり：次の方向を計算
      const validNext = getValidNextTiles(nextState.tiles, finalPos, nextPrevTile);
      const isBranch = validNext.length > 1;
      return {
        state: {
          ...nextState,
          seq: state.seq + 1,
          phase: 'MOVING',
          stepMove: {
            remainingSteps: remaining,
            validNextTileIds: validNext,
            trail,
            awaitingBranchChoice: isBranch,
          },
          lastBannerText: isBranch
            ? `🧭 分岐点！進む方向を選ぼう（残り ${remaining} 歩）`
            : `${currentPlayer.name} 移動中…（残り ${remaining} 歩）`,
        },
        events,
      };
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

    case 'SET_INHERIT_PASSIVES': {
      if (state.phase !== 'PRE_ROLL' && state.phase !== 'PASSING_BANK') {
        return { state, events };
      }
      if (action.playerId !== currentPlayer.id) return { state, events };
      const sanitized = sanitizeInheritPassives(currentPlayer, action.jobIds);
      const prev = currentPlayer.equippedInheritJobIds ?? [];
      const same =
        prev.length === sanitized.length && prev.every((id, i) => id === sanitized[i]);
      if (same) return { state, events };
      const nextPlayers = state.players.map((p) =>
        p.id === currentPlayer.id ? { ...p, equippedInheritJobIds: sanitized } : p,
      );
      return {
        state: {
          ...state,
          seq: state.seq + 1,
          players: nextPlayers,
        },
        events,
      };
    }

    case 'FINISH_BANK_PASS': {
      if (state.phase !== 'PASSING_BANK' || !state.bankPass) return { state, events };
      const rem = state.bankPass.remainingSteps;
      const base: GameState = { ...state, bankPass: null };

      if (rem > 0) {
        const validNext = getValidNextTiles(
          base.tiles,
          currentPlayer.positionTileId,
          currentPlayer.prevTileId,
        );
        return {
          state: {
            ...base,
            seq: state.seq + 1,
            phase: 'MOVING',
            stepMove: {
              remainingSteps: rem,
              validNextTileIds: validNext,
              trail: state.stepMove?.trail ?? [currentPlayer.positionTileId],
              awaitingBranchChoice: validNext.length > 1,
            },
            lastBannerText:
              validNext.length > 1
                ? `🧭 分岐点！進む方向を選ぼう（残り ${rem} 歩）`
                : `${currentPlayer.name} 移動再開（残り ${rem} 歩）`,
          },
          events,
        };
      }

      const curTile = base.tiles[currentPlayer.positionTileId];
      if (curTile?.type === 'BANK') {
        const effMax = getEffectiveStats(currentPlayer).maxHp;
        const healed = {
          ...base,
          players: base.players.map((p) =>
            p.id === currentPlayer.id ? { ...p, stats: { ...p.stats, hp: effMax } } : p,
          ),
          logs: [...base.logs, `${currentPlayer.name}は銀行でHPが全回復した！`],
        };
        return { state: { ...advanceTurn(healed, events), seq: state.seq + 1 }, events };
      }

      return { state: { ...advanceTurn(base, events), seq: state.seq + 1 }, events };
    }

    case 'BUY_SHOP': {
      if (state.phase !== 'SHOP_ACTION' || !state.pendingShop) return { state, events };
      const tile = state.tiles[action.tileId];
      if (!tile || tile.ownerId || tile.id !== state.pendingShop.tileId) {
        return { state, events };
      }
      const price = getShopPurchaseCost(tile, currentPlayer);
      if (currentPlayer.cash < price) return { state, events };

      const baseShopVal = tile.basePrice ?? 250;
      const nextTiles = {
        ...state.tiles,
        [tile.id]: { ...tile, ownerId: currentPlayer.id, shopValue: baseShopVal },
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
        floatingText: `購入 -${price}G`,
        tileId: tile.id,
        impactLines: [`支払 -${price}G`, '店舗獲得!'],
        affectedPlayerImpacts: [
          { playerId: currentPlayer.id, text: `-${price}G 店舗購入`, color: '#10b981' },
        ],
      });

      let updated: GameState = {
        ...state,
        players: nextPlayers,
        tiles: nextTiles,
        pendingShop: null,
        lastBannerText: `🏪 ${currentPlayer.name} は「${tile.name}」を ${price}G で買った！`,
        logs: [...state.logs, `${currentPlayer.name}は「${tile.name}」を ${price}G で購入した！`],
      };
      updated = { ...updated, areas: recalculateAllAreas(updated) };
      checkAndEmitMonopoly(updated, tile.areaId, currentPlayer.id, events);
      updated = grantExpAndLevelUp(updated, currentPlayer.id, 20, events);
      updated = updatePlayerMatchStats(updated, currentPlayer.id, (s) => ({
        ...s,
        shopsBought: s.shopsBought + 1,
      }));
      return { state: { ...updated, phase: 'TURN_END', seq: state.seq + 1 }, events };
    }

    case 'INVEST_SHOP': {
      const inShopPhase = state.phase === 'SHOP_ACTION' && state.pendingShop?.mode === 'INVEST_OWN';
      const inBankPhase =
        state.phase === 'PASSING_BANK' &&
        state.bankPass?.canInvestOwnShop &&
        !state.bankPass.hasBankInvested;

      if (!inShopPhase && !inBankPhase) return { state, events };

      const tile = state.tiles[action.tileId];
      if (!tile || tile.ownerId !== currentPlayer.id) return { state, events };

      if (inShopPhase && state.pendingShop) {
        const landedTile = state.tiles[state.pendingShop.tileId];
        if (landedTile?.areaId && tile.areaId !== landedTile.areaId) return { state, events };
      }

      const maxInv = getMaxInvestAmount(state, tile, currentPlayer.id);
      const investAmt = Math.min(action.amount, maxInv);
      if (investAmt <= 0) return { state, events };

      const cost = getInvestActualCost(investAmt, currentPlayer);
      if (currentPlayer.cash < cost) return { state, events };

      const baseShopVal = tile.basePrice ?? 250;
      const oldShopVal = tile.shopValue ?? baseShopVal;
      const newShopVal = oldShopVal + investAmt;
      const evolvedRoyal =
        oldShopVal < baseShopVal * 2.8 && newShopVal >= baseShopVal * 2.8;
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
        pendingShop: inShopPhase ? null : state.pendingShop,
        bankPass:
          inBankPhase && state.bankPass
            ? { ...state.bankPass, hasBankInvested: true }
            : state.bankPass,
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
        floatingText: `増資 +${investAmt}G!`,
        tileId: tile.id,
        impactLines: [`支払 -${cost}G`, `価値 ${oldShopVal}→${newShopVal}G`, '株価UP!'],
        affectedPlayerImpacts: [
          { playerId: currentPlayer.id, text: `-${cost}G 増資(${oldShopVal}→${newShopVal}G)`, color: '#10b981' },
        ],
      });
      if (evolvedRoyal) {
        events.push({
          id: `evt_${state.seq}_royal_evolve`,
          type: 'SHOP_ROYAL_EVOLVE',
          title: `王宮ショップ進化！！`,
          detail: `${currentPlayer.name}の「${tile.name}」が最高ランクの王宮へ進化した！`,
          actorId: currentPlayer.id,
          accentColor: '#facc15',
          isCutin: !currentPlayer.isCpu,
          tileId: tile.id,
        });
      }
      updatedState = grantExpAndLevelUp(updatedState, currentPlayer.id, 25, events);

      if (inBankPhase) {
        return { state: { ...updatedState, seq: state.seq + 1 }, events };
      }
      return {
        state: {
          ...updatedState,
          phase: 'TURN_END',
          lastBannerText: `🏗 ${currentPlayer.name} が「${tile.name}」に ${investAmt}G 増資！（価値 ${newShopVal}G）`,
          seq: state.seq + 1,
        },
        events,
      };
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

      const prevOwnerName = state.players.find((p) => p.id === prevOwnerId)?.name ?? '';
      events.push({
        id: `evt_${state.seq}_5x`,
        type: 'SHOP_5X_BUYOUT',
        title: `5倍買い成立！！`,
        detail: `${currentPlayer.name}が「${tile.name}」を ${buyoutCost}G で買収！`,
        actorId: currentPlayer.id,
        targetId: prevOwnerId,
        accentColor: '#f59e0b',
        isCutin: true,
        floatingText: '5倍買い!!',
        tileId: tile.id,
        impactLines: [
          `${currentPlayer.name} -${buyoutCost}G`,
          ...(prevOwnerName ? [`${prevOwnerName} +${buyoutCost}G`] : []),
        ],
        affectedPlayerImpacts: [
          { playerId: currentPlayer.id, text: `-${buyoutCost}G 5倍買い!`, color: '#f59e0b' },
          { playerId: prevOwnerId, text: `+${buyoutCost}G 買収売却`, color: '#fbbf24' },
        ],
      });

      let updatedState: GameState = {
        ...state,
        players: nextPlayers,
        tiles: nextTiles,
        pendingShop: null,
        lastBannerText: `🔥 ${currentPlayer.name} が「${tile.name}」を ${buyoutCost}G で5倍買い！`,
        logs: [
          ...state.logs,
          `【5倍買い】${currentPlayer.name}が「${tile.name}」を ${buyoutCost}G で強制買収した！`,
        ],
      };
      updatedState = { ...updatedState, areas: recalculateAllAreas(updatedState) };
      checkAndEmitMonopoly(updatedState, tile.areaId, currentPlayer.id, events);
      updatedState = updatePlayerMatchStats(updatedState, currentPlayer.id, (s) => ({
        ...s,
        shopsBought: s.shopsBought + 1,
      }));
      return { state: { ...updatedState, phase: 'TURN_END', seq: state.seq + 1 }, events };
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
        floatingText: `建築 -${cost}G`,
        tileId: tile.id,
        impactLines: [`建設 -${cost}G`, facName],
        affectedPlayerImpacts: [
          { playerId: currentPlayer.id, text: `-${cost}G ${facName}`, color: currentPlayer.color },
        ],
      });

      let updated: GameState = {
        ...state,
        players: nextPlayers,
        tiles: nextTiles,
        pendingVacantTileId: null,
        lastBannerText: `🏗 ${currentPlayer.name} が「${facName}」を建設した！`,
        logs: [...state.logs, `${currentPlayer.name}は空き地に「${facName}」(${cost}G)を建設した！`],
      };
      updated = grantExpAndLevelUp(updated, currentPlayer.id, 20, events);
      return { state: { ...updated, phase: 'TURN_END', seq: state.seq + 1 }, events };
    }

    case 'SKIP_VACANT_BUILD': {
      if (state.phase !== 'VACANT_BUILD') return { state, events };
      const nextState = advanceTurn({ ...state, pendingVacantTileId: null }, events);
      return { state: { ...nextState, seq: state.seq + 1 }, events };
    }

    case 'BUY_EQUIPMENT': {
      const allowed =
        state.phase === 'EQUIPMENT_SHOP' ||
        (state.phase === 'PASSING_BANK' && state.bankPass?.canBuyEquipment);
      if (!allowed) return { state, events };

      const item = ITEM_BY_ID[action.itemId];
      if (!item || !isShopPurchasable(item)) return { state, events };

      const preview = previewEquipmentPurchase(currentPlayer, item.id);
      if (preview.isAlreadyEquipped) return { state, events };
      if (currentPlayer.cash < preview.netCost) return { state, events };

      const updated = { ...currentPlayer, cash: currentPlayer.cash - preview.netCost };
      const refund = preview.tradeInRefund;

      if (item.kind === 'WEAPON') {
        updated.weaponId = item.id;
      } else if (item.kind === 'ARMOR') {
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

      const nextPlayers = state.players.map((p) => (p.id === updated.id ? updated : p));
      events.push({
        id: `evt_${state.seq}_buy_eq_${item.id}`,
        type: 'INFO',
        title: `武具・魔法購入：${item.name}`,
        detail: `${currentPlayer.name}が「${item.name}」を購入した！`,
        actorId: currentPlayer.id,
        accentColor: '#38bdf8',
        impactLines: [
          `支払 -${preview.netCost}G`,
          ...(refund > 0 ? [`下取り +${refund}G`] : []),
        ],
        affectedPlayerImpacts: [
          { playerId: currentPlayer.id, text: `-${preview.netCost}G ${item.name}`, color: '#38bdf8' },
        ],
      });
      return {
        state: {
          ...state,
          seq: state.seq + 1,
          players: nextPlayers,
          lastBannerText: `🗡 ${currentPlayer.name} が「${item.name}」を購入！(実質 -${preview.netCost}G)`,
          logs: [
            ...state.logs,
            `${currentPlayer.name}は「${item.name}」(${item.price}G)を購入した！${
              refund > 0 ? ` (旧装備下取り +${refund}G / 実質 -${preview.netCost}G)` : ''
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
            nextState = grantExpAndLevelUp(nextState, currentPlayer.id, 100, events);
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
        case 'OPEN_TREASURE': {
          const rolled = rollRandomTreasure({ ...nextState, rngState: rng }, currentPlayer.id);
          return {
            state: {
              ...nextState,
              seq: state.seq + 1,
              rngState: rolled.nextRng,
              logs,
              phase: 'TREASURE_EVENT',
              treasure: rolled.treasure,
              lastBannerText: `🎁 ${currentPlayer.name} が宝箱を開けた！`,
            },
            events,
          };
        }
        case 'INVEST_ALL_OWN_SHOPS': {
          const nextTiles = { ...nextState.tiles };
          let count = 0;
          for (const tid of nextState.tileOrder) {
            const tile = nextTiles[tid];
            if (tile.type === 'SHOP' && tile.ownerId === currentPlayer.id) {
              const curVal = tile.shopValue ?? tile.basePrice ?? 250;
              nextTiles[tid] = { ...tile, shopValue: curVal + card.value };
              count += 1;
            }
          }
          if (count > 0) {
            nextState.tiles = nextTiles;
            nextState.areas = recalculateAllAreas(nextState);
            logs.push(`所有店舗${count}軒の価値がすべて +${card.value}G 上昇した！`);
          } else {
            nextState.players = nextState.players.map((p) =>
              p.id === currentPlayer.id ? { ...p, cash: p.cash + 300 } : p,
            );
            logs.push(`店舗を所有していなかったため、代わりに 300G を受け取った！`);
          }
          break;
        }
        case 'FREE_EMPTY_SHOP': {
          const empties = nextState.tileOrder.filter(
            (tid) => nextState.tiles[tid].type === 'SHOP' && !nextState.tiles[tid].ownerId,
          );
          if (empties.length > 0) {
            const sp = pickOne(rng, empties);
            rng = sp.nextState;
            const tile = nextState.tiles[sp.value];
            nextState.tiles = {
              ...nextState.tiles,
              [tile.id]: { ...tile, ownerId: currentPlayer.id },
            };
            nextState.areas = recalculateAllAreas(nextState);
            checkAndEmitMonopoly(nextState, tile.areaId, currentPlayer.id, events);
            logs.push(`空き店舗「${tile.name}」を無料で獲得した！`);
          } else {
            nextState.players = nextState.players.map((p) =>
              p.id === currentPlayer.id ? { ...p, cash: p.cash + 450 } : p,
            );
            logs.push(`空き店舗がなかったため、代わりに 450G を獲得した！`);
          }
          break;
        }
        case 'DOUBLE_MARK': {
          let marks = [...currentPlayer.marks];
          for (let k = 0; k < 2; k++) {
            const missing = (['SPADE', 'HEART', 'DIAMOND', 'CLUB'] as SuitMark[]).filter(
              (m) => !marks.includes(m),
            );
            if (missing.length > 0) {
              const mp = pickOne(rng, missing);
              rng = mp.nextState;
              marks.push(mp.value);
            }
          }
          nextState.players = nextState.players.map((p) =>
            p.id === currentPlayer.id ? { ...p, marks } : p,
          );
          logs.push(`${currentPlayer.name}はマークを一気に獲得した！（現在 ${marks.length}/4）`);
          break;
        }
        case 'FAVORITE_STOCK_SURGE': {
          let bestArea = nextState.areaOrder[0];
          let bestScore = -1;
          for (const aid of nextState.areaOrder) {
            const held = currentPlayer.stocks[aid] ?? 0;
            const shops = nextState.areas[aid].tileIds.filter(
              (tid) => nextState.tiles[tid].ownerId === currentPlayer.id,
            ).length;
            const score = held * 2 + shops * 5;
            if (score > bestScore) {
              bestScore = score;
              bestArea = aid;
            }
          }
          const area = nextState.areas[bestArea];
          if (area) {
            nextState.areas = {
              ...nextState.areas,
              [area.id]: { ...area, eventDelta: area.eventDelta + card.value },
            };
            nextState.areas = recalculateAllAreas(nextState);
            logs.push(`「${area.name}」の株価が +${card.value}G 大暴騰！`);
          }
          break;
        }
        case 'EVERYONE_PAYS_ME': {
          let totalGift = 0;
          nextState.players = nextState.players.map((p) => {
            if (p.id === currentPlayer.id || p.isEliminated) return p;
            const pay = Math.min(Math.max(0, p.cash), card.value);
            totalGift += pay;
            return { ...p, cash: p.cash - pay };
          });
          nextState.players = nextState.players.map((p) =>
            p.id === currentPlayer.id ? { ...p, cash: p.cash + totalGift } : p,
          );
          logs.push(`他全員から合計 ${totalGift}G のお祝いカンパが集まった！`);
          break;
        }
        case 'LUCKY_GEAR_UPGRADE': {
          const targetTier = currentPlayer.level >= 4 ? 3 : 2;
          const nonShopGears = [...WEAPONS, ...ARMORS].filter(
            (g) => !isShopPurchasable(g) && !g.exclusive && g.tier <= targetTier,
          );
          const gearPool =
            nonShopGears.length > 0
              ? nonShopGears
              : [...WEAPONS, ...ARMORS].filter((g) => g.tier === targetTier);
          if (gearPool.length > 0) {
            const gp = pickOne(rng, gearPool);
            rng = gp.nextState;
            const gear = gp.value;
            let refund = 0;
            nextState.players = nextState.players.map((p) => {
              if (p.id !== currentPlayer.id) return p;
              if (gear.kind === 'WEAPON') {
                if (p.weaponId) refund = Math.floor((ITEM_BY_ID[p.weaponId]?.price ?? 0) * 0.5);
                return { ...p, weaponId: gear.id, cash: p.cash + refund };
              } else {
                if (p.armorId) refund = Math.floor((ITEM_BY_ID[p.armorId]?.price ?? 0) * 0.5);
                return { ...p, armorId: gear.id, cash: p.cash + refund };
              }
            });
            if (!isShopPurchasable(gear)) {
              events.push({
                id: `evt_${state.seq}_chance_rare_gear`,
                type: 'RARE_LOOT',
                title: `伝説の非売品武具を入手！`,
                detail: `${currentPlayer.name}が名工より「${gear.name}」を授かった！`,
                actorId: currentPlayer.id,
                accentColor: '#f59e0b',
                isCutin: !currentPlayer.isCpu,
              });
            }
            logs.push(`伝説鍛冶師から「${gear.name}」が贈呈され装備した！`);
          }
          break;
        }
        case 'TIME_ACCEL': {
          nextState.players = nextState.players.map((p) =>
            p.id === currentPlayer.id
              ? { ...p, diceBoostCount: Math.max(p.diceBoostCount, 2) }
              : p,
          );
          nextState = { ...nextState, rngState: rng, logs };
          nextState = grantExpAndLevelUp(nextState, currentPlayer.id, card.value, events);
          const done = advanceTurn(nextState, events);
          return { state: { ...done, seq: state.seq + 1 }, events };
        }
        case 'ROBIN_HOOD': {
          const active = nextState.players.filter((p) => !p.isEliminated);
          const ranked = active
            .map((p) => ({ p, worth: calculatePlayerNetWorth(nextState, p.id) }))
            .sort((a, b) => b.worth - a.worth);
          const top = ranked[0]?.p;
          const bottom = ranked[ranked.length - 1]?.p;
          if (top && bottom && top.id !== bottom.id) {
            const cut = Math.min(Math.max(0, top.cash), card.value);
            nextState.players = nextState.players.map((p) => {
              if (p.id === top.id) return { ...p, cash: p.cash - cut };
              if (p.id === bottom.id) return { ...p, cash: p.cash + cut };
              return p;
            });
            logs.push(`義賊ロビンが1位 ${top.name} から ${cut}G を奪い、最下位 ${bottom.name} へ贈与した！`);
          }
          break;
        }
        case 'SHUFFLE_ALL_POSITIONS': {
          const active = nextState.players.filter((p) => !p.isEliminated);
          const positions = active.map((p) => p.positionTileId);
          for (let i = positions.length - 1; i > 0; i--) {
            const rp = randInt(rng, 0, i);
            rng = rp.nextState;
            const tmp = positions[i];
            positions[i] = positions[rp.value];
            positions[rp.value] = tmp;
          }
          const posById: Record<string, string> = {};
          active.forEach((p, idx) => {
            posById[p.id] = positions[idx];
          });
          nextState.players = nextState.players.map((p) =>
            posById[p.id] ? { ...p, positionTileId: posById[p.id], prevTileId: null } : p,
          );
          logs.push(`暴風ワープ！ 全プレイヤーの盤面位置がシャッフルされた！`);
          break;
        }
        case 'FORCE_PVP': {
          const rivals = nextState.players.filter(
            (p) =>
              p.id !== currentPlayer.id &&
              !p.isEliminated &&
              p.downTurns === 0 &&
              nextState.tiles[p.positionTileId]?.type !== 'BANK',
          );
          if (rivals.length > 0) {
            const rp = pickOne(rng, rivals);
            rng = rp.nextState;
            const target = rp.value;
            nextState.players = nextState.players.map((p) =>
              p.id === currentPlayer.id
                ? { ...p, positionTileId: target.positionTileId, prevTileId: null }
                : p,
            );
            nextState = { ...nextState, rngState: rng, logs };
            const battled = initPvpBattle(nextState, currentPlayer.id, target.id, events);
            return {
              state: {
                ...battled,
                seq: state.seq + 1,
                lastBannerText: `⚔️ デスマッチ召喚！ ${currentPlayer.name} VS ${target.name}！`,
              },
              events,
            };
          }
          break;
        }
        case 'MARKET_CRASH_ALL': {
          const nextAreas = { ...nextState.areas };
          for (const aid of nextState.areaOrder) {
            nextAreas[aid] = {
              ...nextAreas[aid],
              eventDelta: nextAreas[aid].eventDelta - card.value,
            };
          }
          nextState.areas = nextAreas;
          nextState.areas = recalculateAllAreas(nextState);
          logs.push(`ブラックマンデー発生！ 全エリアの株価が一斉に -${card.value}G 下落！`);
          break;
        }
        case 'WEALTH_TAX': {
          const tax = Math.floor(Math.max(0, currentPlayer.cash) * (card.value / 100));
          nextState.players = nextState.players.map((p) =>
            p.id === currentPlayer.id ? { ...p, cash: p.cash - tax } : p,
          );
          logs.push(`${currentPlayer.name}は王室資産税として ${tax}G を徴収された…。`);
          break;
        }
        case 'PROPERTY_MAINTENANCE': {
          const ownCount = nextState.tileOrder.filter(
            (tid) => nextState.tiles[tid].ownerId === currentPlayer.id,
          ).length;
          const totalCost = Math.min(Math.max(0, currentPlayer.cash), ownCount * card.value);
          nextState.players = nextState.players.map((p) =>
            p.id === currentPlayer.id ? { ...p, cash: p.cash - totalCost } : p,
          );
          logs.push(`税務調査により所有${ownCount}軒分の維持費 ${totalCost}G を支払った…。`);
          break;
        }
        case 'SLIME_MISHAP': {
          const lost = Math.min(Math.max(0, currentPlayer.cash), card.value);
          nextState.players = nextState.players.map((p) =>
            p.id === currentPlayer.id ? { ...p, cash: p.cash - lost } : p,
          );
          const ownShops = nextState.tileOrder.filter(
            (tid) => nextState.tiles[tid].ownerId === currentPlayer.id,
          );
          let cursedMsg = '';
          if (ownShops.length > 0) {
            const sp = pickOne(rng, ownShops);
            rng = sp.nextState;
            const tid = sp.value;
            const curseRes = tryApplyCurseToTile(nextState, tid, 2, rng, events);
            rng = curseRes.rngState;
            nextState = curseRes.state;
            if (curseRes.state.logs.length > logs.length) {
              logs.push(...curseRes.state.logs.slice(logs.length));
            }
            if (curseRes.applied) {
              nextState.areas = recalculateAllAreas(nextState);
              cursedMsg = '、自店も呪われた…';
            } else if (curseRes.blockedByKnight) {
              cursedMsg = '（自店への呪いはナイトの加護で防いだ！）';
            }
          }
          logs.push(`スライムの襲来で ${lost}G を失い${cursedMsg}`);
          break;
        }
        case 'GRAVITY_CURSE': {
          nextState.players = nextState.players.map((p) =>
            p.id === currentPlayer.id
              ? {
                  ...p,
                  diceLimitTurns: Math.max(p.diceLimitTurns, card.value),
                  stats: { ...p.stats, hp: Math.max(1, p.stats.hp - 20) },
                }
              : p,
          );
          logs.push(`${currentPlayer.name}は重力の呪いで HP-20＆${card.value}ターンダイス制限を受けた…。`);
          break;
        }
        case 'SECRET_JOB_DRAGON':
        case 'SECRET_JOB_METAL':
        case 'SECRET_JOB_KILLER_MACHINE': {
          const targetJob: JobId =
            card.effect === 'SECRET_JOB_DRAGON'
              ? 'DRAGON'
              : card.effect === 'SECRET_JOB_KILLER_MACHINE'
                ? 'KILLER_MACHINE'
                : 'LIQUID_METAL_SLIME';
          nextState = { ...nextState, rngState: rng, logs };
          nextState = unlockAndTransformSecretJob(
            nextState,
            currentPlayer.id,
            targetJob,
            events,
            currentPlayer.level >= 5,
          );
          const done = advanceTurn(nextState, events);
          return { state: { ...done, seq: state.seq + 1 }, events };
        }
        case 'TRIPLE_DICE_BLESS': {
          nextState.players = nextState.players.map((p) =>
            p.id === currentPlayer.id
              ? { ...p, diceBoostCount: Math.max(p.diceBoostCount, card.value) }
              : p,
          );
          logs.push(`${currentPlayer.name}は次のターン3連ダイスで移動できる！`);
          break;
        }
        case 'MAX_DICE_BLESS': {
          nextState.players = nextState.players.map((p) =>
            p.id === currentPlayer.id
              ? { ...p, fixedMaxDiceTurns: Math.max(p.fixedMaxDiceTurns, card.value) }
              : p,
          );
          logs.push(`${currentPlayer.name}は次のターン必ずダイス最大値が出る祝福を得た！`);
          break;
        }
        case 'WARP_EMPTY_SHOP': {
          const empties = nextState.tileOrder.filter(
            (tid) => nextState.tiles[tid].type === 'SHOP' && !nextState.tiles[tid].ownerId,
          );
          if (empties.length > 0) {
            const sp = pickOne(rng, empties);
            rng = sp.nextState;
            const targetTile = nextState.tiles[sp.value];
            nextState.players = nextState.players.map((p) =>
              p.id === currentPlayer.id
                ? {
                    ...p,
                    positionTileId: targetTile.id,
                    prevTileId: null,
                    cash: p.cash + card.value,
                  }
                : p,
            );
            logs.push(
              `空き店舗「${targetTile.name}」へワープし、支度金 +${card.value}G を受け取った！`,
            );
          } else {
            nextState.players = nextState.players.map((p) =>
              p.id === currentPlayer.id ? { ...p, cash: p.cash + 400 } : p,
            );
            logs.push(`空き店舗がなかったため、臨時資金 +400G を獲得した！`);
          }
          break;
        }
        case 'LUCKY_ITEM_BUNDLE': {
          const gainedNames: string[] = [];
          let bonusGold = 0;
          let curItems = [...currentPlayer.items];
          for (let k = 0; k < card.value; k++) {
            const picked = pickOne(rng, FIELD_ITEMS);
            rng = picked.nextState;
            if (curItems.length < 8) {
              curItems.push(picked.value.id);
              gainedNames.push(picked.value.name);
            } else {
              const sellVal = Math.floor(picked.value.price * 0.5);
              bonusGold += sellVal;
              gainedNames.push(`${picked.value.name}(換金+${sellVal}G)`);
            }
          }
          nextState.players = nextState.players.map((p) =>
            p.id === currentPlayer.id
              ? { ...p, items: curItems, cash: p.cash + bonusGold }
              : p,
          );
          logs.push(`道具ギフト「${gainedNames.join('・')}」を獲得した！`);
          break;
        }
        case 'ALL_MARKET_BOOM': {
          const nextAreas = { ...nextState.areas };
          for (const aid of nextState.areaOrder) {
            nextAreas[aid] = {
              ...nextAreas[aid],
              eventDelta: nextAreas[aid].eventDelta + card.value,
            };
          }
          nextState.areas = nextAreas;
          nextState.areas = recalculateAllAreas(nextState);
          logs.push(`世界経済大好況！全エリアの株価が一斉に +${card.value}G 上昇！`);
          break;
        }
        case 'FAVORITE_FREE_STOCKS': {
          let bestArea = nextState.areaOrder[0];
          let bestScore = -1;
          for (const aid of nextState.areaOrder) {
            const held = currentPlayer.stocks[aid] ?? 0;
            const shops = nextState.areas[aid].tileIds.filter(
              (tid) => nextState.tiles[tid].ownerId === currentPlayer.id,
            ).length;
            const score = held * 2 + shops * 5;
            if (score > bestScore) {
              bestScore = score;
              bestArea = aid;
            }
          }
          if (bestArea && nextState.areas[bestArea]) {
            nextState.players = nextState.players.map((p) =>
              p.id === currentPlayer.id
                ? {
                    ...p,
                    stocks: {
                      ...p.stocks,
                      [bestArea]: Math.min(99, (p.stocks[bestArea] ?? 0) + card.value),
                    },
                  }
                : p,
            );
            logs.push(`「${nextState.areas[bestArea].name}」の株主優待で +${card.value}株 獲得！`);
          }
          break;
        }
        case 'MINI_SALARY_BONUS': {
          const ownCount = nextState.tileOrder.filter(
            (tid) => nextState.tiles[tid].ownerId === currentPlayer.id,
          ).length;
          const bonus = 350 + ownCount * card.value;
          nextState.players = nextState.players.map((p) =>
            p.id === currentPlayer.id ? { ...p, cash: p.cash + bonus } : p,
          );
          logs.push(`特別ボーナスとして ${bonus}G を受け取った！`);
          break;
        }
        case 'SHOP_FEVER_BONUS': {
          const ownShops = nextState.tileOrder.filter(
            (tid) => nextState.tiles[tid].type === 'SHOP' && nextState.tiles[tid].ownerId === currentPlayer.id,
          );
          if (ownShops.length > 0) {
            const nextTiles = { ...nextState.tiles };
            let remainingPool = [...ownShops];
            const boostedNames: string[] = [];
            for (let k = 0; k < Math.min(2, ownShops.length); k++) {
              const sp = pickOne(rng, remainingPool);
              rng = sp.nextState;
              const tid = sp.value;
              remainingPool = remainingPool.filter((id) => id !== tid);
              const t = nextTiles[tid];
              nextTiles[tid] = {
                ...t,
                shopValue: (t.shopValue ?? t.basePrice ?? 250) + card.value,
              };
              boostedNames.push(t.name);
            }
            nextState.tiles = nextTiles;
            nextState.areas = recalculateAllAreas(nextState);
            logs.push(`「${boostedNames.join('・')}」が繁盛し価値が +${card.value}G 上昇！`);
          } else {
            nextState.players = nextState.players.map((p) =>
              p.id === currentPlayer.id ? { ...p, cash: p.cash + 300 } : p,
            );
            logs.push(`所有店舗がなかったため、代わりに +300G を獲得した！`);
          }
          break;
        }
        case 'CHEAP_INVEST_FEST': {
          nextState.players = nextState.players.map((p) =>
            p.id === currentPlayer.id
              ? { ...p, halfPriceInvestReady: true, cash: p.cash + card.value }
              : p,
          );
          logs.push(`次の増資半額権と +${card.value}G を獲得した！`);
          break;
        }
        case 'DIVIDEND_FESTIVAL': {
          const totalShares = Object.values(currentPlayer.stocks).reduce((s, v) => s + v, 0);
          const payout = Math.max(300, totalShares * card.value);
          nextState.players = nextState.players.map((p) =>
            p.id === currentPlayer.id ? { ...p, cash: p.cash + payout } : p,
          );
          logs.push(`株配当ボーナス祭りで ${payout}G を獲得した！`);
          break;
        }
        case 'RARE_WEAPON_GIFT':
        case 'RARE_ARMOR_GIFT': {
          const wantWeapon = card.effect === 'RARE_WEAPON_GIFT';
          const targetTier = currentPlayer.level >= 4 ? 3 : 2;
          const pool = (wantWeapon ? WEAPONS : ARMORS).filter(
            (g) => !isShopPurchasable(g) && !g.exclusive && g.tier <= targetTier,
          );
          if (pool.length > 0) {
            const gp = pickOne(rng, pool);
            rng = gp.nextState;
            const gear = gp.value;
            let gotCashMsg = '';
            nextState.players = nextState.players.map((p) => {
              if (p.id !== currentPlayer.id) return p;
              const curId = gear.kind === 'WEAPON' ? p.weaponId : p.armorId;
              const curItem = curId ? ITEM_BY_ID[curId] : null;
              if (!curItem || gear.price > curItem.price) {
                const tradeIn = curItem ? Math.floor(curItem.price * 0.5) : 0;
                gotCashMsg = tradeIn > 0 ? `（下取+${tradeIn}G）` : '';
                return gear.kind === 'WEAPON'
                  ? { ...p, weaponId: gear.id, cash: p.cash + tradeIn }
                  : { ...p, armorId: gear.id, cash: p.cash + tradeIn };
              }
              const sellG = Math.floor(gear.price * 0.5);
              gotCashMsg = `（換金+${sellG}G）`;
              return { ...p, cash: p.cash + sellG };
            });
            events.push({
              id: `evt_${state.seq}_chance_rare_gift`,
              type: 'RARE_LOOT',
              title: `激レア武具を入手！`,
              detail: `${currentPlayer.name}が非売品「${gear.name}」を手に入れた！`,
              actorId: currentPlayer.id,
              accentColor: '#f59e0b',
              isCutin: !currentPlayer.isCpu,
            });
            logs.push(`非売品「${gear.name}」を授かった！${gotCashMsg}`);
          }
          break;
        }
        case 'GRAND_TRAINING': {
          nextState.players = nextState.players.map((p) => {
            if (p.id !== currentPlayer.id) return p;
            const boosted: PlayerState = {
              ...p,
              stats: {
                ...p.stats,
                at: p.stats.at + card.value,
                mg: p.stats.mg + card.value,
                sp: p.stats.sp + card.value,
              },
            };
            const effMax = getEffectiveStats(boosted).maxHp;
            return { ...boosted, stats: { ...boosted.stats, hp: effMax } };
          });
          logs.push(`大特訓により AT・MG・SP がそれぞれ +${card.value} 上昇＆HP全回復！`);
          break;
        }
        case 'HOLY_BARRIER_GIFT': {
          nextState.players = nextState.players.map((p) =>
            p.id === currentPlayer.id
              ? {
                  ...p,
                  shieldCharges: p.shieldCharges + card.value,
                  cash: p.cash + 250,
                }
              : p,
          );
          logs.push(`魔封じシールド+${card.value}回 ＆ +250G を獲得した！`);
          break;
        }
        case 'UNDERDOG_MIRACLE': {
          const active = nextState.players.filter((p) => !p.isEliminated);
          const myWorth = calculatePlayerNetWorth(nextState, currentPlayer.id);
          const maxWorth = active.reduce(
            (m, p) => Math.max(m, calculatePlayerNetWorth(nextState, p.id)),
            myWorth,
          );
          const aidCash = Math.min(900, Math.max(300, Math.floor((maxWorth - myWorth) * 0.15)));
          const missing = (['SPADE', 'HEART', 'DIAMOND', 'CLUB'] as SuitMark[]).filter(
            (m) => !currentPlayer.marks.includes(m),
          );
          let gainedMark: SuitMark | null = null;
          if (missing.length > 0) {
            const mp = pickOne(rng, missing);
            rng = mp.nextState;
            gainedMark = mp.value;
          }
          nextState.players = nextState.players.map((p) =>
            p.id === currentPlayer.id
              ? {
                  ...p,
                  cash: p.cash + aidCash,
                  marks: gainedMark ? [...p.marks, gainedMark] : p.marks,
                }
              : p,
          );
          logs.push(
            `逆転エールで ${aidCash}G${gainedMark ? ` ＋ マーク(${gainedMark})` : ''} を獲得！`,
          );
          break;
        }
        case 'LEVEL_UP_BLESS': {
          const neededExp = Math.max(50, currentPlayer.nextExp - currentPlayer.exp);
          nextState = { ...nextState, rngState: rng, logs };
          nextState = grantExpAndLevelUp(nextState, currentPlayer.id, neededExp, events);
          const done = advanceTurn(nextState, events);
          return { state: { ...done, seq: state.seq + 1 }, events };
        }
      }

      nextState = { ...nextState, rngState: rng, logs };
      const done = advanceTurn(nextState, events);
      return { state: { ...done, seq: state.seq + 1 }, events };
    }

    case 'RESOLVE_TREASURE': {
      if (state.phase !== 'TREASURE_EVENT' || !state.treasure) return { state, events };
      const tr = state.treasure;
      if (tr.playerId !== action.playerId) return { state, events };

      let nextState: GameState = { ...state, treasure: null };
      const logs = [...nextState.logs];
      let banner = '';

      if (tr.trapType) {
        if (tr.trapDodged) {
          banner = `ワナ見切り！ ${currentPlayer.name}は ワナを見切った！`;
          logs.push(`ワナだ！！ ${currentPlayer.name}は ワナを見切った！`);
          events.push({
            id: `evt_${state.seq}_treasure_trap_dodged`,
            type: 'INFO',
            title: 'ワナを見切った！',
            detail: tr.description,
            actorId: currentPlayer.id,
            accentColor: '#34d399',
            floatingText: '回避!',
            tileId: currentPlayer.positionTileId,
          });
        } else if (tr.trapType === 'LOSE_GOLD') {
          const lost = Math.min(currentPlayer.cash, tr.trapValue ?? 100);
          nextState.players = nextState.players.map((p) =>
            p.id === currentPlayer.id ? { ...p, cash: Math.max(0, p.cash - lost) } : p,
          );
          banner = `ワナ発動！ ${currentPlayer.name}は ${lost}G 失った…`;
          logs.push(`${currentPlayer.name}は毒矢のワナで ${lost}G を失った！`);
          events.push({
            id: `evt_${state.seq}_treasure_trap_gold`,
            type: 'INFO',
            title: `宝箱のワナ！ -${lost}G`,
            detail: tr.description,
            actorId: currentPlayer.id,
            accentColor: '#f43f5e',
            floatingText: `-${lost}G`,
            tileId: currentPlayer.positionTileId,
          });
        } else if (tr.trapType === 'LOSE_HP') {
          const effMax = getEffectiveStats(currentPlayer).maxHp;
          const rawDmg = Math.max(1, Math.floor(effMax * ((tr.trapValue ?? 20) / 100)));
          const newHp = Math.max(1, currentPlayer.stats.hp - rawDmg);
          const actualDmg = Math.max(0, currentPlayer.stats.hp - newHp);
          nextState.players = nextState.players.map((p) =>
            p.id === currentPlayer.id ? { ...p, stats: { ...p.stats, hp: newHp } } : p,
          );
          banner = `ワナ発動！ ${currentPlayer.name}は ${actualDmg} ダメージを受けた！`;
          logs.push(`${currentPlayer.name}は爆発のワナで HP-${actualDmg} (残${newHp})！`);
          events.push({
            id: `evt_${state.seq}_treasure_trap_hp`,
            type: 'INFO',
            title: `宝箱のワナ！ HP-${actualDmg}`,
            detail: tr.description,
            actorId: currentPlayer.id,
            accentColor: '#f43f5e',
            floatingText: `-${actualDmg} HP`,
            tileId: currentPlayer.positionTileId,
          });
        } else if (tr.trapType === 'CURSE_SHOP') {
          const ownShopId = nextState.tileOrder.find(
            (tid) =>
              nextState.tiles[tid].type === 'SHOP' &&
              nextState.tiles[tid].ownerId === currentPlayer.id,
          );
          if (ownShopId) {
            const cRes = tryApplyCurseToTile(
              nextState,
              ownShopId,
              tr.trapValue ?? 3,
              nextState.rngState,
              events,
            );
            nextState = { ...cRes.state, rngState: cRes.rngState };
            if (cRes.applied) {
              nextState = { ...nextState, areas: recalculateAllAreas(nextState) };
              logs.push(
                `${currentPlayer.name}の店舗「${nextState.tiles[ownShopId].name}」が宝箱のワナで呪われた！`,
              );
              banner = `呪いのワナ！ ${nextState.tiles[ownShopId].name}が呪われた…`;
            } else {
              banner = `ワナ抵抗！ ${currentPlayer.name}は呪いを弾いた！`;
            }
          } else {
            banner = '呪いの煙が噴き出したが、対象店舗がなかった！';
            logs.push(`${currentPlayer.name}は呪いのワナを引いたが店舗がなく空振りした！`);
          }
          events.push({
            id: `evt_${state.seq}_treasure_trap_curse`,
            type: 'INFO',
            title: '宝箱の呪いのワナ！',
            detail: banner,
            actorId: currentPlayer.id,
            accentColor: '#a855f7',
            tileId: currentPlayer.positionTileId,
          });
        } else if (tr.trapType === 'LOSE_ITEM') {
          if (currentPlayer.items.length > 0) {
            const lostId = currentPlayer.items[0];
            const lostName = ITEM_BY_ID[lostId]?.name ?? lostId;
            nextState.players = nextState.players.map((p) =>
              p.id === currentPlayer.id ? { ...p, items: p.items.slice(1) } : p,
            );
            banner = `ワナ発動！ 「${lostName}」を失った…`;
            logs.push(`${currentPlayer.name}は落とし穴のワナで「${lostName}」を失った！`);
          } else {
            banner = '落とし穴のワナ！ しかしアイテムを持っていなかった。';
            logs.push(`${currentPlayer.name}は落とし穴のワナを引いたがアイテム未所持で済んだ！`);
          }
          events.push({
            id: `evt_${state.seq}_treasure_trap_item`,
            type: 'INFO',
            title: '宝箱のワナ！',
            detail: banner,
            actorId: currentPlayer.id,
            accentColor: '#f43f5e',
            tileId: currentPlayer.positionTileId,
          });
        } else if (tr.trapType === 'LOSE_SPELL') {
          if (currentPlayer.fieldSpells.length > 0) {
            const lostId = currentPlayer.fieldSpells[0];
            const lostName = ITEM_BY_ID[lostId]?.name ?? lostId;
            nextState.players = nextState.players.map((p) =>
              p.id === currentPlayer.id ? { ...p, fieldSpells: p.fieldSpells.slice(1) } : p,
            );
            banner = `ワナ発動！ 魔法「${lostName}」を失った…`;
            logs.push(`${currentPlayer.name}は魔封じのワナで「${lostName}」を失った！`);
          } else {
            banner = '魔封じのワナ！ しかしフィールド魔法を持っていなかった。';
            logs.push(`${currentPlayer.name}は魔封じのワナを引いたが魔法未所持で済んだ！`);
          }
          events.push({
            id: `evt_${state.seq}_treasure_trap_spell`,
            type: 'INFO',
            title: '宝箱のワナ！',
            detail: banner,
            actorId: currentPlayer.id,
            accentColor: '#f43f5e',
            tileId: currentPlayer.positionTileId,
          });
        }
        nextState = { ...nextState, logs, lastBannerText: banner };
        const doneTrap = advanceTurn(nextState, events);
        return { state: { ...doneTrap, seq: state.seq + 1 }, events };
      }

      if (tr.secretJobId && action.mode !== 'SELL') {
        const canTransformNow = currentPlayer.level >= 5;
        nextState = { ...nextState, logs };
        nextState = unlockAndTransformSecretJob(
          nextState,
          currentPlayer.id,
          tr.secretJobId,
          events,
          canTransformNow,
        );
        const jobLabel =
          tr.secretJobId === 'DRAGON'
            ? 'ドラゴン'
            : tr.secretJobId === 'KILLER_MACHINE'
              ? 'キラーマシン'
              : 'はぐれメタル';
        const bannerText = canTransformNow
          ? `${currentPlayer.name} は激レア隠し職「${jobLabel}」へ覚醒転職した！`
          : `${currentPlayer.name} は隠し職「${jobLabel}」を解放した！（Lv5以上で転職可）`;
        nextState = { ...nextState, lastBannerText: bannerText };
        const done = advanceTurn(nextState, events);
        return { state: { ...done, seq: state.seq + 1 }, events };
      }

      if (tr.secretJobId && action.mode === 'SELL') {
        const gain =
          currentPlayer.jobId === 'THIEF' ? Math.floor(tr.sellValue * 1.15) : tr.sellValue;
        nextState.players = nextState.players.map((p) =>
          p.id === currentPlayer.id ? { ...p, cash: p.cash + gain } : p,
        );
        banner = `${currentPlayer.name} は激レアのさとりを売却し ${gain}G を獲得！`;
        logs.push(`${currentPlayer.name}はさとりを換金し、${gain}G を手に入れた！`);
        events.push({
          id: `evt_${state.seq}_treasure_sell_job`,
          type: 'RARE_LOOT',
          title: `宝箱から換金！ +${gain}G`,
          detail: `${currentPlayer.name}は激レアのさとりを ${gain}G で売却した`,
          actorId: currentPlayer.id,
          accentColor: '#f59e0b',
          floatingText: `+${gain}G`,
          tileId: currentPlayer.positionTileId,
          impactLines: [`収入 +${gain}G`],
          affectedPlayerImpacts: [{ playerId: currentPlayer.id, text: `宝箱 +${gain}G`, color: '#f59e0b' }],
        });
      } else if (!tr.itemId || action.mode === 'SELL') {
        const baseGain = tr.itemId ? tr.sellValue : tr.goldAmount;
        const gain =
          currentPlayer.jobId === 'THIEF' ? Math.floor(baseGain * 1.15) : baseGain;
        nextState.players = nextState.players.map((p) =>
          p.id === currentPlayer.id ? { ...p, cash: p.cash + gain } : p,
        );
        banner = `🎁 ${currentPlayer.name} は宝箱から ${gain}G を獲得！`;
        logs.push(`${currentPlayer.name}は宝箱を換金し、${gain}G を手に入れた！`);
        events.push({
          id: `evt_${state.seq}_treasure_gold`,
          type: 'RARE_LOOT',
          title: `宝箱発見！ +${gain}G`,
          detail: `${currentPlayer.name}が宝箱から ${gain}G を獲得した`,
          actorId: currentPlayer.id,
          accentColor: '#f59e0b',
          floatingText: `+${gain}G`,
          tileId: currentPlayer.positionTileId,
          impactLines: [`収入 +${gain}G`],
          affectedPlayerImpacts: [{ playerId: currentPlayer.id, text: `宝箱 +${gain}G`, color: '#f59e0b' }],
        });
      } else {
        const item = ITEM_BY_ID[tr.itemId];
        if (item) {
          let refund = 0;
          const updated = { ...currentPlayer };
          if (item.kind === 'WEAPON') {
            if (updated.weaponId) refund = Math.floor((ITEM_BY_ID[updated.weaponId]?.price ?? 0) * 0.5);
            updated.weaponId = item.id;
          } else if (item.kind === 'ARMOR') {
            if (updated.armorId) refund = Math.floor((ITEM_BY_ID[updated.armorId]?.price ?? 0) * 0.5);
            updated.armorId = item.id;
          } else if (item.kind === 'ATTACK_SPELL') {
            updated.attackSpellId = item.id;
          } else if (item.kind === 'DEFENSE_SPELL') {
            updated.defenseSpellId = item.id;
          } else if (item.kind === 'FIELD_SPELL' && updated.fieldSpells.length < 6) {
            updated.fieldSpells = [...updated.fieldSpells, item.id];
          } else if (item.kind === 'FIELD_ITEM' && updated.items.length < 8) {
            updated.items = [...updated.items, item.id];
          } else {
            refund = tr.sellValue;
          }
          updated.cash += refund;
          nextState.players = nextState.players.map((p) => (p.id === updated.id ? updated : p));
          banner = `🎁 ${currentPlayer.name} が「${item.name}」を獲得！`;
          logs.push(
            `${currentPlayer.name}は宝箱から「${item.name}」を手に入れた！${
              refund > 0 ? ` (+${refund}G)` : ''
            }`,
          );
          events.push({
            id: `evt_${state.seq}_treasure_item`,
            type: 'RARE_LOOT',
            title: `宝箱「${item.name}」獲得！`,
            detail: `${currentPlayer.name}が「${item.name}」を手に入れた！`,
            actorId: currentPlayer.id,
            accentColor: '#facc15',
            floatingText: `${item.name}!`,
            tileId: currentPlayer.positionTileId,
            impactLines: [item.name, ...(refund > 0 ? [`下取り +${refund}G`] : [])],
            affectedPlayerImpacts: [
              { playerId: currentPlayer.id, text: `🎁${item.name}`, color: '#facc15' },
            ],
          });
        }
      }

      nextState = { ...nextState, logs, lastBannerText: banner };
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
      const payer = state.players.find((p) => p.id === action.playerId);
      let nextState: GameState = {
        ...state,
        players: nextPlayers,
        tiles: nextTiles,
        auctionQueue: [...state.auctionQueue, { tileId: tile.id, sellerId: action.playerId }],
        logs: [
          ...state.logs,
          `${payer?.name ?? currentPlayer.name}は「${tile.name}」を ${proceeds}G で手放した（競売行き）。`,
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

      const hasAnySellableAsset =
        Object.values(payer.stocks).some((c) => c > 0) ||
        Boolean(payer.weaponId || payer.armorId || payer.attackSpellId || payer.defenseSpellId) ||
        payer.items.length > 0 ||
        state.tileOrder.some((id) => state.tiles[id].ownerId === payer.id);

      // 資産がまだ残っているのに破産確定して踏み倒す抜け道を防止
      if (!canPay && hasAnySellableAsset) {
        return { state, events };
      }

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
        if (liq.creditorId && liq.creditorId !== payer.id) {
          nextState = updatePlayerMatchStats(nextState, liq.creditorId, (s) => ({
            ...s,
            maxFeeCollected: Math.max(s.maxFeeCollected, liq.owedAmount),
          }));
        }
        if (liq.sourceAreaId) {
          nextState = distributeDividends(nextState, liq.sourceAreaId, liq.owedAmount, events);
        }
      } else {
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
