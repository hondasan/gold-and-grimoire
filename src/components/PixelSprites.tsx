import React from 'react';
import { JobId, TileState, VacantFacilityType } from '../types/game';

/** 文字列グリッドを水平ランレングス結合して軽量SVG矩形に変換 */
function renderPixelGrid(
  rows: string[],
  palette: Record<string, string>,
): React.ReactNode[] {
  const rects: React.ReactNode[] = [];
  for (let y = 0; y < rows.length; y++) {
    const row = rows[y];
    let x = 0;
    while (x < row.length) {
      const ch = row[x];
      if (ch === '.' || ch === ' ' || !palette[ch]) {
        x++;
        continue;
      }
      let w = 1;
      while (x + w < row.length && row[x + w] === ch) {
        w++;
      }
      rects.push(
        <rect
          key={`${y}_${x}`}
          x={x}
          y={y}
          width={w}
          height={1}
          fill={palette[ch]}
        />,
      );
      x += w;
    }
  }
  return rects;
}

export interface CharacterSpriteProfile {
  hairStyle:
    | 'SPIKY'
    | 'LONG'
    | 'TWIN'
    | 'SHORT'
    | 'PARTED'
    | 'CURLY'
    | 'BOB'
    | 'SIDE'
    | 'PONYTAIL'
    | 'BUNS'
    | 'ELF_LONG'
    | 'CAT_EARS'
    | 'BEARD'
    | 'GLASSES_DRILL'
    | 'MECHA'
    | 'EYEPATCH';
  hair: string;
  hairShade: string;
  skin: string;
  skinShade: string;
  eye: string;
  defaultColor: string;
}

export const CHARACTER_SPRITE_PROFILES: Record<string, CharacterSpriteProfile> = {
  crow: {
    hairStyle: 'SPIKY',
    hair: '#38bdf8',
    hairShade: '#0369a1',
    skin: '#fed7aa',
    skinShade: '#fdba74',
    eye: '#1e3a8a',
    defaultColor: '#2563eb',
  },
  seraphina: {
    hairStyle: 'LONG',
    hair: '#f8fafc',
    hairShade: '#cbd5e1',
    skin: '#ffe4d6',
    skinShade: '#fbcfe8',
    eye: '#4f46e5',
    defaultColor: '#6366f1',
  },
  valkyria: {
    hairStyle: 'TWIN',
    hair: '#f97316',
    hairShade: '#c2410c',
    skin: '#fed7aa',
    skinShade: '#fdba74',
    eye: '#b91c1c',
    defaultColor: '#dc2626',
  },
  nox: {
    hairStyle: 'SHORT',
    hair: '#a78bfa',
    hairShade: '#6d28d9',
    skin: '#fed7aa',
    skinShade: '#fdba74',
    eye: '#581c87',
    defaultColor: '#7c3aed',
  },
  leonhardt: {
    hairStyle: 'PARTED',
    hair: '#facc15',
    hairShade: '#ca8a04',
    skin: '#fed7aa',
    skinShade: '#fdba74',
    eye: '#0369a1',
    defaultColor: '#0ea5e9',
  },
  joker: {
    hairStyle: 'CURLY',
    hair: '#fbbf24',
    hairShade: '#b45309',
    skin: '#fed7aa',
    skinShade: '#fdba74',
    eye: '#9a3412',
    defaultColor: '#d97706',
  },
  lilith: {
    hairStyle: 'BOB',
    hair: '#f472b6',
    hairShade: '#be185d',
    skin: '#ffe4e6',
    skinShade: '#fecdd3',
    eye: '#9d174d',
    defaultColor: '#ec4899',
  },
  astral: {
    hairStyle: 'SIDE',
    hair: '#34d399',
    hairShade: '#047857',
    skin: '#fed7aa',
    skinShade: '#fdba74',
    eye: '#065f46',
    defaultColor: '#16a34a',
  },
  ren: {
    hairStyle: 'PONYTAIL',
    hair: '#1e293b',
    hairShade: '#0f172a',
    skin: '#fed7aa',
    skinShade: '#fdba74',
    eye: '#be123c',
    defaultColor: '#e11d48',
  },
  mei: {
    hairStyle: 'BUNS',
    hair: '#451a03',
    hairShade: '#290f02',
    skin: '#ffe4d6',
    skinShade: '#fdba74',
    eye: '#ea580c',
    defaultColor: '#f97316',
  },
  sylph: {
    hairStyle: 'ELF_LONG',
    hair: '#e2e8f0',
    hairShade: '#94a3b8',
    skin: '#fff1f2',
    skinShade: '#ffe4e6',
    eye: '#0d9488',
    defaultColor: '#14b8a6',
  },
  kuro: {
    hairStyle: 'CAT_EARS',
    hair: '#334155',
    hairShade: '#1e293b',
    skin: '#fed7aa',
    skinShade: '#fdba74',
    eye: '#facc15',
    defaultColor: '#a855f7',
  },
  baron: {
    hairStyle: 'BEARD',
    hair: '#f1f5f9',
    hairShade: '#cbd5e1',
    skin: '#fed7aa',
    skinShade: '#f59e0b',
    eye: '#334155',
    defaultColor: '#64748b',
  },
  claire: {
    hairStyle: 'GLASSES_DRILL',
    hair: '#fde047',
    hairShade: '#ca8a04',
    skin: '#ffe4e6',
    skinShade: '#fecdd3',
    eye: '#0284c7',
    defaultColor: '#0284c7',
  },
  bolt: {
    hairStyle: 'MECHA',
    hair: '#38bdf8',
    hairShade: '#0284c7',
    skin: '#cbd5e1',
    skinShade: '#64748b',
    eye: '#22d3ee',
    defaultColor: '#06b6d4',
  },
  morgan: {
    hairStyle: 'EYEPATCH',
    hair: '#9a3412',
    hairShade: '#7c2d12',
    skin: '#fdba74',
    skinShade: '#ea580c',
    eye: '#1e293b',
    defaultColor: '#ca8a04',
  },
};

function darkenHex(hex: string, factor = 0.72): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return '#1e293b';
  const r = Math.max(0, Math.min(255, Math.round(parseInt(clean.slice(0, 2), 16) * factor)));
  const g = Math.max(0, Math.min(255, Math.round(parseInt(clean.slice(2, 4), 16) * factor)));
  const b = Math.max(0, Math.min(255, Math.round(parseInt(clean.slice(4, 6), 16) * factor)));
  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
}

export interface CharacterPixelSpriteProps {
  characterId: string;
  jobId?: JobId;
  playerColor?: string;
  isDarkLord?: boolean;
  animated?: boolean;
  size?: number;
  className?: string;
}

/**
 * 16x18 ドラクエ風ドット絵キャラスプライト
 * キャラ固有(髪型/髪色) × プレイヤーカラー(青/赤/緑/金) × 職業(18種＋魔王) を合成描画
 */
