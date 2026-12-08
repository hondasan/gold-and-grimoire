export type VictoryMode = 'TARGET_NET_WORTH' | 'TURN_LIMIT';
export type BankruptcyMode = 'REVIVE' | 'ELIMINATE';
export type CpuDifficulty = 'EASY' | 'NORMAL' | 'HARD';
export type CpuPersonality = 'INVESTOR' | 'FIGHTER' | 'BALANCED' | 'TRICKSTER';
export type MapCustomPreset =
  | 'STANDARD'
  | 'TREASURE_RICH'
  | 'MONSTER_RICH'
  | 'CHAOS_RICH';

export type JobId =
  | 'WARRIOR'
  | 'MAGE'
  | 'THIEF'
  | 'PRIEST'
  | 'MARTIAL_ARTIST'
  | 'MERCHANT'
  | 'GADABOUT'
  | 'KNIGHT'
  | 'BATTLEMASTER'
  | 'SAGE'
  | 'NINJA'
  | 'BISHOP'
  | 'ARMAMENTALIST'
  | 'PALADIN'
  | 'SUPERSTAR'
  | 'HERO'
  | 'GODHAND'
  | 'DRUID'
  | 'DARK_KNIGHT'
  | 'DANCER'
  | 'PIRATE'
  | 'RANGER'
  | 'MONSTER_MASTER'
  | 'FORTUNE_TELLER'
  | 'DRAGON'
  | 'LIQUID_METAL_SLIME'
  | 'KILLER_MACHINE';

export type SuitMark = 'SPADE' | 'HEART' | 'DIAMOND' | 'CLUB';

export type VacantFacilityType =
  | 'CHECKPOINT'
  | 'TAX_OFFICE'
  | 'ARCANE_TOWER'
  | 'GUILD_BRANCH';

export type TileType =
  | 'BANK'
  | 'SHOP'
  | 'VACANT'
  | 'MARK'
  | 'STOCK'
  | 'CHANCE'
  | 'CASINO'
  | 'MONSTER'
  | 'ARMORY'
  | 'ARCANE_SHOP'
  | 'WARP'
  | 'HOLIDAY'
  | 'TREASURE';

export type GamePhase =
  | 'TURN_START'
  | 'DARK_LORD_OFFER'
  | 'PRE_ROLL'
  | 'MOVING'
  | 'PASSING_BANK'
  | 'TILE_ACTION'
  | 'SHOP_ACTION'
  | 'VACANT_BUILD'
  | 'EQUIPMENT_SHOP'
  | 'CHANCE_EVENT'
  | 'TREASURE_EVENT'
  | 'CASINO'
  | 'BATTLE'
  | 'BATTLE_RESULT'
  | 'PVP_REWARD'
  | 'PVP_REWARD_RESULT'
  | 'NEGOTIATION'
  | 'LIQUIDATION'
  | 'AUCTION'
  | 'TURN_END'
  | 'GAME_OVER';

export interface StepMoveState {
  remainingSteps: number;
  validNextTileIds: string[];
  trail: string[];
  awaitingBranchChoice: boolean;
}

export interface PlayerStats {
  maxHp: number;
  hp: number;
  at: number;
  df: number;
  mg: number;
  sp: number;
}

