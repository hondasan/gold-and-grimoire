import React, { useState } from 'react';
import {
  Award,
  Building2,
  ChevronDown,
  ChevronUp,
  Coins,
  Crown,
  Dices,
  Flame,
  Gift,
  HelpCircle,
  Landmark,
  MapPin,
  Radio,
  ScrollText,
  Skull,
  Sparkles,
  Store,
  Swords,
  Tag,
  TrendingUp,
  UserCheck,
  Wallet,
} from 'lucide-react';
import { GameEvent, GameEventType, JobId, PlayerState } from '../types/game';
import { BossArtwork } from './BossArtwork';
import { CharPortrait } from './CharPortrait';

export interface FeedEntry {
  key: string;
  turn: number;
  event: GameEvent;
  actorName?: string;
  actorColor?: string;
  actorCharId?: string;
  actorJobId?: JobId;
}

interface EventFeedProps {
  currentPlayer: PlayerState;
  headlineText: string;
  entries: FeedEntry[];
  logs: string[];
  onFocusTile: (tileId: string) => void;
}

function getCategorySpec(type: GameEventType): {
  label: string;
  Icon: React.FC<{ className?: string }>;
  cls: string;
  borderHex: string;
} {
  switch (type) {
    case 'SHOP_BOUGHT':
      return { label: '購入', Icon: Store, cls: 'bg-emerald-500/20 text-emerald-200 border-emerald-400/60', borderHex: '#10b981' };
    case 'SHOP_INVESTED':
    case 'SHOP_ROYAL_EVOLVE':
      return { label: '増資', Icon: Building2, cls: 'bg-emerald-500/20 text-emerald-200 border-emerald-400/60', borderHex: '#34d399' };
    case 'SHOP_PAID':
      return { label: '支払', Icon: Wallet, cls: 'bg-rose-500/20 text-rose-200 border-rose-400/60', borderHex: '#f43f5e' };
    case 'SHOP_5X_BUYOUT':
      return { label: '5倍買', Icon: Flame, cls: 'bg-amber-500/20 text-amber-200 border-amber-400/70', borderHex: '#f59e0b' };
    case 'DIVIDEND_PAID':
      return { label: '配当', Icon: Coins, cls: 'bg-emerald-500/20 text-emerald-200 border-emerald-400/60', borderHex: '#10b981' };
    case 'STOCK_MOVED':
      return { label: '株', Icon: TrendingUp, cls: 'bg-sky-500/20 text-sky-200 border-sky-400/60', borderHex: '#38bdf8' };
    case 'SALARY_PAID':
      return { label: '給料', Icon: Landmark, cls: 'bg-amber-500/20 text-amber-200 border-amber-400/60', borderHex: '#fbbf24' };
    case 'MARK_GAINED':
      return { label: 'マーク', Icon: Tag, cls: 'bg-sky-500/20 text-sky-200 border-sky-400/60', borderHex: '#38bdf8' };
    case 'AREA_MONOPOLY':
      return { label: '独占', Icon: Crown, cls: 'bg-amber-400/25 text-amber-200 border-amber-300', borderHex: '#facc15' };
    case 'CHANCE_DRAWN':
      return { label: 'チャンス', Icon: HelpCircle, cls: 'bg-amber-500/20 text-amber-200 border-amber-400/60', borderHex: '#eab308' };
    case 'RARE_LOOT':
      return { label: '宝箱', Icon: Gift, cls: 'bg-yellow-500/20 text-yellow-200 border-yellow-400/70', borderHex: '#eab308' };
    case 'CASINO_RESULT':
      return { label: 'カジノ', Icon: Dices, cls: 'bg-fuchsia-500/20 text-fuchsia-200 border-fuchsia-400/60', borderHex: '#d946ef' };
    case 'VACANT_BUILT':
      return { label: '建設', Icon: Building2, cls: 'bg-indigo-500/20 text-indigo-200 border-indigo-400/60', borderHex: '#818cf8' };
    case 'SPELL_CAST':
    case 'ITEM_USED':
      return { label: '魔術', Icon: Sparkles, cls: 'bg-purple-500/20 text-purple-200 border-purple-400/60', borderHex: '#a855f7' };
    case 'JOB_CHANGED':
      return { label: '転職', Icon: UserCheck, cls: 'bg-violet-500/20 text-violet-200 border-violet-400/60', borderHex: '#8b5cf6' };
    case 'JOB_MASTERED':
      return { label: '極意', Icon: Award, cls: 'bg-amber-400/25 text-amber-200 border-amber-300', borderHex: '#fbbf24' };
    case 'BATTLE_START':
    case 'BATTLE_CLASH':
    case 'BATTLE_END':
      return { label: '戦闘', Icon: Swords, cls: 'bg-rose-500/20 text-rose-200 border-rose-400/60', borderHex: '#ef4444' };
    case 'FIELD_BOSS_SPAWN':
    case 'FIELD_BOSS_ACTION':
    case 'FIELD_BOSS_LEAVE':
    case 'FIELD_BOSS_DEFEATED':
      return { label: 'ボス', Icon: Crown, cls: 'bg-rose-600/30 text-amber-200 border-amber-400/80', borderHex: '#f43f5e' };
    case 'DARK_LORD_RISE':
    case 'DARK_LORD_REVERT':
      return { label: '魔王', Icon: Skull, cls: 'bg-purple-700/30 text-purple-200 border-purple-400', borderHex: '#9333ea' };
    default:
      return { label: '実況', Icon: Radio, cls: 'bg-slate-700/60 text-slate-200 border-slate-400/50', borderHex: '#64748b' };
  }
}