export const CharacterPixelSprite: React.FC<CharacterPixelSpriteProps> = ({
  characterId,
  jobId = 'WARRIOR',
  playerColor,
  isDarkLord = false,
  animated = false,
  size = 44,
  className = '',
}) => {
  const prof = CHARACTER_SPRITE_PROFILES[characterId] ?? CHARACTER_SPRITE_PROFILES.crow;
  const pCol = isDarkLord ? '#7e22ce' : playerColor || prof.defaultColor;
  const pDark = darkenHex(pCol, 0.68);

  // 16x18 ベースグリッド組み立て
  const grid: string[][] = Array.from({ length: 18 }, () => Array(16).fill('.'));
  const put = (x: number, y: number, ch: string) => {
    if (x >= 0 && x < 16 && y >= 0 && y < 18) grid[y][x] = ch;
  };
  const drawRow = (y: number, xStart: number, pattern: string) => {
    for (let i = 0; i < pattern.length; i++) {
      if (pattern[i] !== '.') put(xStart + i, y, pattern[i]);
    }
  };

  // 1) 基本体＋足（職業別にローブ・重鎧・道着・豪華衣装・軽装を切替）
  const isRobeJob =
    jobId === 'MAGE' ||
    jobId === 'PRIEST' ||
    jobId === 'SAGE' ||
    jobId === 'BISHOP' ||
    jobId === 'DRUID' ||
    jobId === 'FORTUNE_TELLER';
  const isHeavyArmor =
    jobId === 'WARRIOR' ||
    jobId === 'KNIGHT' ||
    jobId === 'HERO' ||
    jobId === 'PALADIN' ||
    jobId === 'ARMAMENTALIST' ||
    jobId === 'DARK_KNIGHT';
  const isMartialJob = jobId === 'MARTIAL_ARTIST' || jobId === 'GODHAND';
  const isShowyJob = jobId === 'GADABOUT' || jobId === 'SUPERSTAR' || jobId === 'DANCER';

  // 頭部土台 (y=4..10)
  drawRow(4, 4, 'OOOOOOOO');
  drawRow(5, 3, 'OHHHHHHHHO');
  drawRow(6, 3, 'OHSSSSSSHO');
  drawRow(7, 3, 'OSSESSSESO');
  drawRow(8, 3, 'OSSSSSSSSO');
  drawRow(9, 4, 'OSSSSSSO');
  drawRow(10, 4, 'OOhSShOO');

  // キャラ固有の髪型バリエーション
  if (prof.hairStyle === 'SPIKY') {
    drawRow(2, 5, 'O.O.O.');
    drawRow(3, 4, 'OHHOHOHO');
    drawRow(4, 3, 'OHHHHHHHHO');
    drawRow(5, 3, 'OHhHHHhhHO');
    put(4, 6, 'H');
    put(11, 6, 'H');
  } else if (prof.hairStyle === 'LONG') {
    drawRow(3, 4, 'OHHHHHHO');
    drawRow(4, 3, 'OHHHHHHHHO');
    for (let y = 6; y <= 12; y++) {
      put(3, y, 'H');
      put(12, y, 'H');
      put(2, y, 'O');
      put(13, y, 'O');
    }
  } else if (prof.hairStyle === 'TWIN') {
    drawRow(3, 4, 'OHHHHHHO');
    drawRow(4, 3, 'OHHHHHHHHO');
    for (let y = 5; y <= 11; y++) {
      put(2, y, y % 2 === 0 ? 'H' : 'h');
      put(13, y, y % 2 === 0 ? 'H' : 'h');
      put(1, y, 'O');
      put(14, y, 'O');
    }
  } else if (prof.hairStyle === 'SHORT') {
    drawRow(3, 4, 'OHHHHHHO');
    drawRow(5, 3, 'OHHHhhHHHO');
    put(11, 6, 'H');
  } else if (prof.hairStyle === 'PARTED') {
    drawRow(3, 4, 'OHHHHHHO');
    drawRow(4, 3, 'OHHhHHHHHO');
    put(7, 6, 'H');
    put(8, 6, 'h');
  } else if (prof.hairStyle === 'CURLY') {
    drawRow(3, 3, 'OOHHHHHOO');
    drawRow(4, 2, 'OHHHHHHHHHO');
    drawRow(5, 2, 'OHhHHHHHhHO');
  } else if (prof.hairStyle === 'BOB') {
    drawRow(3, 4, 'OHHHHHHO');
    drawRow(4, 3, 'OHHHHHHHHO');
    for (let y = 6; y <= 10; y++) {
      put(3, y, 'H');
      put(12, y, 'H');
      put(2, y, 'O');
      put(13, y, 'O');
    }
  } else if (prof.hairStyle === 'SIDE') {
    drawRow(3, 4, 'OHHHHHHO');
    drawRow(4, 3, 'OHHHHHHHHO');
    drawRow(9, 12, 'HO');
    drawRow(10, 12, 'hO');
    drawRow(11, 12, 'HO');
  } else if (prof.hairStyle === 'PONYTAIL') {
    drawRow(3, 4, 'OHHHHHHO');
    drawRow(4, 3, 'OHHHHHHHHO');
    drawRow(5, 3, 'OHhHHHhhHO');
    put(13, 5, 'H');
    put(14, 6, 'H');
    put(14, 7, 'h');
    put(14, 8, 'H');
    put(13, 9, 'h');
  } else if (prof.hairStyle === 'BUNS') {
    drawRow(2, 3, 'OHO..OHO');
    drawRow(3, 2, 'OHHOOOOHHO');
    drawRow(4, 3, 'OHHHHHHHHO');
    drawRow(5, 3, 'OHhHHHhhHO');
    put(3, 3, 'R');
    put(12, 3, 'R');
  } else if (prof.hairStyle === 'ELF_LONG') {
    drawRow(3, 4, 'OHHHHHHO');
    drawRow(4, 3, 'OHHHHHHHHO');
    // 尖ったエルフ耳
    drawRow(7, 1, 'OSS');
    drawRow(7, 12, 'SSO');
    put(2, 8, 'O');
    put(13, 8, 'O');
    for (let y = 8; y <= 12; y++) {
      put(3, y, 'H');
      put(12, y, 'H');
    }
  } else if (prof.hairStyle === 'CAT_EARS') {
    drawRow(2, 3, 'O.O..O.O');
    drawRow(3, 3, 'OHOOOHO');
    drawRow(4, 3, 'OHHHHHHHHO');
    put(4, 3, 'Y');
    put(11, 3, 'Y');
    put(3, 7, 'h');
    put(12, 7, 'h');
  } else if (prof.hairStyle === 'BEARD') {
    drawRow(3, 4, 'OHHHHHHO');
    drawRow(4, 3, 'OHHHHHHHHO');
    // 白い眉とふさふさ顎ひげ
    drawRow(6, 5, 'HH..HH');
    drawRow(9, 4, 'OHHHHHHO');
    drawRow(10, 5, 'OHhHhO');
    drawRow(11, 6, 'OHHO');
  } else if (prof.hairStyle === 'GLASSES_DRILL') {
    drawRow(3, 4, 'OHHHHHHO');
    drawRow(4, 3, 'OHHHHHHHHO');
    // 眼鏡と縦ロール
    drawRow(7, 4, 'OGEOGEO');
    for (let y = 6; y <= 11; y++) {
      put(2, y, y % 2 === 0 ? 'H' : 'h');
      put(13, y, y % 2 === 0 ? 'H' : 'h');
      put(1, y, 'O');
      put(14, y, 'O');
    }
  } else if (prof.hairStyle === 'MECHA') {
    // 金属ボディ＋発光バイザー＋アンテナ
    drawRow(1, 7, 'BO');
    drawRow(2, 7, 'IO');
    drawRow(3, 4, 'OIIIIIIO');
    drawRow(4, 3, 'OIIIIIIIIO');
    drawRow(5, 3, 'OIssssssIO');
    drawRow(6, 3, 'OIIIIIIIIO');
    drawRow(7, 4, 'OBBBBBBO');
    drawRow(8, 4, 'OIIIIIIO');
  } else if (prof.hairStyle === 'EYEPATCH') {
    drawRow(3, 4, 'OHHHHHHO');
    drawRow(4, 3, 'OHHHHHHHHO');
    // ワイルド長髪＋左目眼帯
    drawRow(6, 4, 'OOO');
    drawRow(7, 4, 'OOOESSSO');
    for (let y = 6; y <= 11; y++) {
      put(3, y, 'H');
      put(12, y, 'h');
    }
  }

  // 2) 職業別の帽子・兜（キャラの目・前髪は残しつつトップを上書き）
  if (isDarkLord) {
    drawRow(0, 3, 'O......O');
    drawRow(1, 3, 'OR....RO');
    drawRow(2, 3, 'ORR..RRO');
    drawRow(3, 3, 'OOOCCCOO');
    put(5, 7, 'R');
    put(10, 7, 'R');
  } else if (jobId === 'WARRIOR') {
    drawRow(1, 5, 'O.OO.O');
    drawRow(2, 4, 'OIIIIIIO');
    drawRow(3, 3, 'OIIICCCIIO');
    drawRow(4, 3, 'OIIIIIIIIO');
  } else if (jobId === 'MAGE') {
    drawRow(0, 7, 'OO');
    drawRow(1, 6, 'OCCO');
    drawRow(2, 5, 'OCCCCO');
    drawRow(3, 4, 'OCCCCCCGO');
    drawRow(4, 2, 'OCCCCCCCCCCO');
  } else if (jobId === 'THIEF') {
    drawRow(3, 3, 'OCCCCCCCCO');
    drawRow(4, 3, 'OCCcCCCcCO');
  } else if (jobId === 'PRIEST') {
    drawRow(1, 5, 'OOWWOO');
    drawRow(2, 4, 'OWWWWWWO');
    drawRow(3, 3, 'OWWCCCCWWO');
  } else if (jobId === 'KNIGHT') {
    drawRow(0, 7, 'ORRO');
    drawRow(1, 5, 'OWWWWO');
    drawRow(2, 4, 'OWWWWWWO');
    drawRow(3, 3, 'OWWGGGGWWO');
    drawRow(4, 3, 'OWWWWWWWWO');
  } else if (jobId === 'BATTLEMASTER') {
    drawRow(3, 3, 'OWWWWWWWWO');
    drawRow(4, 3, 'OCCWWWWCCO');
    drawRow(4, 13, 'CCO');
  } else if (jobId === 'SAGE') {
    drawRow(0, 6, 'OGGO');
    drawRow(1, 5, 'OCCGGO');
    drawRow(2, 4, 'OCCCCCCGO');
    drawRow(3, 3, 'OCGGGGGGCO');
  } else if (jobId === 'NINJA') {
    drawRow(2, 4, 'OCCCCCCCO');
    drawRow(3, 3, 'OIIIIIIIIO');
    drawRow(4, 3, 'OIIcCCcIIO');
    drawRow(9, 4, 'OCCCCCCCO');
  } else if (jobId === 'BISHOP') {
    drawRow(0, 6, 'OGGO');
    drawRow(1, 5, 'OWGGWO');
    drawRow(2, 4, 'OWWGGWWO');
    drawRow(3, 3, 'OGGGGGGGGO');
  } else if (jobId === 'HERO') {
    drawRow(1, 5, 'OG..GO');
    drawRow(2, 4, 'OGGGGGGO');
    drawRow(3, 3, 'OGGBBBBGGO');
    drawRow(4, 3, 'OHGGGGGGHO');
  } else if (jobId === 'MARTIAL_ARTIST') {
    // ハチマキ＆結び目
    drawRow(3, 3, 'ORRRRRRRRO');
    drawRow(4, 3, 'ORRRRRRRRO');
    put(13, 3, 'R');
    put(14, 4, 'R');
  } else if (jobId === 'MERCHANT') {
    // 羽根つき緑の商人ベレー帽
    drawRow(1, 10, 'WW');
    drawRow(2, 4, 'OGGGGGGO');
    drawRow(3, 3, 'OCCCCCCCCO');
    drawRow(4, 3, 'OCCGGGGCCO');
  } else if (jobId === 'GADABOUT') {
    // 遊び人ウサ耳＆ピエロ帽
    drawRow(0, 4, 'OO....OO');
    drawRow(1, 4, 'OYO..OYO');
    drawRow(2, 4, 'OYO..OYO');
    drawRow(3, 3, 'OYYGYYGYYO');
    drawRow(4, 3, 'OCCYYYYCCO');
  } else if (jobId === 'ARMAMENTALIST') {
    // 魔法戦士の魔導サーキュレット＆羽根兜
    drawRow(1, 4, 'OB....BO');
    drawRow(2, 4, 'OBCCCCBO');
    drawRow(3, 3, 'OICBBBBICO');
    drawRow(4, 3, 'OIIWWWWIIO');
  } else if (jobId === 'PALADIN') {
    // パラディンの純白聖騎士ヘルム
    drawRow(0, 6, 'OGGO');
    drawRow(1, 5, 'OWWWWO');
    drawRow(2, 4, 'OWWWWWWO');
    drawRow(3, 3, 'OWWGWWGWWO');
    drawRow(4, 3, 'OWWBBBBWWO');
  } else if (jobId === 'SUPERSTAR') {
    // スーパースターの煌びやかスタークラウン
    drawRow(1, 5, 'OG.YY.GO');
    drawRow(2, 4, 'OGGGGGGO');
    drawRow(3, 3, 'OYGWWWWGYO');
  } else if (jobId === 'GODHAND') {
    // ゴッドハンドの黄金闘気＋王冠鉢巻
    drawRow(0, 3, 'G.G..G.G');
    drawRow(1, 5, 'OG..GO');
    drawRow(2, 4, 'OGGGGGGO');
    drawRow(3, 3, 'ORRGGGGRRO');
    drawRow(4, 3, 'ORRRRRRRRO');
  } else if (jobId === 'DRUID') {
    // 天地雷鳴士の神官烏帽子＆精霊宝冠
    drawRow(0, 6, 'OVVO');
    drawRow(1, 5, 'OGVVGO');
    drawRow(2, 4, 'OVVGGVVO');
    drawRow(3, 3, 'OWGGGGGGWO');
    drawRow(4, 3, 'OVVBBBBVVO');
  } else if (jobId === 'DANCER') {
    // 踊り子のティアラ＆紅の花飾り
    drawRow(2, 5, 'OR..GO');
    drawRow(3, 4, 'OYYGGYYO');
    drawRow(4, 3, 'ORGYWWYGRO');
  } else if (jobId === 'PIRATE') {
    // 海賊の三角帽＆ドクロ紋章
    drawRow(1, 4, 'OCCCCCCCO');
    drawRow(2, 3, 'OCcWWWCcO');
    drawRow(3, 2, 'OCCCWGWCCCO');
    drawRow(4, 3, 'OCCCCCCCCO');
  } else if (jobId === 'RANGER') {
    // レンジャーの羽根付き旅帽子
    drawRow(1, 10, 'GG');
    drawRow(2, 4, 'OCCCCCCCO');
    drawRow(3, 3, 'OCcGGGGcCO');
    drawRow(4, 3, 'OCCCCCCCCO');
  } else if (jobId === 'MONSTER_MASTER') {
    // まもの使いのツノ兜ターバン
    drawRow(1, 3, 'OW....WO');
    drawRow(2, 4, 'OCCCCCCCO');
    drawRow(3, 3, 'OCGGGGGGCO');
    drawRow(4, 3, 'ORRRRRRRRO');
  } else if (jobId === 'FORTUNE_TELLER') {
    // 占い師の神秘ターバン＆三日月
    drawRow(1, 6, 'OGGO');
    drawRow(2, 4, 'OVVVVVVVO');
    drawRow(3, 3, 'OVGVVVVGVO');
    drawRow(4, 3, 'OVVVBBVVVO');
  } else if (jobId === 'DARK_KNIGHT') {
    // 魔剣士の漆黒ツノ兜＆紅バイザー
    drawRow(0, 3, 'OV....VO');
    drawRow(1, 4, 'OVV..VVO');
    drawRow(2, 4, 'OIIVVVVO');
    drawRow(3, 3, 'OIIIRRIIIO');
    drawRow(4, 3, 'OIIIIIIIIO');
  }

  // 3) 胴体＆マント（プレイヤーカラー C / c で誰が見てもわかる！）
  if (isRobeJob) {
    drawRow(11, 3, 'OCCCCCCCCO');
    drawRow(12, 2, jobId === 'DRUID' ? 'OVVGGGGVVO' : 'OCcGGGGcCCO');
    drawRow(13, 2, jobId === 'DRUID' ? 'OVVVGGVVVVO' : 'OCCCCGCCCCO');
    drawRow(14, 3, jobId === 'DRUID' ? 'OWWVGGVVWO' : 'OCCCcGcCCCO');
    drawRow(15, 3, 'OCCCCCCCCO');
    drawRow(16, 4, 'OLL..LLO');
    drawRow(17, 4, 'OOO..OOO');
  } else if (isHeavyArmor) {
    drawRow(11, 2, jobId === 'PALADIN' ? 'OWWWCCCCWWWO' : 'OIIICCCCIIIO');
    drawRow(12, 2, jobId === 'PALADIN' ? 'OWCCCCCCCCWO' : 'OICCCCCCCICO');
    drawRow(13, 3, jobId === 'ARMAMENTALIST' ? 'OBBGGGGBBO' : 'OIGGGGGGO');
    drawRow(14, 3, 'OICcCCcCO');
    drawRow(15, 4, 'OII..IIO');
    drawRow(16, 4, 'OLL..LLO');
    drawRow(17, 4, 'OOO..OOO');
  } else if (isMartialJob) {
    // 道着＆黒帯／黄金帯
    drawRow(11, 3, 'OCCCCCCCCO');
    drawRow(12, 3, jobId === 'GODHAND' ? 'ORRGGGGGRRO' : 'OCCRLLRCCO');
    drawRow(13, 3, jobId === 'GODHAND' ? 'OGGGGGGGGO' : 'OCCCCCCCCO');
    drawRow(14, 4, 'OCCO..OCCO');
    drawRow(15, 4, 'OCCC..CCCO');
    drawRow(16, 4, 'OWW....WWO');
    drawRow(17, 4, 'OOO....OOO');
  } else if (isShowyJob) {
    // 華やかな衣装＆リボン
    drawRow(11, 3, 'OYYCCCCYYO');
    drawRow(12, 2, 'OGYYYYGGGGYO');
    drawRow(13, 3, 'OCCCCCCCCO');
    drawRow(14, 4, 'OYYG..GYYO');
    drawRow(15, 4, 'OLL....LLO');
    drawRow(16, 4, 'OLL....LLO');
    drawRow(17, 4, 'OOO....OOO');
  } else {
    drawRow(11, 3, 'OCCCCCCCCO');
    drawRow(12, 3, jobId === 'MERCHANT' ? 'OCCGGGGCCO' : 'OCCLLLLCCO');
    drawRow(13, 3, 'OCCGLLGCCO');
    drawRow(14, 4, 'OCCCCCCCO');
    drawRow(15, 4, 'OLL..LLO');
    drawRow(16, 4, 'OLL..LLO');
    drawRow(17, 4, 'OOO..OOO');
  }

  // 魔王マントアクセント
  if (isDarkLord) {
    for (let y = 10; y <= 15; y++) {
      put(1, y, 'O');
      put(2, y, 'c');
      put(13, y, 'c');
      put(14, y, 'O');
    }
  }

  // 4) 右手(画面右側 x=13..15)＆左手(x=0..2)の職業武器・盾
  if (
    jobId === 'WARRIOR' ||
    jobId === 'KNIGHT' ||
    jobId === 'HERO' ||
    jobId === 'ARMAMENTALIST' ||
    jobId === 'PALADIN' ||
    jobId === 'DARK_KNIGHT' ||
    jobId === 'PIRATE'
  ) {
    // 右手に剣/魔法剣/聖槍/魔大剣/カットラス・左手に盾
    const bladeCh = jobId === 'ARMAMENTALIST' ? 'B' : jobId === 'DARK_KNIGHT' ? 'V' : 'W';
    put(14, 5, jobId === 'PALADIN' ? 'O' : '.');
    put(14, 6, jobId === 'PALADIN' ? 'W' : 'O');
    put(14, 7, bladeCh);
    put(14, 8, bladeCh);
    put(14, 9, bladeCh);
    put(14, 10, bladeCh);
    put(13, 11, 'G');
    put(14, 11, 'G');
    put(15, 11, 'G');
    put(14, 12, 'P');
    if (jobId === 'KNIGHT' || jobId === 'HERO' || jobId === 'PALADIN' || jobId === 'DARK_KNIGHT') {
      drawRow(10, 0, 'OWWO');
      drawRow(11, 0, jobId === 'PALADIN' ? 'OGWO' : jobId === 'DARK_KNIGHT' ? 'OVRO' : 'OGCO');
      drawRow(12, 0, jobId === 'PALADIN' ? 'OWGO' : jobId === 'DARK_KNIGHT' ? 'OVVO' : 'OCCO');
      drawRow(13, 0, 'OGGO');
    }
  } else if (
    jobId === 'MAGE' ||
    jobId === 'PRIEST' ||
    jobId === 'SAGE' ||
    jobId === 'BISHOP' ||
    jobId === 'DRUID' ||
    jobId === 'SUPERSTAR' ||
    jobId === 'FORTUNE_TELLER'
  ) {
    // 魔導杖・聖杖・精霊宝珠・スターステッキ・水晶杖
    put(14, 5, 'O');
    put(
      14,
      6,
      jobId === 'PRIEST' || jobId === 'BISHOP'
        ? 'G'
        : jobId === 'SUPERSTAR'
          ? 'Y'
          : jobId === 'DRUID' || jobId === 'FORTUNE_TELLER'
            ? 'V'
            : 'B',
    );
    put(13, 6, 'G');
    put(15, 6, 'G');
    put(14, 7, 'G');
    for (let y = 8; y <= 14; y++) put(14, y, 'P');
  } else if (jobId === 'RANGER') {
    // 翠風の弓
    put(14, 6, 'O');
    put(15, 7, 'P');
    put(15, 8, 'P');
    put(15, 9, 'P');
    put(15, 10, 'P');
    put(14, 11, 'O');
    put(13, 8, 'G');
  } else if (jobId === 'MONSTER_MASTER') {
    // 魔獣のムチ
    put(14, 8, 'L');
    put(15, 9, 'L');
    put(15, 10, 'R');
    put(14, 11, 'G');
  } else if (jobId === 'THIEF' || jobId === 'NINJA' || jobId === 'BATTLEMASTER' || jobId === 'DANCER') {
    // 双剣 / 刀 / 短剣 / 戦扇
    put(14, 8, jobId === 'DANCER' ? 'Y' : 'W');
    put(14, 9, jobId === 'DANCER' ? 'G' : 'W');
    put(14, 10, jobId === 'DANCER' ? 'Y' : 'W');
    put(14, 11, 'G');
    put(14, 12, 'P');
    if (jobId === 'BATTLEMASTER' || jobId === 'NINJA' || jobId === 'DANCER') {
      put(1, 8, jobId === 'DANCER' ? 'Y' : 'W');
      put(1, 9, jobId === 'DANCER' ? 'G' : 'W');
      put(1, 10, jobId === 'DANCER' ? 'Y' : 'W');
      put(1, 11, 'G');
    }
  } else if (jobId === 'MARTIAL_ARTIST' || jobId === 'GODHAND') {
    // 鉄のツメ / 黄金ナックル
    const fistCh = jobId === 'GODHAND' ? 'G' : 'I';
    drawRow(11, 13, `${fistCh}${fistCh}`);
    drawRow(12, 13, `W${fistCh}`);
    drawRow(11, 1, `${fistCh}${fistCh}`);
    drawRow(12, 1, `${fistCh}W`);
  } else if (jobId === 'MERCHANT') {
    // そろばん＆金貨袋
    drawRow(11, 13, 'GG');
    drawRow(12, 13, 'GG');
    drawRow(11, 0, 'PPP');
    drawRow(12, 0, 'GGG');
  } else if (jobId === 'GADABOUT') {
    // ポンポン/ステッキ
    put(14, 9, 'Y');
    put(13, 10, 'Y');
    put(15, 10, 'G');
    put(14, 11, 'P');
    put(1, 10, 'Y');
    put(0, 11, 'G');
  }

  // レア隠し職：ドラゴン・はぐれメタルは専用のモンスター姿へ変化
  if (jobId === 'DRAGON') {
    const dragonRows = [
      '..G..........G..',
      '.OG..........GO.',
      '.OGG..OOOO..GGO.',
      '..OO.OCCCCO.OO..',
      '.OO.OCWOCWCO.OO.',
      'OCCOOCCCCCCOOCCO',
      'OcCCOOCCWWOOCCCc',
      'OccCCOOOOOOCCccO',
      '.OcccCCCCCCcccO.',
      '..OOOCGGGGCOOO..',
      '...OCCGGGGCCO...',
      '...OCCGGGGCCOR..',
      '...OCCGGGGCCOGR.',
      '...OCcCCCCcCOOO.',
      '...OCCO..OCCO...',
      '..OGGGO..OGGGO..',
      '..OOOO....OOOO..',
      '................',
    ];
    for (let y = 0; y < 18; y++) {
      for (let x = 0; x < 16; x++) {
        grid[y][x] = dragonRows[y][x];
      }
    }
  } else if (jobId === 'LIQUID_METAL_SLIME') {
    const slimeRows = [
      '................',
      '................',
      '.........WO.....',
      '........OWWO....',
      '.......OWWWWO...',
      '....OOOOOOOOO...',
      '..OOWWWIIIIIIOO.',
      '.OWWWIIIIIIIIIIO',
      '.OWWIOWOIOWOIIIO',
      'OWWIIOOWIOOWIIIc',
      'OWIIIIIIIIIIIIIc',
      'OIIIIWIIIIWIIIIc',
      'OIIIIIIIIIIIIIcO',
      '.OccCCCCCCCCccO.',
      '..OOCCCCCCCCOO..',
      '....OOOOOOOO....',
      '................',
      '................',
    ];
    for (let y = 0; y < 18; y++) {
      for (let x = 0; x < 16; x++) {
        grid[y][x] = slimeRows[y][x];
      }
    }
  } else if (jobId === 'KILLER_MACHINE') {
    const kmRows = [
      '......O..O......',
      '.....OICICO.....',
      '....OIIIIIIO....',
      '....OIORROIO....',
      '....OIIIIIIO....',
      '..W..OCCCCO..W..',
      '.WO.OICCCCIO.OW.',
      '.WOOICGGGGCIoOW.',
      '.WO.OCCcCCCO.OW.',
      '..O..OCCCCO..O..',
      '....OICCCCIO....',
      '....OIIOOIIO....',
      '....OII..IIO....',
      '....OCC..CCO....',
      '...OICO..OCIO...',
      '...OOO....OOO...',
      '................',
      '................',
    ];
    for (let y = 0; y < 18; y++) {
      for (let x = 0; x < 16; x++) {
        grid[y][x] = kmRows[y][x];
      }
    }
  }

  const palette: Record<string, string> = {
    O: '#090d16',
    H: prof.hair,
    h: prof.hairShade,
    S: prof.skin,
    s: prof.skinShade,
    E: prof.eye,
    C: pCol,
    c: pDark,
    G: '#facc15',
    W: '#f8fafc',
    I: '#94a3b8',
    L: '#78350f',
    R: '#ef4444',
    B: '#38bdf8',
    P: '#92400e',
    Y: '#ec4899',
    V: '#7c3aed',
  };

  const rows = grid.map((r) => r.join(''));

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 18"
      className={`pixelated shrink-0 select-none ${animated ? 'animate-dq-walk' : ''} ${className}`}
      shapeRendering="crispEdges"
      aria-label={characterId}
    >
      {renderPixelGrid(rows, palette)}
    </svg>
  );
};

