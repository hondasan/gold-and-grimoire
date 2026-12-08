import { getArmor, getWeapon, ITEM_BY_ID } from '../data/items';
import {
  AreaState,
  GameEvent,
  GameState,
  NegotiationOffer,
  PlayerState,
  TileState,
  VacantFacilityType,
} from '../types/game';
import { hasInheritPassive } from './rpg';

export function recalculateAreaStockPrice(
  area: AreaState,
  tiles: Record<string, TileState>,
): AreaState {
  const areaTiles = area.tileIds.map((id) => tiles[id]).filter(Boolean);
  const count = Math.max(1, areaTiles.length);
  const sumValue = areaTiles.reduce((sum, t) => sum + (t.shopValue ?? t.basePrice ?? 250), 0);
  const basePrice = Math.floor(sumValue / (11 * count));

  const firstOwner = areaTiles[0]?.ownerId ?? null;
  const isMonopoly =
    firstOwner !== null && areaTiles.every((t) => t.ownerId === firstOwner);
  const monopolyBonus = isMonopoly ? Math.max(4, Math.floor(basePrice * 0.15)) : 0;

  const cursedCount = areaTiles.filter((t) => (t.cursedTurns ?? 0) > 0).length;
  const cursePenalty = cursedCount * Math.max(5, Math.floor(basePrice * 0.15));
  const stockPrice = Math.max(
    5,
    basePrice + monopolyBonus + area.tradeDelta + area.eventDelta - cursePenalty,
  );
  return {
    ...area,
    prevStockPrice: area.stockPrice,
    stockPrice,
  };
}

export function getShopPurchaseCost(tile: TileState, player: PlayerState): number {
  const base = tile.basePrice ?? 250;
  const merchantMult =
    player.jobId === 'MERCHANT'
      ? 0.9
      : hasInheritPassive(player, 'MERCHANT')
        ? 0.95
        : 1.0;
  const gearMult = getWeapon(player.weaponId)?.effect === 'SHOP_DISCOUNT' ? 0.9 : 1.0;
  return Math.max(50, Math.floor(base * merchantMult * gearMult));
}

export function getInvestActualCost(investAmount: number, player: PlayerState): number {
  let mult = 1.0;
  if (player.jobId === 'MERCHANT') {
    mult *= 0.9;
  } else if (hasInheritPassive(player, 'MERCHANT')) {
    mult *= 0.95;
  }
  if (player.halfPriceInvestReady) {
    mult *= 0.5;
  }
  const minCost = Math.floor(investAmount * 0.5);
  const discounted = Math.floor(investAmount * mult);
  return Math.max(1, Math.max(minCost, discounted));
}

export function previewInvestImpact(
  state: GameState,
  tileId: string,
  investAmount: number,
  playerId: string,
) {
  const tile = state.tiles[tileId];
  const player = state.players.find((p) => p.id === playerId);
  if (!tile || !player) {
    return {
      oldFee: 0,
      newFee: 0,
      oldStockPrice: 0,
      newStockPrice: 0,
      stockGainForPlayer: 0,
      actualCost: 0,
    };
  }
  const actualCost = getInvestActualCost(investAmount, player);

  const tempTile: TileState = {
    ...tile,
    ownerId: tile.ownerId ?? playerId,
    shopValue: (tile.shopValue ?? tile.basePrice ?? 250) + investAmount,
  };
  const tempTiles = { ...state.tiles, [tileId]: tempTile };
  const tempState = { ...state, tiles: tempTiles };

  const oldFee = getShopFee(state, { ...tile, ownerId: tile.ownerId ?? playerId }, 1500);
  const newFee = getShopFee(tempState, tempTile, 1500);

  let oldStockPrice = 0;
  let newStockPrice = 0;
  let stockGainForPlayer = 0;
  if (tile.areaId && state.areas[tile.areaId]) {
    const area = state.areas[tile.areaId];
    oldStockPrice = area.stockPrice;
    const updatedArea = recalculateAreaStockPrice(area, tempTiles);
    newStockPrice = updatedArea.stockPrice;
    const shares = player.stocks[tile.areaId] ?? 0;
    stockGainForPlayer = (newStockPrice - oldStockPrice) * shares;
  }

  return {
    oldFee,
    newFee,
    oldStockPrice,
    newStockPrice,
    stockGainForPlayer,
    actualCost,
  };
}

