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

const X = (c: number) => 110 + c * 104;
const Y = (r: number) => 90 + r * 98;

// クローバーランド (49マス・9エリア×4店=36店・空き地0・最大出目8・ワープなし)
export const CLOVER_LAND_MAP: MapDefinition = {
  id: 'clover_land',
  name: 'クローバーランド',
  difficulty: '中級',
  description:
    '銀行から3つのクローバールートへ分岐し、各ルートに3エリアずつ全9エリア36店舗（空き地0）が並ぶ華やかな戦略マップ！',
  diceMax: 8,
  baseSalary: 1000,
  canvasWidth: 1260,
  canvasHeight: 1260,
  recommendedTargetWorth: {
    SHORT: 14000,
    STANDARD: 20000,
    LONG: 30000,
  },
  areas: [
    {
      id: 'cl_pink',
      name: 'ベリーズ街道',
      color: '#ec4899',
      tileIds: ['cl_pink1', 'cl_pink2', 'cl_pink3', 'cl_pink4'],
      labelX: X(5.0),
      labelY: Y(3.35),
    },
    {
      id: 'cl_blue',
      name: 'サファイアの葉',
      color: '#2563eb',
      tileIds: ['cl_blue1', 'cl_blue2', 'cl_blue3', 'cl_blue4'],
      labelX: X(3.3),
      labelY: Y(1.4),
    },
    {
      id: 'cl_teal',
      name: 'ミントの葉',
      color: '#0d9488',
      tileIds: ['cl_teal1', 'cl_teal2', 'cl_teal3', 'cl_teal4'],
      labelX: X(6.7),
      labelY: Y(1.4),
    },
    {
      id: 'cl_navy',
      name: 'ロイヤル庭園',
      color: '#4f46e5',
      tileIds: ['cl_navy1', 'cl_navy2', 'cl_navy3', 'cl_navy4'],
      labelX: X(2.0),
      labelY: Y(7.1),
    },
    {
      id: 'cl_green',
      name: 'みどりの牧場',
      color: '#16a34a',
      tileIds: ['cl_grn1', 'cl_grn2', 'cl_grn3', 'cl_grn4'],
      labelX: X(1.8),
      labelY: Y(9.2),
    },
    {
      id: 'cl_brown',
      name: 'ウッド参道',
      color: '#92400e',
      tileIds: ['cl_brn1', 'cl_brn2', 'cl_brn3', 'cl_brn4'],
      labelX: X(3.15),
      labelY: Y(8.5),
    },
    {
      id: 'cl_yellow',
      name: 'ひだまり庭園',
      color: '#eab308',
      tileIds: ['cl_yel1', 'cl_yel2', 'cl_yel3', 'cl_yel4'],
      labelX: X(8.0),
      labelY: Y(7.1),
    },
    {
      id: 'cl_red',
      name: 'ルビーの果樹園',
      color: '#dc2626',
      tileIds: ['cl_red1', 'cl_red2', 'cl_red3', 'cl_red4'],
      labelX: X(8.2),
      labelY: Y(9.2),
    },
    {
      id: 'cl_lavender',
      name: '藤色の並木道',
      color: '#7c3aed',
      tileIds: ['cl_lav1', 'cl_lav2', 'cl_lav3', 'cl_lav4'],
      labelX: X(6.9),
      labelY: Y(8.5),
    },
  ],
  tiles: [
    // ===== 中央ハブ (2マス) =====
    t('cl_bank', 'BANK', 'クローバー銀行', X(5), Y(6), [
      'cl_tre1',
      'cl_cas',
      'cl_brn1',
      'cl_mon1',
      'cl_lav1',
    ]),
    t('cl_tre1', 'TREASURE', '聖樹の宝箱', X(5), Y(5), ['cl_bank', 'cl_pink1']),

    // ===== 北葉ルート (17マス) =====
    t('cl_pink1', 'SHOP', 'いちごスタンド', X(4), Y(4), ['cl_tre1', 'cl_pink2', 'cl_pink4'], {
      areaId: 'cl_pink',
      basePrice: 160,
    }),
    t('cl_pink2', 'SHOP', '木苺のパン屋', X(3), Y(4), ['cl_pink1', 'cl_ch1'], {
      areaId: 'cl_pink',
      basePrice: 210,
    }),
    t('cl_ch1', 'CHANCE', '花のチャンス?西', X(2), Y(3), ['cl_pink2', 'cl_blue1']),
    t('cl_blue1', 'SHOP', '青空カフェ', X(2), Y(2), ['cl_ch1', 'cl_spade'], {
      areaId: 'cl_blue',
      basePrice: 230,
    }),
    t('cl_spade', 'MARK', '北葉のスペード', X(2), Y(1), ['cl_blue1', 'cl_blue2'], {
      mark: 'SPADE',
    }),
    t('cl_blue2', 'SHOP', '瑠璃の花屋', X(3), Y(0), ['cl_spade', 'cl_blue3'], {
      areaId: 'cl_blue',
      basePrice: 270,
    }),
    t('cl_blue3', 'SHOP', '碧の時計台', X(4), Y(0), ['cl_blue2', 'cl_blue4'], {
      areaId: 'cl_blue',
      basePrice: 320,
    }),
    t('cl_blue4', 'SHOP', '蒼穹パレス', X(5), Y(0), ['cl_blue3', 'cl_star'], {
      areaId: 'cl_blue',
      basePrice: 380,
    }),
    t('cl_star', 'CHANCE', 'クローバー★', X(5), Y(1), ['cl_blue4', 'cl_teal4']),
    t('cl_teal4', 'SHOP', '翡翠の館', X(6), Y(0), ['cl_star', 'cl_teal3'], {
      areaId: 'cl_teal',
      basePrice: 360,
    }),
    t('cl_teal3', 'SHOP', '若草の宿', X(7), Y(0), ['cl_teal4', 'cl_heart'], {
      areaId: 'cl_teal',
      basePrice: 300,
    }),
    t('cl_heart', 'MARK', '北葉のハート', X(8), Y(1), ['cl_teal3', 'cl_teal2'], {
      mark: 'HEART',
    }),
    t('cl_teal2', 'SHOP', 'ハーブ茶屋', X(8), Y(2), ['cl_heart', 'cl_teal1'], {
      areaId: 'cl_teal',
      basePrice: 240,
    }),
    t('cl_teal1', 'SHOP', '森林スタンド', X(8), Y(3), ['cl_teal2', 'cl_ch2'], {
      areaId: 'cl_teal',
      basePrice: 190,
    }),
    t('cl_ch2', 'CHANCE', '花のチャンス?東', X(7), Y(4), ['cl_teal1', 'cl_pink3']),
    t('cl_pink3', 'SHOP', '桃のスイーツ', X(6), Y(4), ['cl_ch2', 'cl_pink4'], {
      areaId: 'cl_pink',
      basePrice: 220,
    }),
    t('cl_pink4', 'SHOP', '薔薇の小屋', X(5), Y(4), ['cl_pink3', 'cl_pink1'], {
      areaId: 'cl_pink',
      basePrice: 180,
    }),

    // ===== 西葉ルート (15マス) =====
    t('cl_cas', 'CASINO', '庭園カジノ', X(4), Y(6), ['cl_bank', 'cl_navy1']),
    t('cl_navy1', 'SHOP', '王家の花壇', X(3), Y(6), ['cl_cas', 'cl_navy2'], {
      areaId: 'cl_navy',
      basePrice: 240,
    }),
    t('cl_navy2', 'SHOP', '星夜の音楽堂', X(2), Y(6), ['cl_navy1', 'cl_navy3'], {
      areaId: 'cl_navy',
      basePrice: 310,
    }),
    t('cl_navy3', 'SHOP', '紺碧の書斎', X(1), Y(6), ['cl_navy2', 'cl_navy4'], {
      areaId: 'cl_navy',
      basePrice: 350,
    }),
    t('cl_navy4', 'SHOP', '銀河の画廊', X(0), Y(7), ['cl_navy3', 'cl_club'], {
      areaId: 'cl_navy',
      basePrice: 420,
    }),
    t('cl_club', 'MARK', '西葉のクラブ', X(0), Y(8), ['cl_navy4', 'cl_grn1'], {
      mark: 'CLUB',
    }),
    t('cl_grn1', 'SHOP', '牧場の牛乳屋', X(0), Y(9), ['cl_club', 'cl_grn2'], {
      areaId: 'cl_green',
      basePrice: 170,
    }),
    t('cl_grn2', 'SHOP', '緑陰のチーズ店', X(1), Y(10), ['cl_grn1', 'cl_grn3'], {
      areaId: 'cl_green',
      basePrice: 230,
    }),
    t('cl_grn3', 'SHOP', '風の風車小屋', X(2), Y(10), ['cl_grn2', 'cl_grn4'], {
      areaId: 'cl_green',
      basePrice: 280,
    }),
    t('cl_grn4', 'SHOP', '四葉農園', X(2), Y(11), ['cl_grn3', 'cl_tre2'], {
      areaId: 'cl_green',
      basePrice: 340,
    }),
    t('cl_tre2', 'TREASURE', '四葉の宝箱', X(3), Y(11), ['cl_grn4', 'cl_brn4']),
    t('cl_brn4', 'SHOP', 'くるみ工房', X(4), Y(10), ['cl_tre2', 'cl_brn3'], {
      areaId: 'cl_brown',
      basePrice: 260,
    }),
    t('cl_brn3', 'SHOP', '丸太の宿', X(4), Y(9), ['cl_brn4', 'cl_brn2'], {
      areaId: 'cl_brown',
      basePrice: 210,
    }),
    t('cl_brn2', 'SHOP', 'どんぐり亭', X(4), Y(8), ['cl_brn3', 'cl_brn1'], {
      areaId: 'cl_brown',
      basePrice: 160,
    }),
    t('cl_brn1', 'SHOP', '木材市場', X(4), Y(7), ['cl_brn2', 'cl_bank'], {
      areaId: 'cl_brown',
      basePrice: 120,
    }),

    // ===== 東葉ルート (15マス) =====
    t('cl_mon1', 'MONSTER', '庭園の番人', X(6), Y(6), ['cl_bank', 'cl_yel1'], {
      monsterTier: 1,
    }),
    t('cl_yel1', 'SHOP', 'レモン喫茶', X(7), Y(6), ['cl_mon1', 'cl_yel2'], {
      areaId: 'cl_yellow',
      basePrice: 150,
    }),
    t('cl_yel2', 'SHOP', '太陽の噴水', X(8), Y(6), ['cl_yel1', 'cl_yel3'], {
      areaId: 'cl_yellow',
      basePrice: 220,
    }),
    t('cl_yel3', 'SHOP', '金木犀の店', X(9), Y(6), ['cl_yel2', 'cl_yel4'], {
      areaId: 'cl_yellow',
      basePrice: 290,
    }),
    t('cl_yel4', 'SHOP', '琥珀パビリオン', X(10), Y(7), ['cl_yel3', 'cl_dia'], {
      areaId: 'cl_yellow',
      basePrice: 360,
    }),
    t('cl_dia', 'MARK', '東葉のダイヤ', X(10), Y(8), ['cl_yel4', 'cl_red1'], {
      mark: 'DIAMOND',
    }),
    t('cl_red1', 'SHOP', 'りんご直売所', X(10), Y(9), ['cl_dia', 'cl_red2'], {
      areaId: 'cl_red',
      basePrice: 200,
    }),
    t('cl_red2', 'SHOP', '柘榴のワイナリー', X(9), Y(10), ['cl_red1', 'cl_red3'], {
      areaId: 'cl_red',
      basePrice: 290,
    }),
    t('cl_red3', 'SHOP', '紅玉レストラン', X(8), Y(10), ['cl_red2', 'cl_red4'], {
      areaId: 'cl_red',
      basePrice: 370,
    }),
    t('cl_red4', 'SHOP', '真紅の迎賓館', X(8), Y(11), ['cl_red3', 'cl_arm'], {
      areaId: 'cl_red',
      basePrice: 460,
    }),
    t('cl_arm', 'ARMORY', '王立武具店', X(7), Y(11), ['cl_red4', 'cl_lav4']),
    t('cl_lav4', 'SHOP', '紫陽花の宿', X(6), Y(10), ['cl_arm', 'cl_lav3'], {
      areaId: 'cl_lavender',
      basePrice: 310,
    }),
    t('cl_lav3', 'SHOP', 'スミレ薬局', X(6), Y(9), ['cl_lav4', 'cl_lav2'], {
      areaId: 'cl_lavender',
      basePrice: 240,
    }),
    t('cl_lav2', 'SHOP', '藤棚の茶店', X(6), Y(8), ['cl_lav3', 'cl_lav1'], {
      areaId: 'cl_lavender',
      basePrice: 190,
    }),
    t('cl_lav1', 'SHOP', '並木道の商店', X(6), Y(7), ['cl_lav2', 'cl_bank'], {
      areaId: 'cl_lavender',
      basePrice: 130,
    }),
  ],
};
