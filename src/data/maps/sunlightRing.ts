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
  return {
    id,
    type,
    name,
    x,
    y,
    neighbors,
    ...extra,
  };
}

// 初級マップ: サンライト・リング (36マス)
// 外周26マス (s0..s25) + 中央クロス10マス (c0..c9)
export const SUNLIGHT_RING_MAP: MapDefinition = {
  id: 'sunlight_ring',
  name: 'サンライト・リング',
  difficulty: '初級',
  description: '見通しの良い8の字リング型マップ。初めてでも株とバトルの基本が掴みやすい構成。',
  diceMax: 6,
  baseSalary: 600,
  recommendedTargetWorth: {
    SHORT: 12000,
    STANDARD: 18000,
    LONG: 28000,
  },
  areas: [
    { id: 'area_dawn', name: '夜明け通り', color: '#f59e0b', tileIds: ['s1', 's2', 's3'] },
    { id: 'area_emerald', name: '翠玉広場', color: '#10b981', tileIds: ['s5', 's6', 's8'] },
    { id: 'area_azure', name: '蒼海ポート', color: '#0ea5e9', tileIds: ['s10', 's11', 's12'] },
    { id: 'area_ruby', name: '紅蓮バザール', color: '#ef4444', tileIds: ['s15', 's16', 's17'] },
    { id: 'area_violet', name: '星影アーケード', color: '#8b5cf6', tileIds: ['s20', 's21', 's22'] },
    { id: 'area_crown', name: '王都プロムナード', color: '#ec4899', tileIds: ['c1', 'c2', 'c7', 'c8'] },
  ],
  tiles: [
    // 上辺左→右 (y=80)
    t('s0', 'BANK', '中央銀行', 500, 80, ['s25', 's1', 'c0']),
    t('s1', 'SHOP', 'サンライズカフェ', 605, 80, ['s0', 's2'], { areaId: 'area_dawn', basePrice: 220, shopValue: 220 }),
    t('s2', 'SHOP', '朝露ベーカリー', 710, 80, ['s1', 's3'], { areaId: 'area_dawn', basePrice: 240, shopValue: 240 }),
    t('s3', 'SHOP', '黄金時計店', 815, 80, ['s2', 's4'], { areaId: 'area_dawn', basePrice: 260, shopValue: 260 }),
    t('s4', 'MARK', 'スペードの碑', 915, 115, ['s3', 's5'], { mark: 'SPADE' }),
    // 右辺上→下 (x=920)
    t('s5', 'SHOP', '緑陰の宿屋', 920, 210, ['s4', 's6'], { areaId: 'area_emerald', basePrice: 280, shopValue: 280 }),
    t('s6', 'SHOP', '森の薬草店', 920, 305, ['s5', 's7'], { areaId: 'area_emerald', basePrice: 300, shopValue: 300 }),
    t('s7', 'MONSTER', '東の荒野', 920, 395, ['s6', 's8', 'c9'], { monsterTier: 1 }),
    t('s8', 'SHOP', 'エメラルド商会', 920, 485, ['s7', 's9'], { areaId: 'area_emerald', basePrice: 320, shopValue: 320 }),
    t('s9', 'CHANCE', 'チャンス広場', 915, 575, ['s8', 's10']),
    // 下辺右→左 (y=600)
    t('s10', 'SHOP', '潮風の酒場', 815, 600, ['s9', 's11'], { areaId: 'area_azure', basePrice: 340, shopValue: 340 }),
    t('s11', 'SHOP', '蒼海造船所', 710, 600, ['s10', 's12'], { areaId: 'area_azure', basePrice: 360, shopValue: 360 }),
    t('s12', 'SHOP', '真珠ギャラリー', 605, 600, ['s11', 's13'], { areaId: 'area_azure', basePrice: 380, shopValue: 380 }),
    t('s13', 'MARK', 'ハートの碑', 500, 600, ['s12', 's14', 'c4'], { mark: 'HEART' }),
    t('s14', 'CASINO', '太陽のカジノ', 395, 600, ['s13', 's15']),
    t('s15', 'SHOP', 'スパイス市場', 290, 600, ['s14', 's16'], { areaId: 'area_ruby', basePrice: 400, shopValue: 400 }),
    t('s16', 'SHOP', '紅蓮鍛冶工房', 185, 600, ['s15', 's17'], { areaId: 'area_ruby', basePrice: 420, shopValue: 420 }),
    t('s17', 'SHOP', 'ルビー宝石堂', 85, 575, ['s16', 's18'], { areaId: 'area_ruby', basePrice: 440, shopValue: 440 }),
    // 左辺下→上 (x=80)
    t('s18', 'ARMORY', '黒鉄の武具店', 80, 485, ['s17', 's19']),
    t('s19', 'MARK', 'ダイヤの碑', 80, 395, ['s18', 's20', 'c5'], { mark: 'DIAMOND' }),
    t('s20', 'SHOP', '星影書店', 80, 305, ['s19', 's21'], { areaId: 'area_violet', basePrice: 460, shopValue: 460 }),
    t('s21', 'SHOP', '夢見の雑貨屋', 80, 210, ['s20', 's22'], { areaId: 'area_violet', basePrice: 480, shopValue: 480 }),
    t('s22', 'SHOP', '紫水晶の館', 85, 115, ['s21', 's23'], { areaId: 'area_violet', basePrice: 500, shopValue: 500 }),
    // 上辺左→中央
    t('s23', 'STOCK', '王都証券取引所', 185, 80, ['s22', 's24']),
    t('s24', 'MONSTER', '北西の関門', 290, 80, ['s23', 's25'], { monsterTier: 1 }),
    t('s25', 'VACANT', '北の空き地', 395, 80, ['s24', 's0']),
    // 中央縦ライン (x=500)
    t('c0', 'CHANCE', '王都チャンス', 500, 175, ['s0', 'c1']),
    t('c1', 'SHOP', '大通りブティック', 500, 260, ['c0', 'c2'], { areaId: 'area_crown', basePrice: 520, shopValue: 520 }),
    t('c2', 'SHOP', '王立劇場', 500, 340, ['c1', 'c6', 'c7', 'c3'], { areaId: 'area_crown', basePrice: 560, shopValue: 560 }),
    t('c3', 'VACANT', '南の空き地', 500, 430, ['c2', 'c4']),
    t('c4', 'ARCANE_SHOP', '星詠みの魔導書屋', 500, 515, ['c3', 's13']),
    // 中央横ライン (y=340)
    t('c5', 'MONSTER', '西の迷宮', 210, 365, ['s19', 'c6'], { monsterTier: 2 }),
    t('c6', 'MARK', 'クラブの碑', 355, 340, ['c5', 'c2'], { mark: 'CLUB' }),
    t('c7', 'SHOP', '星天レストラン', 645, 340, ['c2', 'c8'], { areaId: 'area_crown', basePrice: 540, shopValue: 540 }),
    t('c8', 'SHOP', '黄金百貨店', 775, 340, ['c7', 'c9'], { areaId: 'area_crown', basePrice: 600, shopValue: 600 }),
    t('c9', 'CHANCE', '東の分岐広場', 835, 395, ['c8', 's7']),
  ],
};