export function recalculateAllAreas(state: GameState): Record<string, AreaState> {
  const next: Record<string, AreaState> = {};
  for (const areaId of state.areaOrder) {
    next[areaId] = recalculateAreaStockPrice(state.areas[areaId], state.tiles);
  }
  return next;
}

export function getAreaChainCount(
  state: GameState,
  areaId: string,
  ownerId: string,
): number {
  const area = state.areas[areaId];
  if (!area) return 0;
  return area.tileIds.filter((id) => state.tiles[id]?.ownerId === ownerId).length;
}

export function getChainMultiplier(chainCount: number): number {
  if (chainCount <= 1) return 1.0;
  if (chainCount === 2) return 1.4;
  if (chainCount === 3) return 2.0;
  return 2.8;
}

export function getMaxShopTotalValue(
  state: GameState,
  tile: TileState,
  ownerId: string,
): number {
  const base = tile.basePrice ?? 250;
  if (tile.type === 'VACANT') {
    return base * 3;
  }
  const chain = tile.areaId ? getAreaChainCount(state, tile.areaId, ownerId) : 1;
  const capMult = chain <= 1 ? 2.0 : chain === 2 ? 2.8 : chain === 3 ? 4.0 : 5.2;
  return Math.floor(base * capMult);
}

export function getMaxInvestAmount(
  state: GameState,
  tile: TileState,
  ownerId: string,
): number {
  if ((tile.cursedTurns ?? 0) > 0) return 0;
  const current = tile.shopValue ?? tile.basePrice ?? 250;
  const maxVal = getMaxShopTotalValue(state, tile, ownerId);
  return Math.max(0, maxVal - current);
}

export function getShopFee(
  state: GameState,
  tile: TileState,
  visitorCash: number,
  payer?: PlayerState,
): number {
  if (!tile.ownerId) return 0;
  if (tile.raidedMonsterTier) return 0;
  const owner = state.players.find((p) => p.id === tile.ownerId);
  if (!owner || owner.holidayTurns > 0) return 0;

  const darkLordMult = owner.darkLordTurns > 0 ? 0.75 : 1.0;
  const feeGuardMult = payer && getArmor(payer.armorId)?.effect === 'FEE_GUARD' ? 0.85 : 1.0;
  const pirateFeeMult =
    payer?.jobId === 'PIRATE'
      ? 0.9
      : payer && hasInheritPassive(payer, 'PIRATE')
        ? 0.94
        : 1.0;
  const totalPayerMult = feeGuardMult * pirateFeeMult;

  if (tile.type === 'VACANT') {
    if (tile.facilityType === 'CHECKPOINT') {
      const base = tile.shopValue ?? 260;
      const cursedMult = (tile.cursedTurns ?? 0) > 0 ? 0.5 : 1.0;
      return Math.min(
        120,
        Math.max(30, Math.floor(base * 0.25 * cursedMult * darkLordMult * totalPayerMult)),
      );
    }
    if (tile.facilityType === 'TAX_OFFICE') {
      return Math.min(450, Math.max(50, Math.floor(visitorCash * 0.12)));
    }
    return 0;
  }

  if (tile.type !== 'SHOP' || !tile.areaId) return 0;
  const value = tile.shopValue ?? tile.basePrice ?? 250;
  const chain = getAreaChainCount(state, tile.areaId, tile.ownerId);
  const mult = getChainMultiplier(chain);
  const superstarMult =
    owner.jobId === 'SUPERSTAR'
      ? 1.15
      : hasInheritPassive(owner, 'SUPERSTAR')
        ? 1.08
        : 1.0;
  const cursedMult = (tile.cursedTurns ?? 0) > 0 ? 0.5 : 1.0;
  return Math.max(
    20,
    Math.floor(value * 0.18 * mult * superstarMult * cursedMult * darkLordMult * totalPayerMult),
  );
}

export function getBuyout5xCost(tile: TileState): number {
  const value = tile.shopValue ?? tile.basePrice ?? 250;
  return value * 5;
}

