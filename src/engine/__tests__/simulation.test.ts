import { describe, expect, it } from 'vitest';
import { computeCpuAction } from '../../ai/cpuDecision';
import { CHARACTER_SPRITE_PROFILES } from '../../components/PixelSprites';
import { CHARACTERS } from '../../data/characters';
import { MAPS } from '../../data/maps';
import { getExpectedActorIds } from '../../network/localTransport';
import { LobbyPlayerSlot, LobbySettings } from '../../types/game';
import { createInitialGameState, reduceGameState } from '../reducer';

describe('Full 4-CPU Automated Game Simulation', () => {
  it('completes full TURN_LIMIT games cleanly across all 11 maps without stalling or NaN', () => {
    const slots: LobbyPlayerSlot[] = [
      {
        slotIndex: 0,
        name: 'CPU1',
        isCpu: true,
        cpuDifficulty: 'HARD',
        cpuPersonality: 'INVESTOR',
        characterId: 'crow',
        jobId: 'WARRIOR',
        reconnectToken: 'c1',
      },
      {
        slotIndex: 1,
        name: 'CPU2',
        isCpu: true,
        cpuDifficulty: 'NORMAL',
        cpuPersonality: 'FIGHTER',
        characterId: 'valkyria',
        jobId: 'MAGE',
        reconnectToken: 'c2',
      },
      {
        slotIndex: 2,
        name: 'CPU3',
        isCpu: true,
        cpuDifficulty: 'HARD',
        cpuPersonality: 'TRICKSTER',
        characterId: 'joker',
        jobId: 'THIEF',
        reconnectToken: 'c3',
      },
      {
        slotIndex: 3,
        name: 'CPU4',
        isCpu: true,
        cpuDifficulty: 'NORMAL',
        cpuPersonality: 'BALANCED',
        characterId: 'seraphina',
        jobId: 'PRIEST',
        reconnectToken: 'c4',
      },
    ];

    for (const map of MAPS) {
      const settings: LobbySettings = {
        mapId: map.id,
        victoryMode: 'TURN_LIMIT',
        targetNetWorth: map.recommendedTargetWorth.SHORT,
        turnLimit: 25,
        bankruptcyMode: 'REVIVE',
        turnTimerSeconds: 0,
      };

      let state = createInitialGameState(settings, slots, 12345 + map.id.length);
      let steps = 0;
      const maxSteps = 15000;

      while (state.phase !== 'GAME_OVER' && steps < maxSteps) {
        steps += 1;
        const actors = getExpectedActorIds(state);
        expect(actors.length).toBeGreaterThan(0);

        const action = computeCpuAction(state, actors[0]);
        expect(action, `No CPU action for phase ${state.phase}`).not.toBeNull();

        const res = reduceGameState(state, action!);
        expect(
          res.state.seq,
          `State seq did not advance at step ${steps}, phase=${state.phase}, action=${JSON.stringify(action)}`,
        ).toBeGreaterThan(state.seq);
        state = res.state;

        for (const p of state.players) {
          expect(Number.isNaN(p.cash)).toBe(false);
          expect(Number.isNaN(p.stats.hp)).toBe(false);
        }
      }

      expect(state.phase, `Map ${map.id} did not finish within ${maxSteps} steps`).toBe(
        'GAME_OVER',
      );
      expect(state.winnerId).not.toBeNull();
    }
  }, 35000);

  it('completes a TARGET_NET_WORTH game cleanly when target is reachable', () => {
    const slots: LobbyPlayerSlot[] = [
      {
        slotIndex: 0,
        name: 'CPU1',
        isCpu: true,
        cpuDifficulty: 'HARD',
        cpuPersonality: 'INVESTOR',
        characterId: 'crow',
        jobId: 'WARRIOR',
        reconnectToken: 'c1',
      },
      {
        slotIndex: 1,
        name: 'CPU2',
        isCpu: true,
        cpuDifficulty: 'HARD',
        cpuPersonality: 'INVESTOR',
        characterId: 'seraphina',
        jobId: 'PRIEST',
        reconnectToken: 'c2',
      },
      {
        slotIndex: 2,
        name: 'CPU3',
        isCpu: true,
        cpuDifficulty: 'NORMAL',
        cpuPersonality: 'BALANCED',
        characterId: 'valkyria',
        jobId: 'MAGE',
        reconnectToken: 'c3',
      },
      {
        slotIndex: 3,
        name: 'CPU4',
        isCpu: true,
        cpuDifficulty: 'NORMAL',
        cpuPersonality: 'FIGHTER',
        characterId: 'joker',
        jobId: 'THIEF',
        reconnectToken: 'c4',
      },
    ];

    const settings: LobbySettings = {
      mapId: 'sunlight_ring',
      victoryMode: 'TARGET_NET_WORTH',
      targetNetWorth: 5000,
      turnLimit: 100,
      bankruptcyMode: 'REVIVE',
      turnTimerSeconds: 0,
    };

    let state = createInitialGameState(settings, slots, 9999);
    let steps = 0;
    while (state.phase !== 'GAME_OVER' && steps < 18000) {
      steps += 1;
      const actors = getExpectedActorIds(state);
      const action = computeCpuAction(state, actors[0]);
      expect(action).not.toBeNull();
      state = reduceGameState(state, action!).state;
    }

    expect(state.phase).toBe('GAME_OVER');
    expect(state.winnerId).not.toBeNull();
    expect((state.netWorthHistory ?? []).length).toBeGreaterThanOrEqual(2);
    expect(state.matchStats).toBeDefined();
  });

  it('randomizes initial turn order across seeds and defines sprites for all 16 characters', () => {
    const slots: LobbyPlayerSlot[] = [
      {
        slotIndex: 0,
        name: 'A',
        isCpu: false,
        cpuDifficulty: 'NORMAL',
        cpuPersonality: 'BALANCED',
        characterId: 'crow',
        jobId: 'WARRIOR',
        reconnectToken: 't1',
      },
      {
        slotIndex: 1,
        name: 'B',
        isCpu: true,
        cpuDifficulty: 'NORMAL',
        cpuPersonality: 'INVESTOR',
        characterId: 'ren',
        jobId: 'PRIEST',
        reconnectToken: 't2',
      },
      {
        slotIndex: 2,
        name: 'C',
        isCpu: true,
        cpuDifficulty: 'NORMAL',
        cpuPersonality: 'FIGHTER',
        characterId: 'sylph',
        jobId: 'MAGE',
        reconnectToken: 't3',
      },
      {
        slotIndex: 3,
        name: 'D',
        isCpu: true,
        cpuDifficulty: 'NORMAL',
        cpuPersonality: 'TRICKSTER',
        characterId: 'bolt',
        jobId: 'THIEF',
        reconnectToken: 't4',
      },
    ];
    const settings: LobbySettings = {
      mapId: MAPS[0].id,
      victoryMode: 'TARGET_NET_WORTH',
      targetNetWorth: 8000,
      turnLimit: 30,
      bankruptcyMode: 'REVIVE',
      turnTimerSeconds: 0,
    };

    const firstOrders = new Set<string>();
    for (const seed of [101, 202, 303, 404, 505, 606, 707, 808]) {
      const s = createInitialGameState(settings, slots, seed);
      expect(s.players.map((p) => p.id).sort()).toEqual(['p1', 'p2', 'p3', 'p4']);
      firstOrders.add(s.players.map((p) => p.id).join(','));
    }
    expect(firstOrders.size).toBeGreaterThan(1);

    expect(CHARACTERS.length).toBe(16);
    for (const c of CHARACTERS) {
      expect(CHARACTER_SPRITE_PROFILES[c.id]).toBeDefined();
    }
  });

  it('completes all-HARD 4-CPU games across multiple seeds in both TARGET_NET_WORTH and TURN_LIMIT without NaN or infinite loops', () => {
    const hardSlots: LobbyPlayerSlot[] = [
      {
        slotIndex: 0,
        name: 'HARD1',
        isCpu: true,
        cpuDifficulty: 'HARD',
        cpuPersonality: 'INVESTOR',
        characterId: 'crow',
        jobId: 'MERCHANT',
        reconnectToken: 'h1',
      },
      {
        slotIndex: 1,
        name: 'HARD2',
        isCpu: true,
        cpuDifficulty: 'HARD',
        cpuPersonality: 'FIGHTER',
        characterId: 'valkyria',
        jobId: 'WARRIOR',
        reconnectToken: 'h2',
      },
      {
        slotIndex: 2,
        name: 'HARD3',
        isCpu: true,
        cpuDifficulty: 'HARD',
        cpuPersonality: 'TRICKSTER',
        characterId: 'nox',
        jobId: 'THIEF',
        reconnectToken: 'h3',
      },
      {
        slotIndex: 3,
        name: 'HARD4',
        isCpu: true,
        cpuDifficulty: 'HARD',
        cpuPersonality: 'BALANCED',
        characterId: 'seraphina',
        jobId: 'PRIEST',
        reconnectToken: 'h4',
      },
    ];

    for (const mode of ['TARGET_NET_WORTH', 'TURN_LIMIT'] as const) {
      for (const seed of [1001, 2027]) {
        const settings: LobbySettings = {
          mapId: 'simple_ring',
          victoryMode: mode,
          targetNetWorth: 7000,
          turnLimit: 25,
          bankruptcyMode: 'REVIVE',
          turnTimerSeconds: 0,
        };
        let state = createInitialGameState(settings, hardSlots, seed);
        let steps = 0;
        while (state.phase !== 'GAME_OVER' && steps < 15000) {
          steps++;
          const actors = getExpectedActorIds(state);
          expect(actors.length).toBeGreaterThan(0);
          const action = computeCpuAction(state, actors[0]);
          expect(action).not.toBeNull();
          const next = reduceGameState(state, action!).state;
          expect(next.seq).toBeGreaterThan(state.seq);
          state = next;
          for (const p of state.players) {
            expect(Number.isNaN(p.cash)).toBe(false);
            expect(Number.isNaN(p.stats.hp)).toBe(false);
          }
        }
        expect(state.phase).toBe('GAME_OVER');
        expect(state.winnerId).not.toBeNull();
      }
    }
  }, 25000);
});