export interface PlayerState {
  id: string;
  name: string;
  color: string;
  isCpu: boolean;
  isDisconnected: boolean;
  cpuDifficulty: CpuDifficulty;
  cpuPersonality: CpuPersonality;
  characterId: string;
  customTitle: string | null;
  customTitleTurns: number;
  jobId: JobId;
  masteredJobs: JobId[];
  jobExpByJobId?: Partial<Record<JobId, number>>;
  jobLevelByJobId?: Partial<Record<JobId, number>>;
  equippedInheritJobIds?: JobId[];
  unlockedSecretJobs?: JobId[];
  level: number;
  exp: number;
  nextExp: number;
  stats: PlayerStats;
  cash: number;
  positionTileId: string;
  prevTileId: string | null;
  marks: SuitMark[];
  stocks: Record<string, number>;
  weaponId: string | null;
  armorId: string | null;
  attackSpellId: string | null;
  defenseSpellId: string | null;
  fieldSpells: string[];
  items: string[];
  downTurns: number;
  holidayTurns: number;
  diceLimitTurns: number;
  diceBoostCount: number; // 1 = normal, 2 = double, 3 = triple for this turn
  shieldCharges: number;
  halfPriceInvestReady: boolean;
  darkLordTurns: number;
  darkLordUsed: boolean;
  darkLordPowerUsed: boolean;
  darkLordPowerUsesLeft?: number;
  darkLordElapsedTurns?: number;
  darkLordSavedWeaponId?: string | null;
  darkLordSavedArmorId?: string | null;
  pendingDarkLordGearReclaim?: boolean;
  attackBuffTurns?: number;
  fixedMaxDiceTurns: number;
  isEliminated: boolean;
  reconnectToken: string;
  casinoBonusCount?: number;
}

export interface TileState {
  id: string;
  type: TileType;
  name: string;
  x: number;
  y: number;
  neighbors: string[];
  areaId?: string;
  basePrice?: number;
  shopValue?: number;
  ownerId?: string | null;
  facilityType?: VacantFacilityType | null;
  cursedTurns?: number;
  mark?: SuitMark;
  warpTargetId?: string;
  warpColor?: string;
  warpLabel?: string;
  monsterTier?: 1 | 2 | 3;
  raidedMonsterTier?: 1 | 2 | 3 | null;
}

export interface AreaState {
  id: string;
  name: string;
  color: string;
  tileIds: string[];
  labelX: number;
  labelY: number;
  tradeDelta: number;
  turnTradeDelta: number;
  eventDelta: number;
  stockPrice: number;
  prevStockPrice: number;
}

export interface CharacterPreset {
  id: string;
  name: string;
  subtitle: string;
  description: string;
  accentColor: string;
  portraitPath: string;
}

export interface JobDefinition {
  id: JobId;
  name: string;
  tier: 'BASIC' | 'ADVANCED' | 'ULTIMATE' | 'SECRET';
  description: string;
  passiveName: string;
  passiveDesc: string;
  masterStatBonus: Partial<Record<'maxHp' | 'at' | 'df' | 'mg' | 'sp', number>>;
  inheritPassiveName: string;
  inheritPassiveDesc: string;
  growthRanges: {
    hp: [number, number];
    at: [number, number];
    df: [number, number];
    mg: [number, number];
    sp: [number, number];
  };
  unlockDesc: string;
}

export type ItemRarity = 'N' | 'R' | 'SR' | 'SSR' | 'UR';

export type WeaponSpecialEffect =
  | 'NONE'
  | 'CRIT_BOOST'
  | 'LIFESTEAL'
  | 'PIERCE_DF'
  | 'MAGIC_BLADE'
  | 'DARK_LORD_SLAYER'
  | 'GOLD_STEAL'
  | 'GAMBLE_STRIKE'
  | 'UNDERDOG_POWER'
  | 'TRIPLE_BREAKER'
  | 'DOUBLE_STRIKE'
  | 'SPECIAL_BOOST'
  | 'COUNTER_BREAKER'
  | 'FIRST_STRIKE'
  | 'EXP_BOOST'
  | 'WEALTH_BLADE'
  | 'LUCKY_DICE'
  | 'WIND_STEP'
  | 'SHOP_DISCOUNT'
  | 'STOCK_DISCOUNT'
  | 'DIVIDEND_BOOST'
  | 'FREEZE_STRIKE'
  | 'BERSERK_BLADE'
  | 'MAOU_DRAGON_BLADE'
  | 'DRAGON_SLAYER'
  | 'METAL_SLAYER'
  | 'BOSS_SLAYER'
  | 'GIANT_KILLER'
  | 'EXECUTIONER'
  | 'COMBO_STORM'
  | 'BARRIER_BREAKER'
  | 'MARK_HUNTER'
  | 'CURSE_BLADE';

