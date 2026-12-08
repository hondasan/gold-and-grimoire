import { JobDefinition, JobId, PlayerState } from '../types/game';

export const JOBS: Record<JobId, JobDefinition> = {
  WARRIOR: {
    id: 'WARRIOR',
    name: '戦士',
    tier: 'BASIC',
    description: '高いHPと攻撃力で前線を張る王道の前衛職。',
    passiveName: '剛腕',
    passiveDesc: '必殺技のダメージ +15% ＆ 戦闘勝利時の獲得EXP +15%',
    masterStatBonus: { maxHp: 12, at: 3 },
    inheritPassiveName: '剛腕の心得',
    inheritPassiveDesc: '必殺技ダメージ +8%',
    growthRanges: {
      hp: [10, 16],
      at: [3, 6],
      df: [2, 4],
      mg: [0, 2],
      sp: [1, 3],
    },
    unlockDesc: '初期選択可能',
  },
  MAGE: {
    id: 'MAGE',
    name: '魔法使い',
    tier: 'BASIC',
    description: '圧倒的な魔力で攻撃魔法や妨害魔法を操る後衛職。',
    passiveName: '魔導の才',
    passiveDesc: 'バトル攻撃魔法・フィールド魔法の威力 +20%',
    masterStatBonus: { mg: 4 },
    inheritPassiveName: '魔導の素養',
    inheritPassiveDesc: '攻撃・フィールド魔法威力 +10%',
    growthRanges: {
      hp: [5, 10],
      at: [0, 2],
      df: [1, 3],
      mg: [4, 7],
      sp: [1, 4],
    },
    unlockDesc: '初期選択可能',
  },
  THIEF: {
    id: 'THIEF',
    name: '盗賊',
    tier: 'BASIC',
    description: '高い素早さで先手を取り、ゴールドを奪うのも得意な機動職。',
    passiveName: 'すばやい身のこなし',
    passiveDesc: 'PvP資金強奪 +10%・宝箱/モンスター撃破ゴールド +15%・逃走成功率UP',
    masterStatBonus: { sp: 4 },
    inheritPassiveName: '俊敏な手さばき',
    inheritPassiveDesc: '逃走率 +10%・戦闘勝利G +8%',
    growthRanges: {
      hp: [7, 12],
      at: [2, 4],
      df: [1, 3],
      mg: [1, 3],
      sp: [4, 7],
    },
    unlockDesc: '初期選択可能',
  },
  PRIEST: {
    id: 'PRIEST',
    name: '僧侶',
    tier: 'BASIC',
    description: '回復と守りに優れ、長期戦と経済戦に強い支援職。',
    passiveName: '聖なる加護',
    passiveDesc: '毎ターン開始時にHP10%自然回復',
    masterStatBonus: { maxHp: 10, df: 2 },
    inheritPassiveName: '小さな祈り',
    inheritPassiveDesc: '毎ターン開始時 HP 5% 回復',
    growthRanges: {
      hp: [8, 13],
      at: [1, 3],
      df: [2, 5],
      mg: [2, 5],
      sp: [1, 3],
    },
    unlockDesc: '初期選択可能',
  },
  MARTIAL_ARTIST: {
    id: 'MARTIAL_ARTIST',
    name: '武闘家',
    tier: 'BASIC',
    description: '素早い身のこなしと鋭い一撃で会心を連発する格闘職。',
    passiveName: '会心の一撃',
    passiveDesc: '物理ダメ +10%・会心率 +15%・素早さ判定 +10%',
    masterStatBonus: { at: 2, sp: 3 },
    inheritPassiveName: '気合の極意',
    inheritPassiveDesc: '会心率 +8%',
    growthRanges: {
      hp: [9, 14],
      at: [4, 6],
      df: [1, 3],
      mg: [0, 1],
      sp: [4, 7],
    },
    unlockDesc: '初期選択可能',
  },
  MERCHANT: {
    id: 'MERCHANT',
    name: '商人',
    tier: 'BASIC',
    description: '商売の達人。店舗購入と増資を安く抑え、配当も伸ばす経済職。',
    passiveName: '目利きの商才',
    passiveDesc: '店舗購入・増資 10%OFF ＆ 相乗り配当受取額 +20%',
    masterStatBonus: { maxHp: 10 },
    inheritPassiveName: '値切りの術',
    inheritPassiveDesc: '店舗購入・増資 5%OFF',
    growthRanges: {
      hp: [8, 13],
      at: [2, 4],
      df: [2, 4],
      mg: [1, 3],
      sp: [2, 4],
    },
    unlockDesc: '初期選択可能',
  },
  GADABOUT: {
    id: 'GADABOUT',
    name: '遊び人',
    tier: 'BASIC',
    description: '運任せだが爆発力あり！レア装備やカジノ大勝に強い異色の道化職。',
    passiveName: 'きまぐれラック',
    passiveDesc: 'カジノ払戻 1.15倍・レアドロップ率UP・時々幸運イベント',
    masterStatBonus: { sp: 3, mg: 2 },
    inheritPassiveName: '勝負師の勘',
    inheritPassiveDesc: 'カジノ払戻 +8%・ドロップ率 +5%',
    growthRanges: {
      hp: [7, 12],
      at: [1, 4],
      df: [1, 3],
      mg: [2, 4],
      sp: [3, 6],
    },
    unlockDesc: '初期選択可能（マスターで賢者・スーパースターへの近道）',
  },
  KNIGHT: {
    id: 'KNIGHT',
    name: 'ナイト',
    tier: 'ADVANCED',
    description: '鉄壁の守りと反撃で敵の攻撃を跳ね返す重装騎士。',
    passiveName: '鉄壁の誓い',
    passiveDesc: '防御・カウンター軽減＆反撃 +25% ＆ 自店舗への呪い付与を50%で無効化',
    masterStatBonus: { maxHp: 15, df: 4 },
    inheritPassiveName: '騎士の構え',
    inheritPassiveDesc: '防御・カウンター軽減/反撃 +12%',
    growthRanges: {
      hp: [14, 22],
      at: [3, 6],
      df: [4, 7],
      mg: [1, 3],
      sp: [1, 3],
    },
    unlockDesc: '戦士をマスター（JLv5）',
  },
  BATTLEMASTER: {
    id: 'BATTLEMASTER',
    name: 'バトルマスター',
    tier: 'ADVANCED',
    description: '攻撃に特化した上級職。力強い一撃で敵を倒す。',
    passiveName: '渾身の一撃',
    passiveDesc: '通常攻撃・必殺技のダメージ +20% ＆ 撃破時HP15%回復',
    masterStatBonus: { at: 5 },
    inheritPassiveName: '闘魂の一撃',
    inheritPassiveDesc: '通常・必殺ダメージ +10%',
    growthRanges: {
      hp: [12, 18],
      at: [5, 8],
      df: [2, 4],
      mg: [0, 2],
      sp: [2, 5],
    },
    unlockDesc: '戦士／武闘家／盗賊のいずれかをマスター（JLv5）',
  },
  SAGE: {
    id: 'SAGE',
    name: '賢者',
    tier: 'ADVANCED',
    description: '魔法と商売の知識をあわせ持つ上級職。',
    passiveName: '賢者のちえ',
    passiveDesc: '魔法威力 +25% ＆ 銀行/株マスでの株購入5%割引',
    masterStatBonus: { mg: 5 },
    inheritPassiveName: '賢者の知見',
    inheritPassiveDesc: '魔法威力 +12%・株購入 3%OFF',
    growthRanges: {
      hp: [8, 14],
      at: [1, 3],
      df: [2, 5],
      mg: [5, 9],
      sp: [2, 4],
    },
    unlockDesc: '魔法使い／僧侶／遊び人のいずれかをマスター（JLv5）',
  },
  NINJA: {
    id: 'NINJA',
    name: 'ニンジャ',
    tier: 'ADVANCED',
    description: '極限の素早さで相手より先に動く隠密職。',
    passiveName: '影分身',
    passiveDesc: '素早さ判定 +20% ＆ 逃走/先制で優位',
    masterStatBonus: { sp: 5 },
    inheritPassiveName: '忍び足',
    inheritPassiveDesc: '先攻判定 +12%',
    growthRanges: {
      hp: [9, 15],
      at: [3, 6],
      df: [2, 4],
      mg: [2, 4],
      sp: [5, 9],
    },
    unlockDesc: '盗賊をマスター（JLv5）',
  },
  BISHOP: {
    id: 'BISHOP',
    name: 'ビショップ',
    tier: 'ADVANCED',
    description: '祝福の力でサラリーを増やし仲間や店舗を守る聖職者。',
    passiveName: '黄金の祝福',
    passiveDesc: '銀行サラリー +15% ＆ 毎ターンHP15%回復',
    masterStatBonus: { maxHp: 12, mg: 3 },
    inheritPassiveName: '聖職の恩恵',
    inheritPassiveDesc: '銀行サラリー +8%',
    growthRanges: {
      hp: [11, 17],
      at: [1, 3],
      df: [3, 6],
      mg: [4, 7],
      sp: [2, 4],
    },
    unlockDesc: '僧侶をマスター（JLv5）',
  },
  ARMAMENTALIST: {
    id: 'ARMAMENTALIST',
    name: '魔法戦士',
    tier: 'ADVANCED',
    description: '剣と魔法の力を融合させ、物理も呪文も高水準でこなす万能騎士。',
    passiveName: 'フォース剣技',
    passiveDesc: '通常攻撃・必殺技・攻撃/フィールド魔法すべて +15%',
    masterStatBonus: { at: 3, mg: 3 },
    inheritPassiveName: '魔剣のフォース',
    inheritPassiveDesc: '全与ダメ +8%',
    growthRanges: {
      hp: [11, 17],
      at: [4, 7],
      df: [3, 5],
      mg: [4, 7],
      sp: [2, 5],
    },
    unlockDesc: '戦士または魔法使いをマスター（JLv5）',
  },
  PALADIN: {
    id: 'PALADIN',
    name: 'パラディン',
    tier: 'ADVANCED',
    description: '聖なる慈愛と鋼の肉体であらゆる攻撃を受け止める守護騎士。',
    passiveName: 'はくあいの盾',
    passiveDesc: 'すべての被ダメ -15% ＆ 毎ターン開始時HP10%回復',
    masterStatBonus: { maxHp: 15, df: 4 },
    inheritPassiveName: '守護の誓い',
    inheritPassiveDesc: '全被ダメ -8%',
    growthRanges: {
      hp: [15, 23],
      at: [3, 5],
      df: [5, 8],
      mg: [2, 5],
      sp: [1, 3],
    },
    unlockDesc: '武闘家／僧侶／ナイトのいずれかをマスター（JLv5）',
  },
  SUPERSTAR: {
    id: 'SUPERSTAR',
    name: 'スーパースター',
    tier: 'ADVANCED',
    description: '輝くオーラで客を引き寄せ、店の売上もサラリーも底上げする人気者。',
    passiveName: 'ミリオンスマイル',
    passiveDesc: '自店舗の買い物料 +15% ＆ 銀行サラリー +10%',
    masterStatBonus: { sp: 3, mg: 2 },
    inheritPassiveName: 'スターの魅力',
    inheritPassiveDesc: '自店舗買い物料 +8%',
    growthRanges: {
      hp: [10, 16],
      at: [2, 4],
      df: [3, 5],
      mg: [3, 6],
      sp: [4, 7],
    },
    unlockDesc: '遊び人または商人をマスター（JLv5）',
  },
  HERO: {
    id: 'HERO',
    name: '勇者',
    tier: 'ULTIMATE',
    description: '全ての力を極めた伝説の最上位職。攻守・回復・経済すべてにおいて王者の風格を誇る。',
    passiveName: '選ばれし魂',
    passiveDesc: '全与ダメ +25%・全被ダメ -20%・会心 +15%・毎ターンHP15%回復・魔王特効 +40%・サラリー +20%',
    masterStatBonus: { maxHp: 18, at: 3, df: 3 },
    inheritPassiveName: '勇者の覇気',
    inheritPassiveDesc: '全与ダメ +10%・全被ダメ -8%',
    growthRanges: {
      hp: [18, 28],
      at: [6, 9],
      df: [5, 8],
      mg: [5, 8],
      sp: [5, 8],
    },
    unlockDesc: 'Lv7以上 かつ 上級職を1つ以上マスター（JLv5）',
  },
  GODHAND: {
    id: 'GODHAND',
    name: 'ゴッドハンド',
    tier: 'ULTIMATE',
    description: '拳を極めし伝説の闘神。圧倒的な物理破壊力と会心連撃を誇る。',
    passiveName: '神の鉄拳',
    passiveDesc: '物理与ダメ +30%・会心率 +25%・敵DF15%貫通・先攻 +15%・撃破時HP25%回復',
    masterStatBonus: { at: 6, sp: 3 },
    inheritPassiveName: '闘神の拳',
    inheritPassiveDesc: '物理与ダメ +12%・会心率 +10%',
    growthRanges: {
      hp: [17, 26],
      at: [7, 10],
      df: [4, 7],
      mg: [1, 3],
      sp: [5, 9],
    },
    unlockDesc: 'Lv6以上 かつ バトルマスター／パラディンのいずれかをマスター（JLv5）',
  },
  DRUID: {
    id: 'DRUID',
    name: '天地雷鳴士',
    tier: 'ULTIMATE',
    description: '天地の精霊を操る大魔導の頂点。究極呪文と経済眼を併せ持つ。',
    passiveName: '天地招来',
    passiveDesc: 'バトル/フィールド魔法威力 +42%・毎ターンHP10%回復・株購入10%割引',
    masterStatBonus: { mg: 6 },
    inheritPassiveName: '精霊の加護',
    inheritPassiveDesc: '魔法威力 +16%・株購入 5%OFF',
    growthRanges: {
      hp: [12, 20],
      at: [2, 4],
      df: [4, 7],
      mg: [7, 11],
      sp: [4, 8],
    },
    unlockDesc: 'Lv6以上 かつ 賢者／魔法戦士／ビショップのいずれかをマスター（JLv5）',
  },
  DRAGON: {
    id: 'DRAGON',
    name: 'ドラゴン',
    tier: 'SECRET',
    description: '伝説の竜へと覚醒した希少なモンスター職。規格外の生命力と灼熱の破壊力を誇る。',
    passiveName: 'しゃくねつの咆哮',
    passiveDesc: '全与ダメ +28%・全被ダメ -10%・会心率 +20%・毎ターンHP12%回復（初回転職時 HP+25 / AT+4＆全快）',
    masterStatBonus: { maxHp: 20, at: 4 },
    inheritPassiveName: '竜の血脈',
    inheritPassiveDesc: '全与ダメ +12%・毎ターンHP 6% 回復',
    growthRanges: {
      hp: [20, 32],
      at: [7, 11],
      df: [5, 8],
      mg: [4, 7],
      sp: [3, 6],
    },
    unlockDesc: 'Lv5以上 かつ 宝箱・チャンス・カジノ特賞の「ドラゴンのさとり」で解放',
  },
  LIQUID_METAL_SLIME: {
    id: 'LIQUID_METAL_SLIME',
    name: 'はぐれメタル',
    tier: 'SECRET',
    description: '白銀の鋼体を持つ超希少モンスター職。鉄壁の耐性と電光石火の俊敏さで翻弄する。',
    passiveName: 'メタルボディ',
    passiveDesc: '全被ダメ -35%・先攻+45%・逃走95%・EXP+35%・サラリー+10%・魔法+15%（初回転職時 DF+15/SP+15）',
    masterStatBonus: { df: 6, sp: 6 },
    inheritPassiveName: '白銀の外殻',
    inheritPassiveDesc: '全被ダメ -12%・EXP +15%',
    growthRanges: {
      hp: [5, 9],
      at: [3, 6],
      df: [9, 14],
      mg: [4, 7],
      sp: [9, 14],
    },
    unlockDesc: 'Lv5以上 かつ 宝箱・チャンス・カジノ特賞の「はぐれのさとり」で解放',
  },
  DANCER: {
    id: 'DANCER',
    name: '踊り子',
    tier: 'BASIC',
    description: '華麗なステップで戦場を舞う基本職。素早い身のこなしと会心の一撃が武器。',
    passiveName: 'みかわしステップ',
    passiveDesc: '物理被ダメ -12%・会心率 +10%・毎ターンSPに応じた確率でダイス+1',
    masterStatBonus: { sp: 4 },
    inheritPassiveName: '軽やかな舞い',
    inheritPassiveDesc: '物理被ダメ -6%・会心率 +5%',
    growthRanges: {
      hp: [8, 14],
      at: [3, 5],
      df: [2, 4],
      mg: [3, 5],
      sp: [5, 8],
    },
    unlockDesc: '初期選択可能（基本職）',
  },
  PIRATE: {
    id: 'PIRATE',
    name: '海賊',
    tier: 'ADVANCED',
    description: '荒海を征する豪快な上級職。戦闘で相手からゴールドを強奪し、買い物料も少し減らす。',
    passiveName: '略奪の海賊旗',
    passiveDesc: '物理与ダメ +15%・攻撃時PvPで相手の現金を強奪(+80Gまで)・敵店買い物料 -10%',
    masterStatBonus: { at: 4 },
    inheritPassiveName: '海の荒くれ流',
    inheritPassiveDesc: '敵店買い物料 -6%',
    growthRanges: {
      hp: [14, 22],
      at: [5, 8],
      df: [3, 6],
      mg: [2, 4],
      sp: [4, 7],
    },
    unlockDesc: '盗賊／商人／戦士のいずれかをマスター（JLv5）',
  },
  RANGER: {
    id: 'RANGER',
    name: 'レンジャー',
    tier: 'ADVANCED',
    description: '野山を駆けるサバイバー上級職。高い機動力と先手必勝の遠距離攻撃が持ち味。',
    passiveName: '疾風サバイバル',
    passiveDesc: '先攻率 +20%・通常/必殺 +14%・呪い/妨害耐性UP・逃走率 +15%',
    masterStatBonus: { sp: 4, at: 2 },
    inheritPassiveName: '野性の勘',
    inheritPassiveDesc: '先攻判定 +10%・呪い耐性UP',
    growthRanges: {
      hp: [12, 19],
      at: [4, 7],
      df: [3, 6],
      mg: [3, 6],
      sp: [5, 9],
    },
    unlockDesc: '盗賊／武闘家／踊り子のいずれかをマスター（JLv5）',
  },
  MONSTER_MASTER: {
    id: 'MONSTER_MASTER',
    name: 'まもの使い',
    tier: 'ADVANCED',
    description: '魔物の特性を熟知した上級職。対モンスター火力が絶大で、撃破報酬もアップ。',
    passiveName: '魔獣調教',
    passiveDesc: 'モンスター戦 与ダメ +25%・モンスター撃破ゴールド +25%・通常/必殺 +10%',
    masterStatBonus: { maxHp: 12, at: 3 },
    inheritPassiveName: '魔物知識',
    inheritPassiveDesc: '対モンスター与ダメ +15%',
    growthRanges: {
      hp: [15, 23],
      at: [5, 8],
      df: [4, 6],
      mg: [3, 6],
      sp: [4, 6],
    },
    unlockDesc: '戦士／遊び人／踊り子のいずれかをマスター（JLv5）',
  },
  FORTUNE_TELLER: {
    id: 'FORTUNE_TELLER',
    name: '占い師',
    tier: 'ADVANCED',
    description: '星の導きを読む神秘の上級職。株配当と魔法攻撃に秀でたテクニカルな存在。',
    passiveName: '星のタロット',
    passiveDesc: '魔法威力 +20%・株配当受取 +20%・全被ダメ -10%',
    masterStatBonus: { mg: 4 },
    inheritPassiveName: '星読の配当術',
    inheritPassiveDesc: '相乗り配当受取 +12%',
    growthRanges: {
      hp: [10, 17],
      at: [2, 4],
      df: [3, 6],
      mg: [6, 9],
      sp: [4, 7],
    },
    unlockDesc: '魔法使い／僧侶／遊び人のいずれかをマスター（JLv5）',
  },
  DARK_KNIGHT: {
    id: 'DARK_KNIGHT',
    name: '魔剣士',
    tier: 'ULTIMATE',
    description: '闇と剣技を融合させた最上級職。敵の防御を貫き、与ダメージの一部を吸収する。',
    passiveName: '闇の波動剣',
    passiveDesc: '物理・魔法与ダメ +26%・与ダメの18%HP吸収・会心率 +15%・敵DF15%貫通',
    masterStatBonus: { at: 4, mg: 4 },
    inheritPassiveName: '吸収の魔剣',
    inheritPassiveDesc: '与ダメの 8% HP吸収',
    growthRanges: {
      hp: [16, 25],
      at: [6, 10],
      df: [4, 7],
      mg: [6, 9],
      sp: [4, 8],
    },
    unlockDesc: 'Lv6以上 かつ ナイト／魔法戦士／バトルマスターのいずれかをマスター（JLv5）',
  },
  KILLER_MACHINE: {
    id: 'KILLER_MACHINE',
    name: 'キラーマシン',
    tier: 'SECRET',
    description: '古代文明が生み出した伝説の殺人機械職。二連斬撃と超硬装甲で敵を殲滅する。',
    passiveName: 'デュアルブレードシステム',
    passiveDesc: '通常/必殺が二回攻撃(+25%追撃)・全被ダメ -18%・SP先攻補正 +25%（初回転職時 AT+5/DF+8）',
    masterStatBonus: { at: 5, df: 4 },
    inheritPassiveName: '補助サーボ機構',
    inheritPassiveDesc: '物理攻撃時 +12% 追撃',
    growthRanges: {
      hp: [15, 24],
      at: [8, 12],
      df: [6, 10],
      mg: [2, 5],
      sp: [6, 10],
    },
    unlockDesc: 'Lv5以上 かつ 宝箱・チャンス・カジノ特賞の「キラーの設計図」で解放',
  },
};

