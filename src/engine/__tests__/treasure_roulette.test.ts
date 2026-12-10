import { describe, expect, it } from 'vitest';
import { MAPS, MAP_BY_ID } from '../../data/maps';
import {
  GameState,
  LobbyPlayerSlot,
  LobbySettings,
  MapCustomPreset,
  TileType,
} from '../../types/game';
import { createInitialGameState, reduceGameState } from '../reducer';
import { rollRandomTreasure } from '../rpg';

function makeTreasureTestState(
  mapId = 'simple_ring',
  preset: MapCustomPreset = 'STANDARD',
  seed = 98765,
): GameState {
  const mapDef = MAP_BY_ID[mapId] ?? MAPS[0];
  const settings: LobbySettings = {
    mapId: mapDef.id,
    mapCustomPreset: preset,
    victoryMode: 'TARGET_NET_WORTH',
    targetNetWorth: mapDef.recommendedTargetWorth.STANDARD,
    turnLimit: 30,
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
      jobId: 'PRIEST',
      reconnectToken: 't3',
    },
    {
      slotIndex: 3,
      name: 'P4',
      isCpu: true,
      cpuDifficulty: 'NORMAL',
      cpuPersonality: 'TRICKSTER',
      characterId: 'kael',
      jobId: 'THIEF',
      reconnectToken: 't4',
    },
  ];
  return createInitialGameState(settings, slots, seed, { randomizeTurnOrder: false });
}

