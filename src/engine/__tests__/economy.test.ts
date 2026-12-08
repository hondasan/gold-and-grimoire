import { describe, expect, it } from 'vitest';
import {
  applyNegotiationOffer,
  buyStockShares,
  distributeDividends,
  getChainMultiplier,
  getInvestActualCost,
  getMaxShopTotalValue,
  getShopFee,
  getShopPurchaseCost,
  previewInvestImpact,
  recalculateAllAreas,
  sellStockShares,
} from '../economy';
import { getCheckpointToll } from '../board';
import { createInitialGameState, reduceGameState } from '../reducer';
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
  return createInitialGameState(settings, slots, 42, { randomizeTurnOrder: false });
}

describe('Economy & Stock System', () => {
  it('increases shop fee with chain multiplier and distributes 20% dividends to shareholders', () => {
    let state = makeTestState();
    // P1 owns nw1, nw_n1 in area_dawn
    state.tiles.nw1 = { ...state.tiles.nw1, ownerId: 'p1', shopValue: 300 };
    expect(getChainMultiplier(1)).toBe(1.0);
    const fee1 = getShopFee(state, state.tiles.nw1, 1500);

    state.tiles.nw_n1 = { ...state.tiles.nw_n1, ownerId: 'p1', shopValue: 300 };
    const fee2 = getShopFee(state, state.tiles.nw1, 1500);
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
    state.tiles.nw1 = { ...state.tiles.nw1, ownerId: 'p2' };
    state.players[0] = { ...state.players[0], fieldSpells: ['fs_abyss_curse'] };
    const beforeCurse = state.areas[areaId].stockPrice;
    state = useFieldSpell(state, 'p1', 'fs_abyss_curse', undefined, 'nw1', undefined, []);
    expect(state.tiles.nw1.cursedTurns).toBe(3);
    expect(state.areas[areaId].stockPrice).toBeLessThan(beforeCurse);

    // Cleanse curse restores stock price
    state.tiles.nw1 = { ...state.tiles.nw1, cursedTurns: 0 };
    state = { ...state, areas: recalculateAllAreas(state) };
    expect(state.areas[areaId].stockPrice).toBe(beforeCurse);
  });

  it('executes player negotiation swap properly', () => {
    let state = makeTestState();
    state.tiles.nw1 = { ...state.tiles.nw1, ownerId: 'p1' };
    state.tiles.nw_n1 = { ...state.tiles.nw_n1, ownerId: 'p2' };
    const next = applyNegotiationOffer(state, {
      fromPlayerId: 'p1',
      toPlayerId: 'p2',
      offerCash: 200,
      offerTileIds: ['nw1'],
      offerItemIds: [],
      requestCash: 0,
      requestTileIds: ['nw_n1'],
      requestItemIds: [],
    });
    expect(next.tiles.nw1.ownerId).toBe('p2');
    expect(next.tiles.nw_n1.ownerId).toBe('p1');
    expect(next.players[0].cash).toBe(1300);
    expect(next.players[1].cash).toBe(1700);
  });

  it('gives monopoly stock bonus and previews invest before/after impact', () => {
    let state = makeTestState();
    state.players[0] = { ...state.players[0], stocks: { area_dawn: 10 } };
    const beforeMonopoly = state.areas.area_dawn.stockPrice;
    // Own all 3 shops in area_dawn -> monopoly bonus
    state.tiles.nw1 = { ...state.tiles.nw1, ownerId: 'p1' };
    state.tiles.nw_n1 = { ...state.tiles.nw_n1, ownerId: 'p1' };
    state.tiles.nw_n2 = { ...state.tiles.nw_n2, ownerId: 'p1' };
    state = { ...state, areas: recalculateAllAreas(state) };
    expect(state.areas.area_dawn.stockPrice).toBeGreaterThan(beforeMonopoly);

    const preview = previewInvestImpact(state, 'nw1', 200, 'p1');
    expect(preview.newFee).toBeGreaterThan(preview.oldFee);
    expect(preview.newStockPrice).toBeGreaterThanOrEqual(preview.oldStockPrice);
  });

  it('allows selling 1 share at a time during liquidation, blocks premature bankruptcy, and pays dividends on settle', () => {
    let state = makeTestState();
    const areaId = 'area_dawn';
    const unit = state.areas[areaId].stockPrice;
    state.players[0] = { ...state.players[0], cash: 50, stocks: { [areaId]: 10 } };
    state.players[2] = { ...state.players[2], stocks: { [areaId]: 10 } };
    state = {
      ...state,
      phase: 'LIQUIDATION',
      liquidation: {
        playerId: 'p1',
        owedAmount: 100,
        creditorId: 'p2',
        reason: 'テスト買い物料',
        sourceAreaId: areaId,
        postAction: 'TURN_END',
      },
    };

    // 資産が残っているので未完済のまま破産確定できない
    const blocked = reduceGameState(state, { type: 'LIQUIDATE_CONFIRM', playerId: 'p1' });
    expect(blocked.state.phase).toBe('LIQUIDATION');
    expect(blocked.state.players[0].isEliminated).toBe(false);

    // 1株だけ売却
    const afterOne = reduceGameState(state, {
      type: 'LIQUIDATE_SELL_STOCK',
      playerId: 'p1',
      areaId,
      shares: 1,
    });
    expect(afterOne.state.players[0].stocks[areaId]).toBe(9);
    expect(afterOne.state.players[0].cash).toBe(50 + unit);

    // 必要株数を追加で売って支払い確定 → 完済し、p3（株主）へ相乗り配当が発生
    let cur = afterOne.state;
    while (cur.players[0].cash < 100) {
      cur = reduceGameState(cur, {
        type: 'LIQUIDATE_SELL_STOCK',
        playerId: 'p1',
        areaId,
        shares: 1,
      }).state;
    }
    const p3CashBefore = cur.players[2].cash;
    const settled = reduceGameState(cur, { type: 'LIQUIDATE_CONFIRM', playerId: 'p1' });
    expect(settled.state.liquidation).toBeNull();
    expect(settled.state.players[2].cash).toBeGreaterThan(p3CashBefore);
  });

  it('applies MERCHANT discounts/dividend bonus, SUPERSTAR fee bonus, and decays tradeDelta over rounds', () => {
    let state = makeTestState();
    state.players[0] = { ...state.players[0], jobId: 'MERCHANT', stocks: { area_dawn: 10 } };
    state.players[1] = { ...state.players[1], jobId: 'SUPERSTAR' };
    state.tiles.nw1 = { ...state.tiles.nw1, ownerId: 'p2', shopValue: 500 };

    // 商人 10%OFF
    expect(getShopPurchaseCost(state.tiles.nw1, state.players[0])).toBe(
      Math.floor((state.tiles.nw1.basePrice ?? 250) * 0.9),
    );

    // スーパースター買い物料 +15%
    const superstarFee = getShopFee(state, state.tiles.nw1, 1500);
    state.players[1] = { ...state.players[1], jobId: 'WARRIOR' };
    const normalFee = getShopFee(state, state.tiles.nw1, 1500);
    expect(superstarFee).toBeGreaterThan(normalFee);

    // tradeDelta はラウンド一周（currentPlayerIndex が 0 に戻る）で自然減衰する
    state.areas.area_dawn = { ...state.areas.area_dawn, tradeDelta: 4 };
    state = { ...state, currentPlayerIndex: 3, phase: 'TURN_END' };
    const nextRound = reduceGameState(state, { type: 'END_TURN', playerId: 'p4' });
    expect(nextRound.state.areas.area_dawn.tradeDelta).toBe(3);
  });

  it('enforces chain & invest cap multipliers, dividend 25% cap, invest discount 50% cap, checkpoint no-double-charge, and salary rubber-banding', () => {
    let state = makeTestState();

    // 1. 連鎖倍率 (1.0 / 1.4 / 2.0 / 2.8) & 増資上限倍率 (2.0 / 2.8 / 4.0 / 5.2)
    expect(getChainMultiplier(1)).toBe(1.0);
    expect(getChainMultiplier(2)).toBe(1.4);
    expect(getChainMultiplier(3)).toBe(2.0);
    expect(getChainMultiplier(4)).toBe(2.8);

    const tile = state.tiles.nw1;
    const baseP = tile.basePrice ?? 250;
    state.tiles.nw1 = { ...tile, ownerId: 'p1' };
    expect(getMaxShopTotalValue(state, state.tiles.nw1, 'p1')).toBe(Math.floor(baseP * 2.0));
    state.tiles.nw_n1 = { ...state.tiles.nw_n1, ownerId: 'p1' };
    expect(getMaxShopTotalValue(state, state.tiles.nw1, 'p1')).toBe(Math.floor(baseP * 2.8));

    // 2. 配当インフレ防止（少額買い物料50G＋99株保有＋MERCHANT・アクセサリーでも総配当 <= floor(50 * 0.25) = 12G）
    state.players[0] = {
      ...state.players[0],
      cash: 1000,
      jobId: 'MERCHANT',
      armorId: 'a_negotiator_coat',
      stocks: { area_dawn: 99 },
    };
    state.players[1] = {
      ...state.players[1],
      cash: 1000,
      stocks: { area_dawn: 99 },
    };
    const p0Before = state.players[0].cash;
    const p1Before = state.players[1].cash;
    const divRes = distributeDividends(state, 'area_dawn', 50, []);
    const totalPaid =
      (divRes.players[0].cash - p0Before) + (divRes.players[1].cash - p1Before);
    expect(totalPaid).toBeLessThanOrEqual(Math.floor(50 * 0.25));

    // 3. getInvestActualCost: MERCHANT(0.9) * halfPriceInvestReady(0.5) でも50%OFF上限
    const merchantHalf = {
      ...state.players[0],
      jobId: 'MERCHANT' as const,
      halfPriceInvestReady: true,
    };
    expect(getInvestActualCost(200, merchantHalf)).toBe(100);
    expect(getInvestActualCost(200, { ...merchantHalf, halfPriceInvestReady: false })).toBe(180);

    // 4. 関所(CHECKPOINT): 通過料30..120G & ちょうど停止時は通過料を二重徴収しない
    const cpTileId = state.tileOrder.find(
      (id) => state.tiles[id].type === 'SHOP' && state.tiles[id].neighbors.length > 0,
    )!;
    state.tiles[cpTileId] = {
      ...state.tiles[cpTileId],
      type: 'VACANT',
      facilityType: 'CHECKPOINT',
      ownerId: 'p2',
      shopValue: 2000,
      basePrice: 2000,
    };
    expect(getCheckpointToll(state.tiles[cpTileId])).toBeLessThanOrEqual(120);
    expect(getCheckpointToll(state.tiles[cpTileId])).toBeGreaterThanOrEqual(30);

    const neighbors = state.tiles[cpTileId].neighbors;
    const fromId = neighbors[0];
    const movingExactState = {
      ...state,
      phase: 'MOVING' as const,
      currentPlayerIndex: 0,
      stepMove: {
        totalSteps: 1,
        remainingSteps: 1,
        validNextTileIds: [cpTileId],
        awaitingBranchChoice: false,
        trail: [fromId],
      },
      players: state.players.map((p, i) =>
        i === 0 ? { ...p, positionTileId: fromId, prevTileId: null, cash: 1000 } : p,
      ),
    };
    const expectedToll = getShopFee(movingExactState, movingExactState.tiles[cpTileId], 1000, movingExactState.players[0]);
    expect(expectedToll).toBeLessThanOrEqual(120);
    const stepExact = reduceGameState(movingExactState, {
      type: 'STEP_FORWARD',
      playerId: 'p1',
      nextTileId: cpTileId,
    });
    // exact stop時: 通過料と着地料の二重徴収なし（きっかり1回分のみ徴収）
    expect(stepExact.state.players[0].cash).toBe(1000 - expectedToll);

    // 5. 銀行サラリーのラバーバンディング（最下位は1位より多くもらう）
    const bankNeighbors = state.tiles.bank.neighbors;
    const baseSalaryState = {
      ...state,
      phase: 'MOVING' as const,
      currentPlayerIndex: 0,
      stepMove: {
        totalSteps: 2,
        remainingSteps: 2,
        validNextTileIds: ['bank'],
        awaitingBranchChoice: false,
        trail: [bankNeighbors[0]],
      },
      players: state.players.map((p, idx) =>
        idx === 0
          ? {
              ...p,
              level: 3,
              cash: 500,
              marks: ['SPADE', 'HEART', 'DIAMOND', 'CLUB'] as any,
              positionTileId: bankNeighbors[0],
              prevTileId: null,
            }
          : { ...p, cash: 5000 },
      ),
    };
    const fourthBank = reduceGameState(baseSalaryState, {
      type: 'STEP_FORWARD',
      playerId: 'p1',
      nextTileId: 'bank',
    }).state;
    const firstSalaryState = {
      ...baseSalaryState,
      players: baseSalaryState.players.map((p, idx) =>
        idx === 0 ? { ...p, cash: 8000 } : { ...p, cash: 500 },
      ),
    };
    const firstBank = reduceGameState(firstSalaryState, {
      type: 'STEP_FORWARD',
      playerId: 'p1',
      nextTileId: 'bank',
    }).state;
    expect(fourthBank.bankPass!.salaryPaid).toBeGreaterThan(firstBank.bankPass!.salaryPaid);
  });
});