export interface WeaponItem {
  id: string;
  kind: 'WEAPON';
  name: string;
  flavor: string;
  price: number;
  atBonus: number;
  mgBonus: number;
  spBonus: number;
  tier: 1 | 2 | 3;
  effect: WeaponSpecialEffect;
  exclusive?: boolean;
}

export type ArmorSpecialEffect =
  | 'NONE'
  | 'THORNS'
  | 'MAGIC_GUARD'
  | 'EVADE_UP'
  | 'REGEN'
  | 'CURSE_RESIST'
  | 'GOLD_GUARD'
  | 'COUNTER_BOOST'
  | 'DICE_BOOTS'
  | 'FEE_GUARD'
  | 'TURN_INCOME'
  | 'SALARY_CROWN'
  | 'EXP_ARMOR'
  | 'ENDURE_GUARD'
  | 'SPIKE_SHIELD'
  | 'MAOU_DARK_ARMOR';

export interface ArmorItem {
  id: string;
  kind: 'ARMOR';
  name: string;
  flavor: string;
  price: number;
  dfBonus: number;
  hpBonus: number;
  mgBonus: number;
  tier: 1 | 2 | 3;
  effect: ArmorSpecialEffect;
  exclusive?: boolean;
}

export interface AttackSpell {
  id: string;
  kind: 'ATTACK_SPELL';
  name: string;
  flavor: string;
  price: number;
  power: number;
  tier: 1 | 2 | 3;
  lifestealRatio?: number;
  ignoreBarrier?: boolean;
  effect?: 'NONE' | 'GRAVITY' | 'MONEY_METEOR' | 'JUDGEMENT' | 'MEDROA' | 'MADANTE';
}

export interface DefenseSpell {
  id: string;
  kind: 'DEFENSE_SPELL';
  name: string;
  flavor: string;
  price: number;
  reductionRatio: number;
  reflectRatio: number;
  absorbHealRatio?: number;
  tier: 1 | 2 | 3;
}

export type FieldSpellEffect =
  | 'DAMAGE'
  | 'CURSE_SHOP'
  | 'BIND_DICE'
  | 'STOCK_BOOM'
  | 'STOCK_CRASH'
  | 'STEAL_ITEM'
  | 'TELEPORT_RANDOM'
  | 'DRAIN_CASH'
  | 'SEAL_MAGIC'
  | 'DISPEL_SELF'
  | 'SWAP_POSITION'
  | 'TAX_STORM'
  | 'MAX_DICE'
  | 'WARP_TO_SHOP'
  | 'SUMMON_MONSTER'
  | 'OOMPH_BUFF'
  | 'GOLD_RAIN';

export interface FieldSpell {
  id: string;
  kind: 'FIELD_SPELL';
  name: string;
  flavor: string;
  price: number;
  effect: FieldSpellEffect;
  power: number;
  needsTargetPlayer?: boolean;
  needsTargetTile?: boolean;
  needsTargetArea?: boolean;
}

export type FieldItemEffect =
  | 'DOUBLE_DICE'
  | 'TRIPLE_DICE'
  | 'WARP_ANY_SHOP'
  | 'HEAL_FULL'
  | 'CURE_CURSE'
  | 'SHIELD'
  | 'STOCK_COUPON'
  | 'LUCKY_COIN'
  | 'SMOKE_BOMB'
  | 'EXP_CRYSTAL';

export interface FieldItem {
  id: string;
  kind: 'FIELD_ITEM';
  name: string;
  flavor: string;
  price: number;
  effect: FieldItemEffect;
  needsTargetTile?: boolean;
}

export type EquipmentOrSpell =
  | WeaponItem
  | ArmorItem
  | AttackSpell
  | DefenseSpell
  | FieldSpell
  | FieldItem;

export type FieldBossTribe = 'DRAGON' | 'DEMON' | 'METAL';

