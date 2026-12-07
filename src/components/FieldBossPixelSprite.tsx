import React from 'react';

interface FieldBossPixelSpriteProps {
  bossId?: string;
  size?: number;
  className?: string;
}

interface BossPixelDef {
  rows: string[];
  palette: Record<string, string>;
}

const OUTLINE = '#090d16';

const BOSS_PIXEL_DEFS: Record<string, BossPixelDef> = {
  // 1. 紅蓮竜帝バハムート：翼を広げた紅蓮の覇竜・金角・琥珀眼・紅炎竜核
  fb_bahamut: {
    rows: [
      '..G..................G..',
      '.OGG.....OO..OO.....GGO.',
      '.OROG...OYYOOYYO...GORO.',
      'ORRRGO..ORRRRRRO..OGRRRO',
      'ORrRRGO.ORRYYRRO.OGRRrRO',
      'ORrrRRGOORrrrrROOGRRrrRO',
      'ORrrrRRROORrrROORRRrrrRO',
      '.ORrrrrRO.ORRRO.OrrrrRO.',
      '.OORrrrO.ORWGWRO.OrrrOO.',
      '..OORrO..ORRRrRO..OrOO..',
      '...OOO..ORRRRRRRO..OO...',
      '.......OORrFFFrrOO......',
      '......ORRrFFWFFrRRO.....',
      '.....ORRrRFFFFFRrRRO....',
      '....ORrROORRRRRROOrRO...',
      '....OGO..ORrrrrRO..OGO..',
      '.........ORrRRrRO.......',
      '........OORr..rROO......',
      '.......ORRO....ORRO.....',
      '......ORRO......ORROO...',
      '.....OGGGO......OGGOFO..',
      '.....OOOOO......OOOOFFO.',
      '....................OOO.',
      '........................',
    ],
    palette: {
      O: OUTLINE,
      R: '#ef4444',
      r: '#991b1b',
      G: '#facc15',
      Y: '#fef08a',
      W: '#ffffff',
      F: '#fb923c',
    },
  },

  // 2. 破壊神デストラクタ：湾曲双角・四本腕・燃える紅眼・黒紫と朱の巨神鎧
  fb_destructor: {
    rows: [
      '.OO..................OO.',
      'OYYO................OYYO',
      '.OYYO...OOOOOOOO...OYYO.',
      '..OYYO.OPPPPPPPPO.OYYO..',
      '...OYYOPPPPrrPPPPOYYO...',
      '....OOPPPPRWWRPPPPOO....',
      '...O.OPPPPPrrPPPPPO.O...',
      '..OIOOPPPPOOOOPPPPOOIO..',
      '.OIIOOPPPPPPPPPPPPOOIIO.',
      'OIIOOOPPPGGGGGGPPPOOOIIO',
      'OIO.OPPPGRRRRRRGPPPO.OIO',
      '.O..OPPPGRRWWWRGPPPO..O.',
      '....OPPPGGRRRRGPPPPO....',
      '..OOOPPPPPGGGGPPPPPOOO..',
      '.OIIOPPPPPPPPPPPPPPOIIO.',
      'OIIO.OPPPPPOOPPPPPO.OIIO',
      'OIO..OPPPPO..OPPPPO..OIO',
      '.O...OPPPPO..OPPPPO...O.',
      '.....OIIIIO..OIIIIO.....',
      '....OPPPPPO..OPPPPPO....',
      '....ORRRRRO..ORRRRRO....',
      '...OOGGGGGO..OGGGGGOO...',
      '...OOOOOOOO..OOOOOOOO...',
      '........................',
    ],
    palette: {
      O: OUTLINE,
      P: '#581c87',
      p: '#3b0764',
      R: '#ef4444',
      r: '#991b1b',
      G: '#f59e0b',
      Y: '#fde047',
      I: '#94a3b8',
      W: '#ffffff',
    },
  },

  // 3. 白銀皇帝メタルキングΩ：ルビー付黄金王冠・鏡面白銀の巨大ボディ・閃光ドット
  fb_metal_emperor: {
    rows: [
      '......G....GG....G......',
      '..Y..OGO..OGGO..OGO..Y..',
      '.YGY.OGGOOGGGGOGGGO.YGY.',
      '..Y..OGGGRGGGGGRGGO..Y..',
      '.....OGGGGGGGGGGGGO.....',
      '.....OOGGGBBBBGGGOO.....',
      '....OOWWWWWWWWWWWWOO....',
      '...OWWWWIIIIIIIIIWWWO...',
      '..OWWWIIIIIIIIIIIIIIIO..',
      '.OWWWIIIIIIIIIIIIIIIIIO.',
      '.OWWIIIOOOIIIIOOOIIIIsO.',
      "OWWWIIOOWWOIIOOWWOIIIssO",
      "OWWIIIIOOOWIIOOOWIIIIssO",
      'OWWIIIIIIIIIIIIIIIIIIssO',
      'OWWIIIIOIIIIIIIIOIIIIssO',
      'OWWIIIIIOOOOOOOOIIIIsssO',
      'OWWWIIIIIIIIIIIIIIIIsssO',
      '.OWWIIIIIIIIIIIIIIIsssO.',
      '.OOWWIIIIIIIIIIIIIsssOO.',
      '..OOWWIIIIIIIIIIIsssOO..',
      '...OOssssssssssssssOO...',
      '.....OOOOOOOOOOOOOO.....',
      '..Y..................Y..',
      '........................',
    ],
    palette: {
      O: OUTLINE,
      G: '#facc15',
      Y: '#fef9c3',
      R: '#e11d48',
      B: '#38bdf8',
      W: '#ffffff',
      I: '#cbd5e1',
      s: '#64748b',
    },
  },

  // 4. 冥界将軍アビスロード：漆黒角兜・深紅眼光・闇紫マント・魔大剣
  fb_abyss_lord: {
    rows: [
      '..O..................O..',
      '.OVO.....OOOOOO.....OVO.',
      '..OVVO..OPPPPPPO..OVVO..',
      '...OVVOOPPPssPPPOOVVO...',
      '....OOOPPPssssPPPOOO....',
      '......OPPsRRRRsPPO......',
      '......OPPPssssPPPO......',
      '...OOOOOOOVVVVOOOOOOO...',
      '..OIVVVVPPPPPPPPVVVVIO..',
      '.OIIVVVPPPGGGGPPPVVVIIO.',
      'OII.OPPPPPGGGGPPPPPO.O.W',
      '.O..OPPPPPPPPPPPPPPO..OW',
      '...OVOPPPPPPPPPPPPOVOOW.',
      '..OVVOPPPVVVVVVPPPOVVW..',
      '.OVVVOPPPVVVVVVPPPOVO...',
      '.OVV.OPPPPO..OPPPPOG....',
      'OVV..OPPPPO..OPPPPOG....',
      'OV...OIIIIO..OIIIIOG....',
      '.....OPPPPO..OPPPPO.....',
      '....OPPPPPO..OPPPPPO....',
      '....OIIIIIO..OIIIIIO....',
      '...OOVVVVVOOOVVVVVVOO...',
      '...OOOOOOOOOOOOOOOOOO...',
      '........................',
    ],
    palette: {
      O: OUTLINE,
      P: '#312e81',
      s: '#0f172a',
      V: '#9333ea',
      R: '#f43f5e',
      G: '#facc15',
      I: '#94a3b8',
      W: '#e9d5ff',
    },
  },

  // 5. 氷結女王エルサリア：蒼氷の冠・銀白長髪・氷晶ドレス・浮遊氷結晶＆杖
  fb_elsaria: {
    rows: [
      '.........C..C...........',
      '........OCCOCCO.........',
      '........OCWCCWO.........',
      '.......OOWWWWWOO........',
      '..B...OWWWSSSWWWO...B...',
      '.BWB..OWWSBBBSWWO..BWB..',
      '..B...OWWSSSSSWWO...B...',
      '.....OWWWOCCCCOWWWO.....',
      '....OWWWOCBBBBOCWWWO....',
      '....OWWOCBBBBBBOCWWO.G..',
      '...OWWWOCBWBBWBOCWWWOBO.',
      '...OWWOCBBBBBBBBOCWWOG..',
      '..OWWWOCBBCCCCBBOCWWOC..',
      '..OWWOCBBBBBBBBBBOCWOC..',
      '.OWWOCBBBBWWWWBBBBOCOC..',
      '.OWWOCBBBWWWWWWBBBO.OC..',
      '.OOWOCBBCCCCCCCCBBBOOC..',
      '..OOOCBBBBBBBBBBBBBBOO..',
      '....OCBBBBBBBBBBBBBO....',
      '...OCCBBBBBBBBBBBBCCO...',
      '...OCWWWWCCCCCCWWWWCO...',
      '..OCCCCCCCCCCCCCCCCCCO..',
      '..OOOOOOOOOOOOOOOOOOOO..',
      '........................',
    ],
    palette: {
      O: OUTLINE,
      C: '#06b6d4',
      B: '#bae6fd',
      W: '#f8fafc',
      S: '#fde68a',
      G: '#facc15',
    },
  },

  // 6. 雷神インドラ：背の雷太鼓円環・黄金神鎧＆冠・稲妻槍・青白閃光
  fb_indra: {
    rows: [
      '.....OO...OO...OO.......',
      '....OGGO.OGGO.OGGO......',
      '...OGWWGOOGGOOGWWGO..Y..',
      '..OOOGGO.OGGO.OGGOO.YY..',
      '.OGGO..OOGGGGOO..OGGYYO.',
      '.OGWO.OGGGGGGGGO.OGWYOO.',
      '.OGGO.OGGSSSSGGO.OGGO...',
      '..OO..OGSBBBSGGO..OO....',
      '...OOOGGGSSSSGGGOOO.....',
      '..OOGGGGCCCCCCGGGGOO..Y.',
      '.OGGGGGCCWWWWCCGGGGGOYY.',
      'OGGG..GCCWWWWCCGGGGGOY..',
      'OGG...GCCCCCCCCGGGGGY...',
      '.OO...GGGGGGGGGGGGGYO...',
      '......OOGGGGGGGGOOYO....',
      '.....ORROGGGGGGORRO.....',
      '....ORRRROGGGGORRRRO....',
      '....ORRRRO....ORRRRO....',
      '.....OGGO......OGGO.....',
      '....OGGGGO....OGGGGO....',
      '....OCCCCO....OCCCCO....',
      '...OOGGGGOO..OOGGGGOO...',
      '...OOOOOOOO..OOOOOOOO...',
      '........................',
    ],
    palette: {
      O: OUTLINE,
      G: '#f59e0b',
      W: '#fef9c3',
      Y: '#38bdf8',
      S: '#fdba74',
      B: '#0ea5e9',
      C: '#1e3a8a',
      R: '#dc2626',
    },
  },

  // 7. 黄金古竜エルドラド：黄金翼＆鱗・エメラルド宝玉を宿す古竜
  fb_eldorado: {
    rows: [
      '.W....................W.',
      'OWYO.....OO..OO.....OYWO',
      'OGGYO...OGEOOEGO...OYGGO',
      'OGGGYO..OGGGGGGO..OYGGGO',
      'OGgGGYOOOGGEEGGGOOOYGGgO',
      'OGggGGGOGGGGGGGGOGGGGggO',
      '.OGggGGGOOGEEGGGOOGGggO.',
      '.OOGggGO.OGWWGGO.OGggOO.',
      '..OOGgO..OGGGGGGO..OgOO.',
      '...OOO..OGGEEEEGGO..OO..',
      '.......OOGGWWWWGGOO.....',
      '......OGGGWWWWWWGGGO....',
      '.....OGGgGWWWWWWGgGGO...',
      '....OGgGOOGGGGGGOOgGGO..',
      '....OYO..OGggggGO..OYO..',
      '.........OGgGGgGO.......',
      '........OOGg..gGOO......',
      '.......OGGO....OGGO.....',
      '......OGGO......OGGOO...',
      '.....OYYYO......OYYYGO..',
      '.....OOOOO......OOOOGGO.',
      '....................OOO.',
      '........................',
      '........................',
    ],
    palette: {
      O: OUTLINE,
      G: '#eab308',
      g: '#a16207',
      Y: '#fef08a',
      W: '#ffffff',
      E: '#10b981',
    },
  },

  // 8. 深海覇王リヴァイアサン：蒼鱗・真珠の背びれ＆角・白波を纏う巨大海竜
  fb_leviathan: {
    rows: [
      '......WW........WW......',
      '.....OWWO......OWWO.....',
      '....OWCCWO....OWCCWO....',
      '.....OWCCOOOOOOCCWO.....',
      '...WW.OCCCCCCCCCCO.WW...',
      '..OWWOOCCYYCCYYCCOOOWO..',
      '..OWCCCCCCCCCCCCCCCCWO..',
      '...OCCCCWWCCCCWWCCCCO...',
      '....OOCCCCWWWWCCCCOO....',
      '...WW.OCCCCCCCCCCO.WW...',
      '..OWWOCCCCCCCCCCCCOWWO..',
      '.OWCCCCCCCCCCbbbbCCCCWO.',
      '.OWCCCbbbbbbbbbbbbbCCWO.',
      '..OCCCbbbbWWWWbbbbCCCO..',
      '...OOCbbbbWWWWbbbbCCO...',
      '....OCbbbbbbbbbbbbCO....',
      '...WWCCCCCCCCCCCCCCWW...',
      '..OWWWCCCCCCCCCCCCWWWO..',
      '.OWWWWWCCCCCCCCCCWWWWWO.',
      'OWWBBWWWWCCCCCCWWWWBBWWO',
      '.OOBBWWWWWWWWWWWWWWBBOO.',
      '..OOBBBBBBBBBBBBBBBBOO..',
      '....OOOOOOOOOOOOOOOO....',
      '........................',
    ],
    palette: {
      O: OUTLINE,
      C: '#0284c7',
      b: '#0369a1',
      W: '#f8fafc',
      B: '#7dd3fc',
      Y: '#fef08a',
    },
  },
};