export function calculatePlayerAssetBreakdown(state: GameState, playerId: string) {
  const player = state.players.find((p) => p.id === playerId);
  if (!player) {
    return { cash: 0, shops: 0, stocks: 0, equipment: 0, total: 0 };
  }
  const shops = Object.values(state.tiles)
    .filter((t) => t.ownerId === playerId)
    .reduce((sum, t) => sum + (t.shopValue ?? t.basePrice ?? 250), 0);

  const stocks = Object.entries(player.stocks).reduce((sum, [areaId, count]) => {
    const area = state.areas[areaId];
    return sum + (area ? area.stockPrice * count : 0);
  }, 0);

  let equipSum = 0;
  const equipIds = [
    player.weaponId,
    player.armorId,
    player.attackSpellId,
    player.defenseSpellId,
    ...player.fieldSpells,
    ...player.items,
  ];
  for (const id of equipIds) {
    if (!id) continue;
    const item = ITEM_BY_ID[id];
    if (item) equipSum += Math.floor(item.price * 0.5);
  }

  const total = player.cash + shops + stocks + equipSum;
  return {
    cash: player.cash,
    shops,
    stocks,
    equipment: equipSum,
    total,
  };
}

export function calculatePlayerNetWorth(state: GameState, playerId: string): number {
  return calculatePlayerAssetBreakdown(state, playerId).total;
}

export function getStockBuyUnitPrice(area: AreaState, player: PlayerState): number {
  const baseDiscount =
    player.jobId === 'DRUID' ? 0.9 : player.jobId === 'SAGE' ? 0.95 : 1.0;
  const inheritDiscount =
    (hasInheritPassive(player, 'DRUID') ? 0.95 : 1.0) *
    (hasInheritPassive(player, 'SAGE') ? 0.97 : 1.0);
  const weaponDiscount = getWeapon(player.weaponId)?.effect === 'STOCK_DISCOUNT' ? 0.92 : 1.0;
  return Math.max(4, Math.floor(area.stockPrice * baseDiscount * inheritDiscount * weaponDiscount));
}

export function buyStockShares(
  state: GameState,
  playerId: string,
  areaId: string,
  shares: number,
  events: GameEvent[],
): GameState {
  if (shares <= 0) return state;
  const player = state.players.find((p) => p.id === playerId);
  const area = state.areas[areaId];
  if (!player || !area) return state;

  const currentHold = player.stocks[areaId] ?? 0;
  const actualShares = Math.min(shares, Math.max(0, 99 - currentHold));
  if (actualShares <= 0) return state;

  const unitPrice = getStockBuyUnitPrice(area, player);
  const cost = unitPrice * actualShares;
  if (player.cash < cost) return state;

  const rawStep = Math.floor(actualShares / 10) * 2;
  const clampedTurnDelta = Math.min(10, area.turnTradeDelta + rawStep);
  const appliedDelta = clampedTurnDelta - area.turnTradeDelta;

  const nextArea: AreaState = {
    ...area,
    tradeDelta: area.tradeDelta + appliedDelta,
    turnTradeDelta: clampedTurnDelta,
  };
  const updatedArea = recalculateAreaStockPrice(nextArea, state.tiles);

  const nextPlayers = state.players.map((p) =>
    p.id === playerId
      ? {
          ...p,
          cash: p.cash - cost,
          stocks: { ...p.stocks, [areaId]: currentHold + actualShares },
        }
      : p,
  );

  events.push({
    id: `evt_${state.seq}_stock_buy_${areaId}`,
    type: 'STOCK_MOVED',
    title:
      appliedDelta > 0
        ? `📈 ${area.name} 大量買いで株価上昇！`
        : `📈 株購入：${area.name}`,
    detail:
      appliedDelta > 0
        ? `${player.name}が${actualShares}株(${cost}G)購入し株価が ${area.stockPrice}G → ${updatedArea.stockPrice}G に上昇！`
        : `${player.name}が「${area.name}」の株を ${actualShares}株(${cost}G)購入した`,
    actorId: playerId,
    accentColor: area.color,
    impactLines:
      appliedDelta > 0
        ? [`${actualShares}株購入`, `支払 -${cost}G`, `株価 ${area.stockPrice}→${updatedArea.stockPrice}G`]
        : [`${actualShares}株購入`, `支払 -${cost}G`],
    affectedPlayerImpacts: [
      { playerId, text: `${area.name} ${actualShares}株 -${cost}G`, color: '#38bdf8' },
    ],
  });

  return {
    ...state,
    players: nextPlayers,
    areas: { ...state.areas, [areaId]: updatedArea },
    logs: [
      ...state.logs,
      `${player.name}が「${area.name}」の株を${actualShares}株(${cost}G)購入した。`,
    ],
  };
}