export interface FieldBossState {
  bossId: string;
  name: string;
  title: string;
  tribe: FieldBossTribe;
  spriteDefId: string;
  tileId: string;
  turnsActive: number;
  stats: PlayerStats;
  rewardGold: number;
  rewardExp: number;
  preferredCommands: ('ATTACK' | 'SPECIAL' | 'MAGIC')[];
  lastSpeech: string;
}

export interface MonsterDef {
  id: string;
  name: string;
  tier: 1 | 2 | 3;
  tribe?: FieldBossTribe;
  stats: PlayerStats;
  rewardGold: number;
  rewardExp: number;
  dropWeaponIds: string[];
  dropArmorIds: string[];
  dropItemIds: string[];
  preferredCommands: ('ATTACK' | 'SPECIAL' | 'MAGIC')[];
}

export type ChanceCardEffect =
  | 'GAIN_CASH'
  | 'LOSE_CASH'
  | 'ALL_DIVIDEND'
  | 'STOCK_SURGE'
  | 'STOCK_DROP'
  | 'FREE_STOCKS'
  | 'HALF_INVEST'
  | 'WARP_BANK'
  | 'GAIN_MARK'
  | 'HEAL_ALL'
  | 'CLEANSE_CURSES'
  | 'FORCE_MONSTER'
  | 'TAX_RICH'
  | 'SWAP_RANDOM_POS'
  | 'GAIN_EXP'
  | 'GAIN_FIELD_SPELL'
  | 'OPEN_TREASURE'
  | 'INVEST_ALL_OWN_SHOPS'
  | 'FREE_EMPTY_SHOP'
  | 'DOUBLE_MARK'
  | 'FAVORITE_STOCK_SURGE'
  | 'EVERYONE_PAYS_ME'
  | 'LUCKY_GEAR_UPGRADE'
  | 'TIME_ACCEL'
  | 'ROBIN_HOOD'
  | 'SHUFFLE_ALL_POSITIONS'
  | 'FORCE_PVP'
  | 'MARKET_CRASH_ALL'
  | 'WEALTH_TAX'
  | 'PROPERTY_MAINTENANCE'
  | 'SLIME_MISHAP'
  | 'GRAVITY_CURSE'
  | 'SECRET_JOB_DRAGON'
  | 'SECRET_JOB_METAL'
  | 'SECRET_JOB_KILLER_MACHINE'
  | 'TRIPLE_DICE_BLESS'
  | 'MAX_DICE_BLESS'
  | 'WARP_EMPTY_SHOP'
  | 'LUCKY_ITEM_BUNDLE'
  | 'ALL_MARKET_BOOM'
  | 'FAVORITE_FREE_STOCKS'
  | 'MINI_SALARY_BONUS'
  | 'SHOP_FEVER_BONUS'
  | 'CHEAP_INVEST_FEST'
  | 'DIVIDEND_FESTIVAL'
  | 'RARE_WEAPON_GIFT'
  | 'RARE_ARMOR_GIFT'
  | 'GRAND_TRAINING'
  | 'HOLY_BARRIER_GIFT'
  | 'UNDERDOG_MIRACLE'
  | 'LEVEL_UP_BLESS';

export type TreasureChestTier = 'WOOD' | 'SILVER' | 'CURSED_GOLD';

export type TreasureTrapType =
  | 'LOSE_GOLD'
  | 'LOSE_HP'
  | 'CURSE_SHOP'
  | 'LOSE_ITEM'
  | 'LOSE_SPELL';

export interface TreasureRouletteSlot {
  label: string;
  kind: 'GOLD' | 'ITEM' | 'RARE_ITEM' | 'SECRET_JOB' | 'TRAP';
  itemId?: string | null;
  secretJobId?: JobId | null;
  goldAmount?: number;
  trapType?: TreasureTrapType;
  trapValue?: number;
}

