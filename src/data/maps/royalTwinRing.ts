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

// 第6マップ: 王家の双輪城 (24マス・1200x780)
// 画像1「8の字・中央横ブリッジ型」ベース。連続分岐ゼロ・全距離>=120px。
export const ROYAL_TWIN_RING_MAP: MapDefinition = {
  id: 'royal_twin_ring',
  name: '王家の双輪城',
  difficulty: '初級',
  description: '中央の玉座回廊が上下リングを結ぶ8の字王城。分岐2箇所だけの遊びやすい人気コース！',
  diceMax: 6,
  baseSalary: 780,
  canvasWidth: 1200,
  canvasHeight: 780,
  recommendedTargetWorth: {
    SHORT: 11000,
    STANDARD: 16500,
    LONG: 25000,
  },
  areas: [
    { id: 'rtr_nw', name: '北西の庭園', color: '#22c55e', tileIds: ['l_u2', 't1'], labelX: 280, labelY: 195 },
    { id: 'rtr_ne', name: '東翼の回廊', color: '#3b82f6', tileIds: ['t3', 'r_u2'], labelX: 890, labelY: 195 },
    { id: 'rtr_mid', name: '王家の大橋', color: '#f97316', tileIds: ['m1', 'm2', 'm3'], labelX: 590, labelY: 318 },
    { id: 'rtr_sw', name: '西の市場通り', color: '#eab308', tileIds: ['l_d1', 'b1'], labelX: 270, labelY: 585 },
    { id: 'rtr_se', name: '南東の宝石街', color: '#a855f7', tileIds: ['b4', 'r_d1'], labelX: 895, labelY: 585 },
  ],
  tiles: [
    // 中央横ブリッジ (y=390)
    t('m_l', 'TREASURE', '西橋の宝箱', 180, 390, ['l_u2', 'm1', 'l_d1']),
    t('m1', 'SHOP', '近衛兵の宿舎', 345, 390, ['m_l', 'm2'], { areaId: 'rtr_mid', basePrice: 240, shopValue: 240 }),
    t('m2', 'SHOP', '王室道具店', 505, 390, ['m1', 'bank'], { areaId: 'rtr_mid', basePrice: 320, shopValue: 320 }),
    t('bank', 'BANK', '王城の銀行', 665, 390, ['m2', 'm3']),
    t('m3', 'SHOP', '黄金の装飾店', 825, 390, ['bank', 'm_r'], { areaId: 'rtr_mid', basePrice: 360, shopValue: 360 }),
    t('m_r', 'CASINO', '王宮カジノ', 990, 390, ['m3', 'r_u2', 'r_d1']),

    // 上側リング
    t('l_u2', 'SHOP', '花園の茶屋', 180, 250, ['m_l', 'l_u1'], { areaId: 'rtr_nw', basePrice: 180, shopValue: 180 }),
    t('l_u1', 'MARK', 'スペードの門', 180, 125, ['l_u2', 't1'], { mark: 'SPADE' }),
    t('t1', 'SHOP', '銀の噴水店', 340, 125, ['l_u1', 't2'], { areaId: 'rtr_nw', basePrice: 200, shopValue: 200 }),
    t('t2', 'HOLIDAY', '王妃の休憩所', 500, 125, ['t1', 't3']),
    t('t3', 'SHOP', '青空の書庫', 660, 125, ['t2', 't4'], { areaId: 'rtr_ne', basePrice: 220, shopValue: 220 }),
    t('t4', 'ARMORY', '騎士団の武具蔵', 820, 125, ['t3', 'r_u1']),
    t('r_u1', 'MARK', 'ハートの門', 990, 125, ['t4', 'r_u2'], { mark: 'HEART' }),
    t('r_u2', 'SHOP', '星見の酒場', 990, 250, ['r_u1', 'm_r'], { areaId: 'rtr_ne', basePrice: 280, shopValue: 280 }),

    // 下側リング
    t('l_d1', 'SHOP', '南西のパン屋', 180, 530, ['m_l', 'l_d2'], { areaId: 'rtr_sw', basePrice: 210, shopValue: 210 }),
    t('l_d2', 'MARK', 'ダイヤの門', 180, 655, ['l_d1', 'b1'], { mark: 'DIAMOND' }),
    t('b1', 'SHOP', '旅人の道具屋', 330, 655, ['l_d2', 'b2'], { areaId: 'rtr_sw', basePrice: 290, shopValue: 290 }),
    t('b2', 'MONSTER', '城下の魔物', 475, 655, ['b1', 'b3'], { monsterTier: 1 }),
    t('b3', 'CHANCE', '運命の広場', 605, 655, ['b2', 'b4']),
    t('b4', 'SHOP', '翡翠の美術商', 735, 655, ['b3', 'b5'], { areaId: 'rtr_se', basePrice: 340, shopValue: 340 }),
    t('b5', 'TREASURE', '南東の秘宝庫', 865, 655, ['b4', 'r_d2']),
    t('r_d2', 'MARK', 'クラブの門', 990, 655, ['b5', 'r_d1'], { mark: 'CLUB' }),
    t('r_d1', 'SHOP', '宮廷宝石店', 990, 530, ['r_d2', 'm_r'], { areaId: 'rtr_se', basePrice: 420, shopValue: 420 }),
  ],
};
