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

const X = (c: number) => 130 + c * 118;
const Y = (r: number) => 72 + r * 96;

// 第6マップ: 王家の双輪城 (29マス・1200x920)
// 参考画像「トロデーン城（8の字・中央7マス横ブリッジ型）」完全再現・連続分岐ゼロ・全距離>=96px
export const ROYAL_TWIN_RING_MAP: MapDefinition = {
  id: 'royal_twin_ring',
  name: '王家の双輪城',
  difficulty: '初級',
  description: '中央7マスの玉座回廊が上下リングを結ぶ29マスの王城！連続分岐がなく王道の周回を楽しめる。',
  diceMax: 6,
  baseSalary: 820,
  canvasWidth: 1200,
  canvasHeight: 920,
  recommendedTargetWorth: {
    SHORT: 11500,
    STANDARD: 17000,
    LONG: 26000,
  },
  areas: [
    { id: 'rtr_nw', name: '北西の庭園', color: '#22c55e', tileIds: ['l_u1', 't_nw1', 't_nw2'], labelX: X(1.8), labelY: Y(1.7) },
    { id: 'rtr_ne', name: '東翼の回廊', color: '#3b82f6', tileIds: ['t_ne1', 't_ne2', 'r_u2'], labelX: X(6.2), labelY: Y(1.7) },
    { id: 'rtr_mid', name: '王家の大橋', color: '#f97316', tileIds: ['m1', 'm2', 'm3', 'm4'], labelX: X(4), labelY: Y(3.1) },
    { id: 'rtr_sw', name: '西の市場通り', color: '#eab308', tileIds: ['l_d1', 'l_d2', 'b_sw'], labelX: X(1.8), labelY: Y(6.3) },
    { id: 'rtr_se', name: '南東の宝石街', color: '#a855f7', tileIds: ['b_se1', 'b_se2', 'r_d2'], labelX: X(6.2), labelY: Y(6.3) },
  ],
  tiles: [
    // 上辺5マス
    t('t_nw1', 'SHOP', '花園の茶屋', X(2), Y(0), ['t_spade', 't_nw2'], { areaId: 'rtr_nw', basePrice: 180, shopValue: 180 }),
    t('t_nw2', 'SHOP', '銀の噴水店', X(3), Y(0), ['t_nw1', 't_hol'], { areaId: 'rtr_nw', basePrice: 140, shopValue: 140 }),
    t('t_hol', 'HOLIDAY', '王妃の休憩所', X(4), Y(0), ['t_nw2', 't_ne1']),
    t('t_ne1', 'SHOP', '青空の書庫', X(5), Y(0), ['t_hol', 't_ne2'], { areaId: 'rtr_ne', basePrice: 160, shopValue: 160 }),
    t('t_ne2', 'SHOP', '星見のテラス', X(6), Y(0), ['t_ne1', 't_heart'], { areaId: 'rtr_ne', basePrice: 210, shopValue: 210 }),

    // 上斜め角（スペード・ハート）
    t('t_spade', 'MARK', 'スペードの門', X(1), Y(1), ['l_u1', 't_nw1'], { mark: 'SPADE' }),
    t('t_heart', 'MARK', 'ハートの門', X(7), Y(1), ['t_ne2', 'r_u1'], { mark: 'HEART' }),

    // 上側 左右縦2マスずつ
    t('l_u1', 'SHOP', '北西の宿屋', X(0), Y(2), ['l_u2', 't_spade'], { areaId: 'rtr_nw', basePrice: 120, shopValue: 120 }),
    t('l_u2', 'ARMORY', '騎士団の武具蔵', X(0), Y(3), ['mid_l', 'l_u1']),
    t('r_u1', 'ARCANE_SHOP', '王立魔法館', X(8), Y(2), ['t_heart', 'r_u2']),
    t('r_u2', 'SHOP', '星見の酒場', X(8), Y(3), ['r_u1', 'mid_r'], { areaId: 'rtr_ne', basePrice: 320, shopValue: 320 }),

    // 中央横ブリッジ7マス（左端宝箱・右端カジノが3方向分岐）
    t('mid_l', 'TREASURE', '西橋の宝箱', X(1), Y(4), ['l_u2', 'm1', 'l_d1']),
    t('m1', 'SHOP', '近衛兵の宿舎', X(2), Y(4), ['mid_l', 'm2'], { areaId: 'rtr_mid', basePrice: 200, shopValue: 200 }),
    t('m2', 'SHOP', '王室道具店', X(3), Y(4), ['m1', 'bank'], { areaId: 'rtr_mid', basePrice: 360, shopValue: 360 }),
    t('bank', 'BANK', '王城の銀行', X(4), Y(4), ['m2', 'm3']),
    t('m3', 'SHOP', '黄金の装飾店', X(5), Y(4), ['bank', 'm4'], { areaId: 'rtr_mid', basePrice: 190, shopValue: 190 }),
    t('m4', 'SHOP', '王家の大商会', X(6), Y(4), ['m3', 'mid_r'], { areaId: 'rtr_mid', basePrice: 470, shopValue: 470 }),
    t('mid_r', 'CASINO', '王宮カジノ', X(7), Y(4), ['m4', 'r_u2', 'r_d1']),

    // 下側 左右縦2マスずつ
    t('l_d1', 'SHOP', '南西の大商店', X(0), Y(5), ['mid_l', 'l_d2'], { areaId: 'rtr_sw', basePrice: 420, shopValue: 420 }),
    t('l_d2', 'SHOP', '西門のパン屋', X(0), Y(6), ['l_d1', 'b_dia'], { areaId: 'rtr_sw', basePrice: 160, shopValue: 160 }),
    t('r_d1', 'MONSTER', '地下牢の番人', X(8), Y(5), ['mid_r', 'r_d2'], { monsterTier: 1 }),
    t('r_d2', 'SHOP', '宮廷宝石店', X(8), Y(6), ['r_d1', 'b_club'], { areaId: 'rtr_se', basePrice: 520, shopValue: 520 }),

    // 下斜め角（ダイヤ・クラブ）
    t('b_dia', 'MARK', 'ダイヤの門', X(1), Y(7), ['l_d2', 'b_sw'], { mark: 'DIAMOND' }),
    t('b_club', 'MARK', 'クラブの門', X(7), Y(7), ['r_d2', 'b_se2'], { mark: 'CLUB' }),

    // 下辺5マス
    t('b_sw', 'SHOP', '旅人の道具屋', X(2), Y(8), ['b_dia', 'b_tr'], { areaId: 'rtr_sw', basePrice: 300, shopValue: 300 }),
    t('b_tr', 'TREASURE', '王室地下の秘宝庫', X(3), Y(8), ['b_sw', 'b_ch']),
    t('b_ch', 'CHANCE', '運命の広場', X(4), Y(8), ['b_tr', 'b_se1']),
    t('b_se1', 'SHOP', '翡翠の美術商', X(5), Y(8), ['b_ch', 'b_se2'], { areaId: 'rtr_se', basePrice: 340, shopValue: 340 }),
    t('b_se2', 'SHOP', '港通りの土産店', X(6), Y(8), ['b_se1', 'b_club'], { areaId: 'rtr_se', basePrice: 220, shopValue: 220 }),
  ],
};