export interface TreasureRewardState {
  playerId: string;
  itemId: string | null;
  secretJobId?: JobId | null;
  goldAmount: number;
  sellValue: number;
  headline: string;
  description: string;
  chestTier?: TreasureChestTier;
  chestName?: string;
  rouletteSlots?: TreasureRouletteSlot[];
  winningIndex?: number;
  trapType?: TreasureTrapType | null;
  trapValue?: number;
  trapDodged?: boolean;
}

export interface BattleResultSummary {
  isPvp: boolean;
  attackerId: string;
  defenderId: string;
  winnerId: string | null;
  loserId: string | null;
  winnerName: string;
  loserName: string;
  lastLogNote: string;
  damageSummary: string;
  rewardGold: number;
  rewardExp: number;
  droppedItemName: string | null;
  bountyGold: number;
  endedByFlee: boolean;
  ackPlayerId: string;
  finalAtkCmd?: BattleAttackCommand;
  finalDefCmd?: BattleDefenseCommand;
  finalClashLabel?: string;
  finalAttackerName?: string;
  finalDefenderName?: string;
  damageToDefender?: number;
  damageToAttacker?: number;
  loserInCoffin?: boolean;
  finalAttackerId?: string;
  finalDefenderId?: string;
  finalSpellName?: string | null;
  finalIsCrit?: boolean;
  finalEffectiveTag?: string | null;
  monsterDefId?: string;
  monsterName?: string;
  isFieldBoss?: boolean;
  finalHpA?: number;
  finalMaxHpA?: number;
  finalHpB?: number;
  finalMaxHpB?: number;
}

export interface PvpRewardSummary {
  winnerId: string;
  loserId: string;
  winnerName: string;
  loserName: string;
  title: string;
  detail: string;
  accentColor: string;
  ackPlayerId: string;
}

export interface ChanceCardDef {
  id: string;
  title: string;
  description: string;
  effect: ChanceCardEffect;
  value: number;
}

export type BattleAttackCommand = 'ATTACK' | 'SPECIAL' | 'MAGIC' | 'FLEE';
export type BattleDefenseCommand = 'DEFEND' | 'COUNTER' | 'BARRIER' | 'SURRENDER';

export interface BattleRoundLog {
  round: number;
  attackerId: string;
  defenderId: string;
  atkCmd: BattleAttackCommand;
  defCmd: BattleDefenseCommand;
  damageToDefender: number;
  damageToAttacker: number;
  isCrit?: boolean;
  clashLabel?: string;
  spellName?: string | null;
  effectiveTag?: string | null;
  note: string;
}

export interface BattleState {
  isPvp: boolean;
  attackerId: string;
  defenderId: string; // playerId or monsterDefId
  monster?: {
    defId: string;
    spriteDefId?: string;
    name: string;
    tribe?: FieldBossTribe;
    isFieldBoss?: boolean;
    stats: PlayerStats;
    rewardGold: number;
    rewardExp: number;
    preferredCommands: ('ATTACK' | 'SPECIAL' | 'MAGIC')[];
  };
  round: number;
  maxRounds: number;
  turnOrder: [string, string]; // [firstActor, secondActor] in current exchange
  currentAttackerSide: 'A' | 'B'; // 'A' = initiator(attackerId), 'B' = defenderId
  pendingAtkCmd: BattleAttackCommand | null;
  logs: BattleRoundLog[];
  winnerId: string | null;
  loserId: string | null;
  endedByFlee: boolean;
  endedBySurrender: boolean;
}

export type CasinoGameType = 'HIGH_LOW' | 'ROULETTE' | 'MONSTER_RACE' | 'SLIME_SLOT';

export interface CasinoState {
  playerId: string;
  gameType: CasinoGameType | null;
  wager: number;
  step: 'SELECT_GAME' | 'PLAYING' | 'RESULT';
  // High & Low
  currentCard?: number;
  prevCard?: number;
  nextCard?: number;
  streak?: number;
  accumulatedPrize?: number;
  // Roulette / Race
  chosenOption?: string;
  winningOption?: string;
  // Slime Slot
  slotReels?: [string, string, string];
  slotMatchLabel?: string;
  // Shared live broadcast & win bonus
  roundNonce?: number;
  bonusLootName?: string | null;
  prizeWon: number;
  message: string;
}