describe('Treasure 16-Slot Roulette & Lobby Map Custom Presets', () => {
  it('rolls 3 chest tiers with 16 shuffled slots, valid winningIndex, and coherent payload', () => {
    let state = makeTreasureTestState();
    const seenTiers = new Set<string>();
    const seenKinds = new Set<string>();

    for (let i = 0; i < 60; i++) {
      const res = rollRandomTreasure({ ...state, rngState: 1000 + i * 7919 }, 'p1');
      const tr = res.treasure;
      expect(tr.chestTier).toBeTruthy();
      seenTiers.add(tr.chestTier!);

      expect(tr.rouletteSlots).toBeDefined();
      expect(tr.rouletteSlots).toHaveLength(16);
      expect(typeof tr.winningIndex).toBe('number');
      expect(tr.winningIndex!).toBeGreaterThanOrEqual(0);
      expect(tr.winningIndex!).toBeLessThan(16);

      const chosen = tr.rouletteSlots![tr.winningIndex!];
      seenKinds.add(chosen.kind);

      if (chosen.kind === 'TRAP') {
        expect(tr.trapType).toBe(chosen.trapType);
        expect(tr.goldAmount).toBe(0);
        expect(tr.itemId).toBeNull();
        expect(tr.secretJobId).toBeNull();
      } else if (chosen.kind === 'GOLD') {
        expect(tr.trapType).toBeNull();
        expect(tr.goldAmount).toBe(chosen.goldAmount);
      } else if (chosen.kind === 'SECRET_JOB') {
        expect(tr.trapType).toBeNull();
        expect(tr.secretJobId).toBe(chosen.secretJobId);
      } else {
        expect(tr.trapType).toBeNull();
        expect(tr.itemId).toBe(chosen.itemId);
      }
      state = { ...state, rngState: res.nextRng };
    }

    expect(seenTiers.has('WOOD')).toBe(true);
    expect(seenTiers.has('SILVER')).toBe(true);
    expect(seenTiers.has('CURSED_GOLD')).toBe(true);
    expect(seenKinds.has('GOLD')).toBe(true);
    expect(seenKinds.has('TRAP')).toBe(true);
  });

  it('increases trap dodge frequency for high-SP rogue jobs with RANGER inherit', () => {
    const baseState = makeTreasureTestState();
    const slowState: GameState = {
      ...baseState,
      players: baseState.players.map((p) =>
        p.id === 'p1' ? { ...p, jobId: 'WARRIOR', stats: { ...p.stats, sp: 1 } } : p,
      ),
    };
    const rogueState: GameState = {
      ...baseState,
      players: baseState.players.map((p) =>
        p.id === 'p1'
          ? {
              ...p,
              jobId: 'NINJA',
              stats: { ...p.stats, sp: 60 },
              masteredJobs: ['RANGER'],
              equippedInheritJobIds: ['RANGER'],
            }
          : p,
      ),
    };

    let slowTraps = 0;
    let slowDodges = 0;
    let rogueTraps = 0;
    let rogueDodges = 0;

    for (let i = 0; i < 250; i++) {
      const seed = 500 + i * 3137;
      const rSlow = rollRandomTreasure({ ...slowState, rngState: seed }, 'p1').treasure;
      if (rSlow.trapType) {
        slowTraps++;
        if (rSlow.trapDodged) slowDodges++;
      }
      const rRogue = rollRandomTreasure({ ...rogueState, rngState: seed }, 'p1').treasure;
      if (rRogue.trapType) {
        rogueTraps++;
        if (rRogue.trapDodged) rogueDodges++;
      }
    }

    expect(slowTraps).toBeGreaterThan(10);
    expect(rogueTraps).toBeGreaterThan(10);
    const slowRate = slowDodges / slowTraps;
    const rogueRate = rogueDodges / rogueTraps;
    expect(rogueRate).toBeGreaterThan(slowRate);
    expect(slowRate).toBeGreaterThanOrEqual(0.05);
    expect(rogueRate).toBeLessThanOrEqual(0.8);
  });

  it('resolves traps safely without bankruptcy or coffin death, and skips harm when dodged', () => {
    const baseState = makeTreasureTestState();

    // 1. 回避時は被害なし
    const dodgedState: GameState = {
      ...baseState,
      phase: 'TREASURE_EVENT',
      players: baseState.players.map((p) =>
        p.id === 'p1' ? { ...p, cash: 200, stats: { ...p.stats, hp: 10, maxHp: 80 } } : p,
      ),
      treasure: {
        playerId: 'p1',
        itemId: null,
        secretJobId: null,
        goldAmount: 0,
        sellValue: 0,
        headline: 'ワナ見切り',
        description: '見切った',
        chestTier: 'SILVER',
        chestName: '銀の宝箱',
        trapType: 'LOSE_GOLD',
        trapValue: 500,
        trapDodged: true,
      },
    };
    const dodgedRes = reduceGameState(dodgedState, {
      type: 'RESOLVE_TREASURE',
      playerId: 'p1',
      mode: 'EQUIP_OR_KEEP',
    });
    expect(dodgedRes.state.players[0].cash).toBe(200);
    expect(dodgedRes.state.players[0].stats.hp).toBe(10);

    // 2. LOSE_GOLD 被弾で所持金不足でも 0G クランプ（強制売却/破産にならない）
    const goldTrapState: GameState = {
      ...dodgedState,
      treasure: {
        ...dodgedState.treasure!,
        trapType: 'LOSE_GOLD',
        trapValue: 500,
        trapDodged: false,
      },
    };
    const goldTrapRes = reduceGameState(goldTrapState, {
      type: 'RESOLVE_TREASURE',
      playerId: 'p1',
      mode: 'EQUIP_OR_KEEP',
    });
    expect(goldTrapRes.state.players[0].cash).toBe(0);
    expect(goldTrapRes.state.phase).not.toBe('LIQUIDATION');

    // 3. LOSE_HP 被弾で致死ダメージでも HP1 生存（棺桶送りにならない）
    const hpTrapState: GameState = {
      ...dodgedState,
      treasure: {
        ...dodgedState.treasure!,
        trapType: 'LOSE_HP',
        trapValue: 50,
        trapDodged: false,
      },
    };
    const hpTrapRes = reduceGameState(hpTrapState, {
      type: 'RESOLVE_TREASURE',
      playerId: 'p1',
      mode: 'EQUIP_OR_KEEP',
    });
    expect(hpTrapRes.state.players[0].stats.hp).toBe(1);
    expect(hpTrapRes.state.players[0].downTurns).toBe(0);
  });

  it('preserves fixed structural tiles across all 12 maps under all 4 mapCustomPresets while boosting target event tiles', () => {
    const fixedTypes = new Set<TileType>([
      'BANK',
      'MARK',
      'SHOP',
      'WARP',
      'ARMORY',
      'ARCANE_SHOP',
      'STOCK',
    ]);

    for (const mapDef of MAPS) {
      const standard = makeTreasureTestState(mapDef.id, 'STANDARD', 2026);
      const treasureRich = makeTreasureTestState(mapDef.id, 'TREASURE_RICH', 2026);
      const monsterRich = makeTreasureTestState(mapDef.id, 'MONSTER_RICH', 2026);
      const chaosRich = makeTreasureTestState(mapDef.id, 'CHAOS_RICH', 2026);

      const countType = (st: GameState, types: TileType[]) =>
        st.tileOrder.filter((tid) => types.includes(st.tiles[tid].type)).length;

      for (const variant of [treasureRich, monsterRich, chaosRich]) {
        expect(variant.tileOrder).toEqual(standard.tileOrder);
        for (const tid of standard.tileOrder) {
          if (fixedTypes.has(standard.tiles[tid].type)) {
            expect(variant.tiles[tid].type).toBe(standard.tiles[tid].type);
            expect(variant.tiles[tid].areaId).toBe(standard.tiles[tid].areaId);
            expect(variant.tiles[tid].basePrice).toBe(standard.tiles[tid].basePrice);
          }
        }
      }

      expect(countType(treasureRich, ['TREASURE'])).toBeGreaterThan(
        countType(standard, ['TREASURE']),
      );
      expect(countType(monsterRich, ['MONSTER'])).toBeGreaterThan(
        countType(standard, ['MONSTER']),
      );
      expect(countType(chaosRich, ['CASINO', 'CHANCE'])).toBeGreaterThan(
        countType(standard, ['CASINO', 'CHANCE']),
      );
    }
  });
});
