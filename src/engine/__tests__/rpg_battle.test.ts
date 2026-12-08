import { describe, expect, it } from 'vitest';
import { getShopBuildingTier } from '../../components/PixelSprites';
import { FIELD_BOSSES } from '../../data/fieldBosses';
import { CHANCE_CARDS } from '../../data/chanceCards';
import {
  ALL_JOB_IDS,
  isJobUnlocked,
  isSecretJobDiscovered,
  JOBS,
} from '../../data/jobs';
import {
  ARMORS,
  ATTACK_SPELLS,
  DEFENSE_SPELLS,
  FIELD_SPELLS,
  getItemRarity,
  isShopPurchasable,
  ITEM_BY_ID,
  RARE_NONSHOP_ITEMS,
  SHOP_ARMORS,
  SHOP_WEAPONS,
  WEAPONS,
} from '../../data/items';
import { MONSTERS } from '../../data/monsters';
import { GameEvent, GameState, LobbyPlayerSlot, LobbySettings } from '../../types/game';
import {
  applyPvpRewardChoice,
  initFieldBossBattle,
  initMonsterBattle,
  initPvpBattle,
  resolveBattleExchange,
} from '../battle';
import { cashOutCasino, playCasinoStep, selectCasinoGame, startCasinoSession } from '../casino';
import { getActionHint } from '../hints';
import {
  distributeDividends,
  getShopFee,
  getShopPurchaseCost,
  getStockBuyUnitPrice,
} from '../economy';
import { createInitialGameState, reduceGameState } from '../reducer';
import {
  acceptDarkLordContract,
  calculateCombatPower,
  changePlayerJob,
  getBattleEra,
  tryApplyCurseToTile,
  getEffectiveStats,
  getPowerRank,
  grantExpAndLevelUp,
  previewEquipmentPurchase,
  shouldOfferDarkLord,
  unlockAndTransformSecretJob,
  useFieldSpell,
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
  return createInitialGameState(cfg, settings, 777, { randomizeTurnOrder: false });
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

    // 進行度ベース(TARGET_NET_WORTH / TURN_LIMIT)のEra判定
    const netWorthMidState: GameState = {
      ...state,
      settings: { ...state.settings, victoryMode: 'TARGET_NET_WORTH', targetNetWorth: 10000 },
      players: state.players.map((p, idx) => (idx === 0 ? { ...p, cash: 4000 } : p)),
    };
    expect(getBattleEra(netWorthMidState).era).toBe(2); // 40% >= 35%
    const turnLateState: GameState = {
      ...state,
      turn: 15,
      settings: { ...state.settings, victoryMode: 'TURN_LIMIT', turnLimit: 20 },
    };
    expect(getBattleEra(turnLateState).era).toBe(3); // 75% >= 66%

    const early = initMonsterBattle({ ...state, turn: 2 }, 'p1', 1, []);
    const late = initMonsterBattle(turnLateState, 'p1', 1, []);
    expect(late.battle!.monster!.name).toContain('【覚醒】');
    expect(late.battle!.monster!.rewardGold).toBeGreaterThan(early.battle!.monster!.rewardGold);

    state.players[0] = { ...state.players[0], cash: 1000 };
    state = acceptDarkLordContract(state, 'p1', []);
    expect(state.players[0].cash).toBe(700); // 30% tribute
    expect(state.players[0].darkLordTurns).toBe(3);
    expect(state.players[0].darkLordUsed).toBe(true);
    expect(state.players[0].darkLordPowerUsed).toBe(false);

    const pwr1 = reduceGameState(state, { type: 'USE_DARK_LORD_POWER', playerId: 'p1', power: 'ABYSS_DRAIN' });
    expect(pwr1.state.players[0].darkLordPowerUsesLeft).toBe(1);
    expect(pwr1.state.players[0].darkLordPowerUsed).toBe(false);
    const pwr2 = reduceGameState(pwr1.state, { type: 'USE_DARK_LORD_POWER', playerId: 'p1', power: 'ABYSS_DRAIN' });
    expect(pwr2.state.players[0].darkLordPowerUsesLeft).toBe(0);
    expect(pwr2.state.players[0].darkLordPowerUsed).toBe(true);
    const cashAfter2 = pwr2.state.players[0].cash;
    const pwr3 = reduceGameState(pwr2.state, { type: 'USE_DARK_LORD_POWER', playerId: 'p1', power: 'ABYSS_DRAIN' });
    expect(pwr3.state.players[0].cash).toBe(cashAfter2); // blocked third use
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

  it('supports 27 DQ-inspired jobs including secret jobs, prevents HP overflow on level up, and blocks buying non-shop rare weapons', () => {
    expect(ALL_JOB_IDS.length).toBe(27);
    expect(JOBS.GADABOUT.name).toBe('遊び人');
    expect(JOBS.GODHAND.name).toBe('ゴッドハンド');
    expect(JOBS.DRUID.name).toBe('天地雷鳴士');
    expect(JOBS.DRAGON.name).toBe('ドラゴン');
    expect(JOBS.LIQUID_METAL_SLIME.name).toBe('はぐれメタル');

    let state = makeTestState();
    // 遊び人 ★MASTER -> 賢者・スーパースター解放 / 武闘家＆バトマス ★MASTER & Lv6 -> ゴッドハンド解放確認
    state.players[0] = {
      ...state.players[0],
      jobId: 'GADABOUT',
      level: 4,
      masteredJobs: ['GADABOUT'],
    };
    expect(isJobUnlocked(state.players[0], 'SAGE')).toBe(true);
    expect(isJobUnlocked(state.players[0], 'SUPERSTAR')).toBe(true);

    state.players[0] = {
      ...state.players[0],
      jobId: 'MARTIAL_ARTIST',
      level: 6,
      masteredJobs: ['MARTIAL_ARTIST', 'BATTLEMASTER'],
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

  it('keeps DRAGON and LIQUID_METAL_SLIME locked until lucky unlock, gates transform below Lv5, applies adjusted bonuses', () => {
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

    // Lv5未満ではさとり取得でアンロックのみ行い、即時転職しない
    const lowLvBase: GameState = {
      ...state,
      players: state.players.map((p, idx) => (idx === 0 ? { ...p, level: 4 } : p)),
    };
    const lowLvUnlock = unlockAndTransformSecretJob(lowLvBase, 'p1', 'DRAGON', [], true);
    expect(lowLvUnlock.players[0].jobId).toBe('HERO');
    expect(isSecretJobDiscovered(lowLvUnlock.players[0], 'DRAGON')).toBe(true);
    expect(isJobUnlocked(lowLvUnlock.players[0], 'DRAGON')).toBe(false);
    expect(isJobUnlocked({ ...lowLvUnlock.players[0], level: 5 }, 'DRAGON')).toBe(true);

    // はぐれメタルのさとりで解放＆即転職（DF+15, SP+15 & EXP+35%）
    const baseDf = state.players[0].stats.df;
    const baseSp = state.players[0].stats.sp;
    const baseExp = state.players[0].exp;
    let metalState = unlockAndTransformSecretJob(state, 'p1', 'LIQUID_METAL_SLIME', [], true);
    const metalP = metalState.players[0];
    expect(metalP.jobId).toBe('LIQUID_METAL_SLIME');
    expect(isJobUnlocked(metalP, 'LIQUID_METAL_SLIME')).toBe(true);
    expect(metalP.stats.df).toBe(baseDf + 15);
    expect(metalP.stats.sp).toBe(baseSp + 15);

    metalState = grantExpAndLevelUp(metalState, 'p1', 20, []);
    expect(metalState.players[0].exp - baseExp).toBe(27); // Math.floor(20 * 1.35)

    // ドラゴンのさとりで解放＆即転職（最大HP+25, AT+4 & 与ダメ+28%）
    const beforeHpMax = state.players[0].stats.maxHp;
    const beforeAt = state.players[0].stats.at;
    const dragonState = unlockAndTransformSecretJob(state, 'p1', 'DRAGON', [], true);
    expect(dragonState.players[0].jobId).toBe('DRAGON');
    expect(dragonState.players[0].stats.maxHp).toBe(beforeHpMax + 25);
    expect(dragonState.players[0].stats.at).toBe(beforeAt + 4);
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

  it('registers 12 new non-shop rare weapons and activates all 6 new weapon effects and battle win stats', () => {
    const newRareIds = [
      'w_swift_rapier',
      'w_scholar_blade',
      'w_twin_chakram',
      'w_breaker_axe',
      'w_crimson_katana',
      'w_golden_halberd',
      'w_storm_claws',
      'w_metal_slayer_blade',
      'w_chrono_scythe',
      'w_titan_hammer',
      'w_dragon_emperor_sword',
      'w_billionaire_scepter',
    ];
    for (const id of newRareIds) {
      const w = WEAPONS.find((item) => item.id === id);
      expect(w, `Missing weapon ${id}`).toBeDefined();
      expect(isShopPurchasable(w!)).toBe(false);
      expect(RARE_NONSHOP_ITEMS.some((r) => r.id === id)).toBe(true);
    }

    const base = makeTestState();

    // 1. FIRST_STRIKE: 先攻判定SP+25%（同じSP10の相手に先攻できる）
    let firstState = {
      ...base,
      players: base.players.map((p) => {
        if (p.id === 'p1') return { ...p, weaponId: 'w_chrono_scythe', stats: { ...p.stats, sp: 10 } };
        if (p.id === 'p2') return { ...p, weaponId: null, stats: { ...p.stats, sp: 24 } };
        return p;
      }),
    };
    firstState = initPvpBattle(firstState, 'p2', 'p1', []);
    // p1: (10+14)*1.25 = 30 >= p2: 24 -> p1先攻
    expect(firstState.battle?.turnOrder[0]).toBe('p1');

    // 2. COUNTER_BREAKER: SPECIAL vs COUNTER で大反撃を抑えて押し切る
    let cbState = initPvpBattle(base, 'p1', 'p2', []);
    cbState.battle!.currentAttackerSide = 'A';
    cbState.players = cbState.players.map((p) => {
      if (p.id === 'p1') return { ...p, weaponId: 'w_titan_hammer', stats: { ...p.stats, hp: 150, maxHp: 150 } };
      if (p.id === 'p2') return { ...p, stats: { ...p.stats, hp: 150, maxHp: 150 } };
      return p;
    });
    const cbRes = resolveBattleExchange(cbState, 'SPECIAL', 'COUNTER', []);
    const cbLog = cbRes.battle?.logs[0];
    expect(cbLog?.clashLabel).toContain('カウンター粉砕');
    expect(cbLog?.damageToDefender).toBeGreaterThan(0);

    // 3. DOUBLE_STRIKE: 連撃追撃ログが入る
    let dsState = initPvpBattle(base, 'p1', 'p2', []);
    dsState.battle!.currentAttackerSide = 'A';
    dsState.players = dsState.players.map((p) =>
      p.id === 'p1'
        ? { ...p, weaponId: 'w_storm_claws' }
        : p.id === 'p2'
          ? { ...p, stats: { ...p.stats, hp: 200, maxHp: 200 } }
          : p,
    );
    const dsRes = resolveBattleExchange(dsState, 'ATTACK', 'BARRIER', []);
    expect(dsRes.battle?.logs[0]?.note).toContain('連撃追撃');

    // 4. SPECIAL_BOOST & WEALTH_BLADE: 与ダメが通常武器より伸びる
    let specBase = initPvpBattle(base, 'p1', 'p2', []);
    specBase.battle!.currentAttackerSide = 'A';
    specBase.players = specBase.players.map((p) =>
      p.id === 'p1'
        ? { ...p, weaponId: 'w_iron_blade', stats: { ...p.stats, at: 30 } }
        : p.id === 'p2'
          ? { ...p, stats: { ...p.stats, hp: 300, maxHp: 300 } }
          : p,
    );
    const dmgPlain = resolveBattleExchange(specBase, 'SPECIAL', 'BARRIER', []).battle?.logs[0]?.damageToDefender ?? 0;

    let specBoost = initPvpBattle(base, 'p1', 'p2', []);
    specBoost.battle!.currentAttackerSide = 'A';
    specBoost.players = specBoost.players.map((p) =>
      p.id === 'p1'
        ? { ...p, weaponId: 'w_dragon_emperor_sword', stats: { ...p.stats, at: 30 } }
        : p.id === 'p2'
          ? { ...p, stats: { ...p.stats, hp: 300, maxHp: 300 } }
          : p,
    );
    const dmgSpecialBoost = resolveBattleExchange(specBoost, 'SPECIAL', 'BARRIER', []).battle?.logs[0]?.damageToDefender ?? 0;
    expect(dmgSpecialBoost).toBeGreaterThan(dmgPlain);

    let wealthState = initPvpBattle(base, 'p1', 'p2', []);
    wealthState.battle!.currentAttackerSide = 'A';
    wealthState.players = wealthState.players.map((p) =>
      p.id === 'p1'
        ? { ...p, cash: 4000, weaponId: 'w_billionaire_scepter', stats: { ...p.stats, at: 30 } }
        : p.id === 'p2'
          ? { ...p, stats: { ...p.stats, hp: 300, maxHp: 300 } }
          : p,
    );
    const dmgWealth = resolveBattleExchange(wealthState, 'ATTACK', 'BARRIER', []).battle?.logs[0]?.damageToDefender ?? 0;
    expect(dmgWealth).toBeGreaterThan(15);

    // 5. EXP_BOOST & WARRIOR(+15% EXP) & battleWins戦績記録
    let pveState = initMonsterBattle(base, 'p1', 1, []);
    pveState.battle!.currentAttackerSide = 'A';
    pveState.battle!.monster!.stats.hp = 1;
    pveState.players = pveState.players.map((p) =>
      p.id === 'p1' ? { ...p, jobId: 'WARRIOR', weaponId: 'w_metal_slayer_blade', stats: { ...p.stats, at: 50 } } : p,
    );
    const expectedExp = Math.round(pveState.battle!.monster!.rewardExp * 1.5 * 1.15);
    const pveDone = resolveBattleExchange(pveState, 'ATTACK', 'DEFEND', []);
    expect(pveDone.battleResult?.winnerId).toBe('p1');
    expect(pveDone.battleResult?.rewardExp).toBe(expectedExp);
    expect(pveDone.matchStats?.p1.battleWins).toBe(1);
    expect(pveDone.matchStats?.p1.monsterWins).toBe(1);

    // THIEF: モンスター討伐ゴールド +15%
    let thiefBase = initMonsterBattle(base, 'p1', 1, []);
    thiefBase.battle!.currentAttackerSide = 'A';
    thiefBase.battle!.monster!.stats.hp = 1;
    const baseMonsterGold = thiefBase.battle!.monster!.rewardGold;
    const thiefWin = resolveBattleExchange(
      {
        ...thiefBase,
        players: thiefBase.players.map((p) =>
          p.id === 'p1' ? { ...p, jobId: 'THIEF', stats: { ...p.stats, at: 50 } } : p,
        ),
      },
      'ATTACK',
      'DEFEND',
      [],
    );
    expect(thiefWin.battleResult?.rewardGold).toBe(Math.round(baseMonsterGold * 1.15));
  });

  it('applies buffed HERO / GODHAND / DRUID passives and triggers WARP only on exact landing', () => {
    const base = makeTestState();

    // 1. 勇者: +25%ダメージ & -20%被ダメージ & 天地雷鳴士: 株10%OFF
    let heroVsPlain = initPvpBattle(base, 'p1', 'p2', []);
    heroVsPlain.battle!.currentAttackerSide = 'A';
    heroVsPlain.players = heroVsPlain.players.map((p) => {
      if (p.id === 'p1') return { ...p, jobId: 'HERO', weaponId: null, stats: { ...p.stats, at: 30, maxHp: 200, hp: 200 } };
      if (p.id === 'p2') return { ...p, jobId: 'MERCHANT', weaponId: null, stats: { ...p.stats, df: 10, at: 30, maxHp: 200, hp: 200 } };
      return p;
    });
    const heroAtkRes = resolveBattleExchange(heroVsPlain, 'ATTACK', 'BARRIER', []);
    const heroDmg = heroAtkRes.battle?.logs[0]?.damageToDefender ?? 0;

    let merchantVsPlain = initPvpBattle(base, 'p1', 'p2', []);
    merchantVsPlain.battle!.currentAttackerSide = 'A';
    merchantVsPlain.players = merchantVsPlain.players.map((p) => {
      if (p.id === 'p1') return { ...p, jobId: 'MERCHANT', weaponId: null, stats: { ...p.stats, at: 30, maxHp: 200, hp: 200 } };
      if (p.id === 'p2') return { ...p, jobId: 'MERCHANT', weaponId: null, stats: { ...p.stats, df: 10, at: 30, maxHp: 200, hp: 200 } };
      return p;
    });
    const merchantDmg = resolveBattleExchange(merchantVsPlain, 'ATTACK', 'BARRIER', []).battle?.logs[0]?.damageToDefender ?? 0;
    expect(heroDmg).toBeGreaterThan(merchantDmg);

    // 天地雷鳴士 株10%OFF（株価20Gなら18G）
    const druidP = { ...base.players[0], jobId: 'DRUID' as const };
    const areaSample = { ...base.areas[base.areaOrder[0]], stockPrice: 20 };
    expect(getStockBuyUnitPrice(areaSample, druidP)).toBe(18);

    // 2. ワープはピッタリ停止時のみ発動し、通過時は素通りする
    const alefSettings: LobbySettings = {
      mapId: 'alefgard',
      victoryMode: 'TARGET_NET_WORTH',
      targetNetWorth: 22000,
      turnLimit: 50,
      bankruptcyMode: 'REVIVE',
      turnTimerSeconds: 0,
    };
    const slots = base.players.map((p, i) => ({
      slotIndex: i,
      name: p.name,
      isCpu: p.isCpu,
      cpuDifficulty: p.cpuDifficulty,
      cpuPersonality: p.cpuPersonality,
      characterId: p.characterId,
      jobId: p.jobId,
      reconnectToken: p.reconnectToken,
    }));
    const alef = createInitialGameState(alefSettings, slots, 100, { randomizeTurnOrder: false });

    // r2_6 から2歩で r1_6 -> r0_5（通過時ワープしない）
    const passState: GameState = {
      ...alef,
      phase: 'MOVING',
      players: alef.players.map((p) =>
        p.id === 'p1' ? { ...p, positionTileId: 'r2_6', prevTileId: 'bank' } : p,
      ),
      stepMove: {
        remainingSteps: 2,
        validNextTileIds: ['r1_6'],
        trail: ['r2_6'],
        awaitingBranchChoice: false,
      },
    };
    const step1Pass = reduceGameState(passState, {
      type: 'STEP_FORWARD',
      playerId: 'p1',
      nextTileId: 'r1_6',
    }).state;
    expect(step1Pass.players[0].positionTileId).toBe('r1_6');
    expect(step1Pass.stepMove?.remainingSteps).toBe(1);

    // r2_6 から1歩（remaining === 1 -> 0）で r1_6 へピッタリ停止 → isl_n へワープ
    const stopState: GameState = {
      ...alef,
      phase: 'MOVING',
      players: alef.players.map((p) =>
        p.id === 'p1' ? { ...p, positionTileId: 'r2_6', prevTileId: 'bank' } : p,
      ),
      stepMove: {
        remainingSteps: 1,
        validNextTileIds: ['r1_6'],
        trail: ['r2_6'],
        awaitingBranchChoice: false,
      },
    };
    const stepExactStop = reduceGameState(stopState, {
      type: 'STEP_FORWARD',
      playerId: 'p1',
      nextTileId: 'r1_6',
    }).state;
    expect(stepExactStop.players[0].positionTileId).toBe('isl_n');
    expect(stepExactStop.phase).toBe('TURN_END');
  });

  it('adds 32 non-shop rare weapons & armors without changing shop inventory, nerfs monster gold, and expands lucky events to 64', () => {
    // ショップ購入可能武器・防具の数は従来どおり（各6種）
    expect(SHOP_WEAPONS.length).toBe(6);
    expect(SHOP_ARMORS.length).toBe(6);
    expect(WEAPONS.length).toBeGreaterThanOrEqual(48);
    expect(ARMORS.length).toBeGreaterThanOrEqual(32);

    expect(isShopPurchasable(ITEM_BY_ID.w_lucky_sabre)).toBe(false);
    expect(isShopPurchasable(ITEM_BY_ID.a_dragon_scale_mail)).toBe(false);
    expect(RARE_NONSHOP_ITEMS.some((i) => i.id === 'w_galaxy_blade')).toBe(true);
    expect(RARE_NONSHOP_ITEMS.some((i) => i.id === 'a_eternal_vestments')).toBe(true);
    expect(getItemRarity(ITEM_BY_ID.w_lucky_sabre).rarity).toBe('SR');
    expect(getItemRarity(ITEM_BY_ID.w_fortune_rod).rarity).toBe('SSR');
    expect(getItemRarity(ITEM_BY_ID.w_galaxy_blade).rarity).toBe('UR');

    // モンスター報酬ゴールド抑制と時代係数の検証
    for (const m of MONSTERS) {
      if (m.tier === 1) expect(m.rewardGold).toBeLessThanOrEqual(110);
      if (m.tier === 2) expect(m.rewardGold).toBeLessThanOrEqual(230);
      if (m.tier === 3) expect(m.rewardGold).toBeLessThanOrEqual(450);
    }
    expect(getBattleEra(1).goldRewardMult).toBe(1.0);
    expect(getBattleEra(7).goldRewardMult).toBe(1.15);
    expect(getBattleEra(14).goldRewardMult).toBe(1.3);

    // 装備特殊効果（経済・戦闘・踏みとどまり・確定発動）検証
    const state = makeTestState();
    const shopTile = Object.values(state.tiles).find((t) => t.type === 'SHOP')!;
    const areaId = shopTile.areaId!;
    const area = state.areas[areaId];

    const normalP = state.players[0];
    const shopDiscP = { ...normalP, weaponId: 'w_merchant_cane' };
    expect(getShopPurchaseCost(shopTile, shopDiscP)).toBeLessThan(
      getShopPurchaseCost(shopTile, normalP),
    );

    const stockDiscP = { ...normalP, weaponId: 'w_broker_rapier' };
    expect(getStockBuyUnitPrice(area, stockDiscP)).toBeLessThan(
      getStockBuyUnitPrice(area, normalP),
    );

    const ownedTile = { ...shopTile, ownerId: 'p2', shopValue: 1000 };
    const feeGuardP = { ...normalP, armorId: 'a_negotiator_coat' };
    expect(getShopFee(state, ownedTile, 1500, feeGuardP)).toBeLessThan(
      getShopFee(state, ownedTile, 1500, normalP),
    );

    // ENDURE_GUARD: HP50%以上から致死ダメージをHP1で耐える（PvP単発75%上限も同時に検証）
    let endureState = initPvpBattle(state, 'p1', 'p2', []);
    const atkId =
      endureState.battle!.currentAttackerSide === 'A'
        ? endureState.battle!.attackerId
        : endureState.battle!.defenderId;
    const defId =
      endureState.battle!.attackerId === atkId
        ? endureState.battle!.defenderId
        : endureState.battle!.attackerId;
    const fullDefState = {
      ...endureState,
      players: endureState.players.map((p) => {
        if (p.id === defId) {
          const equipped = { ...p, armorId: 'a_dragon_scale_mail' };
          const effMax = getEffectiveStats(equipped).maxHp;
          return { ...equipped, stats: { ...equipped.stats, hp: effMax, df: 1 } };
        }
        return { ...p, weaponId: 'w_ragnarok_star', stats: { ...p.stats, at: 150 } };
      }),
    };
    const afterCapHit = resolveBattleExchange(fullDefState, 'ATTACK', 'DEFEND', []);
    const capDef = afterCapHit.players.find((p) => p.id === defId)!;
    const capMaxHp = getEffectiveStats(capDef).maxHp;
    expect(capDef.stats.hp).toBeGreaterThanOrEqual(capMaxHp - Math.floor(capMaxHp * 0.75));

    // HP60%開始で致死ダメージをENDURE_GUARDでHP1耐える
    endureState = {
      ...endureState,
      players: endureState.players.map((p) => {
        if (p.id === defId) {
          const equipped = { ...p, armorId: 'a_dragon_scale_mail' };
          const effMax = getEffectiveStats(equipped).maxHp;
          return { ...equipped, stats: { ...equipped.stats, hp: Math.floor(effMax * 0.6), df: 1 } };
        }
        return { ...p, weaponId: 'w_ragnarok_star', stats: { ...p.stats, at: 150 } };
      }),
    };
    const afterEndure = resolveBattleExchange(endureState, 'SPECIAL', 'DEFEND', []);
    const survivingDef = afterEndure.players.find((p) => p.id === defId)!;
    expect(survivingDef.stats.hp).toBe(1);

    // ラッキーイベント 65種＆新規効果（ALL_MARKET_BOOM / LEVEL_UP_BLESS）動作検証
    expect(CHANCE_CARDS.length).toBe(65);
    const boomCard = CHANCE_CARDS.find((c) => c.effect === 'ALL_MARKET_BOOM')!;
    const boomRes = reduceGameState(
      { ...state, phase: 'CHANCE_EVENT', pendingChanceCard: boomCard },
      { type: 'ACK_CHANCE_CARD', playerId: 'p1' },
    ).state;
    expect(boomRes.areas[areaId].eventDelta).toBe(boomCard.value);

    const lvlCard = CHANCE_CARDS.find((c) => c.effect === 'LEVEL_UP_BLESS')!;
    const lvlRes = reduceGameState(
      { ...state, phase: 'CHANCE_EVENT', pendingChanceCard: lvlCard },
      { type: 'ACK_CHANCE_CARD', playerId: 'p1' },
    ).state;
    expect(lvlRes.players[0].level).toBeGreaterThanOrEqual(2);

    // 配当アップ装備確認
    const divState: GameState = {
      ...state,
      players: state.players.map((p, idx) =>
        idx === 0 ? { ...p, weaponId: 'w_tycoon_grimoire', stocks: { [areaId]: 10 }, cash: 1000 } : p,
      ),
    };
    const divNormalState: GameState = {
      ...state,
      players: state.players.map((p, idx) =>
        idx === 0 ? { ...p, weaponId: null, stocks: { [areaId]: 10 }, cash: 1000 } : p,
      ),
    };
    const afterDivBoost = distributeDividends(divState, areaId, 500, []);
    const afterDivNormal = distributeDividends(divNormalState, areaId, 500, []);
    expect(afterDivBoost.players[0].cash).toBeGreaterThan(afterDivNormal.players[0].cash);
  });

  it('supports super-buffed Dark Lord gear & 50% revert after 3 turns, normal PvP steal of 真魔豪龍剣, uncapped stats, 14 new weapons, and Field Bosses', () => {
    // 1. ショップ品揃え不変＆魔王専用装備は汎用レアプールから除外
    expect(SHOP_WEAPONS.length).toBe(6);
    expect(SHOP_ARMORS.length).toBe(6);
    expect(WEAPONS.length).toBe(70); // 62 + 8
    expect(ARMORS.length).toBe(41); // 33 + 8
    expect(RARE_NONSHOP_ITEMS.some((i) => i.id === 'w_shin_maou_gouryuuken')).toBe(false);
    expect(RARE_NONSHOP_ITEMS.some((i) => i.id === 'a_shin_maou_dark_armor')).toBe(false);
    expect(RARE_NONSHOP_ITEMS.some((i) => i.id === 'w_dragon_killer')).toBe(true);
    expect(RARE_NONSHOP_ITEMS.some((i) => i.id === 'w_silver_piercer')).toBe(true);

    // 2. ステータス上限撤廃＆SSS/EXランク判定
    let base = makeTestState();
    base = {
      ...base,
      players: base.players.map((p, idx) =>
        idx === 0
          ? {
              ...p,
              weaponId: 'w_iron_blade',
              armorId: 'a_crimson_mail',
              stats: { maxHp: 300, hp: 300, at: 90, df: 80, mg: 70, sp: 60 },
            }
          : p,
      ),
    };
    const highPow = calculateCombatPower(base.players[0]);
    expect(highPow).toBeGreaterThanOrEqual(480);
    expect(getPowerRank(highPow).rank).toBe('EX');
    expect(getPowerRank(360).rank).toBe('SSS');

    // 3. 魔王降臨：全ステ1.7倍＋真魔豪龍剣＆真魔皇の黒鎧装備（元装備退避）
    const dlEvents: GameEvent[] = [];
    let dlState = acceptDarkLordContract(base, 'p1', dlEvents);
    const dlP1 = dlState.players[0];
    expect(dlP1.darkLordTurns).toBe(3);
    expect(dlP1.weaponId).toBe('w_shin_maou_gouryuuken');
    expect(dlP1.armorId).toBe('a_shin_maou_dark_armor');
    expect(dlP1.darkLordSavedWeaponId).toBe('w_iron_blade');
    expect(dlP1.darkLordSavedArmorId).toBe('a_crimson_mail');
    expect(getEffectiveStats(dlP1).at).toBe(Math.floor((90 + 38) * 1.7));

    // 4. 魔王自然解除（3ターン保証後50%抽選で解除され元装備復帰＋DARK_LORD_REVERTカットイン）
    // p1は2ターン目終了時点までは絶対に解除されない
    let simDl = { ...dlState, currentPlayerIndex: 0 };
    for (let turnStep = 0; turnStep < 2; turnStep++) {
      simDl = reduceGameState(
        { ...simDl, phase: 'TURN_END', currentPlayerIndex: 0 },
        { type: 'END_TURN', playerId: 'p1' },
      ).state;
      expect(simDl.players[0].darkLordTurns).toBeGreaterThan(0);
      expect(simDl.players[0].weaponId).toBe('w_shin_maou_gouryuuken');
    }
    // 3ターン目以降は50%確率で解除（決定的RNGを回して最大20回以内に必ず自然解除＆元装備復帰を確認）
    let revertedSawCutin = false;
    for (let attempt = 0; attempt < 20; attempt++) {
      const turnRes = reduceGameState(
        { ...simDl, phase: 'TURN_END', currentPlayerIndex: 0, rngState: 1000 + attempt * 137 },
        { type: 'END_TURN', playerId: 'p1' },
      );
      if (turnRes.state.players[0].darkLordTurns === 0) {
        expect(turnRes.state.players[0].weaponId).toBe('w_iron_blade');
        expect(turnRes.state.players[0].armorId).toBe('a_crimson_mail');
        expect(turnRes.events.some((e) => e.type === 'DARK_LORD_REVERT' && e.isCutin)).toBe(true);
        revertedSawCutin = true;
        break;
      }
    }
    expect(revertedSawCutin).toBe(true);

    // 5. PvPで魔王撃破時：通常の戦利品選択から真魔豪龍剣を奪って装備でき、魔王は元装備へ戻る
    let pvpDl = initPvpBattle(dlState, 'p2', 'p1', []);
    pvpDl = {
      ...pvpDl,
      players: pvpDl.players.map((p) => {
        if (p.id === 'p1') return { ...p, stats: { ...p.stats, hp: 10, df: 1 } };
        return { ...p, isCpu: false, weaponId: 'w_iron_blade', stats: { ...p.stats, at: 200 } };
      }),
      battle: {
        ...pvpDl.battle!,
        currentAttackerSide: 'A',
      },
    };
    const afterDlPvp = resolveBattleExchange(pvpDl, 'SPECIAL', 'DEFEND', []);
    expect(afterDlPvp.phase).toBe('BATTLE_RESULT');
    expect(afterDlPvp.battleResult?.finalAtkCmd).toBe('SPECIAL');
    expect(afterDlPvp.battleResult?.finalDefCmd).toBe('DEFEND');
    expect(afterDlPvp.battleResult?.winnerId).toBe('p2');

    const pvpRewardState = reduceGameState(afterDlPvp, {
      type: 'ACK_BATTLE_RESULT',
      playerId: 'p2',
    }).state;
    expect(pvpRewardState.phase).toBe('PVP_REWARD');
    expect(pvpRewardState.players[0].weaponId).toBe('w_shin_maou_gouryuuken');

    const afterStealSword = applyPvpRewardChoice(
      pvpRewardState,
      'p2',
      'ITEM',
      { stealSlot: 'WEAPON', equipStolen: true },
      [],
    );
    const p2After = afterStealSword.players.find((p) => p.id === 'p2')!;
    const p1After = afterStealSword.players.find((p) => p.id === 'p1')!;
    expect(p2After.weaponId).toBe('w_shin_maou_gouryuuken');
    expect(p1After.weaponId).toBe('w_iron_blade');
    expect(p1After.armorId).toBe('a_crimson_mail');

    // 6. ドラゴン特攻 & メタル特攻（はぐれメタル55%カット無効化）ダメージ比較
    let slayerBase = initPvpBattle(makeTestState(), 'p1', 'p2', []);
    slayerBase = {
      ...slayerBase,
      rngState: 9999,
      battle: { ...slayerBase.battle!, currentAttackerSide: 'A' },
      players: slayerBase.players.map((p) =>
        p.id === 'p2'
          ? { ...p, jobId: 'DRAGON', stats: { ...p.stats, maxHp: 300, hp: 300, df: 10 } }
          : { ...p, stats: { ...p.stats, at: 25 } },
      ),
    };
    const dragonNoSlayer = resolveBattleExchange(
      {
        ...slayerBase,
        players: slayerBase.players.map((p) => (p.id === 'p1' ? { ...p, weaponId: 'w_iron_blade' } : p)),
      },
      'ATTACK',
      'DEFEND',
      [],
    );
    const dragonWithSlayer = resolveBattleExchange(
      {
        ...slayerBase,
        players: slayerBase.players.map((p) => (p.id === 'p1' ? { ...p, weaponId: 'w_dragon_killer' } : p)),
      },
      'ATTACK',
      'DEFEND',
      [],
    );
    expect(dragonWithSlayer.battle!.logs[0].effectiveTag).toBe('ドラゴン特攻!');
    expect(dragonWithSlayer.battle!.logs[0].damageToDefender).toBeGreaterThan(
      dragonNoSlayer.battle!.logs[0].damageToDefender,
    );

    const metalBase: GameState = {
      ...slayerBase,
      players: slayerBase.players.map((p) =>
        p.id === 'p2'
          ? { ...p, jobId: 'LIQUID_METAL_SLIME', stats: { ...p.stats, maxHp: 300, hp: 300, df: 20 } }
          : p,
      ),
    };
    const metalNoSlayer = resolveBattleExchange(
      {
        ...metalBase,
        players: metalBase.players.map((p) => (p.id === 'p1' ? { ...p, weaponId: 'w_iron_blade' } : p)),
      },
      'ATTACK',
      'COUNTER',
      [],
    );
    const metalWithSlayer = resolveBattleExchange(
      {
        ...metalBase,
        players: metalBase.players.map((p) => (p.id === 'p1' ? { ...p, weaponId: 'w_silver_piercer' } : p)),
      },
      'ATTACK',
      'COUNTER',
      [],
    );
    expect(metalWithSlayer.battle!.logs[0].effectiveTag).toBe('メタル特攻!');
    expect(metalWithSlayer.battle!.logs[0].damageToDefender).toBeGreaterThan(
      metalNoSlayer.battle!.logs[0].damageToDefender * 2,
    );

    // 7. フィールドボス出現・ターン妨害・ピッタリ停止ボス戦・討伐消滅＆報酬確認
    const fbDef = FIELD_BOSSES[0];
    const bossTileId = base.tileOrder.find((tid) => base.tiles[tid].type === 'SHOP')!;
    const stateWithBoss: GameState = {
      ...base,
      turn: 8,
      phase: 'TURN_END',
      fieldBoss: {
        bossId: fbDef.id,
        name: fbDef.name,
        title: fbDef.title,
        tribe: fbDef.tribe,
        spriteDefId: fbDef.spriteDefId,
        tileId: bossTileId,
        turnsActive: 0,
        stats: { ...fbDef.baseStats },
        rewardGold: fbDef.rewardGold,
        rewardExp: fbDef.rewardExp,
        preferredCommands: [...fbDef.preferredCommands],
        lastSpeech: fbDef.spawnQuotes[0],
      },
    };

    // ラウンド進行時にボスが行動しturnsActiveが増える（3ターン以上なら抽選で帰還も起こる）
    const roundEndState: GameState = {
      ...stateWithBoss,
      currentPlayerIndex: stateWithBoss.players.length - 1,
    };
    const afterRound = reduceGameState(roundEndState, {
      type: 'END_TURN',
      playerId: roundEndState.players[roundEndState.players.length - 1].id,
    });
    expect(afterRound.state.fieldBoss?.turnsActive).toBe(1);
    expect(afterRound.events.some((e) => e.type === 'FIELD_BOSS_ACTION')).toBe(true);

    // ピッタリ停止または直接起動でボス戦突入＆撃破でボス消滅
    const bossBattleInit = initFieldBossBattle(
      {
        ...stateWithBoss,
        players: stateWithBoss.players.map((p, i) =>
          i === 0 ? { ...p, isCpu: false, weaponId: 'w_wyrm_bane_lance', stats: { ...p.stats, at: 180 } } : p,
        ),
        fieldBoss: {
          ...stateWithBoss.fieldBoss!,
          stats: { ...fbDef.baseStats, hp: 10, df: 1 },
        },
      },
      'p1',
      [],
    );
    expect(bossBattleInit.phase).toBe('BATTLE');
    expect(bossBattleInit.battle?.monster?.isFieldBoss).toBe(true);

    const bossKillEvs: GameEvent[] = [];
    const bossKillRes = resolveBattleExchange(
      {
        ...bossBattleInit,
        battle: { ...bossBattleInit.battle!, currentAttackerSide: 'A' },
      },
      'SPECIAL',
      'DEFEND',
      bossKillEvs,
    );
    expect(bossKillRes.phase).toBe('BATTLE_RESULT');
    expect(bossKillRes.fieldBoss).toBeNull();
    expect(bossKillRes.battleResult?.isFieldBoss).toBe(true);
    expect(bossKillRes.battleResult?.winnerId).toBe('p1');
    expect(bossKillEvs.some((e) => e.type === 'FIELD_BOSS_DEFEATED')).toBe(true);
  });

  it('prevents Field Boss 1-hit KO bug, adds 8 bosses, gates early Dark Lord, supports 5 Dark Lord powers (2 uses), 27 jobs, 30 new gear/spells, and event impactLines', () => {
    // 1. フィールドボス8種＆1撃撃破バグ修正確認（通常攻撃でHP210が一撃0にならず正確に減算される）
    expect(FIELD_BOSSES.length).toBe(8);
    const fb = FIELD_BOSSES[0];
    const base = makeTestState();
    const bossTileId = base.tileOrder.find((tid) => base.tiles[tid].type === 'SHOP')!;
    const bossState: GameState = {
      ...base,
      turn: 10,
      fieldBoss: {
        bossId: fb.id,
        name: fb.name,
        title: fb.title,
        tribe: fb.tribe,
        spriteDefId: fb.spriteDefId,
        tileId: bossTileId,
        turnsActive: 0,
        stats: { ...fb.baseStats },
        rewardGold: fb.rewardGold,
        rewardExp: fb.rewardExp,
        preferredCommands: [...fb.preferredCommands],
        lastSpeech: fb.spawnQuotes[0],
      },
    };
    const startedBoss = initFieldBossBattle(bossState, 'p1', []);
    expect(startedBoss.phase).toBe('BATTLE');
    expect(startedBoss.battle?.monster?.defId).toBe(fb.id);
    expect(startedBoss.battle?.monster?.spriteDefId).toBe(fb.spriteDefId);
    const afterOneHit = resolveBattleExchange(
      {
        ...startedBoss,
        battle: { ...startedBoss.battle!, currentAttackerSide: 'A', turnOrder: ['p1', fb.id] },
      },
      'ATTACK',
      'DEFEND',
      [],
    );
    expect(afterOneHit.phase).toBe('BATTLE');
    expect(afterOneHit.battle?.monster?.stats.hp).toBeLessThan(fb.baseStats.hp);
    expect(afterOneHit.battle?.monster?.stats.hp).toBeGreaterThan(100);

    // 2. ボス行動イベントで impactLines & affectedPlayerImpacts が生成される
    const roundEndBoss: GameState = {
      ...bossState,
      phase: 'TURN_END',
      currentPlayerIndex: bossState.players.length - 1,
    };
    const afterBossAct = reduceGameState(roundEndBoss, {
      type: 'END_TURN',
      playerId: roundEndBoss.players[roundEndBoss.players.length - 1].id,
    });
    const fbEv = afterBossAct.events.find((e) => e.type === 'FIELD_BOSS_ACTION');
    expect(fbEv).toBeDefined();
    expect((fbEv?.impactLines?.length ?? 0)).toBeGreaterThan(0);

    // 3. 魔王最序盤発生防止（turn < 12 や 最高総資産 < 4500 では発生せず、条件満たすと発生）
    const shopId = base.tileOrder.find((tid) => base.tiles[tid].type === 'SHOP')!;
    const earlyRich: GameState = {
      ...base,
      turn: 9,
      players: base.players.map((p, idx) =>
        idx === 0 ? { ...p, cash: 500 } : idx === 1 ? { ...p, cash: 6000 } : { ...p, cash: 2500 },
      ),
    };
    expect(shouldOfferDarkLord(earlyRich, 'p1')).toBe(false);
    const midLowWorth: GameState = { ...earlyRich, turn: 12, players: base.players.map((p, i) => (i === 1 ? { ...p, cash: 2500 } : { ...p, cash: 1000 })) };
    expect(shouldOfferDarkLord(midLowWorth, 'p1')).toBe(false);
    const eligibleState: GameState = { ...earlyRich, turn: 12 };
    expect(shouldOfferDarkLord(eligibleState, 'p1')).toBe(true);

    // 4. 魔王特技5種（最大2回使用）＆ MONSTER_RAID による所有権剥奪＋魔物出現＋討伐解放
    let dlState = acceptDarkLordContract(
      {
        ...eligibleState,
        phase: 'PRE_ROLL',
        currentPlayerIndex: 0,
        tiles: { ...eligibleState.tiles, [shopId]: { ...eligibleState.tiles[shopId], ownerId: 'p2', shopValue: 800 } },
      },
      'p1',
      [],
    );
    expect(dlState.players[0].darkLordPowerUsesLeft).toBe(2);

    const raidRes = reduceGameState(dlState, {
      type: 'USE_DARK_LORD_POWER',
      playerId: 'p1',
      power: 'MONSTER_RAID',
      targetTileId: shopId,
    });
    expect(raidRes.state.tiles[shopId].ownerId).toBe('p2');
    expect(raidRes.state.tiles[shopId].shopValue).toBe(600); // 800 * 0.75
    expect(raidRes.state.tiles[shopId].raidedMonsterTier).toBe(2);
    expect(getShopFee(raidRes.state, raidRes.state.tiles[shopId], 1500)).toBe(0);
    expect(raidRes.state.players[0].darkLordPowerUsesLeft).toBe(1);
    expect(raidRes.events[0]?.impactLines?.length).toBeGreaterThan(0);

    // KNIGHT: 自店舗呪いの約50%耐性検証
    const knightShopState: GameState = {
      ...base,
      tiles: {
        ...base.tiles,
        [shopId]: { ...base.tiles[shopId], ownerId: 'p2', shopValue: 500, cursedTurns: 0 },
      },
      players: base.players.map((p) => (p.id === 'p2' ? { ...p, jobId: 'KNIGHT' } : p)),
    };
    let resistedCount = 0;
    let cursedCount = 0;
    for (let s = 1; s <= 40; s++) {
      const res = tryApplyCurseToTile(knightShopState, shopId, 3, s * 137);
      if (res.blockedByKnight) resistedCount++;
      else cursedCount++;
    }
    expect(resistedCount).toBeGreaterThan(5);
    expect(cursedCount).toBeGreaterThan(5);

    const gravRes = reduceGameState(raidRes.state, {
      type: 'USE_DARK_LORD_POWER',
      playerId: 'p1',
      power: 'GRAVITY_PRISON',
    });
    expect(gravRes.state.players[0].darkLordPowerUsesLeft).toBe(0);
    expect(gravRes.state.players[0].darkLordPowerUsed).toBe(true);
    expect(gravRes.state.players[1].diceLimitTurns).toBeGreaterThanOrEqual(1);

    // 3回目は使用できない
    const thirdRes = reduceGameState(gravRes.state, {
      type: 'USE_DARK_LORD_POWER',
      playerId: 'p1',
      power: 'CHAOS_HARASS',
    });
    expect(thirdRes.events.length).toBe(0);

    // 5. 全27職業・キラーマシン初回転職ボーナス・新装備/呪文
    expect(ALL_JOB_IDS.length).toBe(27);
    expect(JOBS.PIRATE.name).toBe('海賊');
    expect(JOBS.KILLER_MACHINE.tier).toBe('SECRET');
    expect(SHOP_WEAPONS.length).toBe(6);
    expect(SHOP_ARMORS.length).toBe(6);
    expect(ATTACK_SPELLS.some((s) => s.id === 'as_medroa')).toBe(true);
    expect(ATTACK_SPELLS.some((s) => s.id === 'as_madante')).toBe(true);
    expect(DEFENSE_SPELLS.some((s) => s.id === 'ds_mahokanta_ex')).toBe(true);
    expect(FIELD_SPELLS.some((s) => s.id === 'fs_summon_monster')).toBe(true);

    const kmEvents: GameEvent[] = [];
    const beforeKmAt = base.players[0].stats.at;
    const beforeKmDf = base.players[0].stats.df;
    const baseLv5 = {
      ...base,
      players: base.players.map((p, i) => (i === 0 ? { ...p, level: 5 } : p)),
    };
    const afterKm = unlockAndTransformSecretJob(baseLv5, 'p1', 'KILLER_MACHINE', kmEvents, true);
    expect(afterKm.players[0].jobId).toBe('KILLER_MACHINE');
    expect(afterKm.players[0].stats.at).toBe(beforeKmAt + 5);
    expect(afterKm.players[0].stats.df).toBe(beforeKmDf + 8);

    // バイキルト & まものよび フィールド呪文動作確認
    const spellState: GameState = {
      ...base,
      tiles: {
        ...base.tiles,
        [shopId]: { ...base.tiles[shopId], ownerId: 'p2', shopValue: 500 },
      },
      players: base.players.map((p, i) =>
        i === 0 ? { ...p, fieldSpells: ['fs_oomph', 'fs_summon_monster', 'fs_gold_rain'] } : p,
      ),
    };
    const afterOomph = useFieldSpell(spellState, 'p1', 'fs_oomph', undefined, undefined, undefined, []);
    expect(afterOomph.players[0].attackBuffTurns).toBe(2);
    const summonEvs: GameEvent[] = [];
    const afterSummon = useFieldSpell(afterOomph, 'p1', 'fs_summon_monster', undefined, shopId, undefined, summonEvs);
    expect(afterSummon.tiles[shopId].ownerId).toBeNull();
    expect(afterSummon.tiles[shopId].raidedMonsterTier).toBe(2);
    expect(summonEvs[0]?.impactLines?.length).toBeGreaterThan(0);

    // 6. フィールドボス帰還時は捨て台詞カットイン(bossId/detail/impactLines)＆lastBannerTextを表示
    const bossLeaveBase: GameState = {
      ...bossState,
      phase: 'TURN_END',
      currentPlayerIndex: bossState.players.length - 1,
      fieldBoss: {
        ...bossState.fieldBoss!,
        turnsActive: 3,
      },
    };
    let sawLeaveTaunt = false;
    for (let attempt = 0; attempt < 25; attempt++) {
      const leaveRes = reduceGameState(
        { ...bossLeaveBase, rngState: 700 + attempt * 97 },
        { type: 'END_TURN', playerId: bossLeaveBase.players[bossLeaveBase.players.length - 1].id },
      );
      const lvEv = leaveRes.events.find((e) => e.type === 'FIELD_BOSS_LEAVE');
      if (lvEv) {
        expect(leaveRes.state.fieldBoss).toBeNull();
        expect(lvEv.bossId).toBe(fb.id);
        expect(lvEv.bossName).toBe(fb.name);
        expect(lvEv.isCutin).toBe(true);
        expect(fb.leaveQuotes.includes(lvEv.detail)).toBe(true);
        expect((lvEv.impactLines?.length ?? 0)).toBeGreaterThan(0);
        expect(leaveRes.state.lastBannerText).toContain(fb.name);
        expect(leaveRes.state.lastBannerText).toContain(lvEv.detail);
        sawLeaveTaunt = true;
        break;
      }
    }
    expect(sawLeaveTaunt).toBe(true);
  });
});