export function sellStockShares(
  state: GameState,
  playerId: string,
  areaId: string,
  shares: number,
  events: GameEvent[],
): GameState {
  if (shares <= 0) return state;
  const player = state.players.find((p) => p.id === playerId);
  const area = state.areas[areaId];
  if (!player || !area) return state;

  const currentHold = player.stocks[areaId] ?? 0;
  const actualShares = Math.min(shares, currentHold);
  if (actualShares <= 0) return state;

  const proceeds = area.stockPrice * actualShares;
  const rawStep = Math.floor(actualShares / 10) * 2;
  const clampedTurnDelta = Math.max(-10, area.turnTradeDelta - rawStep);
  const appliedDelta = clampedTurnDelta - area.turnTradeDelta;

  const nextArea: AreaState = {
    ...area,
    tradeDelta: area.tradeDelta + appliedDelta,
    turnTradeDelta: clampedTurnDelta,
  };
  const updatedArea = recalculateAreaStockPrice(nextArea, state.tiles);

  const nextStocks = { ...player.stocks, [areaId]: currentHold - actualShares };
  if (nextStocks[areaId] <= 0) {
    delete nextStocks[areaId];
  }

  const nextPlayers = state.players.map((p) =>
    p.id === playerId
      ? {
          ...p,
          cash: p.cash + proceeds,
          stocks: nextStocks,
        }
      : p,
  );

  events.push({
    id: `evt_${state.seq}_stock_sell_${areaId}`,
    type: 'STOCK_MOVED',
    title:
      appliedDelta < 0
        ? `📉 ${area.name} 大量売りで株価下落…`
        : `💰 株売却：${area.name}`,
    detail:
      appliedDelta < 0
        ? `${player.name}が${actualShares}株(${proceeds}G)売却し株価が ${area.stockPrice}G → ${updatedArea.stockPrice}G に下落！`
        : `${player.name}が「${area.name}」の株を ${actualShares}株(${proceeds}G)売却した`,
    actorId: playerId,
    accentColor: appliedDelta < 0 ? '#ef4444' : '#f59e0b',
    impactLines:
      appliedDelta < 0
        ? [`${actualShares}株売却`, `収入 +${proceeds}G`, `株価 ${area.stockPrice}→${updatedArea.stockPrice}G`]
        : [`${actualShares}株売却`, `収入 +${proceeds}G`],
    affectedPlayerImpacts: [
      { playerId, text: `株売却 +${proceeds}G`, color: '#f59e0b' },
    ],
  });

  return {
    ...state,
    players: nextPlayers,
    areas: { ...state.areas, [areaId]: updatedArea },
    logs: [
      ...state.logs,
      `${player.name}が「${area.name}」の株を${actualShares}株(${proceeds}G)売却した。`,
    ],
  };
}

export function distributeDividends(
  state: GameState,
  areaId: string,
  feePaid: number,
  events: GameEvent[],
): GameState {
  if (feePaid < 20) return state;
  const area = state.areas[areaId];
  if (!area) return state;

  const holders = state.players.filter((p) => !p.isEliminated && (p.stocks[areaId] ?? 0) > 0);
  if (holders.length === 0) return state;

  const totalShares = holders.reduce((s, p) => s + (p.stocks[areaId] ?? 0), 0);
  const pool = Math.floor(feePaid * 0.2);
  const maxTotalDiv = Math.floor(feePaid * 0.25);
  if (pool <= 0 || maxTotalDiv <= 0 || totalShares <= 0) return state;

  const rawPayouts: Record<string, number> = {};
  let rawTotal = 0;

  for (const h of holders) {
    const cnt = h.stocks[areaId] ?? 0;
    const baseDiv = Math.floor((pool * cnt) / Math.max(10, totalShares));
    const merchantMult = h.jobId === 'MERCHANT' ? 1.2 : 1.0;
    const fortuneMult =
      h.jobId === 'FORTUNE_TELLER'
        ? 1.2
        : hasInheritPassive(h, 'FORTUNE_TELLER')
          ? 1.12
          : 1.0;
    const gearMult = getWeapon(h.weaponId)?.effect === 'DIVIDEND_BOOST' ? 1.25 : 1.0;
    const rawDiv = Math.floor(baseDiv * merchantMult * fortuneMult * gearMult);
    rawPayouts[h.id] = rawDiv;
    rawTotal += rawDiv;
  }

  if (rawTotal <= 0) return state;

  const payouts: Record<string, number> = {};
  const details: string[] = [];

  for (const h of holders) {
    const rawDiv = rawPayouts[h.id] ?? 0;
    if (rawDiv <= 0) continue;
    const div =
      rawTotal > maxTotalDiv ? Math.floor((rawDiv * maxTotalDiv) / rawTotal) : rawDiv;
    if (div <= 0) continue;
    payouts[h.id] = div;
    details.push(`${h.name}+${div}G`);
  }

  if (details.length === 0) return state;

  const nextPlayers = state.players.map((p) =>
    payouts[p.id] ? { ...p, cash: p.cash + payouts[p.id] } : p,
  );

  const divImpacts = holders
    .filter((h) => (payouts[h.id] ?? 0) > 0)
    .map((h) => ({
      playerId: h.id,
      text: `配当 +${payouts[h.id]}G`,
      color: '#10b981',
    }));

  events.push({
    id: `evt_${state.seq}_div_${areaId}`,
    type: 'DIVIDEND_PAID',
    title: `${area.name} 相乗り配当！`,
    detail: details.join(' / '),
    accentColor: area.color,
    impactLines: details.slice(0, 3),
    affectedPlayerImpacts: divImpacts,
  });

  return {
    ...state,
    players: nextPlayers,
    logs: [...state.logs, `【相乗り配当】${area.name}: ${details.join(' / ')}`],
  };
}

