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
const Y = (r: number) => 85 + r * 98;

// ダーマ神殿 (74マス・最大出目7・同色ワープ5対10マス・連続分岐ゼロ・全距離>=98px)
export const DHARMA_SHRINE_MAP: MapDefinition = {
  id: 'dharma_shrine',
  name: 'ダーマ神殿',
  difficulty: '上級',
  description:
    '中央の神殿本土（52マス）と南西の黄金島（11マス）・北東の紅桜島（11マス）を5色の旅の扉（一対一ワープ）が結ぶ全74マスの大舞台！',
  diceMax: 7,
  baseSalary: 1100,
  canvasWidth: 1860,
  canvasHeight: 1460,
  recommendedTargetWorth: {
    SHORT: 17000,
    STANDARD: 25000,
    LONG: 36000,
  },
  areas: [
    {
      id: 'ds_left_orange',
      name: '西海の黄金島',
      color: '#f59e0b',
      tileIds: ['bl_380', 'bl_60', 'bl_410', 'bl_90'],
      labelX: X(1.0),
      labelY: Y(10.0),
    },
    {
      id: 'ds_lavender',
      name: '聖者の回廊',
      color: '#a855f7',
      tileIds: ['m_110', 'm_290', 'm_320', 'm_420'],
      labelX: X(5.5),
      labelY: Y(5.45),
    },
    {
      id: 'ds_west_green',
      name: '緑の参道',
      color: '#22c55e',
      tileIds: ['m_260', 'm_180g', 'm_190g', 'm_210'],
      labelX: X(5.5),
      labelY: Y(11.3),
    },
    {
      id: 'ds_amber',
      name: '太陽の祭壇',
      color: '#eab308',
      tileIds: ['m_90y', 'm_120y', 'm_310y', 'm_280y'],
      labelX: X(9.5),
      labelY: Y(6.55),
    },
    {
      id: 'ds_purple',
      name: '賢者の間',
      color: '#8b5cf6',
      tileIds: ['m_580p', 'm_430p', 'm_80p', 'm_370p'],
      labelX: X(8.7),
      labelY: Y(10.3),
    },
    {
      id: 'ds_blue',
      name: '深海の礼拝堂',
      color: '#0ea5e9',
      tileIds: ['m_310b', 'm_130b', 'm_410b', 'm_620b'],
      labelX: X(11.5),
      labelY: Y(12.25),
    },
    {
      id: 'ds_rose',
      name: '巫女の庭園',
      color: '#ec4899',
      tileIds: ['m_230k', 'm_160k', 'm_410k', 'm_580k'],
      labelX: X(11.2),
      labelY: Y(9.2),
    },
    {
      id: 'ds_emerald',
      name: '転生の社',
      color: '#10b981',
      tileIds: ['m_310g', 'm_190g2', 'm_280g', 'm_350g'],
      labelX: X(13.0),
      labelY: Y(9.5),
    },
    {
      id: 'ds_cyan',
      name: '天空の尖塔',
      color: '#06b6d4',
      tileIds: ['m_150c', 'm_230c', 'm_270c', 'm_190c'],
      labelX: X(14.0),
      labelY: Y(5.4),
    },
    {
      id: 'ds_gold',
      name: '神殿大通り',
      color: '#ca8a04',
      tileIds: ['m_180y', 'm_280y2', 'm_300y', 'm_800y'],
      labelX: X(15.2),
      labelY: Y(10.8),
    },
    {
      id: 'ds_ruby_island',
      name: '紅桜の離宮',
      color: '#f43f5e',
      tileIds: ['tr_190', 'tr_50', 'tr_370'],
      labelX: X(14.5),
      labelY: Y(1.5),
    },
  ],
  tiles: [
    // ===== 左下孤島 (11マス) =====
    t('bl_380', 'SHOP', 'サンゴ屋', X(0), Y(8), ['bl_spade', 'bl_cas'], {
      areaId: 'ds_left_orange',
      basePrice: 380,
    }),
    t('bl_spade', 'MARK', 'スペードの碑', X(1), Y(7), ['bl_380', 'bl_410'], {
      mark: 'SPADE',
    }),
    t('bl_410', 'SHOP', '黄金宿屋', X(2), Y(8), ['bl_spade', 'bl_warp_grn'], {
      areaId: 'ds_left_orange',
      basePrice: 410,
    }),
    t('bl_warp_grn', 'WARP', '緑の扉(島)', X(2), Y(9), ['bl_410', 'bl_90'], {
      warpTargetId: 'm_warp_grn',
      warpColor: '#22c55e',
      warpLabel: '緑ワープ',
    }),
    t('bl_90', 'SHOP', '貝殻スタンド', X(2), Y(10), ['bl_warp_grn', 'bl_warp_yel'], {
      areaId: 'ds_left_orange',
      basePrice: 90,
    }),
    t('bl_warp_yel', 'WARP', '黄の扉(島)', X(2), Y(11), ['bl_90', 'bl_club'], {
      warpTargetId: 'm_warp_yel',
      warpColor: '#eab308',
      warpLabel: '黄ワープ',
    }),
    t('bl_club', 'MARK', 'クラブの碑', X(2), Y(12), ['bl_warp_yel', 'bl_warp_prp'], {
      mark: 'CLUB',
    }),
    t('bl_warp_prp', 'WARP', '紫の扉(西島)', X(1), Y(12), ['bl_club', 'bl_tre'], {
      warpTargetId: 'tr_warp_prp',
      warpColor: '#a855f7',
      warpLabel: '紫ワープ',
    }),
    t('bl_tre', 'TREASURE', '離島の宝箱', X(0), Y(11), ['bl_warp_prp', 'bl_60']),
    t('bl_60', 'SHOP', '海辺の小屋', X(0), Y(10), ['bl_tre', 'bl_cas'], {
      areaId: 'ds_left_orange',
      basePrice: 60,
    }),
    t('bl_cas', 'CASINO', '離島のカジノ', X(0), Y(9), ['bl_60', 'bl_380']),

    // ===== 右上孤島 (11マス) =====
    t('tr_190', 'SHOP', '桜茶屋', X(13), Y(0), ['tr_tre', 'tr_vac'], {
      areaId: 'ds_ruby_island',
      basePrice: 190,
    }),
    t('tr_tre', 'TREASURE', '桜宮の宝箱', X(14), Y(0), ['tr_190', 'tr_50']),
    t('tr_50', 'SHOP', 'お守り屋', X(15), Y(0), ['tr_tre', 'tr_warp_cyn'], {
      areaId: 'ds_ruby_island',
      basePrice: 50,
    }),
    t('tr_warp_cyn', 'WARP', '水色の扉(島)', X(16), Y(0), ['tr_50', 'tr_heart'], {
      warpTargetId: 'm_warp_cyn',
      warpColor: '#06b6d4',
      warpLabel: '水ワープ',
    }),
    t('tr_heart', 'MARK', 'ハートの碑', X(16), Y(1), ['tr_warp_cyn', 'tr_warp_prp'], {
      mark: 'HEART',
    }),
    t('tr_warp_prp', 'WARP', '紫の扉(東島)', X(16), Y(2), ['tr_heart', 'tr_mon'], {
      warpTargetId: 'bl_warp_prp',
      warpColor: '#a855f7',
      warpLabel: '紫ワープ',
    }),
    t('tr_mon', 'MONSTER', '守護魔獣', X(16), Y(3), ['tr_warp_prp', 'tr_warp_pnk'], {
      monsterTier: 3,
    }),
    t('tr_warp_pnk', 'WARP', '桃の扉(島)', X(15), Y(3), ['tr_mon', 'tr_dia'], {
      warpTargetId: 'm_warp_pnk',
      warpColor: '#ec4899',
      warpLabel: '桃ワープ',
    }),
    t('tr_dia', 'MARK', 'ダイヤの碑', X(14), Y(3), ['tr_warp_pnk', 'tr_370'], {
      mark: 'DIAMOND',
    }),
    t('tr_370', 'SHOP', '天女の亭', X(13), Y(2), ['tr_dia', 'tr_vac'], {
      areaId: 'ds_ruby_island',
      basePrice: 370,
    }),
    t('tr_vac', 'VACANT', '離宮の空き地', X(13), Y(1), ['tr_370', 'tr_190']),

    // ===== 本土左ループ (15マス) =====
    t('m_110', 'SHOP', '修道院売店', X(4), Y(6), ['m_ch1', 'm_290'], {
      areaId: 'ds_lavender',
      basePrice: 110,
    }),
    t('m_ch1', 'CHANCE', 'ラッキー★1', X(5), Y(6), ['m_110', 'm_arm']),
    t('m_arm', 'ARMORY', '神殿鍛冶屋', X(6), Y(6), ['m_ch1', 'm_320']),
    t('m_320', 'SHOP', '大聖堂宿', X(7), Y(6), ['m_arm', 'm_420'], {
      areaId: 'ds_lavender',
      basePrice: 320,
    }),
    t('m_420', 'SHOP', '聖騎士商店', X(7), Y(7), ['m_320', 'm_ch2'], {
      areaId: 'ds_lavender',
      basePrice: 420,
    }),
    t('m_ch2', 'CHANCE', '運命の祭壇?', X(8), Y(8), ['m_420', 'm_cas', 'm_120y']),
    t('m_cas', 'CASINO', '神殿カジノ', X(7), Y(9), ['m_ch2', 'm_210']),
    t('m_210', 'SHOP', '青空市場', X(7), Y(10), ['m_cas', 'm_190g', 'm_580p'], {
      areaId: 'ds_west_green',
      basePrice: 210,
    }),
    t('m_190g', 'SHOP', '森の薬屋', X(6), Y(11), ['m_210', 'm_180g'], {
      areaId: 'ds_west_green',
      basePrice: 190,
    }),
    t('m_180g', 'SHOP', '旅人酒場', X(5), Y(11), ['m_190g', 'm_260'], {
      areaId: 'ds_west_green',
      basePrice: 180,
    }),
    t('m_260', 'SHOP', '風の工房', X(4), Y(11), ['m_180g', 'm_warp_yel'], {
      areaId: 'ds_west_green',
      basePrice: 260,
    }),
    t('m_warp_yel', 'WARP', '黄の扉(本土)', X(4), Y(10), ['m_260', 'm_dia'], {
      warpTargetId: 'bl_warp_yel',
      warpColor: '#eab308',
      warpLabel: '黄ワープ',
    }),
    t('m_dia', 'MARK', '大地のダイヤ', X(4), Y(9), ['m_warp_yel', 'm_warp_grn'], {
      mark: 'DIAMOND',
    }),
    t('m_warp_grn', 'WARP', '緑の扉(本土)', X(4), Y(8), ['m_dia', 'm_290'], {
      warpTargetId: 'bl_warp_grn',
      warpColor: '#22c55e',
      warpLabel: '緑ワープ',
    }),
    t('m_290', 'SHOP', '秘宝の店', X(4), Y(7), ['m_warp_grn', 'm_110'], {
      areaId: 'ds_lavender',
      basePrice: 290,
    }),

    // ===== 中央〜南〜東経路 (19マス) =====
    t('m_120y', 'SHOP', '暁のパン屋', X(9), Y(7), ['m_ch2', 'm_90y'], {
      areaId: 'ds_amber',
      basePrice: 120,
    }),
    t('m_90y', 'SHOP', '光の露店', X(9), Y(6), ['m_120y', 'm_310y'], {
      areaId: 'ds_amber',
      basePrice: 90,
    }),
    t('m_310y', 'SHOP', '日輪商会', X(10), Y(6), ['m_90y', 'm_280y'], {
      areaId: 'ds_amber',
      basePrice: 310,
    }),
    t('m_280y', 'SHOP', '太陽の宿', X(11), Y(6), ['m_310y', 'm_mon1'], {
      areaId: 'ds_amber',
      basePrice: 280,
    }),
    t('m_mon1', 'MONSTER', '試練の魔物', X(12), Y(6), ['m_280y', 'm_club'], {
      monsterTier: 1,
    }),
    t('m_club', 'MARK', '誓いのクラブ', X(12), Y(7), ['m_mon1', 'm_230k'], {
      mark: 'CLUB',
    }),
    t('m_230k', 'SHOP', '花飾り屋', X(12), Y(8), ['m_club', 'm_160k'], {
      areaId: 'ds_rose',
      basePrice: 230,
    }),
    t('m_160k', 'SHOP', '香油の店', X(12), Y(9), ['m_230k', 'm_410k'], {
      areaId: 'ds_rose',
      basePrice: 160,
    }),
    t('m_410k', 'SHOP', '舞踏ホール', X(12), Y(10), ['m_160k', 'm_580k'], {
      areaId: 'ds_rose',
      basePrice: 410,
    }),
    t('m_580k', 'SHOP', '巫女の館', X(13), Y(10), ['m_410k', 'm_bank'], {
      areaId: 'ds_rose',
      basePrice: 580,
    }),
    t('m_580p', 'SHOP', '魔導書庫', X(9), Y(9), ['m_210', 'm_430p'], {
      areaId: 'ds_purple',
      basePrice: 580,
    }),
    t('m_430p', 'SHOP', '大賢者の館', X(10), Y(9), ['m_580p', 'm_80p'], {
      areaId: 'ds_purple',
      basePrice: 430,
    }),
    t('m_80p', 'SHOP', '星見の小屋', X(10), Y(10), ['m_430p', 'm_370p'], {
      areaId: 'ds_purple',
      basePrice: 80,
    }),
    t('m_370p', 'SHOP', '占星術堂', X(10), Y(11), ['m_80p', 'm_heart'], {
      areaId: 'ds_purple',
      basePrice: 370,
    }),
    t('m_heart', 'MARK', '祈りのハート', X(10), Y(12), ['m_370p', 'm_310b'], {
      mark: 'HEART',
    }),
    t('m_310b', 'SHOP', '珊瑚の橋', X(11), Y(12), ['m_heart', 'm_130b'], {
      areaId: 'ds_blue',
      basePrice: 310,
    }),
    t('m_130b', 'SHOP', '漁師の店', X(12), Y(12), ['m_310b', 'm_410b'], {
      areaId: 'ds_blue',
      basePrice: 130,
    }),
    t('m_410b', 'SHOP', '青波亭', X(13), Y(12), ['m_130b', 'm_620b'], {
      areaId: 'ds_blue',
      basePrice: 410,
    }),
    t('m_620b', 'SHOP', '深海宝物庫', X(14), Y(12), ['m_410b', 'm_bank'], {
      areaId: 'ds_blue',
      basePrice: 620,
    }),

    // ===== 右翼・銀行エリア (18マス) =====
    t('m_bank', 'BANK', 'ダーマ銀行', X(14), Y(11), [
      'm_580k',
      'm_620b',
      'm_350g',
      'm_800y',
    ]),
    t('m_350g', 'SHOP', '神官詰所', X(14), Y(10), ['m_bank', 'm_280g'], {
      areaId: 'ds_emerald',
      basePrice: 350,
    }),
    t('m_280g', 'SHOP', '転職の館', X(14), Y(9), ['m_350g', 'm_190g2'], {
      areaId: 'ds_emerald',
      basePrice: 280,
    }),
    t('m_190g2', 'SHOP', '導きの店', X(14), Y(8), ['m_280g', 'm_310g'], {
      areaId: 'ds_emerald',
      basePrice: 190,
    }),
    t('m_310g', 'SHOP', '祝福の堂', X(14), Y(7), ['m_190g2', 'm_270c', 'm_ch3'], {
      areaId: 'ds_emerald',
      basePrice: 310,
    }),
    t('m_270c', 'SHOP', '風見の塔', X(14), Y(6), ['m_310g', 'm_230c'], {
      areaId: 'ds_cyan',
      basePrice: 270,
    }),
    t('m_230c', 'SHOP', '雲上亭', X(14), Y(5), ['m_270c', 'm_150c'], {
      areaId: 'ds_cyan',
      basePrice: 230,
    }),
    t('m_150c', 'SHOP', '天翔の宿', X(14), Y(4), ['m_230c', 'm_warp_pnk'], {
      areaId: 'ds_cyan',
      basePrice: 150,
    }),
    t('m_warp_pnk', 'WARP', '桃の扉(本土)', X(15), Y(4), ['m_150c', 'm_spade'], {
      warpTargetId: 'tr_warp_pnk',
      warpColor: '#ec4899',
      warpLabel: '桃ワープ',
    }),
    t('m_spade', 'MARK', '天空のスペード', X(16), Y(4), ['m_warp_pnk', 'm_190c'], {
      mark: 'SPADE',
    }),
    t('m_190c', 'SHOP', '星の展望台', X(16), Y(5), ['m_spade', 'm_warp_cyn'], {
      areaId: 'ds_cyan',
      basePrice: 190,
    }),
    t('m_warp_cyn', 'WARP', '水色の扉(本土)', X(16), Y(6), ['m_190c', 'm_arc'], {
      warpTargetId: 'tr_warp_cyn',
      warpColor: '#06b6d4',
      warpLabel: '水ワープ',
    }),
    t('m_ch3', 'CHANCE', 'ラッキー★2', X(15), Y(7), ['m_310g', 'm_arc']),
    t('m_arc', 'ARCANE_SHOP', '神殿魔法屋', X(16), Y(7), ['m_warp_cyn', 'm_ch3', 'm_180y']),
    t('m_180y', 'SHOP', '金貨堂', X(16), Y(8), ['m_arc', 'm_280y2'], {
      areaId: 'ds_gold',
      basePrice: 180,
    }),
    t('m_280y2', 'SHOP', '王家の館', X(16), Y(9), ['m_180y', 'm_300y'], {
      areaId: 'ds_gold',
      basePrice: 280,
    }),
    t('m_300y', 'SHOP', '宝玉商館', X(16), Y(10), ['m_280y2', 'm_800y'], {
      areaId: 'ds_gold',
      basePrice: 300,
    }),
    t('m_800y', 'SHOP', '黄金の大聖堂', X(15), Y(11), ['m_300y', 'm_bank'], {
      areaId: 'ds_gold',
      basePrice: 800,
    }),
  ],
};
