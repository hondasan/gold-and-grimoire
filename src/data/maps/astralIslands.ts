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

// 上級マップ: アストラル・ゲート (37マス・1200x780直交グリッド)
// 中央銀行＋4本の架け橋＋東西南北の4浮遊島（連続分岐ゼロ・各島にマーク1つ）
export const ASTRAL_ISLANDS_MAP: MapDefinition = {
  id: 'astral_islands',
  name: 'アストラル・ゲート',
  difficulty: '上級',
  description: '中央銀行島と4つの浮遊島を架け橋とワープで結ぶ天空マップ。1〜8ダイスが飛び交う大逆転ステージ。',
  diceMax: 8,
  baseSalary: 1150,
  canvasWidth: 1200,
  canvasHeight: 780,
  recommendedTargetWorth: {
    SHORT: 18000,
    STANDARD: 28000,
    LONG: 44000,
  },
  areas: [
    { id: 'a_center', name: '天空の橋通り', color: '#6366f1', tileIds: ['br_n', 'br_e', 'br_s', 'br_w'], labelX: 730, labelY: 325 },
    { id: 'a_n1', name: '北星アルタイル島', color: '#0ea5e9', tileIds: ['n_b1', 'n_b2', 'n_t1', 'n_t2'], labelX: 600, labelY: 108 },
    { id: 'a_e1', name: '紅蓮の太陽島', color: '#ef4444', tileIds: ['e_tl', 'e_bl'], labelX: 1000, labelY: 320 },
    { id: 'a_s1', name: '翠緑の聖樹島', color: '#10b981', tileIds: ['s_t1', 's_t2', 's_b1', 's_b2'], labelX: 600, labelY: 672 },
    { id: 'a_w1', name: '紫電の魔導島', color: '#8b5cf6', tileIds: ['w_tr', 'w_br'], labelX: 200, labelY: 320 },
  ],
  tiles: [
    // 中央銀行＆4本の架け橋 (5マス)
    t('bank', 'BANK', '星界中央銀行', 600, 390, ['br_n', 'br_s', 'br_w', 'br_e']),
    t('br_n', 'SHOP', '北星橋の宿屋', 600, 280, ['bank', 'n_gate'], { areaId: 'a_center', basePrice: 600, shopValue: 600 }),
    t('br_s', 'SHOP', '聖樹橋の茶屋', 600, 500, ['bank', 's_gate'], { areaId: 'a_center', basePrice: 620, shopValue: 620 }),
    t('br_w', 'SHOP', '紫電橋の工房', 445, 390, ['bank', 'w_gate'], { areaId: 'a_center', basePrice: 640, shopValue: 640 }),
    t('br_e', 'SHOP', '太陽橋の宮殿', 755, 390, ['bank', 'e_gate'], { areaId: 'a_center', basePrice: 680, shopValue: 680 }),

    // 北浮遊島 (10マス: x=396,498,600,702,804 / y=60,155)
    t('n_gate', 'MONSTER', '氷竜の関所', 600, 155, ['br_n', 'n_b1', 'n_b2'], { monsterTier: 2 }),
    t('n_b1', 'SHOP', '北極星カフェ', 498, 155, ['n_gate', 'n_bl'], { areaId: 'a_n1', basePrice: 340, shopValue: 340 }),
    t('n_bl', 'VACANT', '北島の空き地', 396, 155, ['n_b1', 'n_tl']),
    t('n_tl', 'ARMORY', '極北の武具屋', 396, 60, ['n_bl', 'n_t1']),
    t('n_t1', 'SHOP', 'オーロラ劇場', 498, 60, ['n_tl', 'n_mark'], { areaId: 'a_n1', basePrice: 380, shopValue: 380 }),
    t('n_mark', 'MARK', 'スペードの星壇', 600, 60, ['n_t1', 'n_t2'], { mark: 'SPADE' }),
    t('n_t2', 'SHOP', '氷晶の宿', 702, 60, ['n_mark', 'n_tr'], { areaId: 'a_n1', basePrice: 410, shopValue: 410 }),
    t('n_tr', 'WARP', '星屑ワープ北', 804, 60, ['n_t2', 'n_br'], { warpTargetId: 's_bl' }),
    t('n_br', 'TREASURE', '北星の宝箱', 804, 155, ['n_tr', 'n_b2']),
    t('n_b2', 'SHOP', '白銀の鐘楼', 702, 155, ['n_br', 'n_gate'], { areaId: 'a_n1', basePrice: 440, shopValue: 440 }),

    // 南浮遊島 (10マス: x=396,498,600,702,804 / y=625,720)
    t('s_gate', 'CHANCE', '聖樹の星門', 600, 625, ['br_s', 's_t1', 's_t2']),
    t('s_t1', 'SHOP', '緑の薬局', 498, 625, ['s_gate', 's_tl'], { areaId: 'a_s1', basePrice: 360, shopValue: 360 }),
    t('s_tl', 'TREASURE', '聖樹の宝箱', 396, 625, ['s_t1', 's_bl']),
    t('s_bl', 'WARP', '星屑ワープ南', 396, 720, ['s_tl', 's_b1'], { warpTargetId: 'n_tr' }),
    t('s_b1', 'SHOP', 'エメラルド亭', 498, 720, ['s_bl', 's_mark'], { areaId: 'a_s1', basePrice: 400, shopValue: 400 }),
    t('s_mark', 'MARK', 'ダイヤの聖壇', 600, 720, ['s_b1', 's_b2'], { mark: 'DIAMOND' }),
    t('s_b2', 'SHOP', '大樹の工房', 702, 720, ['s_mark', 's_br'], { areaId: 'a_s1', basePrice: 440, shopValue: 440 }),
    t('s_br', 'CASINO', 'スカイカジノ', 804, 720, ['s_b2', 's_tr']),
    t('s_tr', 'STOCK', '天空証券市場', 804, 625, ['s_br', 's_t2']),
    t('s_t2', 'SHOP', '精霊の宿', 702, 625, ['s_tr', 's_gate'], { areaId: 'a_s1', basePrice: 480, shopValue: 480 }),

    // 東浮遊島 (6マス: x=910,1085 / y=250,390,530)
    t('e_gate', 'MONSTER', '紅蓮の門', 910, 390, ['br_e', 'e_tl', 'e_bl'], { monsterTier: 2 }),
    t('e_tl', 'SHOP', '陽炎バザール', 910, 250, ['e_gate', 'e_tr'], { areaId: 'a_e1', basePrice: 500, shopValue: 500 }),
    t('e_tr', 'ARCANE_SHOP', '紅蓮の魔導書屋', 1085, 250, ['e_tl', 'e_mark']),
    t('e_mark', 'MARK', 'ハートの太陽壇', 1085, 390, ['e_tr', 'e_br'], { mark: 'HEART' }),
    t('e_br', 'WARP', '紅蓮ワープ東', 1085, 530, ['e_mark', 'e_bl'], { warpTargetId: 'w_tl' }),
    t('e_bl', 'SHOP', '黄金貿易港', 910, 530, ['e_br', 'e_gate'], { areaId: 'a_e1', basePrice: 560, shopValue: 560 }),

    // 西浮遊島 (6マス: x=115,290 / y=250,390,530)
    t('w_gate', 'MONSTER', '紫電の魔門', 290, 390, ['br_w', 'w_tr', 'w_br'], { monsterTier: 3 }),
    t('w_tr', 'SHOP', '魔導具バザール', 290, 250, ['w_gate', 'w_tl'], { areaId: 'a_w1', basePrice: 520, shopValue: 520 }),
    t('w_tl', 'WARP', '紅蓮ワープ西', 115, 250, ['w_tr', 'w_mark'], { warpTargetId: 'e_br' }),
    t('w_mark', 'MARK', 'クラブの魔方陣', 115, 390, ['w_tl', 'w_bl'], { mark: 'CLUB' }),
    t('w_bl', 'TREASURE', '紫電の宝箱', 115, 530, ['w_mark', 'w_br']),
    t('w_br', 'SHOP', '黒曜石の要塞宿', 290, 530, ['w_bl', 'w_gate'], { areaId: 'a_w1', basePrice: 580, shopValue: 580 }),
  ],
};
