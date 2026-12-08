import { describe, expect, it } from 'vitest';
import { ALL_JOB_IDS, isJobUnlocked, JOBS } from '../../data/jobs';
import { GameEvent, GameState, LobbyPlayerSlot, LobbySettings } from '../../types/game';
import { cashOutCasino } from '../casino';
import { getInvestActualCost, getShopPurchaseCost } from '../economy';
import { createInitialGameState, reduceGameState } from '../reducer';
import {
  changePlayerJob,
  getJobExpForNextLevel,
  getPlayerJobExp,
  getPlayerJobLevel,
  grantExpAndLevelUp,
  sanitizeInheritPassives,
  useFieldSpell,
} from '../rpg';

function makeMasteryTestState(seed = 12345): GameState {
  const settings: LobbySettings = {
    mapId: 'simple_ring',
    mapCustomPreset: 'STANDARD',
    victoryMode: 'TARGET_NET_WORTH',
    targetNetWorth: 12000,
    turnLimit: 30,
    bankruptcyMode: 'REVIVE',
    turnTimerSeconds: 0,
  };
  const slots: LobbyPlayerSlot[] = [
    {
      slotIndex: 0,
      name: 'テスト勇者',
      isCpu: false,
      cpuDifficulty: 'NORMAL',
      cpuPersonality: 'BALANCED',
      characterId: 'crow',
      jobId: 'WARRIOR',
      reconnectToken: 'tok1',
    },
    {
      slotIndex: 1,
      name: 'CPU2',
      isCpu: true,
      cpuDifficulty: 'NORMAL',
      cpuPersonality: 'INVESTOR',
      characterId: 'seraphina',
      jobId: 'MAGE',
      reconnectToken: 'tok2',
    },
    {
      slotIndex: 2,
      name: 'CPU3',
      isCpu: true,
      cpuDifficulty: 'NORMAL',
      cpuPersonality: 'FIGHTER',
      characterId: 'valkyria',
      jobId: 'PRIEST',
      reconnectToken: 'tok3',
    },
    {
      slotIndex: 3,
      name: 'CPU4',
      isCpu: true,
      cpuDifficulty: 'NORMAL',
      cpuPersonality: 'TRICKSTER',
      characterId: 'kael',
      jobId: 'THIEF',
      reconnectToken: 'tok4',
    },
  ];
  return createInitialGameState(settings, slots, seed, { randomizeTurnOrder: false });
}

