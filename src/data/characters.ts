import { CharacterPreset } from '../types/game';

export const CHARACTERS: CharacterPreset[] = [
  {
    id: 'crow',
    name: 'アルス',
    subtitle: 'まっすぐな冒険者',
    description: '旅に出たばかりの元気な冒険者。バランス良く戦える頼れるリーダー。',
    accentColor: '#3b82f6',
    portraitPath: 'assets/characters/crow.jpg',
  },
  {
    id: 'seraphina',
    name: 'セリア',
    subtitle: 'やさしい癒やし手',
    description: 'いつも仲間を気づかう心やさしい旅人。堅実な立ち回りと回復が得意。',
    accentColor: '#6366f1',
    portraitPath: 'assets/characters/seraphina.jpg',
  },
  {
    id: 'valkyria',
    name: 'フレア',
    subtitle: '元気な魔法少女',
    description: '火の魔法が大好きな明るい魔法少女。大技と攻撃呪文の火力が自慢。',
    accentColor: '#ef4444',
    portraitPath: 'assets/characters/valkyria.jpg',
  },
  {
    id: 'nox',
    name: 'カイト',
    subtitle: 'すばしっこい旅人',
    description: '身軽な動きで宝を狙う俊足の冒険者。先制攻撃や足止めが得意。',
    accentColor: '#8b5cf6',
    portraitPath: 'assets/characters/nox.jpg',
  },
  {
    id: 'leonhardt',
    name: 'レオン',
    subtitle: '正義の騎士見習い',
    description: '正々堂々と勝負を挑むまじめな剣士。真っ向からのバトルに強い。',
    accentColor: '#0ea5e9',
    portraitPath: 'assets/characters/leonhardt.jpg',
  },
  {
    id: 'joker',
    name: 'ルカ',
    subtitle: '陽気な遊び人',
    description: '街のカジノや相場が大好きな人気者。お宝と株で一攫千金を狙う。',
    accentColor: '#f59e0b',
    portraitPath: 'assets/characters/joker.jpg',
  },
  {
    id: 'lilith',
    name: 'マリー',
    subtitle: 'お嬢様商人',
    description: 'お金の計算が得意なお嬢様。独占エリアと配当でコツコツ資産を増やす。',
    accentColor: '#ec4899',
    portraitPath: 'assets/characters/lilith.jpg',
  },
  {
    id: 'astral',
    name: 'ソラ',
    subtitle: 'ものしり見習い賢者',
    description: '街の本屋に入りびたる勉強家。上位職への転職と投資を好む。',
    accentColor: '#10b981',
    portraitPath: 'assets/characters/astral.jpg',
  },
  {
    id: 'ren',
    name: 'レン',
    subtitle: 'さすらいの東国剣士',
    description: '遠い東の国から旅を続ける寡黙な剣士。研ぎ澄まされた一閃が武器。',
    accentColor: '#e11d48',
    portraitPath: 'assets/characters/ren.jpg',
  },
  {
    id: 'mei',
    name: 'メイ',
    subtitle: '元気なカンフー娘',
    description: 'いつも笑顔で修行に励む拳法少女。素早い身のこなしと連撃が得意。',
    accentColor: '#f97316',
    portraitPath: 'assets/characters/mei.jpg',
  },
  {
    id: 'sylph',
    name: 'シルフ',
    subtitle: '森の白銀エルフ',
    description: '悠久の時を生きる森の守護者。自然の精霊と魔力を操る美しい旅人。',
    accentColor: '#14b8a6',
    portraitPath: 'assets/characters/sylph.jpg',
  },
  {
    id: 'kuro',
    name: 'クロ',
    subtitle: '気ままな黒猫旅人',
    description: 'お宝の匂いに目がない黒猫族の冒険者。ひらめきと強運で勝利を狙う。',
    accentColor: '#a855f7',
    portraitPath: 'assets/characters/kuro.jpg',
  },
  {
    id: 'baron',
    name: 'バロン',
    subtitle: '博識な白ひげ賢者',
    description: '長年相場と魔導を研究してきた大ベテラン。落ち着きのある堅実派。',
    accentColor: '#64748b',
    portraitPath: 'assets/characters/baron.jpg',
  },
  {
    id: 'claire',
    name: 'クレア',
    subtitle: '才色兼備の眼鏡令嬢',
    description: '計算高い頭脳と気品を兼ね備えた令嬢。株の読み合いなら誰にも負けない。',
    accentColor: '#0284c7',
    portraitPath: 'assets/characters/claire.jpg',
  },
  {
    id: 'bolt',
    name: 'ボルト',
    subtitle: '古代遺跡のからくり人形',
    description: '古代文明が遺した心優しき自動人形。頑丈な装甲で仲間や店を守る。',
    accentColor: '#06b6d4',
    portraitPath: 'assets/characters/bolt.jpg',
  },
  {
    id: 'morgan',
    name: 'モーガン',
    subtitle: '豪快な空賊の船長',
    description: '空の海を渡り歩く伝説の大海賊。大勝負と一攫千金が何よりの大好物。',
    accentColor: '#ca8a04',
    portraitPath: 'assets/characters/morgan.jpg',
  },
];

export const CHARACTER_MAP: Record<string, CharacterPreset> = Object.fromEntries(
  CHARACTERS.map((c) => [c.id, c]),
);

export const PLAYER_COLORS = ['#2563eb', '#dc2626', '#16a34a', '#d97706'];

export const PRANK_TITLES: string[] = [
  'おサイフ係',
  'みんなのカモ',
  '迷子の旅人',
  'うっかりさん',
  'お買い物マニア',
  '借金候補生',
  '株の養分',
  'のんびり屋さん',
  '永遠のATM',
  'ジャンケン弱者',
  'おひとよし',
  '通行料スポンサー',
];

export interface StampDef {
  id: string;
  text: string;
  emoji: string;
}

export const STAMPS: StampDef[] = [
  { id: 'hello', text: 'よろしく！', emoji: '👋' },
  { id: 'yay', text: 'やった！', emoji: '🎉' },
  { id: 'nice', text: 'ナイス！', emoji: '👍' },
  { id: 'duel', text: '勝負だ！', emoji: '⚔️' },
  { id: 'wait', text: 'そっち行くの！？', emoji: '😲' },
  { id: 'crash', text: '株が暴落…！', emoji: '📉' },
  { id: 'revenge', text: '倍返しだ！', emoji: '🔥' },
  { id: 'oops', text: 'しまった！', emoji: '💦' },
  { id: 'thanks', text: 'ありがとう！', emoji: '🙏' },
  { id: 'deal', text: '交渉しよう！', emoji: '🤝' },
  { id: 'lucky', text: 'ラッキー！', emoji: '✨' },
  { id: 'gg', text: 'お見事！', emoji: '👏' },
];
