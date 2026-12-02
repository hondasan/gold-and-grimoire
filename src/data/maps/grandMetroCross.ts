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

// 中級マップ: グラン・メトロクロス (48マス)
// 中央に銀行、4象限を巡るクロス＋ワープ1対
export const GRAND_METRO_CROSS_MAP: MapDefinition = {
  id: 'grand_metro_cross',
  name: 'グラン・メトロクロス',
  difficulty: '中級',
  description: '中央銀行から4つのブロックへ分岐する戦略マップ。空き地・ワープ・カジノが絶妙に絡み合う。',
  diceMax: 6,
  baseSalary: 750,
  recommendedTargetWorth: {
    SHORT: 15000,
    STANDARD: 22000,
    LONG: 35000,
  },
  areas: [
    { id: 'm_north_w', name: '北西プロムナード', color: '#3b82f6', tileIds: ['nw1', 'nw2', 'nw4'] },
    { id: 'm_north_e', name: '北東サンテラス', color: '#f59e0b', tileIds: ['ne1', 'ne2', 'ne4'] },
    { id: 'm_south_e', name: '南東ベイサイド', color: '#06b6d4', tileIds: ['se1', 'se2', 'se4'] },
    { id: 'm_south_w', name: '南西オールドタウン', color: '#10b981', tileIds: ['sw1', 'sw2', 'sw4'] },
    { id: 'm_east_ring', name: '東方商業街', color: '#ef4444', tileIds: ['e1', 'e2', 'e3'] },
    { id: 'm_west_ring', name: '西方職人街', color: '#8b5cf6', tileIds: ['w1', 'w2', 'w3'] },
    { id: 'm_core_n', name: '中央北エリア', color: '#ec4899', tileIds: ['cn1', 'cn2'] },
    { id: 'm_core_s', name: '中央南エリア', color: '#6366f1', tileIds: ['cs1', 'cs2'] },
  ],
  tiles: [
    // 中央
    t('bank', 'BANK', 'グラン中央銀行', 500, 340, ['cn1', 'cs1', 'w3', 'e1']),
    t('cn1', 'SHOP', '中央時計台', 500, 240, ['bank', 'cn2'], { areaId: 'm_core_n', basePrice: 520, shopValue: 520 }),
    t('cn2', 'SHOP', '王室ギャラリー', 500, 145, ['cn1', 'top_mid'], { areaId: 'm_core_n', basePrice: 580, shopValue: 580 }),
    t('top_mid', 'STOCK', '北部証券プラザ', 500, 65, ['cn2', 'nw3', 'ne1']),

    t('cs1', 'SHOP', '中央カフェテラス', 500, 440, ['bank', 'cs2'], { areaId: 'm_core_s', basePrice: 540, shopValue: 540 }),
    t('cs2', 'SHOP', 'メトロ大劇場', 500, 535, ['cs1', 'bot_mid'], { areaId: 'm_core_s', basePrice: 620, shopValue: 620 }),
    t('bot_mid', 'VACANT', '南中央の空き地', 500, 615, ['cs2', 'sw3', 'se1']),

    // 北西象限
    t('nw1', 'SHOP', '青空カフェ', 120, 65, ['nw_corner', 'nw2'], { areaId: 'm_north_w', basePrice: 240, shopValue: 240 }),
    t('nw2', 'SHOP', 'サファイア書店', 240, 65, ['nw1', 'nw3'], { areaId: 'm_north_w', basePrice: 260, shopValue: 260 }),
    t('nw3', 'CHANCE', '北西チャンス', 370, 65, ['nw2', 'top_mid']),
    t('nw_corner', 'MARK', 'スペードの門', 75, 145, ['nw1', 'nw4'], { mark: 'SPADE' }),
    t('nw4', 'SHOP', '北西工房', 75, 240, ['nw_corner', 'w_mid'], { areaId: 'm_north_w', basePrice: 280, shopValue: 280 }),

    // 西ライン
    t('w_mid', 'MONSTER', '西の関所跡', 75, 340, ['nw4', 'w1', 'sw1'], { monsterTier: 1 }),
    t('w1', 'SHOP', '革細工ギルド', 180, 340, ['w_mid', 'w2'], { areaId: 'm_west_ring', basePrice: 360, shopValue: 360 }),
    t('w2', 'SHOP', '魔導鍛冶屋', 285, 340, ['w1', 'w3'], { areaId: 'm_west_ring', basePrice: 400, shopValue: 400 }),
    t('w3', 'SHOP', '職人百貨店', 390, 340, ['w2', 'bank'], { areaId: 'm_west_ring', basePrice: 440, shopValue: 440 }),

    // 北東象限
    t('ne1', 'SHOP', 'サンシャインベーカリー', 630, 65, ['top_mid', 'ne2'], { areaId: 'm_north_e', basePrice: 300, shopValue: 300 }),
    t('ne2', 'SHOP', '陽だまりの宿', 760, 65, ['ne1', 'ne3'], { areaId: 'm_north_e', basePrice: 320, shopValue: 320 }),
    t('ne3', 'WARP', '星門ワープ北', 885, 65, ['ne2', 'ne_corner'], { warpTargetId: 'sw1_b' }),
    t('ne_corner', 'ARMORY', '紅鉄の武器防具屋', 925, 155, ['ne3', 'ne4']),
    t('ne4', 'SHOP', '太陽の宝飾店', 925, 245, ['ne_corner', 'e_mid'], { areaId: 'm_north_e', basePrice: 350, shopValue: 350 }),

    // 東ライン
    t('e_mid', 'CASINO', 'メトロカジノ東', 925, 340, ['ne4', 'e3', 'se4'], {}),
    t('e1', 'SHOP', '紅蓮レストラン', 610, 340, ['bank', 'e2'], { areaId: 'm_east_ring', basePrice: 460, shopValue: 460 }),
    t('e2', 'SHOP', '黄金貿易館', 715, 340, ['e1', 'e3'], { areaId: 'm_east_ring', basePrice: 500, shopValue: 500 }),
    t('e3', 'SHOP', '龍宮タワー', 820, 340, ['e2', 'e_mid'], { areaId: 'm_east_ring', basePrice: 540, shopValue: 540 }),

    // 南東象限
    t('se4', 'SHOP', '潮風市場', 925, 435, ['e_mid', 'se_corner'], { areaId: 'm_south_e', basePrice: 380, shopValue: 380 }),
    t('se_corner', 'MARK', 'ハートの港', 925, 530, ['se4', 'se3'], { mark: 'HEART' }),
    t('se3', 'MONSTER', '湾岸の魔窟', 885, 615, ['se_corner', 'se2'], { monsterTier: 2 }),
    t('se2', 'SHOP', 'ベイサイドホテル', 760, 615, ['se3', 'se1'], { areaId: 'm_south_e', basePrice: 410, shopValue: 410 }),
    t('se1', 'SHOP', '真珠展望台', 630, 615, ['se2', 'bot_mid'], { areaId: 'm_south_e', basePrice: 440, shopValue: 440 }),

    // 南西象限
    t('sw3', 'ARCANE_SHOP', '秘術の魔導書屋', 370, 615, ['bot_mid', 'sw2']),
    t('sw2', 'SHOP', '古書の館', 240, 615, ['sw3', 'sw1_b'], { areaId: 'm_south_w', basePrice: 310, shopValue: 310 }),
    t('sw1_b', 'WARP', '星門ワープ南', 120, 615, ['sw2', 'sw_warp'], { warpTargetId: 'ne3' }),
    t('sw_warp', 'MARK', 'ダイヤの辻', 75, 530, ['sw1_b', 'sw4'], { mark: 'DIAMOND' }),
    t('sw4', 'SHOP', '翡翠茶屋', 75, 435, ['sw_warp', 'w_mid'], { areaId: 'm_south_w', basePrice: 330, shopValue: 330 }),

    // 中間クロス接続ノード（4象限の斜めショートカット・合計48マス調整）
    t('sw1', 'SHOP', '旧市街マーケット', 180, 480, ['w_mid', 'sw_link'], { areaId: 'm_south_w', basePrice: 350, shopValue: 350 }),
    t('sw_link', 'CHANCE', '南西チャンス', 285, 480, ['sw1', 'sw_vac']),
    t('sw_vac', 'VACANT', '西通りの空き地', 390, 480, ['sw_link', 'cs1']),

    t('nw_in1', 'HOLIDAY', '木漏れ日の休憩所', 180, 200, ['nw4', 'nw_in2']),
    t('nw_in2', 'MONSTER', '古びた闘技場', 285, 200, ['nw_in1', 'nw_in3'], { monsterTier: 2 }),
    t('nw_in3', 'MARK', 'クラブの広場', 390, 200, ['nw_in2', 'cn1'], { mark: 'CLUB' }),

    t('ne_in1', 'VACANT', '東通りの空き地', 610, 200, ['cn1', 'ne_in2']),
    t('ne_in2', 'ARCANE_SHOP', '蒼穹の魔導屋', 715, 200, ['ne_in1', 'ne_in3']),
    t('ne_in3', 'MONSTER', '雷雲の砦', 820, 200, ['ne_in2', 'ne4'], { monsterTier: 3 }),

    t('se_in1', 'STOCK', '南東証券支部', 610, 480, ['cs1', 'se_in2']),
    t('se_in2', 'CHANCE', '幸運の噴水', 715, 480, ['se_in1', 'se_in3']),
    t('se_in3', 'VACANT', '湾岸の空き地', 820, 480, ['se_in2', 'se4']),
    t('se_extra', 'ARMORY', '名匠の武具工房', 820, 550, ['se_in3', 'se3']),
  ],
};
// Ensure symmetric neighbors & exact connectivity cleanly in map validation / fixup