describe('Job Lv 1-5 Mastery & Inherit Passives', () => {
  it('defines masterStatBonus and inheritPassive metadata on all 27 jobs', () => {
    expect(ALL_JOB_IDS).toHaveLength(27);
    for (const jid of ALL_JOB_IDS) {
      const job = JOBS[jid];
      expect(job.masterStatBonus).toBeTruthy();
      expect(Object.keys(job.masterStatBonus).length).toBeGreaterThan(0);
      expect(job.inheritPassiveName.trim().length).toBeGreaterThan(0);
      expect(job.inheritPassiveDesc.trim().length).toBeGreaterThan(0);
    }
    expect(getJobExpForNextLevel(1)).toBe(80);
    expect(getJobExpForNextLevel(2)).toBe(120);
    expect(getJobExpForNextLevel(3)).toBe(160);
    expect(getJobExpForNextLevel(4)).toBe(200);
    expect(getJobExpForNextLevel(5)).toBe(0);
  });

  it('preserves player level and base stats across job changes and does not master at JLv 1-4', () => {
    let state = makeMasteryTestState();
    expect(state.players[0].masteredJobs).toEqual([]);
    expect(getPlayerJobLevel(state.players[0], 'WARRIOR')).toBe(1);

    // 300 EXP -> JLv3 (80+120=200消費、残り100) だがまだ未マスター
    const events1: GameEvent[] = [];
    state = grantExpAndLevelUp(state, 'p1', 300, events1);
    const pBefore = state.players[0];
    expect(getPlayerJobLevel(pBefore, 'WARRIOR')).toBe(3);
    expect(getPlayerJobExp(pBefore, 'WARRIOR')).toBe(100);
    expect(pBefore.masteredJobs).toEqual([]);
    expect(isJobUnlocked(pBefore, 'KNIGHT')).toBe(false);

    const savedLevel = pBefore.level;
    const savedStats = { ...pBefore.stats };

    // JLv3途中で MAGE に転職：キャラLvと基礎ステ維持、WARRIORはマスターされない
    state = changePlayerJob(state, 'p1', 'MAGE', []);
    const pAfter = state.players[0];
    expect(pAfter.jobId).toBe('MAGE');
    expect(pAfter.level).toBe(savedLevel);
    expect(pAfter.stats.maxHp).toBe(savedStats.maxHp);
    expect(pAfter.stats.at).toBe(savedStats.at);
    expect(pAfter.stats.df).toBe(savedStats.df);
    expect(pAfter.stats.mg).toBe(savedStats.mg);
    expect(pAfter.stats.sp).toBe(savedStats.sp);
    expect(pAfter.masteredJobs).toEqual([]);
    expect(getPlayerJobLevel(pAfter, 'MAGE')).toBe(1);
    expect(getPlayerJobExp(pAfter, 'MAGE')).toBe(0);

    // WARRIOR に戻すと保存された JLv3 / 100 JobEXP から再開する
    state = changePlayerJob(state, 'p1', 'WARRIOR', []);
    expect(getPlayerJobLevel(state.players[0], 'WARRIOR')).toBe(3);
    expect(getPlayerJobExp(state.players[0], 'WARRIOR')).toBe(100);
  });

  it('reaches JLv5 at 560 cumulative JobEXP, grants master bonus once, unlocks advanced jobs, and emits JOB_MASTERED', () => {
    let state = makeMasteryTestState();
    const baseAt = state.players[0].stats.at;
    const baseMaxHp = state.players[0].stats.maxHp;
    const events: GameEvent[] = [];

    // 560 JobEXP (80+120+160+200) を2回に分けて付与
    state = grantExpAndLevelUp(state, 'p1', 360, events); // 80+120+160 = JLv4
    expect(getPlayerJobLevel(state.players[0], 'WARRIOR')).toBe(4);
    expect(state.players[0].masteredJobs).toEqual([]);

    const beforeMasterAt = state.players[0].stats.at;
    const beforeMasterMaxHp = state.players[0].stats.maxHp;
    const masterEvents: GameEvent[] = [];
    state = grantExpAndLevelUp(state, 'p1', 200, masterEvents);

    const pMaster = state.players[0];
    expect(getPlayerJobLevel(pMaster, 'WARRIOR')).toBe(5);
    expect(pMaster.masteredJobs).toEqual(['WARRIOR']);
    expect(isJobUnlocked(pMaster, 'KNIGHT')).toBe(true);
    expect(isJobUnlocked(pMaster, 'BATTLEMASTER')).toBe(true);
    expect(pMaster.stats.at).toBeGreaterThanOrEqual(
      Math.max(baseAt, beforeMasterAt) + (JOBS.WARRIOR.masterStatBonus.at ?? 0),
    );
    expect(pMaster.stats.maxHp).toBeGreaterThanOrEqual(
      Math.max(baseMaxHp, beforeMasterMaxHp) + (JOBS.WARRIOR.masterStatBonus.maxHp ?? 0),
    );

    const masteredCutin = masterEvents.find((e) => e.type === 'JOB_MASTERED');
    expect(masteredCutin).toBeTruthy();
    expect(masteredCutin?.isCutin).toBe(true);

    // 追加EXPを与えても重複マスターや追加JOB_MASTEREDは発火しない
    const extraEvents: GameEvent[] = [];
    state = grantExpAndLevelUp(state, 'p1', 500, extraEvents);
    expect(state.players[0].masteredJobs).toEqual(['WARRIOR']);
    expect(extraEvents.some((e) => e.type === 'JOB_MASTERED')).toBe(false);

    // 転職して戻ってもマスター状態とボーナスは二重付与されない
    state = changePlayerJob(state, 'p1', 'KNIGHT', []);
    const atAfterSwitch = state.players[0].stats.at;
    state = changePlayerJob(state, 'p1', 'WARRIOR', []);
    expect(state.players[0].stats.at).toBe(atAfterSwitch);
  });

  it('applies secret job initial transform bonus only once per character across job switches', () => {
    let state = makeMasteryTestState();
    state = {
      ...state,
      players: state.players.map((p) =>
        p.id === 'p1' ? { ...p, level: 5, unlockedSecretJobs: ['DRAGON'] } : p,
      ),
    };

    const dragonBonusMaxHp = JOBS.DRAGON.masterStatBonus.maxHp ?? 0;
    expect(dragonBonusMaxHp).toBeGreaterThan(0);

    // 1回目 DRAGON 転職：初回覚醒ボーナス HP+25, AT+4 が入る
    const beforeHp = state.players[0].stats.maxHp;
    const beforeAt = state.players[0].stats.at;
    state = changePlayerJob(state, 'p1', 'DRAGON', []);
    expect(state.players[0].stats.maxHp).toBe(beforeHp + 25);
    expect(state.players[0].stats.at).toBe(beforeAt + 4);

    // 一旦 WARRIOR に戻ってから再度 DRAGON に転職しても初回ボーナスは2回入らない
    state = changePlayerJob(state, 'p1', 'WARRIOR', []);
    const hpBeforeSecond = state.players[0].stats.maxHp;
    const atBeforeSecond = state.players[0].stats.at;
    state = changePlayerJob(state, 'p1', 'DRAGON', []);
    expect(state.players[0].stats.maxHp).toBe(hpBeforeSecond);
    expect(state.players[0].stats.at).toBe(atBeforeSecond);
  });

  it('validates SET_INHERIT_PASSIVES rules and auto-adjusts equipped inherits on job change', () => {
    let state = makeMasteryTestState();
    state = {
      ...state,
      phase: 'PRE_ROLL',
      players: state.players.map((p) =>
        p.id === 'p1'
          ? {
              ...p,
              jobId: 'KNIGHT',
              masteredJobs: ['WARRIOR', 'MERCHANT', 'MAGE', 'KNIGHT'],
              equippedInheritJobIds: [],
            }
          : p,
      ),
    };

    // 重複・未マスター(THIEF)・現在職(KNIGHT)・3件目(MAGE)を含む入力が正しくサニタイズされる
    const sanitized = sanitizeInheritPassives(state.players[0], [
      'KNIGHT',
      'THIEF',
      'WARRIOR',
      'WARRIOR',
      'MERCHANT',
      'MAGE',
    ]);
    expect(sanitized).toEqual(['WARRIOR', 'MERCHANT']);

    // PRE_ROLL 中は reducer で有効化
    let res = reduceGameState(state, {
      type: 'SET_INHERIT_PASSIVES',
      playerId: 'p1',
      jobIds: ['KNIGHT', 'WARRIOR', 'MERCHANT', 'MAGE'],
    });
    expect(res.state.players[0].equippedInheritJobIds).toEqual(['WARRIOR', 'MERCHANT']);

    // BATTLE などの非許可フェーズでは変更が無視される
    const battleState: GameState = { ...res.state, phase: 'BATTLE' };
    const blockedRes = reduceGameState(battleState, {
      type: 'SET_INHERIT_PASSIVES',
      playerId: 'p1',
      jobIds: ['MAGE'],
    });
    expect(blockedRes.state.players[0].equippedInheritJobIds).toEqual(['WARRIOR', 'MERCHANT']);

    // WARRIOR に転職すると、同一職 WARRIOR が自動除外され空いた枠にマスター済職が補填される
    const switched = changePlayerJob(res.state, 'p1', 'WARRIOR', []);
    const eqAfter = switched.players[0].equippedInheritJobIds ?? [];
    expect(eqAfter).not.toContain('WARRIOR');
    expect(eqAfter).toContain('MERCHANT');
    expect(eqAfter.length).toBe(2);
  });

  it('applies inherit passive gameplay effects across economy, casino, JobEXP, and debuff duration', () => {
    const state = makeMasteryTestState();
    const shopTileId = state.tileOrder.find((id) => state.tiles[id].type === 'SHOP')!;
    const shopTile = state.tiles[shopTileId];

    // 1. MERCHANT 継承で店舗購入・増資が 5%OFF
    const normalBuyer = state.players[0];
    const inheritMerchant = {
      ...normalBuyer,
      masteredJobs: ['MERCHANT'] as GameState['players'][0]['masteredJobs'],
      equippedInheritJobIds: ['MERCHANT'] as GameState['players'][0]['equippedInheritJobIds'],
    };
    expect(getShopPurchaseCost(shopTile, inheritMerchant)).toBe(
      Math.floor((shopTile.basePrice ?? 0) * 0.95),
    );
    expect(getInvestActualCost(200, inheritMerchant)).toBe(190);

    // 2. LIQUID_METAL_SLIME 継承で EXP と JobEXP の両方が +15%
    let slState: GameState = {
      ...state,
      players: state.players.map((p) =>
        p.id === 'p1'
          ? {
              ...p,
              jobId: 'WARRIOR',
              masteredJobs: ['LIQUID_METAL_SLIME'],
              equippedInheritJobIds: ['LIQUID_METAL_SLIME'],
            }
          : p,
      ),
    };
    slState = grantExpAndLevelUp(slState, 'p1', 200, []);
    // Math.floor(200 * 1.15) = 229 EXP -> JLv1(80)+JLv2(120)=200消費で JLv3 + 29 JobEXP
    expect(getPlayerJobLevel(slState.players[0], 'WARRIOR')).toBe(3);
    expect(getPlayerJobExp(slState.players[0], 'WARRIOR')).toBe(Math.floor(200 * 1.15) - 200);

    // 3. GADABOUT 継承でカジノ払戻 +8%
    const casinoState: GameState = {
      ...state,
      phase: 'CASINO',
      players: state.players.map((p) =>
        p.id === 'p1'
          ? {
              ...p,
              cash: 1000,
              masteredJobs: ['GADABOUT'],
              equippedInheritJobIds: ['GADABOUT'],
            }
          : p,
      ),
      casino: {
        playerId: 'p1',
        gameType: 'HIGH_LOW',
        wager: 100,
        step: 'PLAYING',
        streak: 1,
        accumulatedPrize: 500,
        currentCard: 7,
        prizeWon: 0,
        message: 'テスト',
      },
    };
    const cashOutRes = cashOutCasino(casinoState, 'p1', []);
    // 500 * 1.08 = 540G 増加
    expect(cashOutRes.players[0].cash).toBe(1540);

    // 4. RANGER 継承で敵からのフィールド呪文デバフ期間が -1ターン (最低1ターン)
    const debuffTarget = {
      ...state.players[1],
      masteredJobs: ['RANGER'] as GameState['players'][0]['masteredJobs'],
      equippedInheritJobIds: ['RANGER'] as GameState['players'][0]['equippedInheritJobIds'],
    };
    const spellState: GameState = {
      ...state,
      players: [
        { ...state.players[0], fieldSpells: ['fs_gravity_bind'] },
        debuffTarget,
        state.players[2],
        state.players[3],
      ],
    };
    const castState = useFieldSpell(
      spellState,
      'p1',
      'fs_gravity_bind',
      'p2',
      undefined,
      undefined,
      [],
    );
    // 基本2ターン - 1 (RANGER継承) = 1ターン
    expect(castState.players[1].diceLimitTurns).toBe(1);
  });
});
