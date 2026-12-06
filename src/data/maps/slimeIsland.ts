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

const X = (c: number) => 95 + c * 102;
const Y = (r: number) => 90 + r * 98;

// スラバッカ島 (61マス・最大出目7・同色ワープ2対4マス・連続分岐ゼロ・全距離>=98px)
export const SLIME_ISLAND_MAP: MapDefinition = {
  id: 'slime_island',
  name: 'スラバッカ島',
  difficulty: '中級',
  description:
    'スライム型の外周（49マス）と中央のニッコリ顔ループ（12マス）を2対の同色ワープが結ぶ全61マスの南国マップ！',
  diceMax: 7,
  baseSalary: 1000,
  canvasWidth: 1640,
  canvasHeight: 1280,
  recommendedTargetWorth: {
    SHORT: 15000,
    STANDARD: 20000,
    LONG: 30000,
  },
  areas: [
    {
      id: 'sl_peak',
      name: 'とがり岬',
      color: '#a855f7',
      tileIds: ['s_190p', 's_320p', 's_230p', 's_490p'],
      labelX: X(7.0),
      labelY: Y(1.4),
    },
    {
      id: 'sl_pink',
      name: 'さくら浜',
      color: '#f472b6',
      tileIds: ['s_220k', 's_270k', 's_130k', 's_300k'],
      labelX: X(1.6),
      labelY: Y(3.6),
    },
    {
      id: 'sl_west_sea',
      name: '西サンゴ礁',
      color: '#06b6d4',
      tileIds: ['s_160c', 's_210c', 's_90c', 's_170c'],
      labelX: X(1.9),
      labelY: Y(8.1),
    },
    {
      id: 'sl_emerald',
      name: 'みどり岬',
      color: '#22c55e',
      tileIds: ['s_210g', 's_440g', 's_80g', 's_340g'],
      labelX: X(3.6),
      labelY: Y(11.4),
    },
    {
      id: 'sl_coral',
      name: 'ヤシの木通り',
      color: '#f97316',
      tileIds: ['s_140r', 's_110r', 's_170r', 's_120r'],
      labelX: X(7.0),
      labelY: Y(8.35),
    },
    {
      id: 'sl_sun',
      name: '南の貝殻浜',
      color: '#eab308',
      tileIds: ['s_120y_b', 's_270y_b', 's_230y_b', 's_190y_b'],
      labelX: X(10.5),
      labelY: Y(11.35),
    },
    {
      id: 'sl_east_sea',
      name: '東オーシャン',
      color: '#0ea5e9',
      tileIds: ['s_180c', 's_120c', 's_190c', 's_240c'],
      labelX: X(13.4),
      labelY: Y(8.0),
    },
    {
      id: 'sl_amber',
      name: 'ひまわり丘',
      color: '#ca8a04',
      tileIds: ['s_230y_t', 's_260y_t', 's_110y_t', 's_390y_t'],
      labelX: X(11.6),
      labelY: Y(3.1),
    },
    {
      id: 'sl_lagoon',
      name: 'ニコニコラグーン',
      color: '#10b981',
      tileIds: ['sf_260g', 'sf_170g', 'sf_420g', 'sf_380g'],
      labelX: X(7.5),
      labelY: Y(7.45),
    },
  ],
  tiles: [
    // ===== 外周スライムリング (49マス) =====
    t('s_top_pnk', 'WARP', '桃の扉(頂点)', X(7), Y(0), ['s_190p', 's_230p'], {
      warpTargetId: 'sf_in_pnk',
      warpColor: '#ec4899',
      warpLabel: '桃ワープ',
    }),
    t('s_230p', 'SHOP', '山頂ショップ', X(8), Y(1), ['s_top_pnk', 's_490p'], {
      areaId: 'sl_peak',
      basePrice: 230,
    }),
    t('s_490p', 'SHOP', 'スライム御殿', X(8), Y(2), ['s_230p', 's_arc'], {
      areaId: 'sl_peak',
      basePrice: 490,
    }),
    t('s_arc', 'ARCANE_SHOP', '岬の魔法屋', X(9), Y(3), ['s_490p', 's_230y_t']),
    t('s_230y_t', 'SHOP', 'レモン屋', X(10), Y(3), ['s_arc', 's_260y_t'], {
      areaId: 'sl_amber',
      basePrice: 230,
    }),
    t('s_260y_t', 'SHOP', 'バナナ茶屋', X(11), Y(4), ['s_230y_t', 's_110y_t'], {
      areaId: 'sl_amber',
      basePrice: 260,
    }),
    t('s_110y_t', 'SHOP', '南国果実店', X(12), Y(4), ['s_260y_t', 's_390y_t'], {
      areaId: 'sl_amber',
      basePrice: 110,
    }),
    t('s_390y_t', 'SHOP', '黄金パイン館', X(12), Y(5), ['s_110y_t', 's_club'], {
      areaId: 'sl_amber',
      basePrice: 390,
    }),
    t('s_club', 'MARK', 'ヤシのクラブ', X(13), Y(5), ['s_390y_t', 's_190c'], {
      mark: 'CLUB',
    }),
    t('s_190c', 'SHOP', '青の海の家', X(13), Y(6), ['s_club', 's_120c'], {
      areaId: 'sl_east_sea',
      basePrice: 190,
    }),
    t('s_120c', 'SHOP', '入江の小屋', X(13), Y(7), ['s_190c', 's_mon1', 's_180c'], {
      areaId: 'sl_east_sea',
      basePrice: 120,
    }),
    t('s_mon1', 'MONSTER', '暴れ魔獣', X(14), Y(7), ['s_120c', 's_240c'], {
      monsterTier: 2,
    }),
    t('s_240c', 'SHOP', 'マリンショップ', X(14), Y(8), ['s_mon1', 's_spade'], {
      areaId: 'sl_east_sea',
      basePrice: 240,
    }),
    t('s_180c', 'SHOP', '潮風のカフェ', X(12), Y(8), ['s_120c', 's_cas'], {
      areaId: 'sl_east_sea',
      basePrice: 180,
    }),
    t('s_spade', 'MARK', '波のスペード', X(13), Y(9), ['s_240c', 's_190y_b'], {
      mark: 'SPADE',
    }),
    t('s_190y_b', 'SHOP', '砂浜の宿', X(12), Y(10), ['s_spade', 's_230y_b'], {
      areaId: 'sl_sun',
      basePrice: 190,
    }),
    t('s_230y_b', 'SHOP', '太陽の雑貨店', X(11), Y(10), ['s_190y_b', 's_ch_br'], {
      areaId: 'sl_sun',
      basePrice: 230,
    }),
    t('s_ch_br', 'CHANCE', 'チャンス?東', X(10), Y(11), ['s_230y_b', 's_270y_b']),
    t('s_270y_b', 'SHOP', '貝殻ホテル', X(9), Y(11), ['s_ch_br', 's_120y_b'], {
      areaId: 'sl_sun',
      basePrice: 270,
    }),
    t('s_120y_b', 'SHOP', 'サンセットバー', X(8), Y(11), ['s_270y_b', 's_bot_cyn'], {
      areaId: 'sl_sun',
      basePrice: 120,
    }),
    t('s_bot_cyn', 'WARP', '水色の扉(南)', X(7), Y(11), ['s_120y_b', 's_340g'], {
      warpTargetId: 'sf_in_cyn',
      warpColor: '#06b6d4',
      warpLabel: '水ワープ',
    }),
    t('s_340g', 'SHOP', '楽園リゾート', X(6), Y(11), ['s_bot_cyn', 's_80g'], {
      areaId: 'sl_emerald',
      basePrice: 340,
    }),
    t('s_80g', 'SHOP', '草笛スタンド', X(5), Y(11), ['s_340g', 's_arm'], {
      areaId: 'sl_emerald',
      basePrice: 80,
    }),
    t('s_arm', 'ARMORY', '島民鍛冶屋', X(4), Y(11), ['s_80g', 's_440g']),
    t('s_440g', 'SHOP', '南国の別荘', X(3), Y(10), ['s_arm', 's_210g'], {
      areaId: 'sl_emerald',
      basePrice: 440,
    }),
    t('s_210g', 'SHOP', 'ハンモック店', X(2), Y(10), ['s_440g', 's_heart'], {
      areaId: 'sl_emerald',
      basePrice: 210,
    }),
    t('s_heart', 'MARK', '珊瑚のハート', X(1), Y(9), ['s_210g', 's_210c'], {
      mark: 'HEART',
    }),
    // 下部内周ブリッジ (銀行含む11マス)
    t('s_90c', 'SHOP', 'さざ波小屋', X(2), Y(7), ['s_star_l', 's_170c'], {
      areaId: 'sl_west_sea',
      basePrice: 90,
    }),
    t('s_170c', 'SHOP', '真珠の店', X(3), Y(8), ['s_90c', 's_ch_bl'], {
      areaId: 'sl_west_sea',
      basePrice: 170,
    }),
    t('s_ch_bl', 'CHANCE', 'チャンス?西', X(3), Y(9), ['s_170c', 's_140r']),
    t('s_140r', 'SHOP', 'ハイビスカス', X(4), Y(9), ['s_ch_bl', 's_mon2'], {
      areaId: 'sl_coral',
      basePrice: 140,
    }),
    t('s_mon2', 'MONSTER', '島スライム', X(5), Y(9), ['s_140r', 's_110r'], {
      monsterTier: 1,
    }),
    t('s_110r', 'SHOP', 'ヤシの実亭', X(6), Y(9), ['s_mon2', 's_bank'], {
      areaId: 'sl_coral',
      basePrice: 110,
    }),
    t('s_bank', 'BANK', 'スラバッカ銀行', X(7), Y(9), ['s_110r', 's_170r']),
    t('s_170r', 'SHOP', 'サンゴ茶屋', X(8), Y(9), ['s_bank', 's_ch_br2'], {
      areaId: 'sl_coral',
      basePrice: 170,
    }),
    t('s_ch_br2', 'CHANCE', 'ラッキー★東', X(9), Y(9), ['s_170r', 's_120r']),
    t('s_120r', 'SHOP', 'アロハ商店', X(10), Y(9), ['s_ch_br2', 's_cas'], {
      areaId: 'sl_coral',
      basePrice: 120,
    }),
    t('s_cas', 'CASINO', 'ビーチカジノ', X(11), Y(8), ['s_120r', 's_180c']),
    // 西外周 (11マス)
    t('s_210c', 'SHOP', 'ブルーラグーン', X(1), Y(8), ['s_heart', 's_star_l'], {
      areaId: 'sl_west_sea',
      basePrice: 210,
    }),
    t('s_star_l', 'CHANCE', 'ラッキー★西', X(1), Y(7), ['s_210c', 's_160c', 's_90c']),
    t('s_160c', 'SHOP', '珊瑚のお土産', X(1), Y(6), ['s_star_l', 's_dia'], {
      areaId: 'sl_west_sea',
      basePrice: 160,
    }),
    t('s_dia', 'MARK', '光輝のダイヤ', X(1), Y(5), ['s_160c', 's_220k'], {
      mark: 'DIAMOND',
    }),
    t('s_220k', 'SHOP', '花冠の店', X(2), Y(5), ['s_dia', 's_270k'], {
      areaId: 'sl_pink',
      basePrice: 220,
    }),
    t('s_270k', 'SHOP', 'さくらホテル', X(2), Y(4), ['s_220k', 's_130k'], {
      areaId: 'sl_pink',
      basePrice: 270,
    }),
    t('s_130k', 'SHOP', '貝殻パン屋', X(3), Y(4), ['s_270k', 's_300k'], {
      areaId: 'sl_pink',
      basePrice: 130,
    }),
    t('s_300k', 'SHOP', '桃色ヴィラ', X(4), Y(3), ['s_130k', 's_tre2'], {
      areaId: 'sl_pink',
      basePrice: 300,
    }),
    t('s_tre2', 'TREASURE', '崖上の宝箱', X(5), Y(3), ['s_300k', 's_320p']),
    t('s_320p', 'SHOP', '天空の茶屋', X(6), Y(2), ['s_tre2', 's_190p'], {
      areaId: 'sl_peak',
      basePrice: 320,
    }),
    t('s_190p', 'SHOP', 'スライム展望台', X(6), Y(1), ['s_320p', 's_top_pnk'], {
      areaId: 'sl_peak',
      basePrice: 190,
    }),

    // ===== 中央ニッコリ顔ループ (12マス) =====
    t('sf_in_pnk', 'WARP', '桃の扉(内海)', X(4), Y(6), ['sf_heart', 'sf_dia'], {
      warpTargetId: 's_top_pnk',
      warpColor: '#ec4899',
      warpLabel: '桃ワープ',
    }),
    t('sf_heart', 'MARK', '左目のハート', X(5), Y(5), ['sf_in_pnk', 'sf_vac'], {
      mark: 'HEART',
    }),
    t('sf_vac', 'VACANT', '中央の空き地', X(6), Y(5), ['sf_heart', 'sf_tre1']),
    t('sf_tre1', 'TREASURE', '笑顔の宝砲台', X(7), Y(6), ['sf_vac', 'sf_170g']),
    t('sf_170g', 'SHOP', 'ほほえみ亭', X(8), Y(6), ['sf_tre1', 'sf_420g'], {
      areaId: 'sl_lagoon',
      basePrice: 170,
    }),
    t('sf_420g', 'SHOP', '真珠御殿', X(9), Y(5), ['sf_170g', 'sf_club'], {
      areaId: 'sl_lagoon',
      basePrice: 420,
    }),
    t('sf_club', 'MARK', '右目のクラブ', X(10), Y(5), ['sf_420g', 'sf_in_cyn'], {
      mark: 'CLUB',
    }),
    t('sf_in_cyn', 'WARP', '水色の扉(内海)', X(11), Y(6), ['sf_club', 'sf_spade'], {
      warpTargetId: 's_bot_cyn',
      warpColor: '#06b6d4',
      warpLabel: '水ワープ',
    }),
    t('sf_spade', 'MARK', 'ほっぺのスペード', X(10), Y(7), ['sf_in_cyn', 'sf_380g'], {
      mark: 'SPADE',
    }),
    t('sf_380g', 'SHOP', 'エメラルド館', X(9), Y(7), ['sf_spade', 'sf_260g'], {
      areaId: 'sl_lagoon',
      basePrice: 380,
    }),
    t('sf_260g', 'SHOP', 'にっこり商店', X(6), Y(7), ['sf_380g', 'sf_dia'], {
      areaId: 'sl_lagoon',
      basePrice: 260,
    }),
    t('sf_dia', 'MARK', 'ほっぺのダイヤ', X(5), Y(7), ['sf_260g', 'sf_in_pnk'], {
      mark: 'DIAMOND',
    }),
  ],
};
