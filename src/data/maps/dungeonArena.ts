import { MapDefinition, TileState } from '../../types/game';

function t(
  id: string,
  type: TileState['type'],
  name: string,
  x: number,
  y: number,
  neighbors: string[],
  extra: Partial<TileState> = {},
): TileState {
  return { id, type, name, x, y, neighbors, ...extra };
}

// 初級マップ: ダンジョン・アリーナ (29マス・1200x780直交グリッド)
// シンプルな外周＋中央十字ショートカットに敵6マス・宝箱5マスを配置したバトル＆トレジャー特化マップ
export const DUNGEON_ARENA_MAP: MapDefinition = {
  id: 'dungeon_arena',
  name: 'ダンジョン・アリーナ',
  difficulty: '初級',
  description:
    '敵と宝箱がぎっしり詰まったシンプルな十字迷宮！迷わず戦ってレベル＆職業マスターを爆速で駆け上がろう。',
  diceMax: 6,
  baseSalary: 900,
  canvasWidth: 1200,
  canvasHeight: 780,
  recommendedTargetWorth: {
    SHORT: 12000,
    STANDARD: 18000,
    LONG: 28000,
  },
  areas: [
    { id: 'da_nw', name: '北西・石畳回廊', color: '#3b82f6', tileIds: ['t1', 't2'], labelX: 370, labelY: 195 },
    { id: 'da_ne', name: '北東・松明回廊', color: '#10b981', tileIds: ['t4', 't5'], labelX: 830, labelY: 195 },
    { id: 'da_se', name: '南東・深紅闘技区', color: '#f59e0b', tileIds: ['b1', 'b2'], labelX: 830, labelY: 585 },
    { id: 'da_sw', name: '南西・黄金地下街', color: '#ef4444', tileIds: ['b4', 'b5'], labelX: 370, labelY: 585 },
  ],
  tiles: [
    // 中央十字ハブ＆ショートカット (9マス)
    t('bank', 'BANK', '試練の中央銀行', 600, 390, ['in_n', 'in_s', 'in_w1', 'in_e1']),
    t('in_n', 'TREASURE', '北の秘宝室', 600, 252, ['bank', 't3']),
    t('in_s', 'MONSTER', '試練の決闘場', 600, 528, ['bank', 'b3'], { monsterTier: 3 }),
    t('in_w1', 'MONSTER', '西回廊の番兵', 485, 390, ['bank', 'in_w2'], { monsterTier: 1 }),
    t('in_w2', 'TREASURE', '西の宝物庫', 370, 390, ['in_w1', 'in_w3']),
    t('in_w3', 'MONSTER', '西の魔獣檻', 255, 390, ['in_w2', 'l2'], { monsterTier: 2 }),
    t('in_e1', 'MONSTER', '東回廊の番兵', 715, 390, ['bank', 'in_e2'], { monsterTier: 1 }),
    t('in_e2', 'TREASURE', '東の宝物庫', 830, 390, ['in_e1', 'in_e3']),
    t('in_e3', 'CASINO', '地下闘技カジノ', 945, 390, ['in_e2', 'r2']),

    // 上辺左→右 (y=115, 7マス)
    t('t0', 'MARK', 'スペードの碑', 140, 115, ['l3', 't1'], { mark: 'SPADE' }),
    t('t1', 'SHOP', '鉄壁の宿屋', 293, 115, ['t0', 't2'], {
      areaId: 'da_nw',
      basePrice: 240,
      shopValue: 240,
    }),
    t('t2', 'SHOP', '戦士の酒場', 446, 115, ['t1', 't3'], {
      areaId: 'da_nw',
      basePrice: 280,
      shopValue: 280,
    }),
    t('t3', 'CHANCE', '北の試練広場', 600, 115, ['t2', 't4', 'in_n']),
    t('t4', 'SHOP', '秘宝鑑定所', 754, 115, ['t3', 't5'], {
      areaId: 'da_ne',
      basePrice: 300,
      shopValue: 300,
    }),
    t('t5', 'SHOP', '松明の鍛冶屋', 907, 115, ['t4', 't6'], {
      areaId: 'da_ne',
      basePrice: 340,
      shopValue: 340,
    }),
    t('t6', 'MARK', 'ハートの碑', 1060, 115, ['t5', 'r1'], { mark: 'HEART' }),

    // 右辺上→下 (x=1060, 3マス)
    t('r1', 'TREASURE', '東天の宝箱', 1060, 252, ['t6', 'r2']),
    t('r2', 'ARMORY', '闘技武具工房', 1060, 390, ['r1', 'r3', 'in_e3']),
    t('r3', 'MONSTER', '深淵の闘技門', 1060, 528, ['r2', 'b0'], { monsterTier: 2 }),

    // 下辺右→左 (y=665, 7マス)
    t('b0', 'MARK', 'ダイヤの碑', 1060, 665, ['r3', 'b1'], { mark: 'DIAMOND' }),
    t('b1', 'SHOP', '魔石ギャラリー', 907, 665, ['b0', 'b2'], {
      areaId: 'da_se',
      basePrice: 380,
      shopValue: 380,
    }),
    t('b2', 'SHOP', '紅蓮の闘技食堂', 754, 665, ['b1', 'b3'], {
      areaId: 'da_se',
      basePrice: 420,
      shopValue: 420,
    }),
    t('b3', 'STOCK', '迷宮証券取引所', 600, 665, ['b2', 'b4', 'in_s']),
    t('b4', 'SHOP', '黄金の武器商館', 446, 665, ['b3', 'b5'], {
      areaId: 'da_sw',
      basePrice: 440,
      shopValue: 440,
    }),
    t('b5', 'SHOP', '王宮秘宝館', 293, 665, ['b4', 'b6'], {
      areaId: 'da_sw',
      basePrice: 480,
      shopValue: 480,
    }),
    t('b6', 'MARK', 'クラブの碑', 140, 665, ['b5', 'l1'], { mark: 'CLUB' }),

    // 左辺下→上 (x=140, 3マス)
    t('l1', 'TREASURE', '西風の宝箱', 140, 528, ['b6', 'l2']),
    t('l2', 'ARCANE_SHOP', '古代魔導書庫', 140, 390, ['l1', 'l3', 'in_w3']),
    t('l3', 'MONSTER', '迷宮の石像回廊', 140, 252, ['l2', 't0'], { monsterTier: 2 }),
  ],
};
