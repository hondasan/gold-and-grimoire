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

// 第9マップ: 黄金カジノ大劇場 (27マス・1200x780)
// 画像4「3連階段ループ・カジノ3箇所型」ベース。連続分岐ゼロ・全距離>=110px。
export const ORACLE_CASINO_PALACE_MAP: MapDefinition = {
  id: 'oracle_casino_palace',
  name: '黄金カジノ大劇場',
  difficulty: '上級',
  description: '3つのリングが階段状に連なり、カジノを3箇所も備えた究極の娯楽王国！証券所も活用せよ。',
  diceMax: 8,
  baseSalary: 1050,
  canvasWidth: 1200,
  canvasHeight: 780,
  recommendedTargetWorth: {
    SHORT: 15500,
    STANDARD: 23500,
    LONG: 36000,
  },
  areas: [
    { id: 'ocp_tl', name: 'ひかえしつ', color: '#3b82f6', tileIds: ['tl_1', 'tl_r1', 'tl_l1'], labelX: 270, labelY: 225 },
    { id: 'ocp_stage', name: '黄金の大ぶたい', color: '#f97316', tileIds: ['mid_s1', 'mid_s2'], labelX: 630, labelY: 265 },
    { id: 'ocp_arena', name: 'かくとうじょう', color: '#22c55e', tileIds: ['mid_l1', 'mid_b0', 'mid_b2'], labelX: 560, labelY: 485 },
    { id: 'ocp_bar', name: '王宮さかば', color: '#a855f7', tileIds: ['rt_tl', 'rt_l1'], labelX: 775, labelY: 165 },
    { id: 'ocp_slot', name: 'スロットおきば', color: '#ec4899', tileIds: ['rr1', 'rr2', 'rr3', 'rb_b1'], labelX: 955, labelY: 400 },
  ],
  tiles: [
    // 左上小ループ
    t('tl_spade', 'MARK', 'スペードの間', 140, 115, ['tl_l1', 'tl_1'], { mark: 'SPADE' }),
    t('tl_1', 'SHOP', '楽屋の休憩店', 270, 115, ['tl_spade', 'tl_2'], { areaId: 'ocp_tl', basePrice: 290, shopValue: 290 }),
    t('tl_2', 'TREASURE', '楽屋の秘宝箱', 400, 115, ['tl_1', 'tl_r1']),
    t('tl_r1', 'SHOP', '衣装の仕立て屋', 400, 225, ['tl_2', 'j_left'], { areaId: 'ocp_tl', basePrice: 250, shopValue: 250 }),
    t('j_left', 'CHANCE', '舞台袖のチャンス', 400, 335, ['tl_r1', 'tl_b1', 'mid_s1', 'mid_l1']),
    t('tl_b1', 'ARMORY', '闘士の武具屋', 270, 335, ['j_left', 'tl_cas1']),
    t('tl_cas1', 'CASINO', '西のダイスカジノ', 140, 335, ['tl_b1', 'tl_l1']),
    t('tl_l1', 'SHOP', 'レース場売店', 140, 225, ['tl_cas1', 'tl_spade'], { areaId: 'ocp_tl', basePrice: 210, shopValue: 210 }),

    // 中央中ループ（横ライン + 下辺）
    t('mid_s1', 'SHOP', '大舞台・西桟敷', 515, 335, ['j_left', 'bank'], { areaId: 'ocp_stage', basePrice: 260, shopValue: 260 }),
    t('bank', 'BANK', 'カジノ宮殿の銀行', 630, 335, ['mid_s1', 'mid_s2']),
    t('mid_s2', 'SHOP', '大舞台・東桟敷', 745, 335, ['bank', 'j_right'], { areaId: 'ocp_stage', basePrice: 280, shopValue: 280 }),
    t('j_right', 'STOCK', '大劇場証券所', 860, 335, ['mid_s2', 'rt_l1', 'mid_r1']),

    t('mid_l1', 'SHOP', '格闘場・北口', 400, 455, ['j_left', 'mid_heart'], { areaId: 'ocp_arena', basePrice: 330, shopValue: 330 }),
    t('mid_heart', 'MARK', 'ハートのリング', 400, 575, ['mid_l1', 'mid_b0'], { mark: 'HEART' }),
    t('mid_b0', 'SHOP', '賭け闘技場', 515, 575, ['mid_heart', 'mid_b1'], { areaId: 'ocp_arena', basePrice: 420, shopValue: 420 }),
    t('mid_b1', 'MONSTER', '闘技場の強敵', 630, 575, ['mid_b0', 'mid_b2'], { monsterTier: 2 }),
    t('mid_b2', 'SHOP', '賞金交換所', 745, 575, ['mid_b1', 'j_bot'], { areaId: 'ocp_arena', basePrice: 240, shopValue: 240 }),
    t('j_bot', 'TREASURE', '玉座下の宝箱', 860, 575, ['mid_b2', 'mid_r1', 'rb_b1']),
    t('mid_r1', 'MARK', 'ダイヤの間', 860, 455, ['j_right', 'j_bot'], { mark: 'DIAMOND' }),

    // 右縦長大ループ
    t('rt_l1', 'SHOP', '貴賓のワイン庫', 860, 222, ['j_right', 'rt_tl'], { areaId: 'ocp_bar', basePrice: 310, shopValue: 310 }),
    t('rt_tl', 'SHOP', '黄金酒場本店', 860, 112, ['rt_l1', 'rt_cas2'], { areaId: 'ocp_bar', basePrice: 350, shopValue: 350 }),
    t('rt_cas2', 'CASINO', '北東VIPカジノ', 1045, 112, ['rt_tl', 'rr1']),
    t('rr1', 'SHOP', 'スロット特設席', 1045, 226, ['rt_cas2', 'rr2'], { areaId: 'ocp_slot', basePrice: 290, shopValue: 290 }),
    t('rr2', 'SHOP', 'ジャックポット店', 1045, 340, ['rr1', 'rr_club'], { areaId: 'ocp_slot', basePrice: 330, shopValue: 330 }),
    t('rr_club', 'MARK', 'クラブの廊下', 1045, 454, ['rr2', 'rr3'], { mark: 'CLUB' }),
    t('rr3', 'SHOP', '金貨の両替屋', 1045, 568, ['rr_club', 'rb_cas3'], { areaId: 'ocp_slot', basePrice: 380, shopValue: 380 }),
    t('rb_cas3', 'CASINO', '南東ロイヤルカジノ', 1045, 682, ['rr3', 'rb_b1']),
    t('rb_b1', 'SHOP', '大劇場記念館', 860, 682, ['rb_cas3', 'j_bot'], { areaId: 'ocp_slot', basePrice: 450, shopValue: 450 }),
  ],
};
