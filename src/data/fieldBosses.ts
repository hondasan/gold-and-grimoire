import { FieldBossTribe, PlayerStats } from '../types/game';

export interface FieldBossDef {
  id: string;
  name: string;
  title: string;
  tribe: FieldBossTribe;
  spriteDefId: string;
  baseStats: PlayerStats;
  rewardGold: number;
  rewardExp: number;
  preferredCommands: ('ATTACK' | 'SPECIAL' | 'MAGIC')[];
  spawnQuotes: string[];
  actionQuotes: {
    effect: 'DAMAGE_ALL' | 'CURSE_SHOP' | 'STOCK_SHAKE' | 'DRAIN_GOLD';
    quote: string;
  }[];
  leaveQuotes: string[];
}

export const FIELD_BOSSES: FieldBossDef[] = [
  {
    id: 'fb_bahamut',
    name: '紅蓮竜帝バハムート',
    title: '太古の覇竜',
    tribe: 'DRAGON',
    spriteDefId: 'm_ancient_dragon',
    baseStats: { maxHp: 210, hp: 210, at: 35, df: 26, mg: 30, sp: 24 },
    rewardGold: 450,
    rewardExp: 460,
    preferredCommands: ['SPECIAL', 'MAGIC', 'ATTACK'],
    spawnQuotes: [
      '「グォォォ…！ この大地を灰燼に帰してくれる！」',
      '「愚かなる勇者どもよ、我が業火に耐えてみよ！」',
    ],
    actionQuotes: [
      {
        effect: 'DAMAGE_ALL',
        quote: '「紅蓮のブレスを喰らえ！」 全員に灼熱ダメージが降り注いだ！',
      },
      {
        effect: 'STOCK_SHAKE',
        quote: '「竜帝の咆哮が市場を揺るがす！」 エリア株価が大きく乱高下！',
      },
    ],
    leaveQuotes: [
      '「興が冷めた…また相まみえよう！」 紅蓮竜帝バハムートは彼方の空へ飛び去った。',
    ],
  },
  {
    id: 'fb_destructor',
    name: '破壊神デストラクタ',
    title: '災厄の化身',
    tribe: 'DEMON',
    spriteDefId: 'm_abyss_titan',
    baseStats: { maxHp: 225, hp: 225, at: 38, df: 28, mg: 22, sp: 19 },
    rewardGold: 420,
    rewardExp: 480,
    preferredCommands: ['SPECIAL', 'ATTACK', 'SPECIAL'],
    spawnQuotes: [
      '「破壊こそ我が喜び…すべてを無に還そう！」',
      '「フハハハ！ 我が降臨を恐れよ！」',
    ],
    actionQuotes: [
      {
        effect: 'CURSE_SHOP',
        quote: '「呪いの雷よ落ちよ！」 誰かの店舗に災厄の呪いが降りかかった！',
      },
      {
        effect: 'DAMAGE_ALL',
        quote: '「大地粉砕！」 衝撃波が全プレイヤーを襲った！',
      },
    ],
    leaveQuotes: [
      '「今日はこれくらいにしておいてやろう…」 破壊神は闇の裂け目へ消えた。',
    ],
  },
  {
    id: 'fb_metal_emperor',
    name: '白銀皇帝メタルキングΩ',
    title: '閃光の金属帝王',
    tribe: 'METAL',
    spriteDefId: 'm_slime_knight',
    baseStats: { maxHp: 145, hp: 145, at: 28, df: 34, mg: 26, sp: 34 },
    rewardGold: 360,
    rewardExp: 540,
    preferredCommands: ['ATTACK', 'MAGIC', 'SPECIAL'],
    spawnQuotes: [
      '「キラーン！ われこそは白銀の帝王！」',
      '「メタル斬りでも持たぬ限り、傷ひとつつかぬぞ！」',
    ],
    actionQuotes: [
      {
        effect: 'DRAIN_GOLD',
        quote: '「白銀の徴収！」 全員から少しだけゴールドが吸い上げられた！',
      },
      {
        effect: 'STOCK_SHAKE',
        quote: '「黄金市場へのいたずら！」 ランダムなエリア株価が変動した！',
      },
    ],
    leaveQuotes: [
      '「シュタタッ！ さらばだ！」 白銀皇帝は目にも留まらぬ速さで逃げ去った。',
    ],
  },
  {
    id: 'fb_abyss_lord',
    name: '冥界将軍アビスロード',
    title: '深淵の黒騎士',
    tribe: 'DEMON',
    spriteDefId: 'm_black_knight',
    baseStats: { maxHp: 195, hp: 195, at: 34, df: 27, mg: 29, sp: 26 },
    rewardGold: 480,
    rewardExp: 440,
    preferredCommands: ['MAGIC', 'SPECIAL', 'ATTACK'],
    spawnQuotes: [
      '「冥府の門が開かれた…我に挑む者はいるか？」',
      '「漆黒の剣戟を味わうがいい！」',
    ],
    actionQuotes: [
      {
        effect: 'CURSE_SHOP',
        quote: '「冥界の瘴気よ！」 ランダムな店舗が2ターンの間呪われた！',
      },
      {
        effect: 'DRAIN_GOLD',
        quote: '「魂の年貢を納めよ！」 全員から供物が徴収された！',
      },
    ],
    leaveQuotes: [
      '「冥界へ戻る刻が来たようだ…」 アビスロードは霧の中へ姿を消した。',
    ],
  },
];