function getChipStyle(line: string): string {
  if (line.includes('-') && !line.includes('→')) {
    return 'bg-rose-950/90 border-rose-400/70 text-rose-200';
  }
  if (line.includes('+') || line.includes('UP') || line.includes('達成')) {
    return 'bg-emerald-950/90 border-emerald-400/70 text-emerald-200';
  }
  if (line.includes('→') || line.includes('株')) {
    return 'bg-sky-950/90 border-sky-400/70 text-sky-200';
  }
  return 'bg-slate-950/90 border-[#d4af37]/60 text-[#fde68a]';
}

export const EventFeed: React.FC<EventFeedProps> = ({
  currentPlayer,
  headlineText,
  entries,
  logs,
  onFocusTile,
}) => {
  // デフォルト折りたたみ（1行ヘッドラインで盤面右上を広く開放）
  const [expanded, setExpanded] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<'FEED' | 'HISTORY'>('FEED');

  const latest = entries[0] ?? null;

  return (
    <div className="relative flex flex-col items-center sm:items-end w-full sm:w-[348px] max-w-full">
      {/* 最上段：1行ヘッドライン＆展開トグル */}
      <div className="pointer-events-auto dq-window-gold rounded-xl px-2.5 py-1.5 flex items-center gap-2 w-full">
        {latest?.event.bossId ? (
          <BossArtwork
            bossId={latest.event.bossId}
            name={latest.event.bossName}
            size="card"
            className="!w-8 !h-8 rounded-lg shrink-0"
          />
        ) : (
          <CharPortrait
            characterId={currentPlayer.characterId}
            jobId={currentPlayer.jobId}
            playerColor={currentPlayer.color}
            size="xs"
            className="!w-8 !h-8 rounded-md border border-[#d4af37]/80 shrink-0"
          />
        )}
        <div className="min-w-0 flex-1">
          <div className="text-xs font-bold text-[#fde68a] truncate">
            {headlineText}
          </div>
        </div>
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="shrink-0 px-2.5 py-1 rounded-lg bg-[#0b1120] hover:bg-slate-900 border border-[#d4af37]/60 text-[#fde68a] text-xs font-bold flex items-center gap-1 transition cursor-pointer"
          title={expanded ? '実況＆履歴をたたむ' : '実況＆全履歴を開く'}
        >
          <Radio className="w-3.5 h-3.5 text-emerald-400" />
          <span>履歴</span>
          <span className="px-1 rounded bg-amber-400/20 text-[#fde68a] tabular-nums text-[11px]">
            {entries.length}
          </span>
          {expanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        </button>
      </div>

      {/* 展開時：盤面右上へのオーバーレイ展開（実況タイムライン／全履歴統合） */}
      {expanded && (
        <div className="pointer-events-auto absolute top-full right-0 mt-1.5 dq-window-gold rounded-xl p-2 w-full shadow-2xl bg-[#0b1120]/96">
          <div className="flex items-center gap-1.5 mb-2 border-b border-[#d4af37]/30 pb-1.5">
            <button
              type="button"
              onClick={() => setActiveTab('FEED')}
              className={`flex-1 py-1 rounded-lg text-xs font-bold flex items-center justify-center gap-1 transition cursor-pointer ${
                activeTab === 'FEED'
                  ? 'bg-amber-400 text-slate-950'
                  : 'bg-[#131c31] text-slate-300 hover:text-white'
              }`}
            >
              <Radio className="w-3.5 h-3.5" />
              実況 ({entries.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('HISTORY')}
              className={`flex-1 py-1 rounded-lg text-xs font-bold flex items-center justify-center gap-1 transition cursor-pointer ${
                activeTab === 'HISTORY'
                  ? 'bg-amber-400 text-slate-950'
                  : 'bg-[#131c31] text-slate-300 hover:text-white'
              }`}
            >
              <ScrollText className="w-3.5 h-3.5" />
              全ログ ({logs.length})
            </button>
          </div>

          {activeTab === 'FEED' ? (
            entries.length === 0 ? (
              <div className="py-4 text-center text-xs text-slate-400">
                まだイベントがありません
              </div>
            ) : (
              <div className="max-h-[260px] overflow-y-auto space-y-1.5 pr-0.5">
                {entries.slice(0, 15).map((item, idx) => {
                  const cat = getCategorySpec(item.event.type);
                  const CatIcon = cat.Icon;
                  const clickable = Boolean(item.event.tileId);
                  return (
                    <div
                      key={item.key}
                      role={clickable ? 'button' : undefined}
                      tabIndex={clickable ? 0 : undefined}
                      onClick={() => {
                        if (item.event.tileId) onFocusTile(item.event.tileId);
                      }}
                      onKeyDown={(e) => {
                        if (item.event.tileId && (e.key === 'Enter' || e.key === ' ')) {
                          e.preventDefault();
                          onFocusTile(item.event.tileId);
                        }
                      }}
                      style={{ borderLeftColor: cat.borderHex }}
                      className={`rounded-lg border border-white/15 border-l-4 px-2.5 py-1.5 transition ${
                        idx === 0
                          ? 'bg-[#131c31] ring-1 ring-[#d4af37]/40'
                          : 'bg-[#0f172a]'
                      } ${clickable ? 'cursor-pointer hover:bg-slate-800' : ''}`}
                    >
                      <div className="flex items-center justify-between gap-1.5">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span
                            className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded border text-[11px] font-bold shrink-0 ${cat.cls}`}
                          >
                            <CatIcon className="w-3 h-3" />
                            {cat.label}
                          </span>
                          <span className="text-[11px] font-bold text-slate-400 tabular-nums shrink-0">
                            T{item.turn}
                          </span>
                          {item.actorName && (
                            <span className="flex items-center gap-1 text-xs font-bold text-white truncate">
                              <span
                                className="w-2 h-2 rounded-full border border-white shrink-0"
                                style={{ backgroundColor: item.actorColor ?? '#94a3b8' }}
                              />
                              <span className="truncate">{item.actorName}</span>
                            </span>
                          )}
                        </div>
                        {clickable && (
                          <MapPin className="w-3.5 h-3.5 text-sky-300 shrink-0" aria-hidden />
                        )}
                      </div>

                      <div className="mt-0.5 font-dq text-sm font-black text-[#fde68a] leading-tight">
                        {item.event.title}
                      </div>
                      {item.event.detail && (
                        <div className="text-xs text-slate-200 leading-snug mt-0.5 break-words">
                          {item.event.detail}
                        </div>
                      )}

                      {item.event.impactLines && item.event.impactLines.length > 0 && (
                        <div className="mt-1 flex flex-wrap gap-1">
                          {item.event.impactLines.map((line, li) => (
                            <span
                              key={li}
                              className={`px-1.5 py-0.5 rounded border text-[11px] font-bold tabular-nums ${getChipStyle(line)}`}
                            >
                              {line}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )
          ) : (
            <div className="max-h-[260px] overflow-y-auto space-y-1 text-xs text-slate-200 pr-1">
              {[...logs].reverse().map((line, i) => (
                <div key={i} className="border-b border-white/10 pb-1 leading-snug">
                  {line}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
