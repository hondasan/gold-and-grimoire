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

// 入門マップ: シンプル・リング (25マス・1200x780直交グリッド)
// 分岐は南北2箇所のみ。約4ターンで1周でき、連続分岐ゼロの超明快な入門マップ
export const SIMPLE_RING_MAP: MapDefinition = {
  id: 'simple_ring',
  name: 'シンプル・リング',
  difficulty: '入門',
  description: '分岐は南北2つだけ！1周が短くサクサク給料とレベルが上がる、迷わない王道入門マップ。',
  diceMax: 6,
  baseSalary: 800,
  canvasWidth: 1200,
  canvasHeight: 780,
  recommendedTargetWorth: {
    SHORT: 10000,
    STANDARD: 16000,
    LONG: 25000,
  },
  areas: [
    { id: 'sr_nw', name: '北西ストリート', color: '#3b82f6', tileIds: ['t1', 't2'], labelX: 378, labelY: 200 },
    { id: 'sr_ne', name: '北東ストリート', color: '#10b981', tileIds: ['t4', 't5'], labelX: 822, labelY: 200 },
    { id: 'sr_se', name: '南東ストリート', color: '#f59e0b', tileIds: ['b1', 'b2'], labelX: 822, labelY: 580 },
    { id: 'sr_sw', name: '南西ストリート', color: '#ef4444', tileIds: ['b4', 'b5'], labelX: 378, labelY: 580 },
    { id: 'sr_center', name: '中央大通り', color: '#8b5cf6', tileIds: ['in_n', 'in_s'], labelX: 600, labelY: 320 },
  ],
  tiles: [
    // 中央銀行ルート (x=600)
    t('bank', 'BANK', '王都中央銀行', 600, 390, ['in_n', 'in_s']),
    t('in_n', 'SHOP', '中央時計塔', 600, 250, ['bank', 't3'], { areaId: 'sr_center', basePrice: 440, shopValue: 440 }),
    t('in_s', 'SHOP', '王宮テラス', 600, 530, ['bank', 'b3'], { areaId: 'sr_center', basePrice: 460, shopValue: 460 }),

    // 上辺左→右 (y=115)
    t('t0', 'MARK', 'スペードの碑', 160, 115, ['l4', 't1'], { mark: 'SPADE' }),
    t('t1', 'SHOP', 'サンライズカフェ', 305, 115, ['t0', 't2'], { areaId: 'sr_nw', basePrice: 220, shopValue: 220 }),
    t('t2', 'SHOP', '陽だまりパン屋', 450, 115, ['t1', 't3'], { areaId: 'sr_nw', basePrice: 250, shopValue: 250 }),
    t('t3', 'CHANCE', '北の分岐広場', 600, 115, ['t2', 't4', 'in_n']),
    t('t4', 'SHOP', '星屑書店', 750, 115, ['t3', 't5'], { areaId: 'sr_ne', basePrice: 280, shopValue: 280 }),
    t('t5', 'SHOP', '翠玉雑貨店', 895, 115, ['t4', 't6'], { areaId: 'sr_ne', basePrice: 310, shopValue: 310 }),
    t('t6', 'MARK', 'ハートの碑', 1040, 115, ['t5', 'r1'], { mark: 'HEART' }),

    // 右辺上→下 (x=1040)
    t('r1', 'TREASURE', '東天の宝箱', 1040, 225, ['t6', 'r2']),
    t('r2', 'ARMORY', '名匠の武具屋', 1040, 335, ['r1', 'r3']),
    t('r3', 'MONSTER', '東の関門', 1040, 445, ['r2', 'r4'], { monsterTier: 1 }),
    t('r4', 'CASINO', '黄金カジノ', 1040, 555, ['r3', 'b0']),

    // 下辺右→左 (y=665)
    t('b0', 'MARK', 'ダイヤの碑', 1040, 665, ['r4', 'b1'], { mark: 'DIAMOND' }),
    t('b1', 'SHOP', '蒼海ホテル', 895, 665, ['b0', 'b2'], { areaId: 'sr_se', basePrice: 340, shopValue: 340 }),
    t('b2', 'SHOP', '潮風食堂', 750, 665, ['b1', 'b3'], { areaId: 'sr_se', basePrice: 370, shopValue: 370 }),
    t('b3', 'STOCK', '王都証券取引所', 600, 665, ['b2', 'b4', 'in_s']),
    t('b4', 'SHOP', '紅蓮鍛冶工房', 450, 665, ['b3', 'b5'], { areaId: 'sr_sw', basePrice: 400, shopValue: 400 }),
    t('b5', 'SHOP', 'ルビー劇場', 305, 665, ['b4', 'b6'], { areaId: 'sr_sw', basePrice: 430, shopValue: 430 }),
    t('b6', 'MARK', 'クラブの碑', 160, 665, ['b5', 'l1'], { mark: 'CLUB' }),

    // 左辺下→上 (x=160)
    t('l1', 'TREASURE', '西風の宝箱', 160, 555, ['b6', 'l2']),
    t('l2', 'ARCANE_SHOP', '星詠み魔導書屋', 160, 445, ['l1', 'l3']),
    t('l3', 'MONSTER', '西の荒野', 160, 335, ['l2', 'l4'], { monsterTier: 1 }),
    t('l4', 'VACANT', '緑の空き地', 160, 225, ['l3', 't0']),
  ],
};
