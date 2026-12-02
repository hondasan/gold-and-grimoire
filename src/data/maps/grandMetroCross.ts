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

// 中級マップ: ダイヤモンド・スクエア (31マス・1200x780直交グリッド)
// 外周リング＋中央銀行十字＋対角ワープ。連続分岐ゼロの王道戦略マップ
export const GRAND_METRO_CROSS_MAP: MapDefinition = {
  id: 'grand_metro_cross',
  name: 'ダイヤモンド・スクエア',
  difficulty: '中級',
  description: '外周リングと中央クロスが交差する戦略マップ。ワープと中央高額エリアを制して一気に逆転しよう。',
  diceMax: 6,
  baseSalary: 950,
  canvasWidth: 1200,
  canvasHeight: 780,
  recommendedTargetWorth: {
    SHORT: 14000,
    STANDARD: 22000,
    LONG: 34000,
  },
  areas: [
    { id: 'm_north_w', name: '北西プロムナード', color: '#3b82f6', tileIds: ['t_nw1', 't_nw2'], labelX: 300, labelY: 170 },
    { id: 'm_north_e', name: '北東サンテラス', color: '#f59e0b', tileIds: ['t_ne2', 't_ne3'], labelX: 900, labelY: 170 },
    { id: 'm_south_e', name: '南東ベイサイド', color: '#06b6d4', tileIds: ['b_se1', 'b_se2'], labelX: 900, labelY: 610 },
    { id: 'm_south_w', name: '南西オールド街', color: '#10b981', tileIds: ['b_sw2', 'b_sw3'], labelX: 300, labelY: 610 },
    { id: 'm_west_in', name: '西方職人通り', color: '#8b5cf6', tileIds: ['in_w1', 'in_w2'], labelX: 360, labelY: 315 },
    { id: 'm_east_in', name: '東方商業通り', color: '#ef4444', tileIds: ['in_e1', 'in_e2'], labelX: 840, labelY: 315 },
    { id: 'm_core', name: 'グラン王都中枢', color: '#ec4899', tileIds: ['in_n', 'in_s'], labelX: 725, labelY: 240 },
  ],
  tiles: [
    // 上辺左→右 (y=90)
    t('c_nw', 'WARP', '星門ワープ北西', 120, 90, ['t_nw1', 'l_w1'], { warpTargetId: 'c_se' }),
    t('t_nw1', 'SHOP', '青空カフェ', 240, 90, ['c_nw', 't_nw2'], { areaId: 'm_north_w', basePrice: 260, shopValue: 260 }),
    t('t_nw2', 'SHOP', 'サファイア書店', 360, 90, ['t_nw1', 't_nw3'], { areaId: 'm_north_w', basePrice: 300, shopValue: 300 }),
    t('t_nw3', 'CHANCE', '北風チャンス', 480, 90, ['t_nw2', 'mark_n']),
    t('mark_n', 'MARK', 'スペードの北門', 600, 90, ['t_nw3', 't_ne1', 'in_n'], { mark: 'SPADE' }),
    t('t_ne1', 'TREASURE', '北天の宝箱', 720, 90, ['mark_n', 't_ne2']),
    t('t_ne2', 'SHOP', '陽だまりの宿', 840, 90, ['t_ne1', 't_ne3'], { areaId: 'm_north_e', basePrice: 340, shopValue: 340 }),
    t('t_ne3', 'SHOP', '太陽の宝飾店', 960, 90, ['t_ne2', 'c_ne'], { areaId: 'm_north_e', basePrice: 380, shopValue: 380 }),
    t('c_ne', 'ARMORY', '紅鉄の武具屋', 1080, 90, ['t_ne3', 'r_e1']),

    // 右辺上→下 (x=1080)
    t('r_e1', 'MONSTER', '湾岸の魔窟', 1080, 240, ['c_ne', 'mark_e'], { monsterTier: 2 }),
    t('mark_e', 'MARK', 'ハートの東門', 1080, 390, ['r_e1', 'r_e3', 'in_e2'], { mark: 'HEART' }),
    t('r_e3', 'CASINO', 'メトロカジノ', 1080, 540, ['mark_e', 'c_se']),

    // 下辺右→左 (y=690)
    t('c_se', 'WARP', '星門ワープ南東', 1080, 690, ['r_e3', 'b_se3'], { warpTargetId: 'c_nw' }),
    t('b_se3', 'VACANT', 'ベイサイド空き地', 960, 690, ['c_se', 'b_se2']),
    t('b_se2', 'SHOP', 'ベイサイドホテル', 840, 690, ['b_se3', 'b_se1'], { areaId: 'm_south_e', basePrice: 400, shopValue: 400 }),
    t('b_se1', 'SHOP', '真珠展望台', 720, 690, ['b_se2', 'mark_s'], { areaId: 'm_south_e', basePrice: 440, shopValue: 440 }),
    t('mark_s', 'MARK', 'ダイヤの南門', 600, 690, ['b_se1', 'b_sw1', 'in_s'], { mark: 'DIAMOND' }),
    t('b_sw1', 'MONSTER', '南街の関所', 480, 690, ['mark_s', 'b_sw2'], { monsterTier: 2 }),
    t('b_sw2', 'SHOP', '古書の館', 360, 690, ['b_sw1', 'b_sw3'], { areaId: 'm_south_w', basePrice: 360, shopValue: 360 }),
    t('b_sw3', 'SHOP', '旧市街マーケット', 240, 690, ['b_sw2', 'c_sw'], { areaId: 'm_south_w', basePrice: 390, shopValue: 390 }),
    t('c_sw', 'ARCANE_SHOP', '秘術の魔導書屋', 120, 690, ['b_sw3', 'l_w3']),

    // 左辺下→上 (x=120)
    t('l_w3', 'TREASURE', '西街の宝箱', 120, 540, ['c_sw', 'mark_w']),
    t('mark_w', 'MARK', 'クラブの西門', 120, 390, ['l_w3', 'l_w1', 'in_w2'], { mark: 'CLUB' }),
    t('l_w1', 'STOCK', '王都証券プラザ', 120, 240, ['mark_w', 'c_nw']),

    // 中央銀行＆十字軸 (y=390, x=600)
    t('bank', 'BANK', 'グラン中央銀行', 600, 390, ['in_n', 'in_s', 'in_w1', 'in_e1']),
    t('in_n', 'SHOP', '王室ギャラリー', 600, 240, ['bank', 'mark_n'], { areaId: 'm_core', basePrice: 540, shopValue: 540 }),
    t('in_s', 'SHOP', 'メトロ大劇場', 600, 540, ['bank', 'mark_s'], { areaId: 'm_core', basePrice: 580, shopValue: 580 }),
    t('in_w1', 'SHOP', '職人百貨店', 440, 390, ['bank', 'in_w2'], { areaId: 'm_west_in', basePrice: 460, shopValue: 460 }),
    t('in_w2', 'SHOP', '魔導鍛冶屋', 280, 390, ['in_w1', 'mark_w'], { areaId: 'm_west_in', basePrice: 420, shopValue: 420 }),
    t('in_e1', 'SHOP', '紅蓮レストラン', 760, 390, ['bank', 'in_e2'], { areaId: 'm_east_in', basePrice: 480, shopValue: 480 }),
    t('in_e2', 'SHOP', '龍宮タワー', 920, 390, ['in_e1', 'mark_e'], { areaId: 'm_east_in', basePrice: 520, shopValue: 520 }),
  ],
};
