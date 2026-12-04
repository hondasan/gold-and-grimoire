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

// 第8マップ: 劇場都市アリア (28マス・1300x820)
// 参考画像「アレクサンドリア（大小∞リボン型・全28マス）」完全再現・連続分岐ゼロ・全距離>=97px
export const THEATER_ARIA_MAP: MapDefinition = {
  id: 'theater_aria',
  name: '劇場都市アリア',
  difficulty: '中級',
  description: '中央銀行を要に左右の大小リングが広がる28マスの∞都市！小ループ周回も大劇場独占も狙える。',
  diceMax: 6,
  baseSalary: 940,
  canvasWidth: 1300,
  canvasHeight: 820,
  recommendedTargetWorth: {
    SHORT: 14000,
    STANDARD: 20500,
    LONG: 31000,
  },
  areas: [
    { id: 'ta_west', name: '大通り', color: '#22c55e', tileIds: ['lw1', 'lw2', 'lw4'], labelX: 205, labelY: 410 },
    { id: 'ta_gate', name: '城門まえ', color: '#f97316', tileIds: ['g_ul', 'g_dl', 'g_ur', 'g_dr'], labelX: 430, labelY: 255 },
    { id: 'ta_north', name: '名門のさかば', color: '#3b82f6', tileIds: ['rn2', 'rn3', 'rn4'], labelX: 880, labelY: 185 },
    { id: 'ta_east', name: 'チケットうりば', color: '#a855f7', tileIds: ['re1', 're2', 're3'], labelX: 1030, labelY: 410 },
    { id: 'ta_south', name: '小げきじょう', color: '#eab308', tileIds: ['rs1', 'rs3', 'rs4'], labelX: 855, labelY: 635 },
  ],
  tiles: [
    // 中央交差点 BANK（唯一の4方向分岐）＋城門まえ4店 (5マス)
    t('bank', 'BANK', '城門の大銀行', 430, 410, ['g_ul', 'g_dl', 'g_ur', 'g_dr']),
    t('g_ul', 'SHOP', '城門北西の宿屋', 330, 315, ['bank', 'l_club'], { areaId: 'ta_gate', basePrice: 150, shopValue: 150 }),
    t('g_dl', 'SHOP', '城門南西の露店', 330, 505, ['bank', 'l_dia'], { areaId: 'ta_gate', basePrice: 120, shopValue: 120 }),
    t('g_ur', 'SHOP', '城門北東の老舗', 530, 315, ['bank', 'r_heart'], { areaId: 'ta_gate', basePrice: 300, shopValue: 300 }),
    t('g_dr', 'SHOP', '城門南東の商店', 530, 505, ['bank', 'r_spade'], { areaId: 'ta_gate', basePrice: 210, shopValue: 210 }),

    // 左側小ループ (7マス)
    t('l_club', 'MARK', 'クラブの広場', 240, 215, ['g_ul', 'lw1'], { mark: 'CLUB' }),
    t('lw1', 'SHOP', '大通り北の花屋', 135, 215, ['l_club', 'lw2'], { areaId: 'ta_west', basePrice: 180, shopValue: 180 }),
    t('lw2', 'SHOP', '大通りの中央店', 105, 315, ['lw1', 'l_ch'], { areaId: 'ta_west', basePrice: 290, shopValue: 290 }),
    t('l_ch', 'CHANCE', '街角の占い師', 105, 412, ['lw2', 'lw3']),
    t('lw3', 'ARMORY', '王都の鍛冶武具屋', 105, 510, ['l_ch', 'lw4']),
    t('lw4', 'SHOP', '石畳の大商会', 135, 610, ['lw3', 'l_dia'], { areaId: 'ta_west', basePrice: 350, shopValue: 350 }),
    t('l_dia', 'MARK', 'ダイヤの広場', 240, 610, ['lw4', 'g_dl'], { mark: 'DIAMOND' }),

    // 右側大ループ (16マス)
    t('r_heart', 'MARK', 'ハートの広場', 615, 215, ['g_ur', 'rn1'], { mark: 'HEART' }),
    t('rn1', 'TREASURE', '歌劇団の宝箱', 680, 118, ['r_heart', 'rn2']),
    t('rn2', 'SHOP', '名門酒場・本店', 795, 86, ['rn1', 'rn3'], { areaId: 'ta_north', basePrice: 380, shopValue: 380 }),
    t('rn3', 'SHOP', '星灯のビストロ', 912, 86, ['rn2', 'rn4'], { areaId: 'ta_north', basePrice: 180, shopValue: 180 }),
    t('rn4', 'SHOP', '裏通りのワイン蔵', 1025, 118, ['rn3', 'r_hol'], { areaId: 'ta_north', basePrice: 220, shopValue: 220 }),
    t('r_hol', 'HOLIDAY', '役者の楽屋口', 1115, 195, ['rn4', 're1']),
    t('re1', 'SHOP', '2等席売場', 1170, 290, ['r_hol', 're2'], { areaId: 'ta_east', basePrice: 270, shopValue: 270 }),
    t('re2', 'SHOP', '1等席売場', 1170, 388, ['re1', 're3'], { areaId: 'ta_east', basePrice: 390, shopValue: 390 }),
    t('re3', 'SHOP', 'VIP劇場特設売場', 1170, 486, ['re2', 're4'], { areaId: 'ta_east', basePrice: 540, shopValue: 540 }),
    t('re4', 'MONSTER', '舞台裏の魔獣', 1170, 584, ['re3', 'r_tr'], { monsterTier: 2 }),
    t('r_tr', 'TREASURE', '楽団長の秘宝', 1105, 675, ['re4', 'rs1']),
    t('rs1', 'SHOP', '音楽堂の本館', 1005, 725, ['r_tr', 'rs2'], { areaId: 'ta_south', basePrice: 350, shopValue: 350 }),
    t('rs2', 'CASINO', '劇場のカジノ', 895, 745, ['rs1', 'rs3']),
    t('rs3', 'SHOP', '人形劇の小屋', 785, 745, ['rs2', 'rs4'], { areaId: 'ta_south', basePrice: 280, shopValue: 280 }),
    t('rs4', 'SHOP', '王立オペラ座', 680, 705, ['rs3', 'r_spade'], { areaId: 'ta_south', basePrice: 420, shopValue: 420 }),
    t('r_spade', 'MARK', 'スペードの広場', 615, 608, ['rs4', 'g_dr'], { mark: 'SPADE' }),
  ],
};
