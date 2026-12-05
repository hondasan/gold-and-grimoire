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

const X = (c: number) => 110 + c * 108;
const Y = (r: number) => 86 + r * 98;

// 第7マップ: 伝説の島・アレフガルド (69マス・1680x1260)
// ハート型外周61マス＋中央孤島「りゅうおうの城」8マス（一対一ワープ接続・連続分岐ゼロ・全距離>=98px）
export const ALEFGARD_MAP: MapDefinition = {
  id: 'alefgard',
  name: '伝説の島・アレフガルド',
  difficulty: '上級',
  description:
    '中央の孤島「りゅうおうの城」へは一対一の旅の扉にピッタリ止まった時だけ突入可能！高額店・宝箱2・Tier3強敵2が待ち受ける伝説の大冒険マップ。',
  diceMax: 8,
  baseSalary: 1200,
  canvasWidth: 1680,
  canvasHeight: 1260,
  recommendedTargetWorth: {
    SHORT: 16000,
    STANDARD: 22000,
    LONG: 34000,
  },
  areas: [
    {
      id: 'alef_roto',
      name: 'ロトのどうくつ',
      color: '#ec4899',
      tileIds: ['r0_2', 'r0_3', 'r0_4', 'r0_5'],
      labelX: X(3.5),
      labelY: Y(0.95),
    },
    {
      id: 'alef_garai',
      name: 'ガライ',
      color: '#10b981',
      tileIds: ['r2_1', 'r3_1', 'r4_1', 'r5_1'],
      labelX: X(0.35),
      labelY: Y(3.5),
    },
    {
      id: 'alef_tantegel',
      name: 'ラダトーム',
      color: '#f97316',
      tileIds: ['r2_6', 'r3_5', 'r5_3', 'r6_3'],
      labelX: X(4.4),
      labelY: Y(2.9),
    },
    {
      id: 'alef_domdora',
      name: 'ドムドーラ',
      color: '#3b82f6',
      tileIds: ['r7_1', 'r8_0', 'r9_0', 'r10_0'],
      labelX: X(0.95),
      labelY: Y(9.2),
    },
    {
      id: 'alef_spirit',
      name: '精れいのほこら',
      color: '#8b5cf6',
      tileIds: ['r11_1', 'r11_2', 'r11_3', 'r11_5'],
      labelX: X(3.2),
      labelY: Y(10.1),
    },
    {
      id: 'alef_merukido',
      name: 'メルキド',
      color: '#eab308',
      tileIds: ['r7_3', 'r8_3', 'r8_4', 'r8_5'],
      labelX: X(4.4),
      labelY: Y(7.3),
    },
    {
      id: 'alef_rain',
      name: 'あめのほこら',
      color: '#a855f7',
      tileIds: ['r1_9', 'r0_10', 'r0_11', 'r0_12'],
      labelX: X(11.0),
      labelY: Y(1.0),
    },
    {
      id: 'alef_maira',
      name: 'マイラの村',
      color: '#84cc16',
      tileIds: ['r3_13', 'r4_13', 'r5_13'],
      labelX: X(12.2),
      labelY: Y(4.0),
    },
    {
      id: 'alef_rimuldar',
      name: 'リムルダール',
      color: '#f43f5e',
      tileIds: ['r7_13', 'r8_13', 'r10_13', 'r11_12'],
      labelX: X(12.0),
      labelY: Y(8.7),
    },
    {
      id: 'alef_holy',
      name: '聖なるほこら',
      color: '#d97706',
      tileIds: ['r8_9', 'r10_8', 'r11_9', 'r11_10'],
      labelX: X(9.8),
      labelY: Y(9.9),
    },
    {
      id: 'alef_swamp',
      name: '沼地のどうくつ',
      color: '#22c55e',
      tileIds: ['r3_9', 'r4_10', 'r5_10', 'r6_10'],
      labelX: X(10.9),
      labelY: Y(4.9),
    },
    {
      id: 'alef_dragonlord',
      name: 'りゅうおうの城',
      color: '#0ea5e9',
      tileIds: ['isl_nw', 'isl_w', 'isl_e'],
      labelX: X(7.0),
      labelY: Y(5.05),
    },
  ],
  tiles: [
    // 左上：ロトのどうくつ & ガライ
    t('r1_1', 'MARK', 'スペードのほこら', X(1), Y(1), ['r0_2', 'r2_1'], { mark: 'SPADE' }),
    t('r0_2', 'SHOP', 'ロトの洞窟・入口', X(2), Y(0), ['r1_1', 'r0_3'], {
      areaId: 'alef_roto',
      basePrice: 240,
      shopValue: 240,
    }),
    t('r0_3', 'SHOP', 'ロトの洞窟・B1', X(3), Y(0), ['r0_2', 'r0_4'], {
      areaId: 'alef_roto',
      basePrice: 170,
      shopValue: 170,
    }),
    t('r0_4', 'SHOP', 'ロトの洞窟・B2', X(4), Y(0), ['r0_3', 'r0_5'], {
      areaId: 'alef_roto',
      basePrice: 200,
      shopValue: 200,
    }),
    t('r0_5', 'SHOP', 'ロトの聖碑', X(5), Y(0), ['r0_4', 'r1_6'], {
      areaId: 'alef_roto',
      basePrice: 110,
      shopValue: 110,
    }),

    // 一対一ワープ（外周入口）
    t('r1_6', 'WARP', '竜王への旅の扉', X(6), Y(1), ['r0_5', 'r2_6'], {
      warpTargetId: 'isl_n',
      warpColor: '#38bdf8',
      warpLabel: '竜王の扉',
    }),

    // ガライ縦列
    t('r2_1', 'SHOP', 'ガライの町・北', X(1), Y(2), ['r1_1', 'r3_1'], {
      areaId: 'alef_garai',
      basePrice: 410,
      shopValue: 410,
    }),
    t('r3_1', 'SHOP', 'ガライの道具屋', X(1), Y(3), ['r2_1', 'r4_1'], {
      areaId: 'alef_garai',
      basePrice: 270,
      shopValue: 270,
    }),
    t('r4_1', 'SHOP', 'ガライの宿屋通り', X(1), Y(4), ['r3_1', 'r5_1'], {
      areaId: 'alef_garai',
      basePrice: 160,
      shopValue: 160,
    }),
    t('r5_1', 'SHOP', 'ガライの墓前', X(1), Y(5), ['r4_1', 'c_left'], {
      areaId: 'alef_garai',
      basePrice: 300,
      shopValue: 300,
    }),

    // ラダトーム & 銀行ブリッジ
    t('r2_6', 'SHOP', 'ラダトーム城下北', X(6), Y(2), ['r1_6', 'bank', 'r3_5'], {
      areaId: 'alef_tantegel',
      basePrice: 220,
      shopValue: 220,
    }),
    t('bank', 'BANK', 'ラダトーム城銀行', X(7), Y(2), ['r2_6', 'r2_8']),
    t('r2_8', 'HOLIDAY', '王城の宿屋', X(8), Y(2), ['bank', 'r1_9']),
    t('r3_5', 'SHOP', 'ラダトーム武器通り', X(5), Y(3), ['r2_6', 'r4_4'], {
      areaId: 'alef_tantegel',
      basePrice: 170,
      shopValue: 170,
    }),
    t('r4_4', 'HOLIDAY', 'ラダトームの宿屋', X(4), Y(4), ['r3_5', 'r5_3']),
    t('r5_3', 'SHOP', 'ラダトーム南通り', X(3), Y(5), ['r4_4', 'r6_3'], {
      areaId: 'alef_tantegel',
      basePrice: 280,
      shopValue: 280,
    }),
    t('r6_3', 'SHOP', 'ラダトームの広場', X(3), Y(6), ['r5_3', 'c_left'], {
      areaId: 'alef_tantegel',
      basePrice: 350,
      shopValue: 350,
    }),

    // 左中央 4分岐ポイント
    t('c_left', 'CHANCE', '旅立ちのチャンス', X(2), Y(6), [
      'r5_1',
      'r6_3',
      'r7_1',
      'r7_3',
    ]),

    // ドムドーラ & カジノ
    t('r7_1', 'SHOP', 'ドムドーラ北門', X(1), Y(7), ['c_left', 'r8_0'], {
      areaId: 'alef_domdora',
      basePrice: 90,
      shopValue: 90,
    }),
    t('r8_0', 'SHOP', 'ドムドーラの牧場', X(0), Y(8), ['r7_1', 'r9_0'], {
      areaId: 'alef_domdora',
      basePrice: 260,
      shopValue: 260,
    }),
    t('r9_0', 'SHOP', 'ドムドーラの宿跡', X(0), Y(9), ['r8_0', 'r10_0'], {
      areaId: 'alef_domdora',
      basePrice: 210,
      shopValue: 210,
    }),
    t('r10_0', 'SHOP', 'ドムドーラ廃墟', X(0), Y(10), ['r9_0', 'r11_0'], {
      areaId: 'alef_domdora',
      basePrice: 180,
      shopValue: 180,
    }),
    t('r11_0', 'CASINO', 'ドムドーラ・カジノ', X(0), Y(11), ['r10_0', 'r11_1']),

    // 精れいのほこら
    t('r11_1', 'SHOP', '精霊のほこら西', X(1), Y(11), ['r11_0', 'r11_2'], {
      areaId: 'alef_spirit',
      basePrice: 120,
      shopValue: 120,
    }),
    t('r11_2', 'SHOP', '精霊の泉通り', X(2), Y(11), ['r11_1', 'r11_3'], {
      areaId: 'alef_spirit',
      basePrice: 460,
      shopValue: 460,
    }),
    t('r11_3', 'SHOP', '精霊の神殿前', X(3), Y(11), ['r11_2', 'r11_4'], {
      areaId: 'alef_spirit',
      basePrice: 720,
      shopValue: 720,
    }),
    t('r11_4', 'MARK', 'ハートのほこら', X(4), Y(11), ['r11_3', 'r11_5'], { mark: 'HEART' }),
    t('r11_5', 'SHOP', '精霊のほこら東', X(5), Y(11), ['r11_4', 'r10_6'], {
      areaId: 'alef_spirit',
      basePrice: 290,
      shopValue: 290,
    }),

    // メルキド & 下部接続
    t('r7_3', 'SHOP', 'メルキド北門', X(3), Y(7), ['c_left', 'r8_3'], {
      areaId: 'alef_merukido',
      basePrice: 240,
      shopValue: 240,
    }),
    t('r8_3', 'SHOP', 'メルキド城壁西', X(3), Y(8), ['r7_3', 'r8_4'], {
      areaId: 'alef_merukido',
      basePrice: 200,
      shopValue: 200,
    }),
    t('r8_4', 'SHOP', 'メルキド中央市場', X(4), Y(8), ['r8_3', 'r8_5'], {
      areaId: 'alef_merukido',
      basePrice: 220,
      shopValue: 220,
    }),
    t('r8_5', 'SHOP', 'メルキド大城塞', X(5), Y(8), ['r8_4', 'r9_6'], {
      areaId: 'alef_merukido',
      basePrice: 520,
      shopValue: 520,
    }),
    t('r9_6', 'HOLIDAY', 'メルキドの休息所', X(6), Y(9), ['r8_5', 'r10_6']),
    t('r10_6', 'TREASURE', '精霊の秘宝箱', X(6), Y(10), ['r11_5', 'r9_6', 'r11_7']),
    t('r11_7', 'MONSTER', 'ほこらの番人', X(7), Y(11), ['r10_6', 'r10_8'], {
      monsterTier: 2,
    }),

    // 右上：あめのほこら & マイラの村
    t('r1_9', 'SHOP', '雨のほこら・入口', X(9), Y(1), ['r2_8', 'r0_10', 'r3_9'], {
      areaId: 'alef_rain',
      basePrice: 330,
      shopValue: 330,
    }),
    t('r0_10', 'SHOP', '雨のほこら・西壇', X(10), Y(0), ['r1_9', 'r0_11'], {
      areaId: 'alef_rain',
      basePrice: 180,
      shopValue: 180,
    }),
    t('r0_11', 'SHOP', '雨のほこら・祭壇', X(11), Y(0), ['r0_10', 'r0_12'], {
      areaId: 'alef_rain',
      basePrice: 230,
      shopValue: 230,
    }),
    t('r0_12', 'SHOP', '雨のほこら・東壇', X(12), Y(0), ['r0_11', 'r1_13'], {
      areaId: 'alef_rain',
      basePrice: 80,
      shopValue: 80,
    }),
    t('r1_13', 'MARK', 'ダイヤのほこら', X(13), Y(1), ['r0_12', 'r2_13'], { mark: 'DIAMOND' }),
    t('r2_13', 'ARMORY', 'マイラの武器屋', X(13), Y(2), ['r1_13', 'r3_13']),
    t('r3_13', 'SHOP', 'マイラの温泉宿', X(13), Y(3), ['r2_13', 'r4_13'], {
      areaId: 'alef_maira',
      basePrice: 110,
      shopValue: 110,
    }),
    t('r4_13', 'SHOP', 'マイラの露天風呂', X(13), Y(4), ['r3_13', 'r5_13'], {
      areaId: 'alef_maira',
      basePrice: 440,
      shopValue: 440,
    }),
    t('r5_13', 'SHOP', 'マイラの鍛冶場', X(13), Y(5), ['r4_13', 'r6_13'], {
      areaId: 'alef_maira',
      basePrice: 60,
      shopValue: 60,
    }),
    t('r6_13', 'STOCK', 'アレフガルド証券所', X(13), Y(6), ['r5_13', 'r7_13']),

    // 右下：リムルダール & 聖なるほこら & 沼地のどうくつ
    t('r7_13', 'SHOP', 'リムルダール北口', X(13), Y(7), ['r6_13', 'r8_13'], {
      areaId: 'alef_rimuldar',
      basePrice: 210,
      shopValue: 210,
    }),
    t('r8_13', 'SHOP', 'リムルダールの通り', X(13), Y(8), ['r7_13', 'r9_12'], {
      areaId: 'alef_rimuldar',
      basePrice: 330,
      shopValue: 330,
    }),
    t('r9_12', 'CHANCE', 'リムルダールのチャンス', X(12), Y(9), ['r8_13', 'r10_13']),
    t('r10_13', 'SHOP', 'リムルダールの宿', X(13), Y(10), ['r9_12', 'r11_12'], {
      areaId: 'alef_rimuldar',
      basePrice: 260,
      shopValue: 260,
    }),
    t('r11_12', 'SHOP', 'リムルダール南門', X(12), Y(11), ['r10_13', 'r11_11'], {
      areaId: 'alef_rimuldar',
      basePrice: 300,
      shopValue: 300,
    }),
    t('r11_11', 'MARK', 'クラブのほこら', X(11), Y(11), ['r11_12', 'r11_10'], { mark: 'CLUB' }),
    t('r11_10', 'SHOP', '聖なるほこら・大堂', X(10), Y(11), ['r11_11', 'r11_9'], {
      areaId: 'alef_holy',
      basePrice: 600,
      shopValue: 600,
    }),
    t('r11_9', 'SHOP', '聖なるほこら・回廊', X(9), Y(11), ['r11_10', 'r10_8'], {
      areaId: 'alef_holy',
      basePrice: 120,
      shopValue: 120,
    }),
    t('r10_8', 'SHOP', '聖なるほこら・祭門', X(8), Y(10), ['r11_7', 'r11_9', 'r9_8'], {
      areaId: 'alef_holy',
      basePrice: 370,
      shopValue: 370,
    }),
    t('r9_8', 'ARCANE_SHOP', 'ほこらの魔法屋', X(8), Y(9), ['r10_8', 'r8_9']),
    t('r8_9', 'SHOP', '聖なるほこら・北門', X(9), Y(8), ['r9_8', 'r7_10'], {
      areaId: 'alef_holy',
      basePrice: 290,
      shopValue: 290,
    }),
    t('r7_10', 'MONSTER', '沼地の守護竜', X(10), Y(7), ['r8_9', 'r6_10'], {
      monsterTier: 2,
    }),
    t('r6_10', 'SHOP', '沼地の洞窟・深部', X(10), Y(6), ['r7_10', 'r5_10'], {
      areaId: 'alef_swamp',
      basePrice: 140,
      shopValue: 140,
    }),
    t('r5_10', 'SHOP', '沼地の洞窟・B2', X(10), Y(5), ['r6_10', 'r4_10'], {
      areaId: 'alef_swamp',
      basePrice: 200,
      shopValue: 200,
    }),
    t('r4_10', 'SHOP', '沼地の洞窟・B1', X(10), Y(4), ['r5_10', 'r3_9'], {
      areaId: 'alef_swamp',
      basePrice: 100,
      shopValue: 100,
    }),
    t('r3_9', 'SHOP', '沼地の洞窟・入口', X(9), Y(3), ['r4_10', 'r1_9'], {
      areaId: 'alef_swamp',
      basePrice: 290,
      shopValue: 290,
    }),

    // 中央孤島「りゅうおうの城」（8マス完全ループ・ワープ1・高額店3・宝箱2・Tier3強敵2）
    t('isl_nw', 'SHOP', 'りゅうおうの宝物庫', X(6), Y(4), ['isl_w', 'isl_n'], {
      areaId: 'alef_dragonlord',
      basePrice: 900,
      shopValue: 900,
    }),
    t('isl_n', 'WARP', '城の旅の扉（脱出）', X(7), Y(4), ['isl_nw', 'isl_ne'], {
      warpTargetId: 'r1_6',
      warpColor: '#38bdf8',
      warpLabel: '脱出の扉',
    }),
    t('isl_ne', 'TREASURE', '竜王の黄金宝箱', X(8), Y(4), ['isl_n', 'isl_e']),
    t('isl_e', 'SHOP', 'りゅうおうの玉座', X(8), Y(5), ['isl_ne', 'isl_se'], {
      areaId: 'alef_dragonlord',
      basePrice: 190,
      shopValue: 190,
    }),
    t('isl_se', 'MONSTER', '竜王の親衛隊', X(8), Y(6), ['isl_e', 'isl_s'], {
      monsterTier: 3,
    }),
    t('isl_s', 'TREASURE', '伝説の秘宝箱', X(7), Y(6), ['isl_se', 'isl_sw']),
    t('isl_sw', 'MONSTER', '深淵の魔王竜', X(6), Y(6), ['isl_s', 'isl_w'], {
      monsterTier: 3,
    }),
    t('isl_w', 'SHOP', 'りゅうおう黒曜回廊', X(6), Y(5), ['isl_sw', 'isl_nw'], {
      areaId: 'alef_dragonlord',
      basePrice: 350,
      shopValue: 350,
    }),
  ],
};
