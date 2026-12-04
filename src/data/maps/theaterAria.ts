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

// 第8マップ: 劇場都市アリア (24マス・1200x780)
// 画像3「大小∞リボン型・中央BANK交差点」ベース。連続分岐ゼロ・全距離>=105px。
export const THEATER_ARIA_MAP: MapDefinition = {
  id: 'theater_aria',
  name: '劇場都市アリア',
  difficulty: '中級',
  description: '中央銀行から左右の大小リングへ広がる∞リボン都市！小ループで高速マーク周回も狙える。',
  diceMax: 6,
  baseSalary: 920,
  canvasWidth: 1200,
  canvasHeight: 780,
  recommendedTargetWorth: {
    SHORT: 13500,
    STANDARD: 20000,
    LONG: 30000,
  },
  areas: [
    { id: 'ta_west', name: '大通り', color: '#22c55e', tileIds: ['l_top', 'l_bot'], labelX: 250, labelY: 390 },
    { id: 'ta_gate', name: '城門まえ', color: '#f97316', tileIds: ['lw_u', 'lw_d', 'rw_u'], labelX: 465, labelY: 295 },
    { id: 'ta_north', name: '名門のさかば', color: '#3b82f6', tileIds: ['rt1', 'rt2'], labelX: 860, labelY: 195 },
    { id: 'ta_east', name: 'チケットうりば', color: '#a855f7', tileIds: ['rr1', 'rr2'], labelX: 965, labelY: 390 },
    { id: 'ta_south', name: '小げきじょう', color: '#eab308', tileIds: ['rb1', 'rb2'], labelX: 855, labelY: 590 },
  ],
  tiles: [
    // 中央交差点 BANK（唯一の4方向分岐点）
    t('bank', 'BANK', '城門の大銀行', 465, 390, ['lw_u', 'lw_d', 'rw_u', 'rw_d']),

    // 左側の小ループ
    t('lw_u', 'SHOP', '城門北の宿屋', 345, 275, ['bank', 'l_club'], { areaId: 'ta_gate', basePrice: 200, shopValue: 200 }),
    t('l_club', 'MARK', 'クラブの広場', 225, 195, ['lw_u', 'l_top'], { mark: 'CLUB' }),
    t('l_top', 'SHOP', '花の大通り店', 145, 295, ['l_club', 'l_mid'], { areaId: 'ta_west', basePrice: 280, shopValue: 280 }),
    t('l_mid', 'CHANCE', '街角の占い師', 145, 400, ['l_top', 'l_bot']),
    t('l_bot', 'SHOP', '石畳の老舗', 145, 505, ['l_mid', 'l_dia'], { areaId: 'ta_west', basePrice: 340, shopValue: 340 }),
    t('l_dia', 'MARK', 'ダイヤの広場', 225, 600, ['l_bot', 'lw_d'], { mark: 'DIAMOND' }),
    t('lw_d', 'SHOP', '城門南の道具屋', 345, 505, ['l_dia', 'bank'], { areaId: 'ta_gate', basePrice: 180, shopValue: 180 }),

    // 右側の大ループ
    t('rw_u', 'SHOP', '城門東のパン屋', 555, 300, ['bank', 'r_heart'], { areaId: 'ta_gate', basePrice: 300, shopValue: 300 }),
    t('r_heart', 'MARK', 'ハートの広場', 615, 205, ['rw_u', 'rt1'], { mark: 'HEART' }),
    t('rt1', 'SHOP', '名門酒場・月', 720, 135, ['r_heart', 'rt2'], { areaId: 'ta_north', basePrice: 360, shopValue: 360 }),
    t('rt2', 'SHOP', '星灯のビストロ', 850, 125, ['rt1', 'r_hol'], { areaId: 'ta_north', basePrice: 240, shopValue: 240 }),
    t('r_hol', 'HOLIDAY', '役者の楽屋口', 970, 165, ['rt2', 'rr1']),
    t('rr1', 'SHOP', '1等席売場', 1050, 260, ['r_hol', 'rr2'], { areaId: 'ta_east', basePrice: 390, shopValue: 390 }),
    t('rr2', 'SHOP', 'VIP劇場売場', 1075, 375, ['rr1', 'r_tr1'], { areaId: 'ta_east', basePrice: 480, shopValue: 480 }),
    t('r_tr1', 'TREASURE', '舞台裏の宝箱', 1060, 488, ['rr2', 'rb2']),
    t('rb2', 'SHOP', '人形劇の小屋', 998, 595, ['r_tr1', 'rb1'], { areaId: 'ta_south', basePrice: 280, shopValue: 280 }),
    t('rb1', 'SHOP', '歌劇の大ホール', 885, 655, ['rb2', 'r_cas'], { areaId: 'ta_south', basePrice: 380, shopValue: 380 }),
    t('r_cas', 'CASINO', '劇場のカジノ', 760, 645, ['rb1', 'r_spade']),
    t('r_spade', 'MARK', 'スペードの広場', 650, 585, ['r_cas', 'rw_d'], { mark: 'SPADE' }),
    t('rw_d', 'TREASURE', '楽団の秘宝', 575, 495, ['r_spade', 'bank']),
  ],
};