export const BASIC_JOBS: JobId[] = [
  'WARRIOR',
  'MAGE',
  'THIEF',
  'PRIEST',
  'MARTIAL_ARTIST',
  'MERCHANT',
  'GADABOUT',
  'DANCER',
];

export const ADVANCED_JOBS: JobId[] = [
  'KNIGHT',
  'BATTLEMASTER',
  'SAGE',
  'NINJA',
  'BISHOP',
  'ARMAMENTALIST',
  'PALADIN',
  'SUPERSTAR',
  'PIRATE',
  'RANGER',
  'MONSTER_MASTER',
  'FORTUNE_TELLER',
];

export const ULTIMATE_JOBS: JobId[] = ['HERO', 'GODHAND', 'DRUID', 'DARK_KNIGHT'];

export const SECRET_JOBS: JobId[] = ['DRAGON', 'LIQUID_METAL_SLIME', 'KILLER_MACHINE'];

export const ALL_JOB_IDS: JobId[] = [
  ...BASIC_JOBS,
  ...ADVANCED_JOBS,
  ...ULTIMATE_JOBS,
  ...SECRET_JOBS,
];

export function isJobUnlocked(player: PlayerState, jobId: JobId): boolean {
  const mastered = new Set<JobId>(player.masteredJobs);
  switch (jobId) {
    case 'WARRIOR':
    case 'MAGE':
    case 'THIEF':
    case 'PRIEST':
    case 'MARTIAL_ARTIST':
    case 'MERCHANT':
    case 'GADABOUT':
    case 'DANCER':
      return true;
    case 'KNIGHT':
      return mastered.has('WARRIOR');
    case 'BATTLEMASTER':
      return mastered.has('WARRIOR') || mastered.has('MARTIAL_ARTIST') || mastered.has('THIEF');
    case 'SAGE':
      return mastered.has('MAGE') || mastered.has('PRIEST') || mastered.has('GADABOUT');
    case 'NINJA':
      return mastered.has('THIEF');
    case 'BISHOP':
      return mastered.has('PRIEST');
    case 'ARMAMENTALIST':
      return mastered.has('WARRIOR') || mastered.has('MAGE');
    case 'PALADIN':
      return mastered.has('MARTIAL_ARTIST') || mastered.has('PRIEST') || mastered.has('KNIGHT');
    case 'SUPERSTAR':
      return mastered.has('GADABOUT') || mastered.has('MERCHANT');
    case 'PIRATE':
      return mastered.has('THIEF') || mastered.has('MERCHANT') || mastered.has('WARRIOR');
    case 'RANGER':
      return mastered.has('THIEF') || mastered.has('MARTIAL_ARTIST') || mastered.has('DANCER');
    case 'MONSTER_MASTER':
      return mastered.has('WARRIOR') || mastered.has('GADABOUT') || mastered.has('DANCER');
    case 'FORTUNE_TELLER':
      return mastered.has('MAGE') || mastered.has('PRIEST') || mastered.has('GADABOUT');
    case 'HERO': {
      const hasAdvanced = ADVANCED_JOBS.some((j) => mastered.has(j));
      return player.level >= 7 && hasAdvanced;
    }
    case 'GODHAND':
      return (
        player.level >= 6 &&
        (mastered.has('BATTLEMASTER') || mastered.has('PALADIN'))
      );
    case 'DRUID':
      return (
        player.level >= 6 &&
        (mastered.has('SAGE') || mastered.has('ARMAMENTALIST') || mastered.has('BISHOP'))
      );
    case 'DARK_KNIGHT':
      return (
        player.level >= 6 &&
        (mastered.has('KNIGHT') || mastered.has('ARMAMENTALIST') || mastered.has('BATTLEMASTER'))
      );
    case 'DRAGON':
    case 'LIQUID_METAL_SLIME':
    case 'KILLER_MACHINE': {
      const hasAccess = Boolean(
        player.unlockedSecretJobs?.includes(jobId) ||
          mastered.has(jobId) ||
          player.jobId === jobId,
      );
      return hasAccess && player.level >= 5;
    }
  }
}

export function isSecretJobDiscovered(player: PlayerState, jobId: JobId): boolean {
  const mastered = new Set<JobId>([...player.masteredJobs, player.jobId]);
  return Boolean(player.unlockedSecretJobs?.includes(jobId) || mastered.has(jobId));
}