interface MonsterTemplate {
  rows: string[];
  palette: Record<string, string>;
}

const SLIME_KNIGHT_ROWS = [
  '......OOOO......',
  '.....OGGGGO.....',
  '....OGGGGGGO....',
  '....OGSSSSGO....',
  '.....OSEESO.....',
  '..O...OOOO...O..',
  '..WO.OCCCCC.OO..',
  '..WOOCBBBBBBCO..',
  '..G.OBBBBBBBBO..',
  '....OBBWBBWBBO..',
  '...OBBBBBBBBBBO.',
  '...OBBBEBBBEBBO.',
  '...OBBBBBBBBBBO.',
  '....OBbBBBBbBO..',
  '.....OOOOOOOO...',
  '................',
];

const GOBLIN_ROWS = [
  '................',
  '....OO....OO....',
  '...OGGOOOOGGO...',
  '....OGGGGGGO....',
  '....OGEGGGGO....',
  '....OGGGGGGO....',
  '.....OSSSSO.....',
  '...OOCCCCCCOO...',
  '..OCCCCGGCCCCO..',
  '..OSSCCCCCCSSO..',
  '....OCCCCCCCO...',
  '...OCCCCCCCCO...',
  '....OLL..LLO....',
  '....OLL..LLO....',
  '....OOO..OOO....',
  '................',
];