export interface NegotiationOffer {
  fromPlayerId: string;
  toPlayerId: string;
  offerCash: number;
  offerTileIds: string[];
  offerItemIds: string[];
  requestCash: number;
  requestTileIds: string[];
  requestItemIds: string[];
}

export interface AuctionState {
  tileId: string;
  sellerId: string;
  startingBid: number;
  currentBid: number;
  highestBidderId: string | null;
  passedPlayerIds: string[];
  currentBidderIndex: number;
  turnOrder: string[];
}

export interface PathOption {
  targetTileId: string;
  path: string[];
  passedBank: boolean;
  passedMarks: { tileId: string; mark: SuitMark }[];
  passedCheckpoints: { tileId: string; ownerId: string; fee: number }[];
  usedWarp: boolean;
}

export interface BankPassContext {
  salaryPaid: number;
  expGained: number;
  completedLap: boolean;
  isStoppedOnBank: boolean;
  canBuyStock: boolean;
  canChangeJob: boolean;
  canInvestOwnShop: boolean;
  canBuyEquipment: boolean;
  hasBankInvested: boolean;
  remainingSteps: number;
}

export interface PendingShopContext {
  tileId: string;
  mode: 'BUY_EMPTY' | 'INVEST_OWN' | 'PAID_FEE_BUYOUT_OPTION';
  feePaid: number;
  maxInvestAmount: number;
  buyoutCost: number;
}

export interface PendingLiquidationContext {
  playerId: string;
  owedAmount: number;
  creditorId: string | null;
  reason: string;
  sourceAreaId?: string | null;
  postAction: 'RETURN_TO_SHOP_OR_END' | 'TURN_END';
}

export interface MapDefinition {
  id: string;
  name: string;
  difficulty: '入門' | '初級' | '中級' | '上級';
  description: string;
  diceMax: 6 | 7 | 8;
  baseSalary: number;
  canvasWidth: number;
  canvasHeight: number;
  recommendedTargetWorth: Record<'SHORT' | 'STANDARD' | 'LONG', number>;
  areas: {
    id: string;
    name: string;
    color: string;
    tileIds: string[];
    labelX: number;
    labelY: number;
  }[];
  tiles: TileState[];
}

export interface LobbyPlayerSlot {
  slotIndex: number;
  name: string;
  isCpu: boolean;
  cpuDifficulty: CpuDifficulty;
  cpuPersonality: CpuPersonality;
  characterId: string;
  jobId: JobId;
  peerId?: string;
  reconnectToken: string;
}

export interface LobbySettings {
  mapId: string;
  victoryMode: VictoryMode;
  targetNetWorth: number;
  turnLimit: number;
  bankruptcyMode: BankruptcyMode;
  turnTimerSeconds: 0 | 30 | 60;
  mapCustomPreset?: MapCustomPreset;
}

export interface StampMessage {
  id: string;
  playerId: string;
  playerName: string;
  stampId: string;
  text: string;
  timestamp: number;
}

