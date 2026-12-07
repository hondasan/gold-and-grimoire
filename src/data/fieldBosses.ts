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
      '「興が冷めた…また相まみえよう！ 次に会う時は貴様らの街ごと焼き払うぞ！」',
      '「この大地を焼き尽くすのは次の楽しみにとっておいてやる！ フハハハ！」',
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
      '「今日はこれくらいにしておいてやろう…！ 首を洗って待っておれ！」',
      '「貴様らの絶望が熟す頃にまた現れるぞ！ 覚えておけ！」',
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
      '「シュタタッ！ 追いつけるものなら追ってみよ！ あばよだ、キラーン！」',
      '「この白銀の輝き、欲しければもっと強くなってから出直すがよい！」',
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
      '「冥界へ戻る刻が来たようだ… だが我が呪詛は消えぬと知れ！」',
      '「戦場での再会を約束しよう… その時は魂を刈り取ってくれる！」',
    ],
  },
  {
    id: 'fb_elsaria',
    name: '氷結女王エルサリア',
    title: '絶対零度の氷妃',
    tribe: 'DEMON',
    spriteDefId: 'm_astral_archmage',
    baseStats: { maxHp: 205, hp: 205, at: 28, df: 27, mg: 38, sp: 28 },
    rewardGold: 440,
    rewardExp: 470,
    preferredCommands: ['MAGIC', 'MAGIC', 'SPECIAL'],
    spawnQuotes: [
      '「凍てつく吹雪に抱かれて眠りなさい…！」',
      '「その熱い野心、氷の彫像に変えてあげるわ」',
    ],
    actionQuotes: [
      {
        effect: 'DAMAGE_ALL',
        quote: '「ダイヤモンドダスト！」 氷の嵐が全プレイヤーを襲った！',
      },
      {
        effect: 'STOCK_SHAKE',
        quote: '「市場凍結の呪文！」 氷の魔力でエリア株価が大きく冷え込んだ！',
      },
    ],
    leaveQuotes: [
      '「氷の玉座へ戻るとしましょう… 凍てつく夢でも見ていなさい！」',
      '「今宵はここまでよ。次に会う時は完全に凍らせてあげるわ…！」',
    ],
  },
  {
    id: 'fb_indra',
    name: '雷神インドラ',
    title: '天界の轟雷帝',
    tribe: 'DEMON',
    spriteDefId: 'm_eclipse_phoenix',
    baseStats: { maxHp: 215, hp: 215, at: 36, df: 25, mg: 34, sp: 32 },
    rewardGold: 460,
    rewardExp: 490,
    preferredCommands: ['SPECIAL', 'MAGIC', 'ATTACK'],
    spawnQuotes: [
      '「轟け万雷！ 我が稲妻を耐えきれるか！」',
      '「天の裁きをこの盤面に下す！」',
    ],
    actionQuotes: [
      {
        effect: 'CURSE_SHOP',
        quote: '「天罰の落雷！」 ランダムな店舗が落雷の呪いを受けた！',
      },
      {
        effect: 'DAMAGE_ALL',
        quote: '「ギガサンダーストーム！」 全員に強烈な雷撃が落ちた！',
      },
    ],
    leaveQuotes: [
      '「雲の彼方より再び見守るとしよう… 我が万雷を忘れるでないぞ！」',
      '「雷鳴が響くとき、再びこの地へ舞い戻る！ 覚悟しておくがよい！」',
    ],
  },
  {
    id: 'fb_eldorado',
    name: '黄金古竜エルドラド',
    title: '財宝を守りし古竜',
    tribe: 'DRAGON',
    spriteDefId: 'm_crystal_golem',
    baseStats: { maxHp: 245, hp: 245, at: 37, df: 33, mg: 26, sp: 20 },
    rewardGold: 620,
    rewardExp: 510,
    preferredCommands: ['SPECIAL', 'ATTACK', 'SPECIAL'],
    spawnQuotes: [
      '「我は黄金の守護竜…欲深き者どもよ、力を見せてみよ！」',
      '「この輝く鱗を砕けた者にこそ、極上の秘宝を授けよう！」',
    ],
    actionQuotes: [
      {
        effect: 'DRAIN_GOLD',
        quote: '「黄金の徴税ブレス！」 全員から輝きが吸い取られた！',
      },
      {
        effect: 'STOCK_SHAKE',
        quote: '「黄金バブル発動！」 市場の株価が大きく乱高下した！',
      },
    ],
    leaveQuotes: [
      '「また黄金の輝きが増した頃に会おう！ その財宝、預かっておくぞ！」',
      '「欲深き者どもよ、もっと富を蓄えておけ… すべて我が糧となろう！」',
    ],
  },
  {
    id: 'fb_leviathan',
    name: '深海覇王リヴァイアサン',
    title: '渦潮の大海蛇',
    tribe: 'DRAGON',
    spriteDefId: 'm_thunder_wyvern',
    baseStats: { maxHp: 220, hp: 220, at: 35, df: 28, mg: 33, sp: 29 },
    rewardGold: 470,
    rewardExp: 485,
    preferredCommands: ['ATTACK', 'MAGIC', 'SPECIAL'],
    spawnQuotes: [
      '「大海を揺るがす津波の前には、いかなる城も無力！」',
      '「深淵の海より、愚かな陸の民を試してやろう！」',
    ],
    actionQuotes: [
      {
        effect: 'DAMAGE_ALL',
        quote: '「メイルシュトローム！」 巨大な渦潮が全プレイヤーを飲み込んだ！',
      },
      {
        effect: 'CURSE_SHOP',
        quote: '「潮汐の浸水！」 店舗の1つに浸水の呪いが降りかかった！',
      },
    ],
    leaveQuotes: [
      '「深海へと還る時だ… だが大海の怒りはいつでもお前たちを狙っているぞ！」',
      '「次はこの盤面ごと大波に沈めてやろう！ 覚悟して待て！」',
    ],
  },
];
