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

// 第7マップ: 潮風の海賊砦 (26マス・1200x780)
// 画像2「Y字しずく型」ベース。連続分岐ゼロ・全距離>=105px。
export const PIRATE_WIND_FORT_MAP: MapDefinition = {
  id: 'pirate_wind_fort',
  name: '潮風の海賊砦',
  difficulty: '中級',
  description: '中央銀行から3方向へ伸びるY字しずく型コース！最下部の海賊カジノと運河回廊を狙え。',
  diceMax: 6,
  baseSalary: 880,
  canvasWidth: 1200,
  canvasHeight: 780,
  recommendedTargetWorth: {
    SHORT: 13000,
    STANDARD: 19000,
    LONG: 29000,
  },
  areas: [
    { id: 'pwf_ul', name: '潮風の運河', color: '#3b82f6', tileIds: ['ul1', 'ul2'], labelX: 350, labelY: 145 },
    { id: 'pwf_ur', name: '風の神殿塔', color: '#ec4899', tileIds: ['ur1', 'ur2', 'r1'], labelX: 880, labelY: 185 },
    { id: 'pwf_in', name: '天空の回廊', color: '#f97316', tileIds: ['yl1', 'yr1'], labelX: 600, labelY: 265 },
    { id: 'pwf_bl', name: '船のはかば', color: '#eab308', tileIds: ['l2', 'l3'], labelX: 315, labelY: 590 },
    { id: 'pwf_stem', name: '海賊のアジト', color: '#22c55e', tileIds: ['stem1', 'stem2', 'r3'], labelX: 735, labelY: 535 },
  ],
  tiles: [
    // 上頂点
    t('top_spade', 'MARK', 'スペードの岬', 600, 95, ['ul1', 'ur1'], { mark: 'SPADE' }),

    // 左外周アーチ
    t('ul1', 'SHOP', '波止場の道具屋', 445, 130, ['top_spade', 'ul2'], { areaId: 'pwf_ul', basePrice: 360, shopValue: 360 }),
    t('ul2', 'SHOP', '水門の鍛冶屋', 315, 200, ['ul1', 'l_junc'], { areaId: 'pwf_ul', basePrice: 260, shopValue: 260 }),
    t('l_junc', 'TREASURE', '入り江の宝箱', 220, 305, ['ul2', 'l1', 'yl1']),
    t('l1', 'MARK', 'ハートの桟橋', 200, 425, ['l_junc', 'l2'], { mark: 'HEART' }),
    t('l2', 'SHOP', '難破船の酒場', 215, 540, ['l1', 'l3'], { areaId: 'pwf_bl', basePrice: 300, shopValue: 300 }),
    t('l3', 'SHOP', '黄金船長の間', 295, 640, ['l2', 'bl1'], { areaId: 'pwf_bl', basePrice: 480, shopValue: 480 }),
    t('bl1', 'MARK', 'ダイヤの砂浜', 440, 685, ['l3', 'bot_cas'], { mark: 'DIAMOND' }),

    // 右外周アーチ
    t('ur1', 'SHOP', '神殿の宿屋', 755, 130, ['top_spade', 'ur2'], { areaId: 'pwf_ur', basePrice: 250, shopValue: 250 }),
    t('ur2', 'SHOP', '星風の武器屋', 885, 200, ['ur1', 'r_junc'], { areaId: 'pwf_ur', basePrice: 340, shopValue: 340 }),
    t('r_junc', 'CHANCE', '竜巻の広場', 980, 305, ['ur2', 'r1', 'yr1']),
    t('r1', 'SHOP', '崖上の魔法店', 1000, 425, ['r_junc', 'r2'], { areaId: 'pwf_ur', basePrice: 290, shopValue: 290 }),
    t('r2', 'MARK', 'クラブの岩礁', 985, 540, ['r1', 'r3'], { mark: 'CLUB' }),
    t('r3', 'SHOP', '北の山の宝石店', 905, 640, ['r2', 'br1'], { areaId: 'pwf_stem', basePrice: 390, shopValue: 390 }),
    t('br1', 'TREASURE', '沈没船の秘宝', 760, 685, ['r3', 'bot_cas']),

    // Y字中央・内枝
    t('yl1', 'SHOP', '風車の商店', 360, 305, ['l_junc', 'yl2'], { areaId: 'pwf_in', basePrice: 230, shopValue: 230 }),
    t('yl2', 'HOLIDAY', '旅人の休息地', 480, 348, ['yl1', 'bank']),
    t('bank', 'BANK', '海賊砦の銀行', 600, 378, ['yl2', 'yr2', 'stem1']),
    t('yr2', 'MONSTER', '風の魔物', 720, 348, ['bank', 'yr1'], { monsterTier: 2 }),
    t('yr1', 'SHOP', '翼の交易所', 840, 305, ['yr2', 'r_junc'], { areaId: 'pwf_in', basePrice: 270, shopValue: 270 }),

    // Y字の幹ライン
    t('stem1', 'SHOP', '海賊の宝物店', 600, 482, ['bank', 'stem2'], { areaId: 'pwf_stem', basePrice: 320, shopValue: 320 }),
    t('stem2', 'SHOP', '秘密の闇市', 600, 588, ['stem1', 'bot_cas'], { areaId: 'pwf_stem', basePrice: 260, shopValue: 260 }),
    t('bot_cas', 'CASINO', '海賊王のカジノ', 600, 695, ['stem2', 'bl1', 'br1']),
  ],
};