export type GameEventType =
  | 'DICE_ROLLED'
  | 'PLAYER_MOVED'
  | 'MARK_GAINED'
  | 'SALARY_PAID'
  | 'SHOP_BOUGHT'
  | 'SHOP_INVESTED'
  | 'SHOP_PAID'
  | 'SHOP_5X_BUYOUT'
  | 'AREA_MONOPOLY'
  | 'SHOP_ROYAL_EVOLVE'
  | 'RARE_LOOT'
  | 'VACANT_BUILT'
  | 'STOCK_MOVED'
  | 'DIVIDEND_PAID'
  | 'LEVEL_UP'
  | 'BLOOD_AWAKENING'
  | 'JOB_CHANGED'
  | 'JOB_MASTERED'
  | 'SPELL_CAST'
  | 'ITEM_USED'
  | 'BATTLE_START'
  | 'BATTLE_CLASH'
  | 'BATTLE_END'
  | 'PRANK_TITLE'
  | 'DARK_LORD_RISE'
  | 'DARK_LORD_REVERT'
  | 'FIELD_BOSS_SPAWN'
  | 'FIELD_BOSS_ACTION'
  | 'FIELD_BOSS_LEAVE'
  | 'FIELD_BOSS_DEFEATED'
  | 'AUCTION_START'
  | 'AUCTION_WON'
  | 'CHANCE_DRAWN'
  | 'CASINO_RESULT'
  | 'GAME_WON'
  | 'INFO';

export interface LevelUpBannerInfo {
  playerId: string;
  playerName: string;
  characterId: string;
  playerColor: string;
  oldLevel: number;
  newLevel: number;
  dHp: number;
  dAt: number;
  dDf: number;
  dMg: number;
  dSp: number;
  powerDelta: number;
  awakenedStat: string | null;
  unlockedJobNames: string[];
}

export interface GameEvent {
  id: string;
  type: GameEventType;
  title: string;
  detail: string;
  actorId?: string;
  targetId?: string;
  accentColor?: string;
  isCutin?: boolean;
  floatingText?: string;
  tileId?: string;
  levelUpInfo?: LevelUpBannerInfo;
  impactLines?: string[];
  affectedPlayerImpacts?: { playerId: string; text: string; color: string }[];
  bossId?: string;
  bossName?: string;
  bossSpriteDefId?: string;
}

export interface PlayerMatchStats {
  battleWins: number;
  pvpWins: number;
  monsterWins: number;
  battleLosses: number;
  shopsBought: number;
  maxFeeCollected: number;
  peakNetWorth: number;
}

export interface NetWorthHistoryPoint {
  turn: number;
  worthByPlayerId: Record<string, number>;
}

export interface GameState {
  version: number;
  seq: number;
  rngState: number;
  settings: LobbySettings;
  mapId: string;
  mapName: string;
  canvasWidth: number;
  canvasHeight: number;
  diceMax: 6 | 7 | 8;
  baseSalary: number;
  turn: number;
  currentPlayerIndex: number;
  phase: GamePhase;
  players: PlayerState[];
  tiles: Record<string, TileState>;
  tileOrder: string[];
  areas: Record<string, AreaState>;
  areaOrder: string[];
  logs: string[];
  lastBannerText: string;
  // Phase-specific contexts
  rolledDice: number[] | null;
  stepMove: StepMoveState | null;
  bankPass: BankPassContext | null;
  pendingShop: PendingShopContext | null;
  pendingVacantTileId: string | null;
  pendingEquipShopType: 'ARMORY' | 'ARCANE_SHOP' | null;
  pendingChanceCard: ChanceCardDef | null;
  treasure: TreasureRewardState | null;
  casino: CasinoState | null;
  battle: BattleState | null;
  battleResult: BattleResultSummary | null;
  pvpRewardWinnerId: string | null;
  pvpRewardLoserId: string | null;
  pvpRewardSummary: PvpRewardSummary | null;
  negotiation: NegotiationOffer | null;
  liquidation: PendingLiquidationContext | null;
  auction: AuctionState | null;
  auctionQueue: { tileId: string; sellerId: string }[];
  darkLordOfferPlayerId: string | null;
  fieldBoss?: FieldBossState | null;
  winnerId: string | null;
  netWorthHistory?: NetWorthHistoryPoint[];
  matchStats?: Record<string, PlayerMatchStats>;
}