const IMP_ROWS = [
  '..OO........OO..',
  '..OROO....OORO..',
  '...OOROOOOORO...',
  '....ORRRRRRO....',
  '..OOOREERRREOOO.',
  '.ORRROORRRROORRO',
  '.ORRRORRRRRORRR.',
  '..OO.ORRRRO.OO..',
  '....ORRRRRRO....',
  '...ORRRRRRRRO...',
  '..O.ORR..RRO.O..',
  '....ORR..RRO....',
  '....OO....OO....',
  '.....R....R.....',
  '................',
  '................',
];

const WOLF_ROWS = [
  '................',
  '..OO........OO..',
  '.OAAO......OAAO.',
  '.OAAAOOOOOOAAAO.',
  '..OAAAAAAAAAO...',
  '..OAAEEAAEEAO...',
  '..OAAWAAAAWAO...',
  '...OOAAAAAAOO...',
  '....OAAAAAAO....',
  '..OOAAAAAAAAOO..',
  '.OAAAAAAAAAAAAO.',
  '.OAA.OAAAAO.AAO.',
  '.OO..OAAO.O..OO.',
  '.....OAAO.OAAO..',
  '.....OOOO.OOOO..',
  '................',
];

const GOLEM_ROWS = [
  '.....OOOOOO.....',
  '....OAAAAAAO....',
  '...OAEEAAEEAO...',
  '...OAAAAAAAAO...',
  '.OOOAAAAAAAAOOO.',
  'OAAAOAAAAAAOAAAO',
  'OAAAOAAAAAAOAAAO',
  'OAAAOAAAAAAOAAAO',
  '.OO.OAAAAAAO.OO.',
  '....OAAAAAAO....',
  '...OAAAOOAAAO...',
  '...OAAO..OAAO...',
  '...OAAO..OAAO...',
  '..OAAAO..OAAAO..',
  '..OOOOO..OOOOO..',
  '................',
];

