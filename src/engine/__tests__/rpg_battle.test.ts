import { describe, expect, it } from 'vitest';
import { getShopBuildingTier } from '../../components/PixelSprites';
import {
  ALL_JOB_IDS,
  isJobUnlocked,
  JOBS,
} from '../../data/jobs';
import {
  ARMORS,
  ATTACK_SPELLS,
  DEFENSE_SPELLS,
  getItemRarity,
  isShopPurchasable,
  ITEM_BY_ID,
  WEAPONS,
} from '../../data/items';
import { MONSTERS } from '../../data/monsters';
import { GameState, LobbyPlayerSlot, LobbySettings } from '../../types/game';
import { applyPvpRewardChoice, initMonsterBattle, initPvpBattle, resolveBattleExchange } from '../battle';
import { cashOutCasino, playCasinoStep, selectCasinoGame, startCasinoSession } from '../casino';
import { getActionHint } from '../hints';
import { createInitialGameState, reduceGameState } from '../reducer';
import {
  acceptDarkLordContract,
  changePlayerJob,
  getBattleEra,
  getEffectiveStats,
  grantExpAndLevelUp,
  previewEquipmentPurchase,
  unlockAndTransformSecretJob,
} from '../rpg';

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

  it('previews equipment 50% trade-in net cost and blocks duplicate purchase', () => {
    let state = makeTestState();
    const p1 = state.players[0]; // has w_iron_blade (price 350 -> refund 175)
    const previewSame = previewEquipmentPurchase(p1, 'w_iron_blade');
    expect(previewSame.isAlreadyEquipped).toBe(true);
    expect(previewSame.verdict).toBe('EQUIPPED');

    const previewBetter = previewEquipmentPurchase(p1, 'w_silver_lance'); // price 500 -> net 325
    expect(previewBetter.tradeInRefund).toBe(175);
    expect(previewBetter.netCost).toBe(325);
    expect(previewBetter.powerDelta).toBeGreaterThan(0);
    expect(previewBetter.verdict).toBe('UPGRADE');

    state = { ...state, phase: 'EQUIPMENT_SHOP', pendingEquipShopType: 'ARMORY' };
    state.players[0] = { ...state.players[0], cash: 325 };
    const dupRes = reduceGameState(state, { type: 'BUY_EQUIPMENT', playerId: 'p1', itemId: 'w_iron_blade' });
    expect(dupRes.state.players[0].cash).toBe(325);

    const buyRes = reduceGameState(state, { type: 'BUY_EQUIPMENT', playerId: 'p1', itemId: 'w_silver_lance' });
    expect(buyRes.state.players[0].weaponId).toBe('w_silver_lance');
    expect(buyRes.state.players[0].cash).toBe(0);
  });

  it('scales monster tier/rewards by turn era and enforces Dark Lord contract tribute & 1-use power', () => {
    let state = makeTestState();
    expect(getBattleEra(1).era).toBe(1);
    expect(getBattleEra(8).era).toBe(2);
    expect(getBattleEra(15).era).toBe(3);

    const early = initMonsterBattle({ ...state, turn: 2 }, 'p1', 1, []);
    const late = initMonsterBattle({ ...state, turn: 15 }, 'p1', 1, []);
    expect(late.battle!.monster!.name).toContain('【覚醒】');
    expect(late.battle!.monster!.rewardGold).toBeGreaterThan(early.battle!.monster!.rewardGold);

    state.players[0] = { ...state.players[0], cash: 1000 };
    state = acceptDarkLordContract(state, 'p1', []);
    expect(state.players[0].cash).toBe(700); // 30% tribute
    expect(state.players[0].darkLordTurns).toBe(3);
    expect(state.players[0].darkLordUsed).toBe(true);
    expect(state.players[0].darkLordPowerUsed).toBe(false);

    const pwr1 = reduceGameState(state, { type: 'USE_DARK_LORD_POWER', playerId: 'p1', power: 'ABYSS_DRAIN' });
    expect(pwr1.state.players[0].darkLordPowerUsed).toBe(true);
    const cashAfter1 = pwr1.state.players[0].cash;
    const pwr2 = reduceGameState(pwr1.state, { type: 'USE_DARK_LORD_POWER', playerId: 'p1', power: 'ABYSS_DRAIN' });
    expect(pwr2.state.players[0].cash).toBe(cashAfter1); // blocked second use
  });

  it('classifies item rarities, steals & equips with 50% trade-in, and generates action hints', () => {
    expect(getItemRarity(ITEM_BY_ID.w_iron_blade).rarity).toBe('N');
    expect(getItemRarity(ITEM_BY_ID.w_midas_sword).rarity).toBe('SR');
    expect(getItemRarity(ITEM_BY_ID.w_balmung).rarity).toBe('SSR');
    expect(getItemRarity(ITEM_BY_ID.w_ragnarok_star).rarity).toBe('UR');

    let state = makeTestState();
    state.players[0] = { ...state.players[0], cash: 1000, weaponId: 'w_iron_blade' };
    state.players[1] = { ...state.players[1], weaponId: 'w_balmung' };
    state.pvpRewardWinnerId = 'p1';
    state.pvpRewardLoserId = 'p2';

    const equipRes = applyPvpRewardChoice(
      state,
      'p1',
      'ITEM',
      { stealSlot: 'WEAPON', equipStolen: true },
      [],
    );
    expect(equipRes.players[0].weaponId).toBe('w_balmung');
    expect(equipRes.players[0].cash).toBe(1175); // 50% trade-in of 350G w_iron_blade
    expect(equipRes.players[1].weaponId).toBeNull();

    const sellRes = applyPvpRewardChoice(
      state,
      'p1',
      'ITEM',
      { stealSlot: 'WEAPON', equipStolen: false },
      [],
    );
    expect(sellRes.players[0].weaponId).toBe('w_iron_blade');
    expect(sellRes.players[0].cash).toBe(2050); // +1050G instant sell of 2100G w_balmung

    state.players[0] = { ...state.players[0], marks: ['SPADE', 'HEART', 'DIAMOND', 'CLUB'] };
    const hint = getActionHint(state, 'p1');
    expect(hint).toContain('全4マーク達成');
  });

  it('computes 5-tier shop building progression and preserves IDs with classic RPG names', () => {
    expect(getShopBuildingTier(null, 250, 250)).toBe(0);
    expect(getShopBuildingTier('p1', 250, 250)).toBe(1);
    expect(getShopBuildingTier('p1', 350, 250)).toBe(2);
    expect(getShopBuildingTier('p1', 500, 250)).toBe(3);
    expect(getShopBuildingTier('p1', 700, 250)).toBe(4);

    expect(ITEM_BY_ID.w_iron_blade.name).toBe('どうのつるぎ');
    expect(ITEM_BY_ID.w_ragnarok_star.name).toBe('王者のつるぎ');
    expect(ITEM_BY_ID.as_hell_flame.name).toBe('ファイア');
    expect(WEAPONS.every((w) => w.name.length > 0)).toBe(true);
    expect(ARMORS.every((a) => a.name.length > 0)).toBe(true);
    expect(ATTACK_SPELLS.every((s) => s.name.length > 0)).toBe(true);
    expect(DEFENSE_SPELLS.every((s) => s.name.length > 0)).toBe(true);
    expect(MONSTERS.every((m) => m.name.length > 0)).toBe(true);
  });

  it('supports 20 DQ-inspired jobs including secret jobs, prevents HP overflow on level up, and blocks buying non-shop rare weapons', () => {
    expect(ALL_JOB_IDS.length).toBe(20);
    expect(JOBS.GADABOUT.name).toBe('遊び人');
    expect(JOBS.GODHAND.name).toBe('ゴッドハンド');
    expect(JOBS.DRUID.name).toBe('天地雷鳴士');
    expect(JOBS.DRAGON.name).toBe('ドラゴン');
    expect(JOBS.LIQUID_METAL_SLIME.name).toBe('はぐれメタル');

    let state = makeTestState();
    // 遊び人 Lv4 -> 賢者・スーパースター解放 / 武闘家 Lv7 -> ゴッドハンド解放確認
    state.players[0] = {
      ...state.players[0],
      jobId: 'GADABOUT',
      level: 4,
    };
    expect(isJobUnlocked(state.players[0], 'SAGE')).toBe(true);
    expect(isJobUnlocked(state.players[0], 'SUPERSTAR')).toBe(true);

    state.players[0] = {
      ...state.players[0],
      jobId: 'MARTIAL_ARTIST',
      level: 7,
    };
    expect(isJobUnlocked(state.players[0], 'PALADIN')).toBe(true);
    expect(isJobUnlocked(state.players[0], 'GODHAND')).toBe(true);

    // レベルアップ後の HP が有効最大HPを超過しない
    state = grantExpAndLevelUp(state, 'p1', 500, []);
    const effAfter = getEffectiveStats(state.players[0]);
    expect(state.players[0].stats.hp).toBeLessThanOrEqual(effAfter.maxHp);

    // レア武具は非売品で、BUY_EQUIPMENT を直接送っても購入拒否される
    expect(isShopPurchasable(ITEM_BY_ID.w_ragnarok_star)).toBe(false);
    expect(isShopPurchasable(ITEM_BY_ID.w_tempest_twin)).toBe(false);
    expect(isShopPurchasable(ITEM_BY_ID.w_dainsleif)).toBe(true);

    state = { ...state, phase: 'EQUIPMENT_SHOP', pendingEquipShopType: 'ARMORY' };
    state.players[0] = { ...state.players[0], cash: 10000 };
    const res = reduceGameState(state, {
      type: 'BUY_EQUIPMENT',
      playerId: 'p1',
      itemId: 'w_ragnarok_star',
    });
    expect(res.state.players[0].weaponId).not.toBe('w_ragnarok_star');
    expect(res.state.players[0].cash).toBe(10000);
  });

  it('records clashLabel & loserInCoffin on lethal SPECIAL vs COUNTER and supports SLIME_SLOT casino', () => {
    let state = makeTestState();
    state = initPvpBattle(state, 'p1', 'p2', []);
    const atkId =
      state.battle!.currentAttackerSide === 'A'
        ? state.battle!.attackerId
        : state.battle!.defenderId;

    // 攻撃側のHPを低くして必殺vsカウンターで即棺桶に入る状況を作る
    state = {
      ...state,
      players: state.players.map((p) =>
        p.id === atkId ? { ...p, isCpu: false, stats: { ...p.stats, hp: 10 } } : p,
      ),
    };

    const res = resolveBattleExchange(state, 'SPECIAL', 'COUNTER', []);
    expect(res.phase).toBe('BATTLE_RESULT');
    expect(res.battleResult?.finalAtkCmd).toBe('SPECIAL');
    expect(res.battleResult?.finalDefCmd).toBe('COUNTER');
    expect(res.battleResult?.finalClashLabel).toBe('⚡ 倍返しカウンター!!');
    expect(res.battleResult?.damageToAttacker).toBeGreaterThan(0);
    expect(res.battleResult?.loserInCoffin).toBe(true);
    const downedAtk = res.players.find((p) => p.id === atkId)!;
    expect(downedAtk.downTurns).toBe(1);

    // カジノ第4ゲーム：スライムスロット
    let casinoState: GameState = {
      ...makeTestState(),
      phase: 'CASINO',
      casino: startCasinoSession('p1'),
    };
    casinoState = selectCasinoGame(casinoState, 'p1', 'SLIME_SLOT', 150);
    expect(casinoState.casino?.gameType).toBe('SLIME_SLOT');
    expect(casinoState.casino?.roundNonce).toBe(1);

    casinoState = playCasinoStep(casinoState, 'p1', 'SPIN', []);
    expect(casinoState.casino?.slotReels?.length).toBe(3);
    expect(casinoState.casino?.roundNonce).toBe(2);
    expect(casinoState.casino?.step).toBe('RESULT');

    const afterCashOut = cashOutCasino(casinoState, 'p1', []);
    expect(afterCashOut.casino).toBeNull();
    expect(afterCashOut.phase).toBe('TURN_END');
  });

  it('keeps DRAGON and LIQUID_METAL_SLIME locked until lucky unlock, applies transform bonuses, 50% damage cut, and +50% EXP', () => {
    let state = makeTestState();
    state.players[0] = {
      ...state.players[0],
      jobId: 'HERO',
      level: 10,
      masteredJobs: ['WARRIOR', 'KNIGHT', 'HERO'],
    };
    // 通常レベルアップや上級職経験だけでは絶対解放されない
    expect(isJobUnlocked(state.players[0], 'DRAGON')).toBe(false);
    expect(isJobUnlocked(state.players[0], 'LIQUID_METAL_SLIME')).toBe(false);

    // はぐれメタルのさとりで解放＆即転職（DF+12, SP+12 & EXP+50%）
    const baseDf = state.players[0].stats.df;
    const baseSp = state.players[0].stats.sp;
    const baseExp = state.players[0].exp;
    let metalState = unlockAndTransformSecretJob(state, 'p1', 'LIQUID_METAL_SLIME', [], true);
    const metalP = metalState.players[0];
    expect(metalP.jobId).toBe('LIQUID_METAL_SLIME');
    expect(isJobUnlocked(metalP, 'LIQUID_METAL_SLIME')).toBe(true);
    expect(metalP.stats.df).toBe(baseDf + 12);
    expect(metalP.stats.sp).toBe(baseSp + 12);

    metalState = grantExpAndLevelUp(metalState, 'p1', 20, []);
    expect(metalState.players[0].exp - baseExp).toBe(30); // 20 * 1.5

    // ドラゴンのさとりで解放＆即転職（最大HP+35 & 与ダメ+30%）
    const beforeHpMax = state.players[0].stats.maxHp;
    const dragonState = unlockAndTransformSecretJob(state, 'p1', 'DRAGON', [], true);
    expect(dragonState.players[0].jobId).toBe('DRAGON');
    expect(dragonState.players[0].stats.maxHp).toBe(beforeHpMax + 35);
    expect(isJobUnlocked(dragonState.players[0], 'DRAGON')).toBe(true);

    // メタルボディの被ダメ-50%確認（同一防御ステータス・十分高い攻撃力で最小ダメージ床を回避して比較）
    let pvpNormal = initPvpBattle(state, 'p2', 'p1', []);
    pvpNormal.battle!.currentAttackerSide = 'A';
    pvpNormal.players = pvpNormal.players.map((p) => {
      if (p.id === 'p2') return { ...p, stats: { ...p.stats, at: 40 } };
      if (p.id === 'p1') return { ...p, jobId: 'WARRIOR', stats: { ...p.stats, df: 20, maxHp: 200, hp: 200 } };
      return p;
    });
    const dmgNormalRes = resolveBattleExchange(pvpNormal, 'ATTACK', 'COUNTER', []);
    const dmgNormal = dmgNormalRes.battle?.logs[0]?.damageToDefender ?? dmgNormalRes.battleResult?.damageToDefender ?? 0;

    let pvpMetal = initPvpBattle(state, 'p2', 'p1', []);
    pvpMetal.battle!.currentAttackerSide = 'A';
    pvpMetal.players = pvpMetal.players.map((p) => {
      if (p.id === 'p2') return { ...p, stats: { ...p.stats, at: 40 } };
      if (p.id === 'p1') return { ...p, jobId: 'LIQUID_METAL_SLIME', stats: { ...p.stats, df: 20, maxHp: 200, hp: 200 } };
      return p;
    });
    const dmgMetalRes = resolveBattleExchange(pvpMetal, 'ATTACK', 'COUNTER', []);
    const dmgMetal = dmgMetalRes.battle?.logs[0]?.damageToDefender ?? dmgMetalRes.battleResult?.damageToDefender ?? 0;
    expect(dmgNormal).toBeGreaterThan(20);
    expect(dmgMetal).toBeLessThan(dmgNormal);
  });
});
