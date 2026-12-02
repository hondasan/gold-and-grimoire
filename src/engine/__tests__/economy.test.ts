import { describe, expect, it } from 'vitest';
import {
  applyNegotiationOffer,
  buyStockShares,
  distributeDividends,
  getChainMultiplier,
  getShopFee,
  previewInvestImpact,
  recalculateAllAreas,
  sellStockShares,
} from '../economy';
import { createInitialGameState } from '../reducer';
import { useFieldSpell } from '../rpg';
import { LobbyPlayerSlot, LobbySettings } from '../../types/game';

function makeTestState() {
  const settings: LobbySettings = {
    mapId: 'sunlight_ring',
    victoryMode: 'TARGET_NET_WORTH',
    targetNetWorth: 18000,
    turnLimit: 50,
    bankruptcyMode: 'REVIVE',
    turnTimerSeconds: 0,
  };
  const slots: LobbyPlayerSlot[] = [
    {
      slotIndex: 0,
      name: 'P1',
      isCpu: false,
      cpuDifficulty: 'NORMAL',
      cpuPersonality: 'BALANCED',
      characterId: 'crow',
      jobId: 'WARRIOR',
      reconnectToken: 't1',
    },
    {
      slotIndex: 1,
      name: 'P2',
      isCpu: true,
      cpuDifficulty: 'NORMAL',
      cpuPersonality: 'INVESTOR',
      characterId: 'seraphina',
      jobId: 'MAGE',
      reconnectToken: 't2',
    },
    {
      slotIndex: 2,
      name: 'P3',
      isCpu: true,
      cpuDifficulty: 'NORMAL',
      cpuPersonality: 'FIGHTER',
      characterId: 'valkyria',
      jobId: 'THIEF',
      reconnectToken: 't3',
    },
    {
      slotIndex: 3,
      name: 'P4',
      isCpu: true,
      cpuDifficulty: 'NORMAL',
      cpuPersonality: 'TRICKSTER',
      characterId: 'nox',
      jobId: 'PRIEST',
      reconnectToken: 't4',
    },
  ];
  return createInitialGameState(settings, slots, 42);
}

describe('Economy & Stock System', () => {
  it('increases shop fee with chain multiplier and distributes 20% dividends to shareholders', () => {
    let state = makeTestState();
    // P1 owns nw_se, nw_s2 in area_dawn
    state.tiles.nw_se = { ...state.tiles.nw_se, ownerId: 'p1', shopValue: 300 };
    expect(getChainMultiplier(1)).toBe(1.0);
    const fee1 = getShopFee(state, state.tiles.nw_se, 1500);

    state.tiles.nw_s2 = { ...state.tiles.nw_s2, ownerId: 'p1', shopValue: 300 };
    const fee2 = getShopFee(state, state.tiles.nw_se, 1500);
    expect(fee2).toBeGreaterThan(fee1);

    // P2 holds 10 shares of area_dawn
    state.players[1] = { ...state.players[1], stocks: { area_dawn: 10 } };
    const cashBefore = state.players[1].cash;
    state = distributeDividends(state, 'area_dawn', 500, []);
    expect(state.players[1].cash).toBeGreaterThan(cashBefore);
  });

  it('moves stock price on 10-share trade and drops stock price when area shop is cursed', () => {
    let state = makeTestState();
    state.players[0] = { ...state.players[0], cash: 5000 };
    const areaId = 'area_dawn';
    const initialPrice = state.areas[areaId].stockPrice;

    state = buyStockShares(state, 'p1', areaId, 10, []);
    expect(state.areas[areaId].stockPrice).toBeGreaterThan(initialPrice);

    const peakedPrice = state.areas[areaId].stockPrice;
    state = sellStockShares(state, 'p1', areaId, 10, []);
    expect(state.areas[areaId].stockPrice).toBeLessThan(peakedPrice);

    // Curse shop in area_dawn using field spell
    state.tiles.nw_se = { ...state.tiles.nw_se, ownerId: 'p2' };
    state.players[0] = { ...state.players[0], fieldSpells: ['fs_abyss_curse'] };
    const beforeCurse = state.areas[areaId].stockPrice;
    state = useFieldSpell(state, 'p1', 'fs_abyss_curse', undefined, 'nw_se', undefined, []);
    expect(state.tiles.nw_se.cursedTurns).toBe(3);
    expect(state.areas[areaId].stockPrice).toBeLessThan(beforeCurse);

    // Cleanse curse restores stock price
    state.tiles.nw_se = { ...state.tiles.nw_se, cursedTurns: 0 };
    state = { ...state, areas: recalculateAllAreas(state) };
    expect(state.areas[areaId].stockPrice).toBe(beforeCurse);
  });

  it('executes player negotiation swap properly', () => {
    let state = makeTestState();
    state.tiles.nw_se = { ...state.tiles.nw_se, ownerId: 'p1' };
    state.tiles.nw_s2 = { ...state.tiles.nw_s2, ownerId: 'p2' };
    const next = applyNegotiationOffer(state, {
      fromPlayerId: 'p1',
      toPlayerId: 'p2',
      offerCash: 200,
      offerTileIds: ['nw_se'],
      offerItemIds: [],
      requestCash: 0,
      requestTileIds: ['nw_s2'],
      requestItemIds: [],
    });
    expect(next.tiles.nw_se.ownerId).toBe('p2');
    expect(next.tiles.nw_s2.ownerId).toBe('p1');
    expect(next.players[0].cash).toBe(1300);
    expect(next.players[1].cash).toBe(1700);
  });

  it('gives monopoly stock bonus and previews invest before/after impact', () => {
    let state = makeTestState();
    state.players[0] = { ...state.players[0], stocks: { area_dawn: 10 } };
    const beforeMonopoly = state.areas.area_dawn.stockPrice;
    // Own all 4 shops in area_dawn -> monopoly bonus
    state.tiles.nw_se = { ...state.tiles.nw_se, ownerId: 'p1' };
    state.tiles.nw_s2 = { ...state.tiles.nw_s2, ownerId: 'p1' };
    state.tiles.nw_n1 = { ...state.tiles.nw_n1, ownerId: 'p1' };
    state.tiles.nw_n2 = { ...state.tiles.nw_n2, ownerId: 'p1' };
    state = { ...state, areas: recalculateAllAreas(state) };
    expect(state.areas.area_dawn.stockPrice).toBeGreaterThan(beforeMonopoly);

    const preview = previewInvestImpact(state, 'nw_se', 200, 'p1');
    expect(preview.newFee).toBeGreaterThan(preview.oldFee);
    expect(preview.newStockPrice).toBeGreaterThanOrEqual(preview.oldStockPrice);
  });
});