const BAT_ROWS = [
  '................',
  '....OO....OO....',
  '...OAAO..OAAO...',
  '...OAAOOOOAAO...',
  '..OOAAAAAAAAOO..',
  '.OAAOAEAAEAOOAO.',
  'OAAAOAAAAAAOAAAO',
  'OAAOOAAWWAAOOAAO',
  'OAO..OAAAAO..OAO',
  '.O...OAAAAO...O.',
  '.....OAAAAO.....',
  '......OAAO......',
  '.....OO..OO.....',
  '................',
  '................',
  '................',
];

const MACHINE_ROWS = [
  '......OOOO......',
  '....OOAAAOO.....',
  '...OAARRRAAO....',
  '...OAAAAAAAOO...',
  '.OOAAAAAAAAAWWO.',
  'OWWOAAAAAAAAO...',
  '..O.OAAAAAAO....',
  '....OAAEEAAO....',
  '...OAAAAAAAAO...',
  '..OOAAACCCAAOO..',
  '..O..OAAAAO..O..',
  '.....OAAOAAO....',
  '....OAAO..OAAO..',
  '....OOO....OOO..',
  '................',
  '................',
];

const MAGE_MONSTER_ROWS = [
  '......OOOO......',
  '.....OCCCCO.....',
  '....OCCCCCCOO...',
  '...OCCCCCCCCO...',
  '..OOCCCCCCCCOO..',
  '....OOEEEEOO....',
  '....OCCCCCCCO...',
  '...OCCCCCCCCCO..',
  '..OCCCGGGGCCCOO.',
  '..OCCCCCCCCCCOG.',
  '...OCCCCCCCCO.G.',
  '...OCCCCCCCCO.G.',
  '....OCCCCCCCO...',
  '....OOO..OOOO...',
  '................',
  '................',
];

