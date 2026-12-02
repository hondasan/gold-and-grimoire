import { describe, expect, it } from 'vitest';
import { computeCpuAction } from '../../ai/cpuDecision';
import { MAPS } from '../../data/maps';
import { getExpectedActorIds } from '../../network/localTransport';
import { LobbyPlayerSlot, LobbySettings } from '../../types/game';
import { createInitialGameState, reduceGameState } from '../reducer';

describe('Full 4-CPU Automated Game Simulation', () => {
  it('completes full TURN_LIMIT games cleanly across all 3 maps without stalling or NaN', () => {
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
  }, 20000);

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
  });
});
