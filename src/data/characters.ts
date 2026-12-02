import { CharacterPreset } from '../types/game';

export const CHARACTERS: CharacterPreset[] = [
  {
    id: 'crow',
    name: 'クロウ',
    subtitle: '蒼黒の剣士',
    description: '眼帯と黒コートがトレードマークの剣士。冷静な勝負勘を持つ。',
    accentColor: '#3b82f6',
    portraitPath: 'assets/characters/crow.jpg',
  },
  {
    id: 'seraphina',
    name: 'セラフィナ',
    subtitle: '白銀の翼',
    description: '片翼を宿す神秘的な少女。堅実な立ち回りと回復が得意。',
    accentColor: '#6366f1',
    portraitPath: 'assets/characters/seraphina.jpg',
  },
  {
    id: 'valkyria',
    name: 'ヴァルキリア',
    subtitle: '紅蓮の魔女',
    description: '炎を操る情熱的な魔女。大技と攻撃魔法の爆発力が魅力。',
    accentColor: '#ef4444',
    portraitPath: 'assets/characters/valkyria.jpg',
  },
  {
    id: 'nox',
    name: 'ノクス',
    subtitle: '銀髪の狩人',
    description: '静かに狙いを定めるクールな戦術家。妨害と強襲を好む。',
    accentColor: '#8b5cf6',
    portraitPath: 'assets/characters/nox.jpg',
  },
  {
    id: 'leonhardt',
    name: 'レオンハルト',
    subtitle: '蒼雷の騎士',
    description: '蒼い雷を纏う孤高の騎士。王道バトルで真っ向勝負を挑む。',
    accentColor: '#0ea5e9',
    portraitPath: 'assets/characters/leonhardt.jpg',
  },
  {
    id: 'joker',
    name: 'ジョーカー',
    subtitle: '仮面の道化師',
    description: '仮面の下で相場を読むトリックスター。株とカジノの達人。',
    accentColor: '#f59e0b',
    portraitPath: 'assets/characters/joker.jpg',
  },
  {
    id: 'lilith',
    name: 'リリス',
    subtitle: '真紅の貴婦人',
    description: 'ゴシックドレスを纏うお嬢様。独占エリアと配当狙いが得意。',
    accentColor: '#ec4899',
    portraitPath: 'assets/characters/lilith.jpg',
  },
  {
    id: 'astral',
    name: 'アストラル',
    subtitle: '星紋の魔導士',
    description: '星のオッドアイを持つ研究家。上位職への転職と投資を好む。',
    accentColor: '#10b981',
    portraitPath: 'assets/characters/astral.jpg',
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