const DRAGON_ROWS = [
  '....OO....OO....',
  '...OAAO..OAAO...',
  '....OAAAAAAO....',
  '..OOOAAEEAAOOO..',
  '.OAAOAAAAAAOAAO.',
  'OAAAOAAWWAAOAAAO',
  'OAA.OAAAAAAO.AAO',
  '.OO..OCCCCO..OO.',
  '....OCCCCCCCO...',
  '...OAACCCCAAAO..',
  '..OAA.OAAO.AAAO.',
  '......OAAO.AAO..',
  '.....OAAO..OO...',
  '....OAAO........',
  '....OOO.........',
  '................',
];

const PHOENIX_ROWS = [
  '.......OO.......',
  '......ORRO......',
  '..OO.OREEO.OO...',
  '.ORRROORROORRRO.',
  'ORGGGOORROOGGGRO',
  'ORGGOORRRROOGGRO',
  '.OO..ORGGRO..OO.',
  '.....ORGGRO.....',
  '....ORRRRRRO....',
  '....ORRGGRRO....',
  '.....OR..RO.....',
  '....OR....RO....',
  '...OG......GO...',
  '................',
  '................',
  '................',
];

const MONSTER_TEMPLATES: Record<string, MonsterTemplate> = {
  m_slime_knight: {
    rows: SLIME_KNIGHT_ROWS,
    palette: { O: '#090d16', G: '#94a3b8', S: '#fed7aa', E: '#0f172a', C: '#ef4444', B: '#38bdf8', b: '#0284c7', W: '#ffffff' },
  },
  m_goblin_merchant: {
    rows: GOBLIN_ROWS,
    palette: { O: '#090d16', G: '#4ade80', S: '#86efac', E: '#ef4444', C: '#a16207', L: '#78350f' },
  },
  m_imp_mage: {
    rows: IMP_ROWS,
    palette: { O: '#090d16', R: '#a855f7', E: '#facc15' },
  },
  m_wild_wolf: {
    rows: WOLF_ROWS,
    palette: { O: '#090d16', A: '#94a3b8', E: '#ef4444', W: '#f8fafc' },
  },
  m_stone_sentry: {
    rows: GOLEM_ROWS,
    palette: { O: '#090d16', A: '#a8a29e', E: '#f59e0b' },
  },
  m_phantom_crow: {
    rows: BAT_ROWS,
    palette: { O: '#090d16', A: '#6366f1', E: '#facc15', W: '#ffffff' },
  },
  m_crimson_gargoyle: {
    rows: DRAGON_ROWS,
    palette: { O: '#090d16', A: '#dc2626', C: '#fb923c', E: '#facc15', W: '#ffffff' },
  },
  m_crystal_golem: {
    rows: GOLEM_ROWS,
    palette: { O: '#090d16', A: '#facc15', E: '#38bdf8' },
  },
  m_shadow_assassin: {
    rows: MACHINE_ROWS,
    palette: { O: '#090d16', A: '#64748b', R: '#ef4444', E: '#38bdf8', C: '#0ea5e9', W: '#f8fafc' },
  },
  m_lich_scholar: {
    rows: MAGE_MONSTER_ROWS,
    palette: { O: '#090d16', C: '#4f46e5', E: '#facc15', G: '#fbbf24' },
  },
  m_vampire_baron: {
    rows: BAT_ROWS,
    palette: { O: '#090d16', A: '#991b1b', E: '#fde047', W: '#ffffff' },
  },
  m_thunder_wyvern: {
    rows: DRAGON_ROWS,
    palette: { O: '#090d16', A: '#0284c7', C: '#38bdf8', E: '#fde047', W: '#ffffff' },
  },
  m_black_knight: {
    rows: SLIME_KNIGHT_ROWS,
    palette: { O: '#090d16', G: '#334155', S: '#475569', E: '#ef4444', C: '#991b1b', B: '#4c1d95', b: '#2e1065', W: '#f8fafc' },
  },
  m_astral_archmage: {
    rows: MAGE_MONSTER_ROWS,
    palette: { O: '#090d16', C: '#7e22ce', E: '#38bdf8', G: '#fde047' },
  },
  m_crimson_valkyrie: {
    rows: WOLF_ROWS,
    palette: { O: '#090d16', A: '#b91c1c', E: '#fde047', W: '#fef08a' },
  },
  m_abyss_titan: {
    rows: GOLEM_ROWS,
    palette: { O: '#090d16', A: '#ea580c', E: '#fef08a' },
  },
  m_eclipse_phoenix: {
    rows: PHOENIX_ROWS,
    palette: { O: '#090d16', R: '#ef4444', G: '#facc15', E: '#ffffff' },
  },
  m_ancient_dragon: {
    rows: DRAGON_ROWS,
    palette: { O: '#090d16', A: '#15803d', C: '#facc15', E: '#ef4444', W: '#ffffff' },
  },
  m_dragon_lord_purple: {
    rows: DRAGON_ROWS,
    palette: { O: '#090d16', A: '#7e22ce', C: '#a855f7', E: '#facc15', W: '#f8fafc' },
  },
};

