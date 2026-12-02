import { describe, expect, it } from 'vitest';
import { isJobUnlocked } from '../../data/jobs';
import { LobbyPlayerSlot, LobbySettings } from '../../types/game';
import { applyPvpRewardChoice, initPvpBattle, resolveBattleExchange } from '../battle';
import { createInitialGameState } from '../reducer';
import { changePlayerJob, grantExpAndLevelUp } from '../rpg';

function makeTestState() {
  const settings: LobbyPlayerSlot[] = [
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
  const cfg: LobbySettings = {
    mapId: 'sunlight_ring',
    victoryMode: 'TARGET_NET_WORTH',
    targetNetWorth: 18000,
    turnLimit: 50,
    bankruptcyMode: 'REVIVE',
    turnTimerSeconds: 0,
  };
  return createInitialGameState(cfg, settings, 777);
}

describe('RPG & Battle Mechanics', () => {
  it('levels up randomly according to job growth and unlocks advanced jobs', () => {
    let state = makeTestState();
    expect(state.players[0].weaponId).toBe('w_iron_blade');
    state = grantExpAndLevelUp(state, 'p1', 600, []);
    expect(state.players[0].level).toBeGreaterThanOrEqual(4);
    expect(isJobUnlocked(state.players[0], 'KNIGHT')).toBe(true);

    state = changePlayerJob(state, 'p1', 'KNIGHT', []);
    expect(state.players[0].jobId).toBe('KNIGHT');
    expect(state.players[0].masteredJobs).toContain('WARRIOR');
  });

  it('counter reflects SPECIAL back onto attacker and applies prank title reward', () => {
    let state = makeTestState();
    state = initPvpBattle(state, 'p1', 'p2', []);
    expect(state.phase).toBe('BATTLE');

    // Make p1 go first or resolve whoever attacks
    const atkId =
      state.battle!.currentAttackerSide === 'A'
        ? state.battle!.attackerId
        : state.battle!.defenderId;
    const defId = atkId === 'p1' ? 'p2' : 'p1';
    const atkBeforeHp = state.players.find((p) => p.id === atkId)!.stats.hp;

    state = resolveBattleExchange(state, 'SPECIAL', 'COUNTER', []);
    const atkAfterHp = state.players.find((p) => p.id === atkId)!.stats.hp;
    expect(atkAfterHp).toBeLessThan(atkBeforeHp);

    // Check prank title reward directly
    state.pvpRewardWinnerId = atkId;
    state.pvpRewardLoserId = defId;
    state = applyPvpRewardChoice(
      state,
      atkId,
      'PRANK_TITLE',
      { prankTitle: 'おサイフ係' },
      [],
    );
    const loser = state.players.find((p) => p.id === defId)!;
    expect(loser.customTitle).toBe('おサイフ係');
    expect(loser.customTitleTurns).toBe(5);
  });
});
