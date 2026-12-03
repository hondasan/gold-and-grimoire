import { JobDefinition, JobId, PlayerState } from '../types/game';

export const JOBS: Record<JobId, JobDefinition> = {
  WARRIOR: {
    id: 'WARRIOR',
    name: '戦士',
    tier: 'BASIC',
    description: '高いHPと攻撃力で前線を張る王道の前衛職。',
    passiveName: '剛腕',
    passiveDesc: '必殺技のダメージ +15%',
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
    passiveDesc: 'PvP資金強奪額 +10%・逃走成功率アップ',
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
    growthRanges: {
      hp: [8, 13],
      at: [1, 3],
      df: [2, 5],
      mg: [2, 5],
      sp: [1, 3],
    },
    unlockDesc: '初期選択可能',
  },
  KNIGHT: {
    id: 'KNIGHT',
    name: 'ナイト',
    tier: 'ADVANCED',
    description: '鉄壁の守りと反撃で敵の攻撃を跳ね返す重装騎士。',
    passiveName: '鉄壁の誓い',
    passiveDesc: '防御・カウンター時の軽減と反撃ダメージ +25%',
    growthRanges: {
      hp: [14, 22],
      at: [3, 6],
      df: [4, 7],
      mg: [1, 3],
      sp: [1, 3],
    },
    unlockDesc: '戦士でLv4以上（または戦士を習得）',
  },
  BATTLEMASTER: {
    id: 'BATTLEMASTER',
    name: 'バトルマスター',
    tier: 'ADVANCED',
    description: '攻撃に特化した上級職。力強い一撃で敵を倒す。',
    passiveName: '渾身の一撃',
    passiveDesc: '通常攻撃・必殺技のダメージ +20%＆撃破時HP15%回復',
    growthRanges: {
      hp: [12, 18],
      at: [5, 8],
      df: [2, 4],
      mg: [0, 2],
      sp: [2, 5],
    },
    unlockDesc: 'Lv5以上 かつ 戦士または盗賊を経験',
  },
  SAGE: {
    id: 'SAGE',
    name: '賢者',
    tier: 'ADVANCED',
    description: '魔法と商売の知識をあわせ持つ上級職。',
    passiveName: '賢者のちえ',
    passiveDesc: '魔法威力 +25% ＆ 銀行/株マスでの株購入5%割引',
    growthRanges: {
      hp: [8, 14],
      at: [1, 3],
      df: [2, 5],
      mg: [5, 9],
      sp: [2, 4],
    },
    unlockDesc: 'Lv4以上 かつ 魔法使いまたは僧侶を経験',
  },
  NINJA: {
    id: 'NINJA',
    name: 'ニンジャ',
    tier: 'ADVANCED',
    description: '極限の素早さで相手より先に動く隠密職。',
    passiveName: '影分身',
    passiveDesc: '素早さ判定+20% ＆ 逃走/先制で優位',
    growthRanges: {
      hp: [9, 15],
      at: [3, 6],
      df: [2, 4],
      mg: [2, 4],
      sp: [5, 9],
    },
    unlockDesc: 'Lv4以上 かつ 盗賊を経験',
  },
  BISHOP: {
    id: 'BISHOP',
    name: 'ビショップ',
    tier: 'ADVANCED',
    description: '祝福の力でサラリーを増やし仲間や店舗を守る聖職者。',
    passiveName: '黄金の祝福',
    passiveDesc: '銀行サラリー +15% ＆ 毎ターンHP15%回復',
    growthRanges: {
      hp: [11, 17],
      at: [1, 3],
      df: [3, 6],
      mg: [4, 7],
      sp: [2, 4],
    },
    unlockDesc: 'Lv4以上 かつ 僧侶を経験',
  },
  HERO: {
    id: 'HERO',
    name: '勇者',
    tier: 'ULTIMATE',
    description: '全ての力を極めた伝説の最上位職。魔王に対して特に強い。',
    passiveName: '選ばれし魂',
    passiveDesc: '全与ダメ +15%・全被ダメ -10%・魔王特効 +30%',
    growthRanges: {
      hp: [15, 24],
      at: [5, 8],
      df: [4, 7],
      mg: [4, 7],
      sp: [4, 7],
    },
    unlockDesc: 'Lv8以上 かつ 上位職を1つ以上経験',
  },
};

export const BASIC_JOBS: JobId[] = ['WARRIOR', 'MAGE', 'THIEF', 'PRIEST'];
export const ALL_JOB_IDS: JobId[] = Object.keys(JOBS) as JobId[];

export function isJobUnlocked(player: PlayerState, jobId: JobId): boolean {
  const mastered = new Set<JobId>([...player.masteredJobs, player.jobId]);
  switch (jobId) {
    case 'WARRIOR':
    case 'MAGE':
    case 'THIEF':
    case 'PRIEST':
      return true;
    case 'KNIGHT':
      return player.level >= 4 && mastered.has('WARRIOR');
    case 'BATTLEMASTER':
      return player.level >= 5 && (mastered.has('WARRIOR') || mastered.has('THIEF'));
    case 'SAGE':
      return player.level >= 4 && (mastered.has('MAGE') || mastered.has('PRIEST'));
    case 'NINJA':
      return player.level >= 4 && mastered.has('THIEF');
    case 'BISHOP':
      return player.level >= 4 && mastered.has('PRIEST');
    case 'HERO': {
      const hasAdvanced = (['KNIGHT', 'BATTLEMASTER', 'SAGE', 'NINJA', 'BISHOP'] as JobId[]).some((j) =>
        mastered.has(j),
      );
      return player.level >= 8 && hasAdvanced;
    }
  }
}