export const MonsterPixelSprite: React.FC<{
  monsterId?: string;
  size?: number;
  className?: string;
}> = ({ monsterId = 'm_slime_knight', size = 64, className = '' }) => {
  const tmpl = MONSTER_TEMPLATES[monsterId] ?? MONSTER_TEMPLATES.m_slime_knight;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      className={`pixelated shrink-0 select-none ${className}`}
      shapeRendering="crispEdges"
      aria-label={monsterId}
    >
      {renderPixelGrid(tmpl.rows, tmpl.palette)}
    </svg>
  );
};

/** 増資による店舗建物グレード (0=空き店, 1=木造商店, 2=レンガ2階, 3=双塔大商店, 4=王宮ショップ) */
export function getShopBuildingTier(
  ownerId: string | null | undefined,
  shopValue: number,
  basePrice: number,
): 0 | 1 | 2 | 3 | 4 {
  if (!ownerId) return 0;
  const ratio = shopValue / Math.max(1, basePrice);
  if (ratio >= 2.8) return 4;
  if (ratio >= 2.0) return 3;
  if (ratio >= 1.4) return 2;
  return 1;
}

export function getShopBuildingTierLabel(tier: 0 | 1 | 2 | 3 | 4): string {
  switch (tier) {
    case 0:
      return '空き屋台';
    case 1:
      return '木造商店';
    case 2:
      return 'レンガ2階店';
    case 3:
      return '双塔の大商店';
    case 4:
      return '王宮ショップ';
  }
}

export const ShopBuildingSprite: React.FC<{
  tier: 0 | 1 | 2 | 3 | 4;
  roofColor?: string;
  size?: number;
  className?: string;
}> = ({ tier, roofColor = '#2563eb', size = 34, className = '' }) => {
  const roofDark = darkenHex(roofColor, 0.72);
  let rows: string[];

  if (tier === 0) {
    rows = [
      '................',
      '................',
      '...OOOOOOOOOO...',
      '..OWWBBBBBBWWO..',
      '..OBBWWWWWWBBO..',
      '..OOOOOOOOOOOO..',
      '...P........P...',
      '...P..GGGG..P...',
      '...P..GGGG..P...',
      '..OPPPPPPPPPPO..',
      '..OPPPPPPPPPPO..',
      '..OOOOOOOOOOOO..',
    ];
  } else if (tier === 1) {
    rows = [
      '.......O........',
      '......OR........',
      '...OOOOOOOOOO...',
      '..ORRRRRRRRRRO..',
      '.ORRrRRRRRRrRRO.',
      '.OOOOOOOOOOOOOO.',
      '..OPPPPPPPPPPO..',
      '..OP.BB..DD.PO..',
      '..OP.BB..DD.PO..',
      '..OPPPPPPPPPPO..',
      '..OOOOOOOOOOOO..',
      '................',
    ];
  } else if (tier === 2) {
    rows = [
      '.......OO.......',
      '..OOOOOOOOOOOO..',
      '.ORRRRRRRRRRRRO.',
      'ORRrRRRRRRRRrRRO',
      'OOOOOOOOOOOOOOOO',
      '.OLLLLGGGGLLLLO.',
      '.OLLLLBBBBLLLLO.',
      '.OLBBLLLLLLBBPO.',
      '.OLLLLDDDDLLLLO.',
      '.OLLLLDDDDLLLLO.',
      '.OOOOOOOOOOOOOO.',
      '................',
    ];
  } else if (tier === 3) {
    rows = [
      '.OO..........OO.',
      '.OG..........GO.',
      '.OOOO.OOOO.OOOO.',
      'ORRRRORRRRROORRO',
      'ORrRRORrRRROORrO',
      'OOOOOOOOOOOOOOOO',
      'OSWWSOSBBWSOSWWO',
      'OSSSSOSBBWSOSSSO',
      'OSSSSODDDDOSSSSO',
      'OSSSSODDDDOSSSSO',
      'OOOOOOOOOOOOOOOO',
      '................',
    ];
  } else {
    rows = [
      '..G....OO....G..',
      '.OOO..OGGO..OOO.',
      '.ORROOGGGGOORRO.',
      'ORRRRRGGGGRRRRRO',
      'ORrRRRGGGGRRrRRO',
      'OOOOOOOOOOOOOOOO',
      'OGBWWGGGGGGWWBGO',
      'OSSWWGDDDDGWWSSO',
      'OGGGGGDDDDGGGGGO',
      'OSSSSGDDDDGSSSSO',
      'OOOOOOOOOOOOOOOO',
      '................',
    ];
  }

  const palette: Record<string, string> = {
    O: '#0f172a',
    R: roofColor,
    r: roofDark,
    P: '#b45309',
    L: '#c2410c',
    S: '#e2e8f0',
    W: '#f8fafc',
    B: '#38bdf8',
    D: '#451a03',
    G: '#facc15',
  };

  return (
    <svg
      width={size}
      height={Math.round(size * 0.75)}
      viewBox="0 0 16 12"
      className={`pixelated shrink-0 select-none ${tier === 4 ? 'animate-shop-sparkle' : ''} ${className}`}
      shapeRendering="crispEdges"
    >
      {renderPixelGrid(rows, palette)}
    </svg>
  );
};

