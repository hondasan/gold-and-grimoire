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

const X = (c: number) => 110 + c * 110;
const Y = (r: number) => 100 + r * 100;

// リボン・サーキット (34マス・最大出目6・ワープなし・連続分岐ゼロ・全距離>=100px)
export const RIBBON_CIRCUIT_MAP: MapDefinition = {
  id: 'ribbon_circuit',
  name: 'リボン・サーキット',
  difficulty: '初級',
  description:
    '西・中央・東の3つの美しいリボンループが2つの交差点で繋がる全34マスの軽快サーキット！周回テンポ抜群の爽快マップ。',
  diceMax: 6,
  baseSalary: 850,
  canvasWidth: 1540,
  canvasHeight: 800,
  recommendedTargetWorth: {
    SHORT: 12000,
    STANDARD: 16000,
    LONG: 24000,
  },
  areas: [
    {
      id: 'rc_ruby',
      name: 'ルビーウィング',
      color: '#ef4444',
      tileIds: ['r_260r', 'r_180r', 'r_100r', 'r_190r'],
      labelX: X(1.0),
      labelY: Y(1.5),
    },
    {
      id: 'rc_aqua',
      name: 'アクアウィング',
      color: '#06b6d4',
      tileIds: ['r_110c', 'r_250c', 'r_270c', 'r_380c'],
      labelX: X(1.0),
      labelY: Y(4.5),
    },
    {
      id: 'rc_sun',
      name: 'サンフラワー',
      color: '#eab308',
      tileIds: ['r_190y', 'r_370y', 'r_280y', 'r_170y'],
      labelX: X(6.0),
      labelY: Y(2.2),
    },
    {
      id: 'rc_leaf',
      name: 'エメラルド',
      color: '#22c55e',
      tileIds: ['r_290g1', 'r_240g', 'r_90g', 'r_290g2'],
      labelX: X(6.0),
      labelY: Y(3.8),
    },
    {
      id: 'rc_sky',
      name: 'スカイウィング',
      color: '#0ea5e9',
      tileIds: ['r_550c', 'r_330c', 'r_270c2', 'r_140c'],
      labelX: X(11.0),
      labelY: Y(1.5),
    },
    {
      id: 'rc_rose',
      name: 'ローズウィング',
      color: '#f472b6',
      tileIds: ['r_160k', 'r_200k', 'r_260k', 'r_300k'],
      labelX: X(11.0),
      labelY: Y(4.5),
    },
  ],
  tiles: [
    // ===== 左ウイング (11マス) =====
    t('r_ch_lt', 'CHANCE', '西ゲート?', X(1), Y(0), ['r_260r', 'r_100r']),
    t('r_260r', 'SHOP', '赤のリボン屋', X(0), Y(1), ['r_ch_lt', 'r_180r'], {
      areaId: 'rc_ruby',
      basePrice: 260,
    }),
    t('r_180r', 'SHOP', 'ルビー洋菓子', X(0), Y(2), ['r_260r', 'r_bank'], {
      areaId: 'rc_ruby',
      basePrice: 180,
    }),
    t('r_bank', 'BANK', 'リボン銀行', X(0), Y(3), ['r_180r', 'r_110c']),
    t('r_110c', 'SHOP', 'しずく屋', X(0), Y(4), ['r_bank', 'r_250c'], {
      areaId: 'rc_aqua',
      basePrice: 110,
    }),
    t('r_250c', 'SHOP', '水色カフェ', X(0), Y(5), ['r_110c', 'r_tre1'], {
      areaId: 'rc_aqua',
      basePrice: 250,
    }),
    t('r_tre1', 'TREASURE', '西の休息宝箱', X(1), Y(6), ['r_250c', 'r_380c']),
    t('r_100r', 'SHOP', 'いちご堂', X(2), Y(1), ['r_ch_lt', 'r_190r'], {
      areaId: 'rc_ruby',
      basePrice: 100,
    }),
    t('r_190r', 'SHOP', 'バラのブティック', X(2), Y(2), ['r_100r', 'r_star'], {
      areaId: 'rc_ruby',
      basePrice: 190,
    }),
    t('r_270c', 'SHOP', 'サファイア館', X(2), Y(4), ['r_star', 'r_380c'], {
      areaId: 'rc_aqua',
      basePrice: 270,
    }),
    t('r_380c', 'SHOP', '水晶の大店', X(2), Y(5), ['r_270c', 'r_tre1'], {
      areaId: 'rc_aqua',
      basePrice: 380,
    }),

    // ===== 左ジャンクション (1マス・分岐4) =====
    t('r_star', 'CHANCE', 'ラッキー★', X(3), Y(3), ['r_190r', 'r_270c', 'r_190y', 'r_290g1']),

    // ===== 中央ループ (10マス) =====
    t('r_190y', 'SHOP', 'たんぽぽ店', X(4), Y(2), ['r_star', 'r_370y'], {
      areaId: 'rc_sun',
      basePrice: 190,
    }),
    t('r_370y', 'SHOP', '黄金レース場', X(5), Y(1), ['r_190y', 'r_spade'], {
      areaId: 'rc_sun',
      basePrice: 370,
    }),
    t('r_spade', 'MARK', '中央のスペード', X(6), Y(1), ['r_370y', 'r_280y'], {
      mark: 'SPADE',
    }),
    t('r_280y', 'SHOP', 'マリーゴールド', X(7), Y(1), ['r_spade', 'r_170y'], {
      areaId: 'rc_sun',
      basePrice: 280,
    }),
    t('r_170y', 'SHOP', 'はちみつ屋', X(8), Y(2), ['r_280y', 'r_tre2'], {
      areaId: 'rc_sun',
      basePrice: 170,
    }),
    t('r_290g1', 'SHOP', '若葉の亭', X(4), Y(4), ['r_star', 'r_240g'], {
      areaId: 'rc_leaf',
      basePrice: 290,
    }),
    t('r_240g', 'SHOP', '森の噴水', X(5), Y(5), ['r_290g1', 'r_heart'], {
      areaId: 'rc_leaf',
      basePrice: 240,
    }),
    t('r_heart', 'MARK', '中央のハート', X(6), Y(5), ['r_240g', 'r_90g'], {
      mark: 'HEART',
    }),
    t('r_90g', 'SHOP', 'ミント屋', X(7), Y(5), ['r_heart', 'r_290g2'], {
      areaId: 'rc_leaf',
      basePrice: 90,
    }),
    t('r_290g2', 'SHOP', '新緑ガーデン', X(8), Y(4), ['r_90g', 'r_tre2'], {
      areaId: 'rc_leaf',
      basePrice: 290,
    }),

    // ===== 右ジャンクション (1マス・分岐4) =====
    t('r_tre2', 'TREASURE', '幸運の宝箱', X(9), Y(3), ['r_170y', 'r_290g2', 'r_330c', 'r_160k']),

    // ===== 右ウイング (11マス) =====
    t('r_dia', 'MARK', '東のダイヤ', X(11), Y(0), ['r_550c', 'r_270c2'], {
      mark: 'DIAMOND',
    }),
    t('r_550c', 'SHOP', 'プレミアム館', X(10), Y(1), ['r_dia', 'r_330c'], {
      areaId: 'rc_sky',
      basePrice: 550,
    }),
    t('r_330c', 'SHOP', 'そら色ホテル', X(10), Y(2), ['r_550c', 'r_tre2'], {
      areaId: 'rc_sky',
      basePrice: 330,
    }),
    t('r_270c2', 'SHOP', '青空ショップ', X(12), Y(1), ['r_dia', 'r_140c'], {
      areaId: 'rc_sky',
      basePrice: 270,
    }),
    t('r_140c', 'SHOP', '風のテラス', X(12), Y(2), ['r_270c2', 'r_cas'], {
      areaId: 'rc_sky',
      basePrice: 140,
    }),
    t('r_cas', 'CASINO', 'サーキットカジノ', X(12), Y(3), ['r_140c', 'r_260k']),
    t('r_160k', 'SHOP', '桃のスイーツ', X(10), Y(4), ['r_tre2', 'r_200k'], {
      areaId: 'rc_rose',
      basePrice: 160,
    }),
    t('r_200k', 'SHOP', 'チューリップ堂', X(10), Y(5), ['r_160k', 'r_club'], {
      areaId: 'rc_rose',
      basePrice: 200,
    }),
    t('r_club', 'MARK', '東のクラブ', X(11), Y(6), ['r_200k', 'r_300k'], {
      mark: 'CLUB',
    }),
    t('r_300k', 'SHOP', 'ローズパレス', X(12), Y(5), ['r_club', 'r_260k'], {
      areaId: 'rc_rose',
      basePrice: 300,
    }),
    t('r_260k', 'SHOP', '桜の花屋', X(12), Y(4), ['r_300k', 'r_cas'], {
      areaId: 'rc_rose',
      basePrice: 260,
    }),
  ],
};
