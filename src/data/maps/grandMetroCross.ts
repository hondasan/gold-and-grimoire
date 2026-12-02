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

// 中級マップ: ダイヤモンド・スクエア (44マス・1200x780直交グリッド)
// 外周スクエアリング＋中央クロス＋ワープ1対、東西南北4頂点にマーク配置
export const GRAND_METRO_CROSS_MAP: MapDefinition = {
  id: 'grand_metro_cross',
  name: 'ダイヤモンド・スクエア',
  difficulty: '中級',
  description: '外周リングと中央クロスが交差する戦略マップ。ワープと空き地を制して高額エリアを築こう。',
  diceMax: 6,
  baseSalary: 800,
  canvasWidth: 1200,
  canvasHeight: 780,
  recommendedTargetWorth: {
    SHORT: 15000,
    STANDARD: 22000,
    LONG: 35000,
  },
  areas: [
    { id: 'm_north_w', name: '北西プロムナード', color: '#3b82f6', tileIds: ['t_nw1', 't_nw2', 't_nw3'], labelX: 300, labelY: 165 },
    { id: 'm_north_e', name: '北東サンテラス', color: '#f59e0b', tileIds: ['t_ne1', 't_ne2', 't_ne3'], labelX: 900, labelY: 165 },
    { id: 'm_south_e', name: '南東ベイサイド', color: '#06b6d4', tileIds: ['b_se1', 'b_se2', 'b_se3'], labelX: 900, labelY: 615 },
    { id: 'm_south_w', name: '南西オールド街', color: '#10b981', tileIds: ['b_sw1', 'b_sw2', 'b_sw3'], labelX: 300, labelY: 615 },
    { id: 'm_west_in', name: '西方職人通り', color: '#8b5cf6', tileIds: ['in_w1', 'in_w2'], labelX: 330, labelY: 325 },
    { id: 'm_east_in', name: '東方商業通り', color: '#ef4444', tileIds: ['in_e1', 'in_e2'], labelX: 870, labelY: 325 },
    { id: 'm_core_n', name: '中央北エリア', color: '#ec4899', tileIds: ['in_n1', 'in_n2'], labelX: 700, labelY: 245 },
    { id: 'm_core_s', name: '中央南エリア', color: '#6366f1', tileIds: ['in_s1', 'in_s2'], labelX: 700, labelY: 535 },
  ],
  tiles: [
    // 上辺左→右 (y=85)
    t('c_nw', 'WARP', '星門ワープ北西', 120, 85, ['t_nw1', 'l_w1'], { warpTargetId: 'c_se' }),
    t('t_nw1', 'SHOP', '青空カフェ', 240, 85, ['c_nw', 't_nw2'], { areaId: 'm_north_w', basePrice: 240, shopValue: 240 }),
    t('t_nw2', 'SHOP', 'サファイア書店', 360, 85, ['t_nw1', 't_nw3'], { areaId: 'm_north_w', basePrice: 270, shopValue: 270 }),
    t('t_nw3', 'SHOP', '北西工房', 480, 85, ['t_nw2', 'mark_n'], { areaId: 'm_north_w', basePrice: 300, shopValue: 300 }),
    t('mark_n', 'MARK', 'スペードの北門', 600, 85, ['t_nw3', 't_ne1', 'in_n2'], { mark: 'SPADE' }),
    t('t_ne1', 'SHOP', 'サンシャインベーカリー', 720, 85, ['mark_n', 't_ne2'], { areaId: 'm_north_e', basePrice: 320, shopValue: 320 }),
    t('t_ne2', 'SHOP', '陽だまりの宿', 840, 85, ['t_ne1', 't_ne3'], { areaId: 'm_north_e', basePrice: 350, shopValue: 350 }),
    t('t_ne3', 'SHOP', '太陽の宝飾店', 960, 85, ['t_ne2', 'c_ne'], { areaId: 'm_north_e', basePrice: 380, shopValue: 380 }),
    t('c_ne', 'ARMORY', '紅鉄の武具屋', 1080, 85, ['t_ne3', 'r_e1']),

    // 右辺上→下 (x=1080)
    t('r_e1', 'TREASURE', '東天の宝箱', 1080, 185, ['c_ne', 'r_e2']),
    t('r_e2', 'CHANCE', '東風チャンス', 1080, 290, ['r_e1', 'mark_e']),
    t('mark_e', 'MARK', 'ハートの東門', 1080, 390, ['r_e2', 'r_e3', 'in_e2'], { mark: 'HEART' }),
    t('r_e3', 'MONSTER', '湾岸の魔窟', 1080, 490, ['mark_e', 'r_e4'], { monsterTier: 2 }),
    t('r_e4', 'CASINO', 'メトロカジノ東', 1080, 595, ['r_e3', 'c_se']),
    t('c_se', 'WARP', '星門ワープ南東', 1080, 695, ['r_e4', 'b_se3'], { warpTargetId: 'c_nw' }),

    // 下辺右→左 (y=695)
    t('b_se3', 'SHOP', '潮風市場', 960, 695, ['c_se', 'b_se2'], { areaId: 'm_south_e', basePrice: 400, shopValue: 400 }),
    t('b_se2', 'SHOP', 'ベイサイドホテル', 840, 695, ['b_se3', 'b_se1'], { areaId: 'm_south_e', basePrice: 430, shopValue: 430 }),
    t('b_se1', 'SHOP', '真珠展望台', 720, 695, ['b_se2', 'mark_s'], { areaId: 'm_south_e', basePrice: 460, shopValue: 460 }),
    t('mark_s', 'MARK', 'ダイヤの南門', 600, 695, ['b_se1', 'b_sw1', 'in_s2'], { mark: 'DIAMOND' }),
    t('b_sw1', 'SHOP', '翡翠茶屋', 480, 695, ['mark_s', 'b_sw2'], { areaId: 'm_south_w', basePrice: 340, shopValue: 340 }),
    t('b_sw2', 'SHOP', '古書の館', 360, 695, ['b_sw1', 'b_sw3'], { areaId: 'm_south_w', basePrice: 360, shopValue: 360 }),
    t('b_sw3', 'SHOP', '旧市街マーケット', 240, 695, ['b_sw2', 'c_sw'], { areaId: 'm_south_w', basePrice: 380, shopValue: 380 }),
    t('c_sw', 'ARCANE_SHOP', '秘術の魔導書屋', 120, 695, ['b_sw3', 'l_w4']),

    // 左辺下→上 (x=120)
    t('l_w4', 'TREASURE', '西街の宝箱', 120, 595, ['c_sw', 'l_w3']),
    t('l_w3', 'MONSTER', '西の関所跡', 120, 490, ['l_w4', 'mark_w'], { monsterTier: 1 }),
    t('mark_w', 'MARK', 'クラブの西門', 120, 390, ['l_w3', 'l_w2', 'in_w2'], { mark: 'CLUB' }),
    t('l_w2', 'CHANCE', '西風チャンス', 120, 290, ['mark_w', 'l_w1']),
    t('l_w1', 'HOLIDAY', '木漏れ日の広場', 120, 185, ['l_w2', 'c_nw']),

    // 中央銀行＆十字軸 (y=390, x=600)
    t('bank', 'BANK', 'グラン中央銀行', 600, 390, ['in_n1', 'in_s1', 'in_w1', 'in_e1']),
    t('in_n1', 'SHOP', '中央時計台', 600, 290, ['bank', 'in_n2'], { areaId: 'm_core_n', basePrice: 520, shopValue: 520 }),
    t('in_n2', 'SHOP', '王室ギャラリー', 600, 185, ['in_n1', 'mark_n'], { areaId: 'm_core_n', basePrice: 580, shopValue: 580 }),
    t('in_s1', 'SHOP', 'メトロカフェ', 600, 490, ['bank', 'in_s2'], { areaId: 'm_core_s', basePrice: 540, shopValue: 540 }),
    t('in_s2', 'SHOP', 'メトロ大劇場', 600, 595, ['in_s1', 'mark_s'], { areaId: 'm_core_s', basePrice: 600, shopValue: 600 }),

    t('in_w1', 'SHOP', '職人百貨店', 460, 390, ['bank', 'in_w_mid'], { areaId: 'm_west_in', basePrice: 480, shopValue: 480 }),
    t('in_w_mid', 'VACANT', '西通りの空き地', 350, 390, ['in_w1', 'in_w2']),
    t('in_w2', 'SHOP', '魔導鍛冶屋', 240, 390, ['in_w_mid', 'mark_w'], { areaId: 'm_west_in', basePrice: 440, shopValue: 440 }),

    t('in_e1', 'SHOP', '紅蓮レストラン', 740, 390, ['bank', 'in_e_mid'], { areaId: 'm_east_in', basePrice: 500, shopValue: 500 }),
    t('in_e_mid', 'STOCK', '中央証券プラザ', 850, 390, ['in_e1', 'in_e2']),
    t('in_e2', 'SHOP', '龍宮タワー', 960, 390, ['in_e_mid', 'mark_e'], { areaId: 'm_east_in', basePrice: 540, shopValue: 540 }),

    // 中間サポート通路（空き地＆宝箱＆モンスター）
    t('sup_nw', 'VACANT', '北西の空き地', 360, 290, ['t_nw2', 'in_n1']),
    t('sup_ne', 'TREASURE', '北東の宝箱', 840, 290, ['t_ne2', 'in_n1']),
    t('sup_se', 'VACANT', '南東の空き地', 840, 490, ['b_se2', 'in_s1']),
    t('sup_sw', 'TREASURE', '南西の宝箱', 360, 490, ['b_sw2', 'in_s1']),
    t('sup_top', 'MONSTER', '雷雲の砦', 480, 185, ['t_nw3', 'in_n2'], { monsterTier: 3 }),
  ],
};
