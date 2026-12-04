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

const X = (c: number) => 135 + c * 115;
const Y = (r: number) => 95 + r * 103;

// 第9マップ: 黄金カジノ大劇場 (44マス・1420x1120)
// 参考画像「オラクルベリー（3連階段ループ・カジノ3箇所・全44マス）」完全再現・連続分岐ゼロ・全距離>=103px
export const ORACLE_CASINO_PALACE_MAP: MapDefinition = {
  id: 'oracle_casino_palace',
  name: '黄金カジノ大劇場',
  difficulty: '上級',
  description: '44マスの3連階段ループに3つのカジノを備えた究極の娯楽王国！証券所と各ルートを使いこなせ。',
  diceMax: 8,
  baseSalary: 1100,
  canvasWidth: 1420,
  canvasHeight: 1120,
  recommendedTargetWorth: {
    SHORT: 17000,
    STANDARD: 26000,
    LONG: 39000,
  },
  areas: [
    { id: 'ocp_tl', name: 'ひかえしつ', color: '#3b82f6', tileIds: ['t_1_0', 't_2_0', 't_0_1', 't_0_2'], labelX: X(1.5), labelY: Y(1.2) },
    { id: 'ocp_race', name: 'レースじょう', color: '#06b6d4', tileIds: ['t_1_3', 't_2_3', 't_3_2'], labelX: X(1.8), labelY: Y(2.2) },
    { id: 'ocp_stage', name: '黄金の大ぶたい', color: '#f97316', tileIds: ['t_4_3', 't_6_3', 't_7_4', 't_7_6'], labelX: X(5.5), labelY: Y(4.2) },
    { id: 'ocp_arena', name: 'かくとうじょう', color: '#22c55e', tileIds: ['t_3_5', 't_3_6', 't_4_7', 't_6_7'], labelX: X(5.0), labelY: Y(5.8) },
    { id: 'ocp_bar', name: '王宮さかば', color: '#a855f7', tileIds: ['t_7_2', 't_7_1', 't_9_1'], labelX: X(8.5), labelY: Y(2.2) },
    { id: 'ocp_slot', name: 'スロットおきば', color: '#ec4899', tileIds: ['t_10_2', 't_10_3', 't_10_4', 't_10_7', 't_10_8'], labelX: X(9.1), labelY: Y(5.0) },
    { id: 'ocp_ex', name: 'こうかんじょ', color: '#eab308', tileIds: ['t_7_9', 't_9_9'], labelX: X(8.5), labelY: Y(8.1) },
  ],
  tiles: [
    // 左上 4x4 小ループ (12マス)
    t('t_0_0', 'MARK', 'スペードの間', X(0), Y(0), ['t_0_1', 't_1_0'], { mark: 'SPADE' }),
    t('t_1_0', 'SHOP', '控え室の茶屋', X(1), Y(0), ['t_0_0', 't_2_0'], { areaId: 'ocp_tl', basePrice: 140, shopValue: 140 }),
    t('t_2_0', 'SHOP', '楽屋の休憩店', X(2), Y(0), ['t_1_0', 't_3_0'], { areaId: 'ocp_tl', basePrice: 290, shopValue: 290 }),
    t('t_3_0', 'HOLIDAY', '特別控え室', X(3), Y(0), ['t_2_0', 't_3_1']),
    t('t_0_1', 'SHOP', '北西の売店', X(0), Y(1), ['t_0_0', 't_0_2'], { areaId: 'ocp_tl', basePrice: 170, shopValue: 170 }),
    t('t_0_2', 'SHOP', '予想紙の露店', X(0), Y(2), ['t_0_1', 't_0_3'], { areaId: 'ocp_tl', basePrice: 200, shopValue: 200 }),
    t('t_0_3', 'CASINO', '西のレースカジノ', X(0), Y(3), ['t_0_2', 't_1_3']),
    t('t_1_3', 'SHOP', '一等観覧席', X(1), Y(3), ['t_0_3', 't_2_3'], { areaId: 'ocp_race', basePrice: 300, shopValue: 300 }),
    t('t_2_3', 'SHOP', '馬券の窓口', X(2), Y(3), ['t_1_3', 'j_left'], { areaId: 'ocp_race', basePrice: 180, shopValue: 180 }),
    t('t_3_1', 'ARMORY', '闘士の武具屋', X(3), Y(1), ['t_3_0', 't_3_2']),
    t('t_3_2', 'SHOP', '騎手の衣装屋', X(3), Y(2), ['t_3_1', 'j_left'], { areaId: 'ocp_race', basePrice: 250, shopValue: 250 }),
    t('j_left', 'CHANCE', '舞台袖のチャンス', X(3), Y(3), ['t_3_2', 't_2_3', 't_4_3', 't_3_4']),

    // 中央横ブリッジ (4マス)
    t('t_4_3', 'SHOP', '大舞台・西桟敷', X(4), Y(3), ['j_left', 'bank'], { areaId: 'ocp_stage', basePrice: 160, shopValue: 160 }),
    t('bank', 'BANK', 'カジノ宮殿の銀行', X(5), Y(3), ['t_4_3', 't_6_3']),
    t('t_6_3', 'SHOP', '大舞台・東桟敷', X(6), Y(3), ['bank', 'j_right'], { areaId: 'ocp_stage', basePrice: 260, shopValue: 260 }),
    t('j_right', 'STOCK', '大劇場証券所', X(7), Y(3), ['t_6_3', 't_7_2', 't_7_4']),

    // 中央下ループ (11マス)
    t('t_3_4', 'HOLIDAY', '選手控室', X(3), Y(4), ['j_left', 't_3_5']),
    t('t_3_5', 'SHOP', '格闘場・北口', X(3), Y(5), ['t_3_4', 't_3_6'], { areaId: 'ocp_arena', basePrice: 330, shopValue: 330 }),
    t('t_3_6', 'SHOP', '闘技場の大通り', X(3), Y(6), ['t_3_5', 't_3_7'], { areaId: 'ocp_arena', basePrice: 230, shopValue: 230 }),
    t('t_3_7', 'MARK', 'ハートのリング', X(3), Y(7), ['t_3_6', 't_4_7'], { mark: 'HEART' }),
    t('t_4_7', 'SHOP', '王者の闘技殿', X(4), Y(7), ['t_3_7', 't_5_7'], { areaId: 'ocp_arena', basePrice: 540, shopValue: 540 }),
    t('t_5_7', 'MONSTER', '闘技場の王者', X(5), Y(7), ['t_4_7', 't_6_7'], { monsterTier: 2 }),
    t('t_6_7', 'SHOP', '観戦スタンド東', X(6), Y(7), ['t_5_7', 'j_bot'], { areaId: 'ocp_arena', basePrice: 180, shopValue: 180 }),
    t('j_bot', 'CHANCE', '玉座下のチャンス', X(7), Y(7), ['t_6_7', 't_7_6', 't_7_8']),
    t('t_7_4', 'SHOP', '舞台袖の露店', X(7), Y(4), ['j_right', 't_7_5'], { areaId: 'ocp_stage', basePrice: 140, shopValue: 140 }),
    t('t_7_5', 'MARK', 'ダイヤの間', X(7), Y(5), ['t_7_4', 't_7_6'], { mark: 'DIAMOND' }),
    t('t_7_6', 'SHOP', '衣装の保管庫', X(7), Y(6), ['t_7_5', 'j_bot'], { areaId: 'ocp_stage', basePrice: 210, shopValue: 210 }),

    // 右縦長大ループ (17マス)
    t('t_7_2', 'SHOP', '貴賓のワイン庫', X(7), Y(2), ['j_right', 't_7_1'], { areaId: 'ocp_bar', basePrice: 190, shopValue: 190 }),
    t('t_7_1', 'SHOP', '黄金酒場・本店', X(7), Y(1), ['t_7_2', 't_8_1'], { areaId: 'ocp_bar', basePrice: 340, shopValue: 340 }),
    t('t_8_1', 'ARCANE_SHOP', '魔導カジノ魔法屋', X(8), Y(1), ['t_7_1', 't_9_1']),
    t('t_9_1', 'SHOP', 'VIPラウンジバー', X(9), Y(1), ['t_8_1', 't_10_1'], { areaId: 'ocp_bar', basePrice: 260, shopValue: 260 }),
    t('t_10_1', 'CASINO', '北東VIPカジノ', X(10), Y(1), ['t_9_1', 't_10_2']),
    t('t_10_2', 'SHOP', 'スロット特設席', X(10), Y(2), ['t_10_1', 't_10_3'], { areaId: 'ocp_slot', basePrice: 240, shopValue: 240 }),
    t('t_10_3', 'SHOP', 'ジャックポット店', X(10), Y(3), ['t_10_2', 't_10_4'], { areaId: 'ocp_slot', basePrice: 300, shopValue: 300 }),
    t('t_10_4', 'SHOP', '大当たりの回廊', X(10), Y(4), ['t_10_3', 't_10_5'], { areaId: 'ocp_slot', basePrice: 290, shopValue: 290 }),
    t('t_10_5', 'MARK', 'クラブの廊下', X(10), Y(5), ['t_10_4', 't_10_6'], { mark: 'CLUB' }),
    t('t_10_6', 'TREASURE', '特賞セール宝箱', X(10), Y(6), ['t_10_5', 't_10_7']),
    t('t_10_7', 'SHOP', '景品カウンター', X(10), Y(7), ['t_10_6', 't_10_8'], { areaId: 'ocp_slot', basePrice: 190, shopValue: 190 }),
    t('t_10_8', 'SHOP', '金貨の両替屋', X(10), Y(8), ['t_10_7', 't_10_9'], { areaId: 'ocp_slot', basePrice: 330, shopValue: 330 }),
    t('t_10_9', 'CASINO', '南東ロイヤルカジノ', X(10), Y(9), ['t_10_8', 't_9_9']),
    t('t_7_8', 'TREASURE', '交換所の秘宝箱', X(7), Y(8), ['j_bot', 't_7_9']),
    t('t_7_9', 'SHOP', '交換所・西窓口', X(7), Y(9), ['t_7_8', 't_8_9'], { areaId: 'ocp_ex', basePrice: 150, shopValue: 150 }),
    t('t_8_9', 'MONSTER', '黄金宮の守護竜', X(8), Y(9), ['t_7_9', 't_9_9'], { monsterTier: 3 }),
    t('t_9_9', 'SHOP', '黄金交換所・本店', X(9), Y(9), ['t_8_9', 't_10_9'], { areaId: 'ocp_ex', basePrice: 400, shopValue: 400 }),
  ],
};