export const FacilityPixelSprite: React.FC<{
  type: TileState['type'];
  facilityType?: VacantFacilityType | null;
  size?: number;
}> = ({ type, facilityType = null, size = 28 }) => {
  let rows: string[] = [];
  let palette: Record<string, string> = {
    O: '#0f172a',
    W: '#f8fafc',
    S: '#cbd5e1',
    s: '#64748b',
    G: '#facc15',
    R: '#ef4444',
    B: '#38bdf8',
    P: '#a855f7',
    E: '#22c55e',
    L: '#92400e',
  };

  if (type === 'BANK') {
    // お城アイコン
    rows = [
      '..O...O..O...O..',
      '.ORO..OOOO..ORO.',
      '.OSO..OGGO..OSO.',
      '.OOOOOOOOOOOOOO.',
      '.OSSSOSSSSOSSSO.',
      '.OSSWSSSSSSWSSO.',
      '.OSSSOSSSSOSSSO.',
      '.OSSSOLLLLOOSSO.',
      '.OSSSOLWWLOOSSO.',
      '.OSSSOLWWLOOSSO.',
      '.OOOOOOOOOOOOOO.',
      '................',
    ];
  } else if (type === 'ARMORY') {
    // 剣の武器屋
    rows = [
      '...........OO...',
      '..........OWWO..',
      '.........OWWWO..',
      '........OWWWO...',
      '..OO...OGGGO....',
      '..OGG.OGGG......',
      '..OGGOGG........',
      '..OLLLL.........',
      '.OLLOO..........',
      '.OO.............',
      '................',
      '................',
    ];
  } else if (type === 'ARCANE_SHOP') {
    // 魔法帽子と杖の魔法屋
    rows = [
      '......OO........',
      '.....OPPO.......',
      '....OPPPPO......',
      '...OPPPGGO......',
      '..OPPPPPPPPO....',
      '.OOOOOOOOOOOO...',
      '...O..BB..O.....',
      '......GG........',
      '......PP........',
      '......PP........',
      '................',
      '................',
    ];
  } else if (type === 'TREASURE') {
    // 宝箱
    rows = [
      '................',
      '..OOOOOOOOOOOO..',
      '.OLLLLGGGGLLLLO.',
      '.OLGGLLLLLLGGLO.',
      '.OOOOOOOOOOOOOO.',
      '.OGGLLLLLLLLGGO.',
      '.OLLGGGWWGGGLLO.',
      '.OLLGGGGGGGGLLO.',
      '.OOOOOOOOOOOOOO.',
      '................',
      '................',
      '................',
    ];
  } else if (type === 'CASINO') {
    // コイン＆星カジノ
    rows = [
      '....OOOOOOOO....',
      '..OOGGGGGGGGOO..',
      '.OGGGGGWWGGGGGO.',
      '.OGGGRRRRRRGGGO.',
      '.OGGRWWGGGWRGGO.',
      '.OGGRRRRRRRRGGO.',
      '..OOGGGGGGGGOO..',
      '....OOOOOOOO....',
      '................',
      '................',
      '................',
      '................',
    ];
  } else if (type === 'STOCK') {
    // 証券所（伸びるグラフ＆金貨）
    rows = [
      '............OO..',
      '...........OBO..',
      '.........OOOBO..',
      '........OBBO....',
      '......OOBO......',
      '....OOBO........',
      '..OOBO....GGG...',
      '.OOOOOOOOOGGGO..',
      '.OSSSSSSSSSSSO..',
      '.OOOOOOOOOOOOO..',
      '................',
      '................',
    ];
  } else if (type === 'WARP') {
    // 旅の扉
    rows = [
      '...OOOOOOOOOO...',
      '..OBBBBBBBBBBO..',
      '.OBBPPPPPPPPBBO.',
      '.OBPWPPBBPPWPBO.',
      '.OBPPBBBBBBPPBO.',
      '.OBPPBWWWWBPPBO.',
      '.OBPPBBBBBBPPBO.',
      '.OBBPPPPPPPPBBO.',
      '..OBBBBBBBBBBO..',
      '...OOOOOOOOOO...',
      '................',
      '................',
    ];
  } else if (type === 'CHANCE') {
    // チャンス（？クリスタル）
    rows = [
      '....OOOOOOOO....',
      '..OOGGGGGGGGOO..',
      '.OGGWWGGGGWWGGO.',
      '.OGGGGGWWGGGGGO.',
      '.OGGGGGWWGGGGGO.',
      '..OOGGGGGGGGOO..',
      '....OGGWWGGO....',
      '....OOOOOOOO....',
      '................',
      '................',
      '................',
      '................',
    ];
  } else if (type === 'HOLIDAY') {
    // 宿屋
    rows = [
      '...OOOOOOOOOO...',
      '..OEEEEEEEEEEO..',
      '.OEEWWWWWWWWEEO.',
      '.OOOOOOOOOOOOOO.',
      '..OSSSSSSSSSSO..',
      '..OSWWSSSSWWSSO.',
      '..OSSSSLLSSSSO..',
      '..OSSSSLLSSSSO..',
      '..OOOOOOOOOOOO..',
      '................',
      '................',
      '................',
    ];
  } else {
    // VACANT / 施設
    if (facilityType === 'CHECKPOINT' || facilityType === 'TAX_OFFICE') {
      rows = [
        '...OOOOOOOOOO...',
        '..ORRRRRRRRRRO..',
        '..OSSSWWWWSSSO..',
        '..OSSSSSSSSSSO..',
        '..OSSSOLLOOSSO..',
        '..OOOOOOOOOOOO..',
      ];
    } else if (facilityType === 'ARCANE_TOWER') {
      rows = [
        '.....OOOO.....',
        '....OPPPPO....',
        '....OGGGGO....',
        '....OPPPPO....',
        '....OBBBBO....',
        '....OOOOOO....',
      ];
    } else {
      rows = [
        '....OO........',
        '...OGGO.......',
        '..OLLLLL......',
        '.OEEEEEEEO....',
        '.OEEEEEEEGO...',
        '.OOOOOOOOOO...',
      ];
    }
  }

  return (
    <svg
      width={size}
      height={Math.round(size * 0.78)}
      viewBox="0 0 16 12"
      className="pixelated shrink-0 select-none"
      shapeRendering="crispEdges"
    >
      {renderPixelGrid(rows, palette)}
    </svg>
  );
};

/** ドラクエ風・お馴染みの木製「棺桶（かんおけ）」ドット絵スプライト */
export const CoffinPixelSprite: React.FC<{
  size?: number;
  ribbonColor?: string;
  floatingSoul?: boolean;
  className?: string;
}> = ({ size = 36, ribbonColor = '#ef4444', floatingSoul = true, className = '' }) => {
  const palette: Record<string, string> = {
    O: '#0f172a',
    W: '#92400e',
    L: '#b45309',
    H: '#d97706',
    D: '#451a03',
    G: '#facc15',
    Y: '#fef08a',
    R: ribbonColor,
    S: '#bae6fd',
    U: '#7dd3fc',
  };

  const rows = [
    floatingSoul ? '.......SS.......' : '................',
    floatingSoul ? '......SUUS......' : '................',
    '....OOOOOOOO....',
    '...OHHHHHHHHO...',
    '..OHLLGGGLLHHO..',
    '.OHLLGGYGGLLHHO.',
    '.OLLWWGGGWWLLLO.',
    '.OWWWWRRRWWWWWO.',
    '.OWWWWRRRWWWWWO.',
    '.OWWWWGGGWWWWWO.',
    '.OWWWWGGGWWWWWO.',
    '..OWWWGGGWWWWO..',
    '..ODWWGGGWWWDO..',
    '..ODDDDDDDDDDO..',
    '...ODDDDDDDDO...',
    '...OOOOOOOOOO...',
    '................',
    '................',
  ];

  return (
    <svg
      width={size}
      height={Math.round(size * 1.125)}
      viewBox="0 0 16 18"
      className={`pixelated shrink-0 select-none ${className}`}
      shapeRendering="crispEdges"
    >
      {renderPixelGrid(rows, palette)}
    </svg>
  );
};
