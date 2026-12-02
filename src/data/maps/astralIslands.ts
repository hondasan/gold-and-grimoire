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

// 上級マップ: アストラル・ゲート (48マス・1200x780直交グリッド)
// 中央銀行島 + 東西南北に分離整列した4つの衛星浮遊島 (斜め線なし・各島にマーク1つ)
export const ASTRAL_ISLANDS_MAP: MapDefinition = {
  id: 'astral_islands',
  name: 'アストラル・ゲート',
  difficulty: '上級',
  description: '中央島と4つの浮遊島を橋とワープで結ぶ天空マップ。1〜8ダイスが飛び交う大逆転ステージ。',
  diceMax: 8,
  baseSalary: 1000,
  canvasWidth: 1200,
  canvasHeight: 780,
  recommendedTargetWorth: {
    SHORT: 18000,
    STANDARD: 28000,
    LONG: 45000,
  },
  areas: [
    { id: 'a_center', name: '天空の中央島', color: '#6366f1', tileIds: ['c_nw', 'c_ne', 'c_se', 'c_sw'], labelX: 600, labelY: 255 },
    { id: 'a_n1', name: '北星アルタイル島', color: '#0ea5e9', tileIds: ['n_b1', 'n_b2', 'n_t1', 'n_t2'], labelX: 600, labelY: 108 },
    { id: 'a_e1', name: '紅蓮の太陽島', color: '#ef4444', tileIds: ['e_l1', 'e_l2', 'e_r1', 'e_r2'], labelX: 1005, labelY: 390 },
    { id: 'a_s1', name: '翠緑の聖樹島', color: '#10b981', tileIds: ['s_t1', 's_t2', 's_b1', 's_b2'], labelX: 600, labelY: 672 },
    { id: 'a_w1', name: '紫電の魔導島', color: '#8b5cf6', tileIds: ['w_r1', 'w_r2', 'w_l1', 'w_l2'], labelX: 195, labelY: 390 },
  ],
  tiles: [
    // 中央銀行島 (9マス: x=480,600,720 / y=290,390,490)
    t('bank', 'BANK', '星界中央銀行', 600, 390, ['c_n', 'c_s', 'c_w', 'c_e']),
    t('c_n', 'STOCK', '中央証券市場', 600, 290, ['bank', 'c_nw', 'c_ne', 'n_gate']),
    t('c_s', 'CASINO', 'スカイカジノ', 600, 490, ['bank', 'c_sw', 'c_se', 's_gate']),
    t('c_w', 'CHANCE', '西の星門前', 480, 390, ['bank', 'c_nw', 'c_sw', 'w_gate']),
    t('c_e', 'VACANT', '中央の空き地', 720, 390, ['bank', 'c_ne', 'c_se', 'e_gate']),
    t('c_nw', 'SHOP', '星詠みタワー', 480, 290, ['c_n', 'c_w'], { areaId: 'a_center', basePrice: 600, shopValue: 600 }),
    t('c_ne', 'SHOP', '天翔る宿屋', 720, 290, ['c_n', 'c_e'], { areaId: 'a_center', basePrice: 640, shopValue: 640 }),
    t('c_se', 'SHOP', '天空の宮殿', 720, 490, ['c_s', 'c_e'], { areaId: 'a_center', basePrice: 700, shopValue: 700 }),
    t('c_sw', 'SHOP', '銀河劇場', 480, 490, ['c_s', 'c_w'], { areaId: 'a_center', basePrice: 660, shopValue: 660 }),

    // 北浮遊島 (10マス: x=410,505,600,695,790 / y=60, 155)
    t('n_gate', 'MONSTER', '氷竜の橋', 600, 155, ['c_n', 'n_b1', 'n_b2'], { monsterTier: 2 }),
    t('n_b1', 'SHOP', '北極星カフェ', 505, 155, ['n_gate', 'n_bl'], { areaId: 'a_n1', basePrice: 340, shopValue: 340 }),
    t('n_bl', 'VACANT', '北島の空き地', 410, 155, ['n_b1', 'n_tl']),
    t('n_tl', 'ARMORY', '極北の武具屋', 410, 60, ['n_bl', 'n_t1']),
    t('n_t1', 'SHOP', 'オーロラ劇場', 505, 60, ['n_tl', 'n_mark'], { areaId: 'a_n1', basePrice: 380, shopValue: 380 }),
    t('n_mark', 'MARK', 'スペードの星壇', 600, 60, ['n_t1', 'n_t2'], { mark: 'SPADE' }),
    t('n_t2', 'SHOP', '氷晶の宿', 695, 60, ['n_mark', 'n_tr'], { areaId: 'a_n1', basePrice: 410, shopValue: 410 }),
    t('n_tr', 'WARP', '星屑ワープ北', 790, 60, ['n_t2', 'n_br'], { warpTargetId: 's_bl' }),
    t('n_br', 'TREASURE', '北星の宝箱', 790, 155, ['n_tr', 'n_b2']),
    t('n_b2', 'SHOP', '白銀の鐘楼', 695, 155, ['n_br', 'n_gate'], { areaId: 'a_n1', basePrice: 440, shopValue: 440 }),

    // 東浮遊島 (10マス: x=890,1005,1120 / y=190,290,390,490)
    t('e_gate', 'MONSTER', '紅蓮の橋', 890, 390, ['c_e', 'e_l1', 'e_l2'], { monsterTier: 2 }),
    t('e_l1', 'SHOP', '陽炎バザール', 890, 290, ['e_gate', 'e_tl'], { areaId: 'a_e1', basePrice: 460, shopValue: 460 }),
    t('e_tl', 'TREASURE', '太陽の宝箱', 890, 190, ['e_l1', 'e_tr']),
    t('e_tr', 'CHANCE', '紅蓮チャンス', 1005, 190, ['e_tl', 'e_r1']),
    t('e_r1', 'SHOP', '赤熱鍛冶場', 1120, 190, ['e_tr', 'e_r_mid1'], { areaId: 'a_e1', basePrice: 500, shopValue: 500 }),
    t('e_r_mid1', 'ARCANE_SHOP', '紅蓮の魔導書屋', 1120, 290, ['e_r1', 'e_mark']),
    t('e_mark', 'MARK', 'ハートの太陽壇', 1120, 390, ['e_r_mid1', 'e_r2'], { mark: 'HEART' }),
    t('e_r2', 'SHOP', '黄金貿易港', 1120, 490, ['e_mark', 'e_br'], { areaId: 'a_e1', basePrice: 540, shopValue: 540 }),
    t('e_br', 'WARP', '紅蓮ワープ東', 1005, 490, ['e_r2', 'e_l2'], { warpTargetId: 'w_tl' }),
    t('e_l2', 'SHOP', '不死鳥の宿', 890, 490, ['e_br', 'e_gate'], { areaId: 'a_e1', basePrice: 580, shopValue: 580 }),

    // 南浮遊島 (10マス: x=410,505,600,695,790 / y=625, 720)
    t('s_gate', 'CHANCE', '聖樹の橋', 600, 625, ['c_s', 's_t1', 's_t2']),
    t('s_t1', 'SHOP', '緑の薬局', 505, 625, ['s_gate', 's_tl'], { areaId: 'a_s1', basePrice: 360, shopValue: 360 }),
    t('s_tl', 'TREASURE', '聖樹の宝箱', 410, 625, ['s_t1', 's_bl']),
    t('s_bl', 'WARP', '星屑ワープ南', 410, 720, ['s_tl', 's_b1'], { warpTargetId: 'n_tr' }),
    t('s_b1', 'SHOP', 'エメラルド亭', 505, 720, ['s_bl', 's_mark'], { areaId: 'a_s1', basePrice: 400, shopValue: 400 }),
    t('s_mark', 'MARK', 'ダイヤの聖壇', 600, 720, ['s_b1', 's_b2'], { mark: 'DIAMOND' }),
    t('s_b2', 'SHOP', '大樹の工房', 695, 720, ['s_mark', 's_br'], { areaId: 'a_s1', basePrice: 440, shopValue: 440 }),
    t('s_br', 'HOLIDAY', '常夏のリゾート', 790, 720, ['s_b2', 's_tr']),
    t('s_tr', 'VACANT', '南島の空き地', 790, 625, ['s_br', 's_t2']),
    t('s_t2', 'SHOP', '精霊の宿', 695, 625, ['s_tr', 's_gate'], { areaId: 'a_s1', basePrice: 480, shopValue: 480 }),

    // 西浮遊島 (10マス: x=80,195,310 / y=190,290,390,490)
    t('w_gate', 'MONSTER', '紫電の橋', 310, 390, ['c_w', 'w_r1', 'w_r2'], { monsterTier: 3 }),
    t('w_r1', 'SHOP', '魔導具バザール', 310, 290, ['w_gate', 'w_tr'], { areaId: 'a_w1', basePrice: 500, shopValue: 500 }),
    t('w_tr', 'VACANT', '西島の空き地', 310, 190, ['w_r1', 'w_tm']),
    t('w_tm', 'MONSTER', '魔竜の巣', 195, 190, ['w_tr', 'w_tl'], { monsterTier: 3 }),
    t('w_tl', 'WARP', '紅蓮ワープ西', 80, 190, ['w_tm', 'w_l1'], { warpTargetId: 'e_br' }),
    t('w_l1', 'SHOP', '蒼雷の塔', 80, 290, ['w_tl', 'w_mark'], { areaId: 'a_w1', basePrice: 540, shopValue: 540 }),
    t('w_mark', 'MARK', 'クラブの魔方陣', 80, 390, ['w_l1', 'w_l2'], { mark: 'CLUB' }),
    t('w_l2', 'SHOP', 'アビス研究所', 80, 490, ['w_mark', 'w_bm'], { areaId: 'a_w1', basePrice: 580, shopValue: 580 }),
    t('w_bm', 'TREASURE', '紫電の宝箱', 195, 490, ['w_l2', 'w_r2']),
    t('w_r2', 'SHOP', '黒曜石の要塞宿', 310, 490, ['w_bm', 'w_gate'], { areaId: 'a_w1', basePrice: 620, shopValue: 620 }),
  ],
};
