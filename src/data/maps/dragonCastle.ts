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

// 第5マップ: 竜王の城 (27マス・1200x780)
// 迫力の竜王が待ち受ける暗黒城塞。連続分岐ゼロ・全距離>=115px。
export const DRAGON_CASTLE_MAP: MapDefinition = {
  id: 'dragon_castle',
  name: '竜王の城',
  difficulty: '上級',
  description: '巨大な竜王が玉座から見下ろす決戦の城塞！旅の扉ワープと証券所を使いこなせ。',
  diceMax: 8,
  baseSalary: 1100,
  canvasWidth: 1200,
  canvasHeight: 780,
  recommendedTargetWorth: {
    SHORT: 16000,
    STANDARD: 24000,
    LONG: 38000,
  },
  areas: [
    { id: 'dc_nw', name: '竜の左翼城壁', color: '#3b82f6', tileIds: ['t_l1', 't_l2'], labelX: 405, labelY: 130 },
    { id: 'dc_ne', name: '竜の右翼城壁', color: '#10b981', tileIds: ['t_r1', 't_r2'], labelX: 795, labelY: 130 },
    { id: 'dc_sw', name: '黒石の宝物庫', color: '#f59e0b', tileIds: ['l_in2', 'b_l2'], labelX: 435, labelY: 595 },
    { id: 'dc_se', name: '紅玉の玉座回廊', color: '#ef4444', tileIds: ['r_in2', 'b_r2'], labelX: 765, labelY: 595 },
    { id: 'dc_bridge', name: '竜王の石橋', color: '#8b5cf6', tileIds: ['c1', 'c3'], labelX: 600, labelY: 382 },
  ],
  tiles: [
    // 中央石橋ライン (x=600) — 上端銀行の先に竜王
    t('bank', 'BANK', '竜王の門・王城', 600, 210, ['t_l1', 't_r1', 'c1']),
    t('c1', 'SHOP', '守護騎士の詰所', 600, 325, ['bank', 'c2'], { areaId: 'dc_bridge', basePrice: 420, shopValue: 420 }),
    t('c2', 'MONSTER', '竜王の大橋', 600, 440, ['c1', 'c3'], { monsterTier: 2 }),
    t('c3', 'SHOP', '黄金の凱旋門', 600, 555, ['c2', 'c4'], { areaId: 'dc_bridge', basePrice: 450, shopValue: 450 }),
    t('c4', 'CHANCE', '城門の大広場', 600, 670, ['c3', 'b_l1', 'b_r1']),

    // 上左翼 (y=210)
    t('t_l1', 'SHOP', '蒼竜の道具屋', 470, 210, ['bank', 't_l2'], { areaId: 'dc_nw', basePrice: 320, shopValue: 320 }),
    t('t_l2', 'SHOP', '黒鉄の武器蔵', 340, 210, ['t_l1', 't_l3'], { areaId: 'dc_nw', basePrice: 340, shopValue: 340 }),
    t('t_l3', 'WARP', '西塔の旅の扉', 210, 210, ['t_l2', 'l1'], { warpTargetId: 'w_r' }),

    // 左翼 (x=210, x=340)
    t('l1', 'TREASURE', '西壁の隠し宝箱', 210, 325, ['t_l3', 'l2']),
    t('l2', 'MARK', 'ハートの紋章', 210, 440, ['l1', 'l3', 'l_in'], { mark: 'HEART' }),
    t('l_in', 'STOCK', '西城証券所', 340, 440, ['l2', 'l_in2']),
    t('l_in2', 'SHOP', '黄金の酒場', 340, 555, ['l_in', 'b_l2'], { areaId: 'dc_sw', basePrice: 360, shopValue: 360 }),
    t('l3', 'ARMORY', '城塞の鍛冶場', 210, 555, ['l2', 'l4']),
    t('l4', 'MARK', 'ダイヤの紋章', 210, 670, ['l3', 'b_l2'], { mark: 'DIAMOND' }),
    t('b_l2', 'SHOP', '宝石商の間', 340, 670, ['l4', 'l_in2', 'b_l1'], { areaId: 'dc_sw', basePrice: 380, shopValue: 380 }),
    t('b_l1', 'MONSTER', '深淵の番人', 470, 670, ['b_l2', 'c4'], { monsterTier: 3 }),

    // 上右翼 (y=210)
    t('t_r1', 'SHOP', '翠竜の宿屋', 730, 210, ['bank', 't_r2'], { areaId: 'dc_ne', basePrice: 330, shopValue: 330 }),
    t('t_r2', 'SHOP', '星見の書庫', 860, 210, ['t_r1', 'w_r'], { areaId: 'dc_ne', basePrice: 350, shopValue: 350 }),
    t('w_r', 'WARP', '東塔の旅の扉', 990, 210, ['t_r2', 'r1'], { warpTargetId: 't_l3' }),

    // 右翼 (x=990, x=860)
    t('r1', 'TREASURE', '東壁の秘宝庫', 990, 325, ['w_r', 'r2']),
    t('r2', 'MARK', 'スペードの紋章', 990, 440, ['r1', 'r3', 'r_in'], { mark: 'SPADE' }),
    t('r_in', 'STOCK', '東城証券所', 860, 440, ['r2', 'r_in2']),
    t('r_in2', 'SHOP', '紅玉の工芸店', 860, 555, ['r_in', 'b_r2'], { areaId: 'dc_se', basePrice: 370, shopValue: 370 }),
    t('r3', 'ARCANE_SHOP', '魔導王の書斎', 990, 555, ['r2', 'r4']),
    t('r4', 'MARK', 'クラブの紋章', 990, 670, ['r3', 'b_r2'], { mark: 'CLUB' }),
    t('b_r2', 'SHOP', '王冠のよろず屋', 860, 670, ['r4', 'r_in2', 'b_r1'], { areaId: 'dc_se', basePrice: 400, shopValue: 400 }),
    t('b_r1', 'CASINO', '城下の大カジノ', 730, 670, ['b_r2', 'c4']),
  ],
};