export function applyNegotiationOffer(
  state: GameState,
  offer: NegotiationOffer,
): GameState {
  const fromP = state.players.find((p) => p.id === offer.fromPlayerId);
  const toP = state.players.find((p) => p.id === offer.toPlayerId);
  if (!fromP || !toP) return state;
  if (fromP.cash < offer.offerCash || toP.cash < offer.requestCash) return state;

  const nextTiles = { ...state.tiles };
  for (const tid of offer.offerTileIds) {
    if (nextTiles[tid]?.ownerId === fromP.id) {
      nextTiles[tid] = { ...nextTiles[tid], ownerId: toP.id };
    }
  }
  for (const tid of offer.requestTileIds) {
    if (nextTiles[tid]?.ownerId === toP.id) {
      nextTiles[tid] = { ...nextTiles[tid], ownerId: fromP.id };
    }
  }

  const nextFromItems = [...fromP.items];
  const nextToItems = [...toP.items];

  for (const itemId of offer.offerItemIds) {
    const idx = nextFromItems.indexOf(itemId);
    if (idx >= 0) {
      nextFromItems.splice(idx, 1);
      nextToItems.push(itemId);
    }
  }
  for (const itemId of offer.requestItemIds) {
    const idx = nextToItems.indexOf(itemId);
    if (idx >= 0) {
      nextToItems.splice(idx, 1);
      nextFromItems.push(itemId);
    }
  }

  const nextPlayers = state.players.map((p) => {
    if (p.id === fromP.id) {
      return {
        ...p,
        cash: p.cash - offer.offerCash + offer.requestCash,
        items: nextFromItems,
      };
    }
    if (p.id === toP.id) {
      return {
        ...p,
        cash: p.cash - offer.requestCash + offer.offerCash,
        items: nextToItems,
      };
    }
    return p;
  });

  return {
    ...state,
    players: nextPlayers,
    tiles: nextTiles,
    logs: [
      ...state.logs,
      `【交渉成立】${fromP.name} と ${toP.name} の間でトレードが成立した！`,
    ],
  };
}

export function getVacantFacilityCost(facility: VacantFacilityType): number {
  switch (facility) {
    case 'CHECKPOINT':
      return 260;
    case 'TAX_OFFICE':
      return 420;
    case 'ARCANE_TOWER':
      return 280;
    case 'GUILD_BRANCH':
      return 320;
  }
}

export function getVacantFacilityName(facility: VacantFacilityType): string {
  switch (facility) {
    case 'CHECKPOINT':
      return '関所（通過料徴収）';
    case 'TAX_OFFICE':
      return '税務署（現金12%・上限450G）';
    case 'ARCANE_TOWER':
      return '魔導塔（HP回復＆呪い浄化）';
    case 'GUILD_BRANCH':
      return 'ギルド支部（株購入＆無料転職）';
  }
}
