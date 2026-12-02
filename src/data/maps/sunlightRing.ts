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

// 初級マップ: クローバー・タウン (47マス・1200x780直交グリッド)
// いたスト定番「中央銀行＋4ブロック十字ループ型」
export const SUNLIGHT_RING_MAP: MapDefinition = {
  id: 'sunlight_ring',
  name: 'クローバー・タウン',
  difficulty: '初級',
  description: '4つの街区が中央銀行を取り囲む王道四つ葉マップ。4方面のマークを巡って着実に稼ごう。',
  diceMax: 6,
  baseSalary: 650,
  canvasWidth: 1200,
  canvasHeight: 780,
  recommendedTargetWorth: {
    SHORT: 12000,
    STANDARD: 18000,
    LONG: 28000,
  },
  areas: [
    { id: 'area_dawn', name: '北西・夜明け街', color: '#f59e0b', tileIds: ['nw_se', 'nw_s2', 'nw_n1', 'nw_n2'], labelX: 280, labelY: 190 },
    { id: 'area_emerald', name: '北東・翠玉街', color: '#10b981', tileIds: ['ne_sw', 'ne_s1', 'ne_n1', 'ne_n2'], labelX: 920, labelY: 190 },
    { id: 'area_azure', name: '南東・蒼海街', color: '#0ea5e9', tileIds: ['se_nw', 'se_n1', 'se_s1', 'se_s2'], labelX: 920, labelY: 590 },
    { id: 'area_ruby', name: '南西・紅蓮街', color: '#ef4444', tileIds: ['sw_ne', 'sw_n2', 'sw_s1', 'sw_s2'], labelX: 280, labelY: 590 },
    { id: 'area_violet', name: '中央北・星影通り', color: '#8b5cf6', tileIds: ['nw_e', 'ne_w'], labelX: 600, labelY: 190 },
    { id: 'area_crown', name: '中央南・王都通り', color: '#ec4899', tileIds: ['sw_e', 'se_w'], labelX: 600, labelY: 590 },
  ],
  tiles: [
    // 中央銀行＆十字ハブ・外周ブリッジ (7マス)
    t('bank', 'BANK', '中央銀行', 600, 390, ['hub_n', 'hub_s']),
    t('hub_n', 'CHANCE', '北の中央広場', 600, 290, ['bank', 'nw_se', 'ne_sw']),
    t('hub_s', 'CHANCE', '南の中央広場', 600, 490, ['bank', 'sw_ne', 'se_nw']),
    t('br_n', 'STOCK', '王都証券取引所', 600, 90, ['nw_ne', 'ne_nw']),
    t('br_s', 'CASINO', '太陽のカジノ', 600, 690, ['sw_se', 'se_sw']),
    t('br_w', 'ARMORY', '名匠の武具屋', 100, 390, ['nw_sw', 'sw_nw']),
    t('br_e', 'ARCANE_SHOP', '星詠み魔導書屋', 1100, 390, ['ne_se', 'se_ne']),

    // 北西ブロック (10マス) - 最奥に SPADE
    t('nw_se', 'SHOP', 'サンライズカフェ', 460, 290, ['hub_n', 'nw_s2', 'nw_e'], { areaId: 'area_dawn', basePrice: 220, shopValue: 220 }),
    t('nw_s2', 'SHOP', '朝露ベーカリー', 340, 290, ['nw_se', 'nw_s1'], { areaId: 'area_dawn', basePrice: 240, shopValue: 240 }),
    t('nw_s1', 'MONSTER', '北西の関門', 220, 290, ['nw_s2', 'nw_sw'], { monsterTier: 1 }),
    t('nw_sw', 'VACANT', '西の空き地', 100, 290, ['nw_s1', 'nw_w', 'br_w']),
    t('nw_w', 'TREASURE', '夜明けの宝箱', 100, 190, ['nw_sw', 'nw_nw']),
    t('nw_nw', 'MARK', 'スペードの碑', 100, 90, ['nw_w', 'nw_n1'], { mark: 'SPADE' }),
    t('nw_n1', 'SHOP', '黄金時計店', 220, 90, ['nw_nw', 'nw_n2'], { areaId: 'area_dawn', basePrice: 260, shopValue: 260 }),
    t('nw_n2', 'SHOP', 'ひだまり書店', 340, 90, ['nw_n1', 'nw_ne'], { areaId: 'area_dawn', basePrice: 280, shopValue: 280 }),
    t('nw_ne', 'HOLIDAY', '木漏れ日の休憩所', 460, 90, ['nw_n2', 'nw_e', 'br_n']),
    t('nw_e', 'SHOP', '星影ブティック', 460, 190, ['nw_ne', 'nw_se'], { areaId: 'area_violet', basePrice: 460, shopValue: 460 }),

    // 北東ブロック (10マス) - 最奥に HEART
    t('ne_sw', 'SHOP', '緑陰の宿屋', 740, 290, ['hub_n', 'ne_s1', 'ne_w'], { areaId: 'area_emerald', basePrice: 280, shopValue: 280 }),
    t('ne_s1', 'SHOP', '森の薬草店', 860, 290, ['ne_sw', 'ne_s2'], { areaId: 'area_emerald', basePrice: 300, shopValue: 300 }),
    t('ne_s2', 'TREASURE', '翠玉の宝箱', 980, 290, ['ne_s1', 'ne_se'], {}),
    t('ne_se', 'CHANCE', '東風の広場', 1100, 290, ['ne_s2', 'ne_e', 'br_e']),
    t('ne_e', 'MONSTER', '東の荒野', 1100, 190, ['ne_se', 'ne_ne'], { monsterTier: 1 }),
    t('ne_ne', 'MARK', 'ハートの碑', 1100, 90, ['ne_e', 'ne_n2'], { mark: 'HEART' }),
    t('ne_n2', 'SHOP', 'エメラルド商会', 980, 90, ['ne_ne', 'ne_n1'], { areaId: 'area_emerald', basePrice: 320, shopValue: 320 }),
    t('ne_n1', 'SHOP', '翠風ベーカリー', 860, 90, ['ne_n2', 'ne_nw'], { areaId: 'area_emerald', basePrice: 340, shopValue: 340 }),
    t('ne_nw', 'VACANT', '北東の空き地', 740, 90, ['ne_n1', 'ne_w', 'br_n']),
    t('ne_w', 'SHOP', '王立劇場', 740, 190, ['ne_nw', 'ne_sw'], { areaId: 'area_violet', basePrice: 500, shopValue: 500 }),

    // 南東ブロック (10マス) - 最奥に DIAMOND
    t('se_nw', 'SHOP', '潮風の酒場', 740, 490, ['hub_s', 'se_n1', 'se_w'], { areaId: 'area_azure', basePrice: 340, shopValue: 340 }),
    t('se_n1', 'SHOP', '蒼海造船所', 860, 490, ['se_nw', 'se_n2'], { areaId: 'area_azure', basePrice: 360, shopValue: 360 }),
    t('se_n2', 'MONSTER', '湾岸の魔窟', 980, 490, ['se_n1', 'se_ne'], { monsterTier: 2 }),
    t('se_ne', 'VACANT', '東港の空き地', 1100, 490, ['se_n2', 'se_e', 'br_e']),
    t('se_e', 'TREASURE', '蒼海の宝箱', 1100, 590, ['se_ne', 'se_se']),
    t('se_se', 'MARK', 'ダイヤの碑', 1100, 690, ['se_e', 'se_s2'], { mark: 'DIAMOND' }),
    t('se_s2', 'SHOP', '真珠ギャラリー', 980, 690, ['se_se', 'se_s1'], { areaId: 'area_azure', basePrice: 380, shopValue: 380 }),
    t('se_s1', 'SHOP', 'サファイアホテル', 860, 690, ['se_s2', 'se_sw'], { areaId: 'area_azure', basePrice: 400, shopValue: 400 }),
    t('se_sw', 'CHANCE', '南東チャンス', 740, 690, ['se_s1', 'se_w', 'br_s']),
    t('se_w', 'SHOP', '星天レストラン', 740, 590, ['se_sw', 'se_nw'], { areaId: 'area_crown', basePrice: 520, shopValue: 520 }),

    // 南西ブロック (10マス) - 最奥に CLUB
    t('sw_ne', 'SHOP', 'スパイス市場', 460, 490, ['hub_s', 'sw_n2', 'sw_e'], { areaId: 'area_ruby', basePrice: 400, shopValue: 400 }),
    t('sw_n2', 'SHOP', '紅蓮鍛冶工房', 340, 490, ['sw_ne', 'sw_n1'], { areaId: 'area_ruby', basePrice: 420, shopValue: 420 }),
    t('sw_n1', 'TREASURE', '紅蓮の宝箱', 220, 490, ['sw_n2', 'sw_nw']),
    t('sw_nw', 'CHANCE', '西風の広場', 100, 490, ['sw_n1', 'sw_w', 'br_w']),
    t('sw_w', 'MONSTER', '西の迷宮', 100, 590, ['sw_nw', 'sw_sw'], { monsterTier: 2 }),
    t('sw_sw', 'MARK', 'クラブの碑', 100, 690, ['sw_w', 'sw_s1'], { mark: 'CLUB' }),
    t('sw_s1', 'SHOP', 'ルビー宝石堂', 220, 690, ['sw_sw', 'sw_s2'], { areaId: 'area_ruby', basePrice: 440, shopValue: 440 }),
    t('sw_s2', 'SHOP', 'ガーネット亭', 340, 690, ['sw_s1', 'sw_se'], { areaId: 'area_ruby', basePrice: 460, shopValue: 460 }),
    t('sw_se', 'VACANT', '南西の空き地', 460, 690, ['sw_s2', 'sw_e', 'br_s']),
    t('sw_e', 'SHOP', '黄金百貨店', 460, 590, ['sw_se', 'sw_ne'], { areaId: 'area_crown', basePrice: 560, shopValue: 560 }),
  ],
};
