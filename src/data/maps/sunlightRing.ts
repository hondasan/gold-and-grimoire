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

// 初級マップ: クローバー・タウン (35マス・1200x780直交グリッド)
// 中央銀行＋4葉ループ型。全分岐が離れて配置され連続分岐ゼロ
export const SUNLIGHT_RING_MAP: MapDefinition = {
  id: 'sunlight_ring',
  name: 'クローバー・タウン',
  difficulty: '初級',
  description: '4つの街区ループが中央銀行を囲む王道四つ葉マップ。外周と中央を使い分けてマークを制覇しよう。',
  diceMax: 6,
  baseSalary: 850,
  canvasWidth: 1200,
  canvasHeight: 780,
  recommendedTargetWorth: {
    SHORT: 12000,
    STANDARD: 19000,
    LONG: 30000,
  },
  areas: [
    { id: 'area_dawn', name: '北西・夜明け街', color: '#f59e0b', tileIds: ['nw1', 'nw_n1', 'nw_n2'], labelX: 290, labelY: 190 },
    { id: 'area_emerald', name: '北東・翠玉街', color: '#10b981', tileIds: ['ne1', 'ne_n1', 'ne_n2'], labelX: 910, labelY: 190 },
    { id: 'area_azure', name: '南東・蒼海街', color: '#0ea5e9', tileIds: ['se1', 'se_s1', 'se_s2'], labelX: 910, labelY: 590 },
    { id: 'area_ruby', name: '南西・紅蓮街', color: '#ef4444', tileIds: ['sw1', 'sw_s1', 'sw_s2'], labelX: 290, labelY: 590 },
    { id: 'area_violet', name: '北王都通り', color: '#8b5cf6', tileIds: ['nw_top', 'ne_top'], labelX: 600, labelY: 175 },
    { id: 'area_crown', name: '南王都通り', color: '#ec4899', tileIds: ['sw_bot', 'se_bot'], labelX: 600, labelY: 605 },
  ],
  tiles: [
    // 中央銀行ハブ＆外周ブリッジ (7マス)
    t('bank', 'BANK', '中央銀行', 600, 390, ['hub_n', 'hub_s']),
    t('hub_n', 'CHANCE', '北の中央広場', 600, 285, ['bank', 'nw1', 'ne1']),
    t('hub_s', 'CHANCE', '南の中央広場', 600, 495, ['bank', 'sw1', 'se1']),
    t('br_n', 'STOCK', '王都証券取引所', 600, 90, ['nw_top', 'ne_top']),
    t('br_s', 'CASINO', '太陽のカジノ', 600, 690, ['sw_bot', 'se_bot']),
    t('br_w', 'ARMORY', '名匠の武具屋', 130, 390, ['nw_side', 'sw_side']),
    t('br_e', 'ARCANE_SHOP', '星詠み魔導書屋', 1070, 390, ['ne_side', 'se_side']),

    // 北西リーフ (7マス)
    t('nw1', 'SHOP', 'サンライズカフェ', 445, 285, ['hub_n', 'nw2'], { areaId: 'area_dawn', basePrice: 220, shopValue: 220 }),
    t('nw2', 'MONSTER', '北西の関門', 290, 285, ['nw1', 'nw_side'], { monsterTier: 1 }),
    t('nw_side', 'TREASURE', '夜明けの宝箱', 130, 285, ['nw2', 'br_w', 'nw_n1']),
    t('nw_n1', 'SHOP', '朝露ベーカリー', 130, 188, ['nw_side', 'nw_mark'], { areaId: 'area_dawn', basePrice: 250, shopValue: 250 }),
    t('nw_mark', 'MARK', 'スペードの碑', 130, 90, ['nw_n1', 'nw_n2'], { mark: 'SPADE' }),
    t('nw_n2', 'SHOP', '黄金時計店', 290, 90, ['nw_mark', 'nw_top'], { areaId: 'area_dawn', basePrice: 280, shopValue: 280 }),
    t('nw_top', 'SHOP', '星影ブティック', 445, 90, ['nw_n2', 'br_n'], { areaId: 'area_violet', basePrice: 440, shopValue: 440 }),

    // 北東リーフ (7マス)
    t('ne1', 'SHOP', '緑陰の宿屋', 755, 285, ['hub_n', 'ne2'], { areaId: 'area_emerald', basePrice: 280, shopValue: 280 }),
    t('ne2', 'VACANT', '北東の空き地', 910, 285, ['ne1', 'ne_side']),
    t('ne_side', 'CHANCE', '東風の広場', 1070, 285, ['ne2', 'br_e', 'ne_n1']),
    t('ne_n1', 'SHOP', '森の薬草店', 1070, 188, ['ne_side', 'ne_mark'], { areaId: 'area_emerald', basePrice: 310, shopValue: 310 }),
    t('ne_mark', 'MARK', 'ハートの碑', 1070, 90, ['ne_n1', 'ne_n2'], { mark: 'HEART' }),
    t('ne_n2', 'SHOP', 'エメラルド商会', 910, 90, ['ne_mark', 'ne_top'], { areaId: 'area_emerald', basePrice: 340, shopValue: 340 }),
    t('ne_top', 'SHOP', '王立劇場', 755, 90, ['ne_n2', 'br_n'], { areaId: 'area_violet', basePrice: 480, shopValue: 480 }),

    // 南東リーフ (7マス)
    t('se1', 'SHOP', '潮風の酒場', 755, 495, ['hub_s', 'se2'], { areaId: 'area_azure', basePrice: 340, shopValue: 340 }),
    t('se2', 'MONSTER', '湾岸の魔窟', 910, 495, ['se1', 'se_side'], { monsterTier: 2 }),
    t('se_side', 'TREASURE', '蒼海の宝箱', 1070, 495, ['se2', 'br_e', 'se_s1']),
    t('se_s1', 'SHOP', '真珠ギャラリー', 1070, 592, ['se_side', 'se_mark'], { areaId: 'area_azure', basePrice: 370, shopValue: 370 }),
    t('se_mark', 'MARK', 'ダイヤの碑', 1070, 690, ['se_s1', 'se_s2'], { mark: 'DIAMOND' }),
    t('se_s2', 'SHOP', 'サファイアホテル', 910, 690, ['se_mark', 'se_bot'], { areaId: 'area_azure', basePrice: 400, shopValue: 400 }),
    t('se_bot', 'SHOP', '星天レストラン', 755, 690, ['se_s2', 'br_s'], { areaId: 'area_crown', basePrice: 520, shopValue: 520 }),

    // 南西リーフ (7マス)
    t('sw1', 'SHOP', 'スパイス市場', 445, 495, ['hub_s', 'sw2'], { areaId: 'area_ruby', basePrice: 400, shopValue: 400 }),
    t('sw2', 'HOLIDAY', '木漏れ日の広場', 290, 495, ['sw1', 'sw_side']),
    t('sw_side', 'TREASURE', '紅蓮の宝箱', 130, 495, ['sw2', 'br_w', 'sw_s1']),
    t('sw_s1', 'SHOP', '紅蓮鍛冶工房', 130, 592, ['sw_side', 'sw_mark'], { areaId: 'area_ruby', basePrice: 430, shopValue: 430 }),
    t('sw_mark', 'MARK', 'クラブの碑', 130, 690, ['sw_s1', 'sw_s2'], { mark: 'CLUB' }),
    t('sw_s2', 'SHOP', 'ルビー宝石堂', 290, 690, ['sw_mark', 'sw_bot'], { areaId: 'area_ruby', basePrice: 460, shopValue: 460 }),
    t('sw_bot', 'SHOP', '黄金百貨店', 445, 690, ['sw_s2', 'br_s'], { areaId: 'area_crown', basePrice: 560, shopValue: 560 }),
  ],
};