export type GameAction =
  | { type: 'ACCEPT_DARK_LORD'; playerId: string; accept: boolean }
  | { type: 'ROLL_DICE'; playerId: string }
  | { type: 'STEP_FORWARD'; playerId: string; nextTileId: string }
  | { type: 'USE_FIELD_SPELL'; playerId: string; spellId: string; targetPlayerId?: string; targetTileId?: string; targetAreaId?: string }
  | { type: 'USE_FIELD_ITEM'; playerId: string; itemId: string; targetTileId?: string }
  | {
      type: 'USE_DARK_LORD_POWER';
      playerId: string;
      power:
        | 'CATASTROPHE'
        | 'ABYSS_DRAIN'
        | 'MONSTER_RAID'
        | 'GRAVITY_PRISON'
        | 'CHAOS_HARASS';
      targetAreaId?: string;
      targetTileId?: string;
    }
  | { type: 'BUY_STOCK'; playerId: string; areaId: string; shares: number }
  | { type: 'SELL_STOCK'; playerId: string; areaId: string; shares: number }
  | { type: 'CHANGE_JOB'; playerId: string; jobId: JobId }
  | { type: 'SET_INHERIT_PASSIVES'; playerId: string; jobIds: JobId[] }
  | { type: 'FINISH_BANK_PASS'; playerId: string }
  | { type: 'BUY_SHOP'; playerId: string; tileId: string }
  | { type: 'INVEST_SHOP'; playerId: string; tileId: string; amount: number }
  | { type: 'BUYOUT_SHOP_5X'; playerId: string; tileId: string }
  | { type: 'SKIP_SHOP_ACTION'; playerId: string }
  | { type: 'BUILD_VACANT'; playerId: string; tileId: string; facilityType: VacantFacilityType }
  | { type: 'SKIP_VACANT_BUILD'; playerId: string }
  | { type: 'BUY_EQUIPMENT'; playerId: string; itemId: string }
  | { type: 'CLOSE_EQUIPMENT_SHOP'; playerId: string }
  | { type: 'ACK_CHANCE_CARD'; playerId: string }
  | { type: 'RESOLVE_TREASURE'; playerId: string; mode: 'EQUIP_OR_KEEP' | 'SELL' }
  | { type: 'CASINO_SELECT_GAME'; playerId: string; gameType: CasinoGameType; wager: number }
  | { type: 'CASINO_PLAY_STEP'; playerId: string; choice: string }
  | { type: 'CASINO_CASH_OUT'; playerId: string }
  | { type: 'CASINO_SKIP'; playerId: string }
  | { type: 'BATTLE_ATTACK_CMD'; playerId: string; command: BattleAttackCommand }
  | { type: 'BATTLE_DEFENSE_CMD'; playerId: string; command: BattleDefenseCommand }
  | { type: 'ACK_BATTLE_RESULT'; playerId: string }
  | { type: 'PVP_REWARD_CHOICE'; playerId: string; choice: 'CASH' | 'ITEM' | 'SHOP' | 'PRANK_TITLE'; prankTitle?: string; targetItemId?: string; targetTileId?: string; stealSlot?: 'WEAPON' | 'ARMOR' | 'ITEM'; equipStolen?: boolean }
  | { type: 'ACK_PVP_REWARD_RESULT'; playerId: string }
  | { type: 'PROPOSE_NEGOTIATION'; playerId: string; offer: NegotiationOffer }
  | { type: 'RESPOND_NEGOTIATION'; playerId: string; accept: boolean }
  | { type: 'LIQUIDATE_SELL_STOCK'; playerId: string; areaId: string; shares: number }
  | { type: 'LIQUIDATE_SELL_EQUIP'; playerId: string; slot: 'WEAPON' | 'ARMOR' | 'ATTACK_SPELL' | 'DEFENSE_SPELL' | 'ITEM'; itemId?: string }
  | { type: 'LIQUIDATE_SELL_SHOP'; playerId: string; tileId: string }
  | { type: 'LIQUIDATE_CONFIRM'; playerId: string }
  | { type: 'AUCTION_BID'; playerId: string; amount: number }
  | { type: 'AUCTION_PASS'; playerId: string }
  | { type: 'END_TURN'; playerId: string };
