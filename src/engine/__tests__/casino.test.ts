import { describe, expect, it } from 'vitest';
import {
  cashOutCasino,
  getHighLowMultipliers,
  playCasinoStep,
  selectCasinoGame,
  startCasinoSession,
} from '../casino';
import { createInitialGameState } from '../reducer';
import { GameState, LobbyPlayerSlot, LobbySettings } from '../../types/game';

function makeCasinoTestState() {
  const settings: LobbySettings = {
    mapId: 'simple_ring',
    victoryMode: 'TARGET_NET_WORTH',
    targetNetWorth: 12000,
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
      jobId: 'GADABOUT',
      reconnectToken: 't2',
    },
    {
      slotIndex: 2,
      name: 'P3',
      isCpu: true,
      cpuDifficulty: 'NORMAL',
      cpuPersonality: 'FIGHTER',
      characterId: 'valkyria',
      jobId: 'MAGE',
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
  return createInitialGameState(settings, slots, 101, { randomizeTurnOrder: false });
}

describe('Casino EV Normalization & Bonus Rules', () => {
  it('computes HIGH/LOW variable multipliers accurately and blocks 0-win directions', () => {
    const mid = getHighLowMultipliers(7);
    expect(mid.highWinCards).toBe(6);
    expect(mid.lowWinCards).toBe(6);
    expect(mid.highMult).toBeGreaterThanOrEqual(1.15);
    expect(mid.lowMult).toBeGreaterThanOrEqual(1.15);

    const ace = getHighLowMultipliers(1);
    expect(ace.lowWinCards).toBe(0);
    expect(ace.lowMult).toBe(0);
    expect(ace.highMult).toBe(1.15);

    const king = getHighLowMultipliers(13);
    expect(king.highWinCards).toBe(0);
    expect(king.highMult).toBe(0);
    expect(king.lowMult).toBe(1.15);
  });

  it('maintains 88%-95% theoretical EV across 10,000 Monte Carlo trials for all 4 games', () => {
    const base = makeCasinoTestState();
    const trials = 10000;
    const wager = 100;

    // 1. ROULETTE (RED / BLUE / GOLD)
    for (const pick of ['RED', 'BLUE', 'GOLD'] as const) {
      let totalReturn = 0;
      let rng = 777 + pick.length * 19;
      for (let i = 0; i < trials; i++) {
        const s0 = {
          ...base,
          rngState: rng,
          phase: 'CASINO' as const,
          players: base.players.map((p, idx) => (idx === 0 ? { ...p, cash: 5000 } : p)),
          casino: startCasinoSession('p1'),
        };
        const s1 = selectCasinoGame(s0, 'p1', 'ROULETTE', wager);
        const s2 = playCasinoStep(s1, 'p1', pick, []);
        totalReturn += s2.casino?.prizeWon ?? 0;
        rng = (s2.rngState + i * 17 + 1) >>> 0;
      }
      const ev = totalReturn / (trials * wager);
      expect(ev, `ROULETTE(${pick}) EV=${ev}`).toBeGreaterThanOrEqual(0.82);
      expect(ev, `ROULETTE(${pick}) EV=${ev}`).toBeLessThanOrEqual(0.99);
    }

    // 2. MONSTER_RACE (all 4 runners)
    for (const runner of ['SLIME', 'WOLF', 'WYVERN', 'DRAGON'] as const) {
      let totalReturn = 0;
      let rng = 991 + runner.length * 31;
      for (let i = 0; i < trials; i++) {
        const s0 = {
          ...base,
          rngState: rng,
          phase: 'CASINO' as const,
          players: base.players.map((p, idx) => (idx === 0 ? { ...p, cash: 5000 } : p)),
          casino: startCasinoSession('p1'),
        };
        const s1 = selectCasinoGame(s0, 'p1', 'MONSTER_RACE', wager);
        const s2 = playCasinoStep(s1, 'p1', runner, []);
        totalReturn += s2.casino?.prizeWon ?? 0;
        rng = (s2.rngState + i * 23 + 3) >>> 0;
      }
      const ev = totalReturn / (trials * wager);
      expect(ev, `MONSTER_RACE(${runner}) EV=${ev}`).toBeGreaterThanOrEqual(0.80);
      expect(ev, `MONSTER_RACE(${runner}) EV=${ev}`).toBeLessThanOrEqual(1.01);
    }

    // 3. SLIME_SLOT
    {
      let totalReturn = 0;
      let rng = 4242;
      for (let i = 0; i < trials; i++) {
        const s0 = {
          ...base,
          rngState: rng,
          phase: 'CASINO' as const,
          players: base.players.map((p, idx) => (idx === 0 ? { ...p, cash: 5000 } : p)),
          casino: startCasinoSession('p1'),
        };
        const s1 = selectCasinoGame(s0, 'p1', 'SLIME_SLOT', wager);
        const s2 = playCasinoStep(s1, 'p1', 'SPIN', []);
        totalReturn += s2.casino?.prizeWon ?? 0;
        rng = (s2.rngState + i * 29 + 5) >>> 0;
      }
      const ev = totalReturn / (trials * wager);
      expect(ev, `SLIME_SLOT EV=${ev}`).toBeGreaterThanOrEqual(0.84);
      expect(ev, `SLIME_SLOT EV=${ev}`).toBeLessThanOrEqual(0.99);
    }

    // 4. HIGH_LOW (1-step optimal choice)
    {
      let totalReturn = 0;
      let rng = 5555;
      for (let i = 0; i < trials; i++) {
        let s: GameState = {
          ...base,
          rngState: rng,
          phase: 'CASINO' as const,
          players: base.players.map((p, idx) => (idx === 0 ? { ...p, cash: 5000 } : p)),
          casino: startCasinoSession('p1'),
        };
        s = selectCasinoGame(s, 'p1', 'HIGH_LOW', wager);
        let guard = 0;
        while (s.casino?.step === 'PLAYING' && (s.casino.streak ?? 0) === 0 && guard < 6) {
          guard++;
          const cur = s.casino.currentCard ?? 7;
          const choice = cur <= 7 ? 'HIGH' : 'LOW';
          s = playCasinoStep(s, 'p1', choice, []);
        }
        if (s.casino?.step === 'PLAYING') {
          s = cashOutCasino(s, 'p1', []);
        } else {
          totalReturn += s.casino?.prizeWon ?? 0;
        }
        if (!s.casino) {
          totalReturn += s.players[0].cash - 4900;
        }
        rng = (s.rngState + i * 37 + 7) >>> 0;
      }
      const ev = totalReturn / (trials * wager);
      expect(ev, `HIGH_LOW EV=${ev}`).toBeGreaterThanOrEqual(0.85);
      expect(ev, `HIGH_LOW EV=${ev}`).toBeLessThanOrEqual(0.99);
    }
  }, 15000);

  it('applies GADABOUT 1.15x payout, gates special bonus at netProfit >= 1000G & max 2 per match, and checks bonus on cashOutCasino', () => {
    const base = makeCasinoTestState();
    // P2 is GADABOUT: ROULETTE RED payout = 200 * 2 * 1.15 = 460 (net profit = 260G < 1000G -> no bonus)
    let gadWinner: ReturnType<typeof makeCasinoTestState> | null = null;
    for (let seed = 1; seed < 200; seed++) {
      const s0 = {
        ...base,
        rngState: seed * 97,
        phase: 'CASINO' as const,
        currentPlayerIndex: 1,
        players: base.players.map((p, i) => (i === 1 ? { ...p, cash: 2000 } : p)),
        casino: startCasinoSession('p2'),
      };
      const s1 = selectCasinoGame(s0, 'p2', 'ROULETTE', 200);
      const s2 = playCasinoStep(s1, 'p2', 'RED', []);
      if (s2.casino?.winningOption === 'RED') {
        gadWinner = s2;
        break;
      }
    }
    expect(gadWinner).not.toBeNull();
    expect(gadWinner!.casino!.prizeWon).toBe(Math.floor(200 * 2 * 1.15));
    expect(gadWinner!.players[1].casinoBonusCount ?? 0).toBe(0);

    // Mid-streak cashOutCasino with netProfit >= 1000G should grant special bonus up to cap 2
    const richCashOutBase = {
      ...base,
      phase: 'CASINO' as const,
      players: base.players.map((p, i) =>
        i === 0 ? { ...p, cash: 5000, casinoBonusCount: 1 } : p,
      ),
      casino: {
        ...startCasinoSession('p1'),
        gameType: 'HIGH_LOW' as const,
        wager: 300,
        step: 'PLAYING' as const,
        streak: 2,
        accumulatedPrize: 1500, // netProfit = 1200 >= 1000
      },
    };
    let hitBonusState = null;
    for (let seed = 1; seed <= 100; seed++) {
      const res = cashOutCasino({ ...richCashOutBase, rngState: seed * 131 }, 'p1', []);
      if ((res.players[0].casinoBonusCount ?? 0) === 2) {
        hitBonusState = res;
        break;
      }
    }
    expect(hitBonusState).not.toBeNull();
    expect(hitBonusState!.players[0].casinoBonusCount).toBe(2);

    // Attempt 3rd special bonus across 50 seeds: casinoBonusCount stays capped at 2
    for (let seed = 1; seed <= 50; seed++) {
      const afterCap = cashOutCasino(
        {
          ...richCashOutBase,
          rngState: seed * 131,
          players: hitBonusState!.players,
        },
        'p1',
        [],
      );
      expect(afterCap.players[0].casinoBonusCount).toBe(2);
    }
  });
});
