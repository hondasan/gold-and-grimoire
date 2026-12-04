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

const X = (c: number) => 160 + c * 115;
const Y = (r: number) => 76 + r * 97;

// 第7マップ: 潮風の海賊砦 (40マス・1240x1320)
// 参考画像「タイクーン城（Y字しずく型・全40マス）」完全再現・連続分岐ゼロ・全距離>=97px
export const PIRATE_WIND_FORT_MAP: MapDefinition = {
  id: 'pirate_wind_fort',
  name: '潮風の海賊砦',
  difficulty: '中級',
  description: '40マスの広大なY字しずく型大砦！中央銀行から海の運河と海賊アジトへ分岐し戦略性が抜群。',
  diceMax: 6,
  baseSalary: 950,
  canvasWidth: 1240,
  canvasHeight: 1320,
  recommendedTargetWorth: {
    SHORT: 14000,
    STANDARD: 21000,
    LONG: 32000,
  },
  areas: [
    { id: 'pwf_ul', name: '潮風の運河', color: '#3b82f6', tileIds: ['ul1', 'ul2', 'l_junc', 'l1'], labelX: X(1.6), labelY: Y(1.9) },
    { id: 'pwf_ur', name: '風の神殿塔', color: '#ec4899', tileIds: ['ur1', 'ur2', 'r_junc', 'r2', 'r4'], labelX: X(6.5), labelY: Y(1.9) },
    { id: 'pwf_in', name: '風の聖域', color: '#f97316', tileIds: ['in_l2', 'in_l3', 'in_r2', 'in_r3'], labelX: X(4), labelY: Y(4.3) },
    { id: 'pwf_bl', name: '船のはかば', color: '#eab308', tileIds: ['l3', 'l4', 'bl1', 'bl2'], labelX: X(1.7), labelY: Y(8.6) },
    { id: 'pwf_br', name: '北の山の砦', color: '#a855f7', tileIds: ['r6', 'r7', 'br2', 'br3'], labelX: X(6.3), labelY: Y(8.6) },
    { id: 'pwf_stem', name: '海賊のアジト', color: '#22c55e', tileIds: ['stem1', 'stem2', 'stem4'], labelX: X(4.9), labelY: Y(8.1) },
  ],
  tiles: [
    // 上アーチ (7マス)
    t('top_spade', 'MARK', 'スペードの岬', X(4), Y(0), ['ul1', 'ur1'], { mark: 'SPADE' }),
    t('ul1', 'SHOP', '潮見の大灯台', X(3), Y(0), ['top_spade', 'ul2'], { areaId: 'pwf_ul', basePrice: 440, shopValue: 440 }),
    t('ul2', 'SHOP', '運河の交易所', X(2), Y(1), ['ul1', 'l_junc'], { areaId: 'pwf_ul', basePrice: 170, shopValue: 170 }),
    t('l_junc', 'SHOP', '水門の波止場', X(1), Y(2), ['ul2', 'l1', 'in_l1'], { areaId: 'pwf_ul', basePrice: 270, shopValue: 270 }),
    t('ur1', 'SHOP', '神殿の階段店', X(5), Y(0), ['top_spade', 'ur2'], { areaId: 'pwf_ur', basePrice: 250, shopValue: 250 }),
    t('ur2', 'SHOP', '風車の見張り台', X(6), Y(1), ['ur1', 'r_junc'], { areaId: 'pwf_ur', basePrice: 350, shopValue: 350 }),
    t('r_junc', 'SHOP', '東風の展望店', X(7), Y(2), ['ur2', 'r1', 'in_r1'], { areaId: 'pwf_ur', basePrice: 200, shopValue: 200 }),

    // 左外周縦 (7マス)
    t('l1', 'SHOP', '船大工の工房', X(0), Y(3), ['l_junc', 'l2'], { areaId: 'pwf_ul', basePrice: 290, shopValue: 290 }),
    t('l2', 'ARMORY', '海賊の鍛冶武具屋', X(0), Y(4), ['l1', 'l_heart']),
    t('l_heart', 'MARK', 'ハートの桟橋', X(0), Y(5), ['l2', 'l3'], { mark: 'HEART' }),
    t('l3', 'SHOP', '難破船の酒場', X(0), Y(6), ['l_heart', 'l4'], { areaId: 'pwf_bl', basePrice: 300, shopValue: 300 }),
    t('l4', 'SHOP', '黄金船長の間', X(0), Y(7), ['l3', 'l5'], { areaId: 'pwf_bl', basePrice: 540, shopValue: 540 }),
    t('l5', 'MONSTER', '深海の海竜', X(0), Y(8), ['l4', 'l_hol'], { monsterTier: 2 }),
    t('l_hol', 'HOLIDAY', '入江の宿屋', X(0), Y(9), ['l5', 'bl1']),

    // 左下カーブ (3マス)
    t('bl1', 'SHOP', '霧の貨物倉', X(1), Y(10), ['l_hol', 'bl2'], { areaId: 'pwf_bl', basePrice: 380, shopValue: 380 }),
    t('bl2', 'SHOP', '砂浜のよろず屋', X(2), Y(11), ['bl1', 'bl3'], { areaId: 'pwf_bl', basePrice: 220, shopValue: 220 }),
    t('bl3', 'TREASURE', '沈没船の秘宝箱', X(3), Y(12), ['bl2', 'bot_dia']),

    // 右外周縦 (7マス)
    t('r1', 'CHANCE', '竜巻の占い場', X(8), Y(3), ['r_junc', 'r2']),
    t('r2', 'SHOP', '風の旅籠', X(8), Y(4), ['r1', 'r3'], { areaId: 'pwf_ur', basePrice: 150, shopValue: 150 }),
    t('r3', 'ARCANE_SHOP', '星詠みの魔法店', X(8), Y(5), ['r2', 'r4']),
    t('r4', 'SHOP', '天空の酒場', X(8), Y(6), ['r3', 'r_club'], { areaId: 'pwf_ur', basePrice: 300, shopValue: 300 }),
    t('r_club', 'MARK', 'クラブの岩礁', X(8), Y(7), ['r4', 'r6'], { mark: 'CLUB' }),
    t('r6', 'SHOP', '岩山の露店', X(8), Y(8), ['r_club', 'r7'], { areaId: 'pwf_br', basePrice: 160, shopValue: 160 }),
    t('r7', 'SHOP', '北の山の宝石商', X(8), Y(9), ['r6', 'br1'], { areaId: 'pwf_br', basePrice: 410, shopValue: 410 }),

    // 右下カーブ (3マス)
    t('br1', 'MONSTER', '岩礁の魔獣', X(7), Y(10), ['r7', 'br2'], { monsterTier: 2 }),
    t('br2', 'SHOP', '山麓の武器商人', X(6), Y(11), ['br1', 'br3'], { areaId: 'pwf_br', basePrice: 210, shopValue: 210 }),
    t('br3', 'SHOP', '海辺の交換所', X(5), Y(12), ['br2', 'bot_dia'], { areaId: 'pwf_br', basePrice: 260, shopValue: 260 }),

    // 下中央 (1マス・3方向分岐)
    t('bot_dia', 'MARK', 'ダイヤの南岬', X(4), Y(12), ['bl3', 'br3', 'stem_cas'], { mark: 'DIAMOND' }),

    // 内部V字左アーム (3マス)
    t('in_l1', 'TREASURE', '風穴の宝箱', 390, 367, ['l_junc', 'in_l2']),
    t('in_l2', 'SHOP', '翼の商店', 448, 464, ['in_l1', 'in_l3'], { areaId: 'pwf_in', basePrice: 230, shopValue: 230 }),
    t('in_l3', 'SHOP', '回廊のパン屋', 516, 561, ['in_l2', 'bank'], { areaId: 'pwf_in', basePrice: 150, shopValue: 150 }),

    // 内部V字右アーム (3マス)
    t('in_r1', 'HOLIDAY', '天空の休息所', 850, 367, ['r_junc', 'in_r2']),
    t('in_r2', 'SHOP', '雲海の茶屋', 792, 464, ['in_r1', 'in_r3'], { areaId: 'pwf_in', basePrice: 140, shopValue: 140 }),
    t('in_r3', 'SHOP', '神殿門前の店', 724, 561, ['in_r2', 'bank'], { areaId: 'pwf_in', basePrice: 210, shopValue: 210 }),

    // 中央縦幹 (6マス)
    t('bank', 'BANK', '海賊砦の銀行', X(4), Y(6), ['in_l3', 'in_r3', 'stem1']),
    t('stem1', 'SHOP', '海賊の宝物殿', X(4), Y(7), ['bank', 'stem2'], { areaId: 'pwf_stem', basePrice: 320, shopValue: 320 }),
    t('stem2', 'SHOP', '闇市の酒蔵', X(4), Y(8), ['stem1', 'stem3'], { areaId: 'pwf_stem', basePrice: 180, shopValue: 180 }),
    t('stem3', 'STOCK', '海賊船団証券所', X(4), Y(9), ['stem2', 'stem4']),
    t('stem4', 'SHOP', '大船長の宝庫', X(4), Y(10), ['stem3', 'stem_cas'], { areaId: 'pwf_stem', basePrice: 260, shopValue: 260 }),
    t('stem_cas', 'CASINO', '海賊王のカジノ', X(4), Y(11), ['stem4', 'bot_dia']),
  ],
};