function renderMergedBossGrid(rows: string[], palette: Record<string, string>) {
  const nodes: React.ReactNode[] = [];
  for (let y = 0; y < 24; y++) {
    const raw = rows[y] ?? '';
    const line = raw.padEnd(24, '.').slice(0, 24);
    let x = 0;
    while (x < 24) {
      const ch = line[x];
      const fill = ch === '.' ? undefined : palette[ch];
      if (!fill) {
        x++;
        continue;
      }
      let runEnd = x + 1;
      while (runEnd < 24 && line[runEnd] === ch) {
        runEnd++;
      }
      nodes.push(<rect key={`${y}_${x}`} x={x} y={y} width={runEnd - x} height={1} fill={fill} />);
      x = runEnd;
    }
  }
  return nodes;
}

export const FieldBossPixelSprite: React.FC<FieldBossPixelSpriteProps> = React.memo(
  ({ bossId, size = 84, className = '' }) => {
    const def = (bossId && BOSS_PIXEL_DEFS[bossId]) || BOSS_PIXEL_DEFS.fb_bahamut;
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        className={`pixelated shrink-0 select-none ${className}`}
        shapeRendering="crispEdges"
        aria-label={bossId ?? 'field_boss'}
      >
        {renderMergedBossGrid(def.rows, def.palette)}
      </svg>
    );
  },
);

FieldBossPixelSprite.displayName = 'FieldBossPixelSprite';
