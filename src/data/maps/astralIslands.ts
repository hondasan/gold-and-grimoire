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

// 上級マップ: アストラル・アイランズ (56マス・ダイス1〜8)
export const ASTRAL_ISLANDS_MAP: MapDefinition = {
  id: 'astral_islands',
  name: 'アストラル・アイランズ',
  difficulty: '上級',
  description: '2対のワープと橋で結ばれた5つの浮遊島。1〜8ダイスが飛び交う大逆転マップ。',
  diceMax: 8,
  baseSalary: 950,
  recommendedTargetWorth: {
    SHORT: 18000,
    STANDARD: 28000,
    LONG: 45000,
  },
  areas: [
    { id: 'a_center', name: '天空の中央島', color: '#6366f1', tileIds: ['c_s1', 'c_s2', 'c_s3'] },
    { id: 'a_n1', name: '北星アルタイル区', color: '#0ea5e9', tileIds: ['n1', 'n2', 'n3'] },
    { id: 'a_n2', name: '白銀の雲海街', color: '#38bdf8', tileIds: ['n5', 'n6'] },
    { id: 'a_e1', name: '紅蓮の太陽島', color: '#ef4444', tileIds: ['e1', 'e2', 'e3'] },
    { id: 'a_e2', name: '黄金の翼港', color: '#f59e0b', tileIds: ['e5', 'e6'] },
    { id: 'a_s1', name: '翠緑の聖樹島', color: '#10b981', tileIds: ['s1', 's2', 's3'] },
    { id: 'a_s2', name: '深淵の森', color: '#059669', tileIds: ['s5', 's6'] },
    { id: 'a_w1', name: '紫電の魔導島', color: '#8b5cf6', tileIds: ['w1', 'w2', 'w3'] },
    { id: 'a_w2', name: '黒曜石の要塞街', color: '#ec4899', tileIds: ['w5', 'w6'] },
    { id: 'a_sky', name: '星界ブリッジ', color: '#f97316', tileIds: ['br_ne', 'br_sw'] },
  ],
  tiles: [
    // 中央島 (8マス)
    t('bank', 'BANK', '星界中央銀行', 500, 340, ['c_n', 'c_s1', 'c_w', 'c_e']),
    t('c_n', 'CHANCE', '天の広場', 500, 250, ['bank', 'c_s2', 'n_gate']),
    t('c_s1', 'SHOP', '天翔る宿屋', 500, 430, ['bank', 'c_s3'], { areaId: 'a_center', basePrice: 600, shopValue: 600 }),
    t('c_s2', 'SHOP', '星詠みタワー', 410, 290, ['c_n', 'c_w'], { areaId: 'a_center', basePrice: 650, shopValue: 650 }),
    t('c_s3', 'SHOP', '天空の宮殿', 590, 390, ['c_s1', 'c_e'], { areaId: 'a_center', basePrice: 720, shopValue: 720 }),
    t('c_w', 'STOCK', '中央証券市場', 410, 370, ['bank', 'c_s2', 'w_gate']),
    t('c_e', 'VACANT', '中央の空き地', 590, 310, ['bank', 'c_s3', 'e_gate']),
    t('c_vac2', 'CASINO', 'スカイカジノ', 500, 505, ['c_s1', 's_gate']),

    // 北島 (12マス)
    t('n_gate', 'MARK', 'スペードの星門', 500, 155, ['c_n', 'n1', 'n6'], { mark: 'SPADE' }),
    t('n1', 'SHOP', '北極星カフェ', 390, 110, ['n_gate', 'n2'], { areaId: 'a_n1', basePrice: 320, shopValue: 320 }),
    t('n2', 'SHOP', 'オーロラ劇場', 280, 75, ['n1', 'n3'], { areaId: 'a_n1', basePrice: 350, shopValue: 350 }),
    t('n3', 'SHOP', '氷晶の宿', 390, 50, ['n2', 'n4'], { areaId: 'a_n1', basePrice: 380, shopValue: 380 }),
    t('n4', 'MONSTER', '氷竜の巣', 500, 45, ['n3', 'n5'], { monsterTier: 2 }),
    t('n5', 'SHOP', '雲海造船所', 610, 50, ['n4', 'n6'], { areaId: 'a_n2', basePrice: 410, shopValue: 410 }),
    t('n6', 'SHOP', '白銀の鐘楼', 610, 110, ['n5', 'n_gate', 'n7'], { areaId: 'a_n2', basePrice: 440, shopValue: 440 }),
    t('n7', 'WARP', '星屑ワープ北東', 715, 80, ['n6', 'br_ne'], { warpTargetId: 's_warp' }),
    t('n8', 'ARMORY', '極北の武具屋', 200, 130, ['n2', 'w4']),
    t('n9', 'VACANT', '北の空き地', 285, 165, ['n1', 'n8']),
    t('n10', 'CHANCE', '北風チャンス', 695, 155, ['n6', 'br_ne']),
    t('br_ne', 'SHOP', '東天ブリッジ商店', 790, 145, ['n7', 'n10', 'e4'], { areaId: 'a_sky', basePrice: 520, shopValue: 520 }),

    // 東島 (12マス)
    t('e_gate', 'MONSTER', '紅蓮の関門', 705, 310, ['c_e', 'e1', 'e6'], { monsterTier: 2 }),
    t('e1', 'SHOP', '陽炎バザール', 810, 245, ['e_gate', 'e2'], { areaId: 'a_e1', basePrice: 460, shopValue: 460 }),
    t('e2', 'SHOP', '赤熱鍛冶場', 910, 245, ['e1', 'e3'], { areaId: 'a_e1', basePrice: 490, shopValue: 490 }),
    t('e3', 'SHOP', '太陽の聖堂', 935, 340, ['e2', 'e4_b'], { areaId: 'a_e1', basePrice: 520, shopValue: 520 }),
    t('e4', 'VACANT', '東高台の空き地', 865, 180, ['br_ne', 'e1']),
    t('e4_b', 'MARK', 'ハートの太陽碑', 910, 430, ['e3', 'e5'], { mark: 'HEART' }),
    t('e5', 'SHOP', '黄金貿易港', 810, 430, ['e4_b', 'e6'], { areaId: 'a_e2', basePrice: 550, shopValue: 550 }),
    t('e6', 'SHOP', '不死鳥の宿', 745, 380, ['e5', 'e_gate', 'e7'], { areaId: 'a_e2', basePrice: 580, shopValue: 580 }),
    t('e7', 'ARCANE_SHOP', '紅蓮の魔導書屋', 765, 495, ['e6', 'e8']),
    t('e8', 'WARP', '紅蓮ワープ東', 855, 535, ['e7', 's6'], { warpTargetId: 'w_warp' }),
    t('e9', 'HOLIDAY', '常夏のリゾート', 935, 535, ['e4_b', 'e8']),
    t('e10', 'MONSTER', '炎獄の試練場', 680, 455, ['e6', 'c_s3'], { monsterTier: 3 }),

    // 南島 (12マス)
    t('s_gate', 'CHANCE', '聖樹の広場', 500, 565, ['c_vac2', 's1', 's6']),
    t('s1', 'SHOP', '緑の薬局', 390, 585, ['s_gate', 's2'], { areaId: 'a_s1', basePrice: 360, shopValue: 360 }),
    t('s2', 'SHOP', 'エメラルド亭', 285, 625, ['s1', 's3'], { areaId: 'a_s1', basePrice: 390, shopValue: 390 }),
    t('s3', 'SHOP', '大樹の工房', 390, 645, ['s2', 's4'], { areaId: 'a_s1', basePrice: 420, shopValue: 420 }),
    t('s4', 'MARK', 'クラブの聖壇', 500, 645, ['s3', 's5'], { mark: 'CLUB' }),
    t('s5', 'SHOP', '深緑の茶室', 610, 645, ['s4', 's6'], { areaId: 'a_s2', basePrice: 450, shopValue: 450 }),
    t('s6', 'SHOP', '精霊の宿', 690, 595, ['s5', 's_gate', 'e8'], { areaId: 'a_s2', basePrice: 480, shopValue: 480 }),
    t('s_warp', 'WARP', '星屑ワープ南', 605, 575, ['s_gate', 's5'], { warpTargetId: 'n7' }),
    t('s7', 'VACANT', '南の空き地', 200, 565, ['s2', 'br_sw']),
    t('s8', 'MONSTER', '翠緑の迷宮', 300, 535, ['s1', 's7'], { monsterTier: 2 }),
    t('s9', 'CASINO', '翠玉カジノ', 750, 635, ['s6', 'e8']),
    t('br_sw', 'SHOP', '南西ブリッジ商店', 150, 500, ['s7', 'w6'], { areaId: 'a_sky', basePrice: 540, shopValue: 540 }),

    // 西島 (12マス)
    t('w_gate', 'MONSTER', '紫電の魔境', 295, 370, ['c_w', 'w1', 'w6'], { monsterTier: 3 }),
    t('w1', 'SHOP', '魔導具バザール', 210, 290, ['w_gate', 'w2'], { areaId: 'a_w1', basePrice: 480, shopValue: 480 }),
    t('w2', 'SHOP', '蒼雷の塔', 110, 265, ['w1', 'w3'], { areaId: 'a_w1', basePrice: 520, shopValue: 520 }),
    t('w3', 'SHOP', 'アビス研究所', 70, 355, ['w2', 'w4_b'], { areaId: 'a_w1', basePrice: 560, shopValue: 560 }),
    t('w4', 'CHANCE', '星風チャンス', 115, 185, ['n8', 'w2']),
    t('w4_b', 'MARK', 'ダイヤの魔方陣', 95, 445, ['w3', 'w5'], { mark: 'DIAMOND' }),
    t('w5', 'SHOP', '黒曜石の市場', 195, 435, ['w4_b', 'w6'], { areaId: 'a_w2', basePrice: 600, shopValue: 600 }),
    t('w6', 'SHOP', '終末の要塞宿', 240, 390, ['w5', 'w_gate', 'br_sw'], { areaId: 'a_w2', basePrice: 640, shopValue: 640 }),
    t('w_warp', 'WARP', '紅蓮ワープ西', 70, 255, ['w2', 'w4'], { warpTargetId: 'e8' }),
    t('w7', 'STOCK', '西方証券支部', 195, 220, ['w1', 'w4']),
    t('w8', 'ARMORY', '魔剣の武器防具屋', 295, 255, ['w1', 'c_s2']),
    t('w9', 'ARCANE_SHOP', '禁書の魔導書屋', 315, 455, ['w_gate', 's8']),
  ],
};
