import React, { useState } from 'react';
import { ChevronDown, ChevronUp, MapPin, Radio } from 'lucide-react';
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
  onFocusTile: (tileId: string) => void;
}

function getCategorySpec(type: GameEventType): {
  label: string;
  cls: string;
  borderHex: string;
} {
  switch (type) {
    case 'SHOP_BOUGHT':
      return { label: '🏪 購入', cls: 'bg-emerald-500/25 text-emerald-200 border-emerald-400/60', borderHex: '#10b981' };
    case 'SHOP_INVESTED':
    case 'SHOP_ROYAL_EVOLVE':
      return { label: '🏗 増資', cls: 'bg-emerald-500/25 text-emerald-200 border-emerald-400/60', borderHex: '#34d399' };
    case 'SHOP_PAID':
      return { label: '💸 支払', cls: 'bg-rose-500/25 text-rose-200 border-rose-400/60', borderHex: '#f43f5e' };
    case 'SHOP_5X_BUYOUT':
      return { label: '🔥 5倍買', cls: 'bg-amber-500/25 text-amber-200 border-amber-400/70', borderHex: '#f59e0b' };
    case 'DIVIDEND_PAID':
      return { label: '💰 配当', cls: 'bg-emerald-500/25 text-emerald-200 border-emerald-400/60', borderHex: '#10b981' };
    case 'STOCK_MOVED':
      return { label: '📈 株', cls: 'bg-sky-500/25 text-sky-200 border-sky-400/60', borderHex: '#38bdf8' };
    case 'SALARY_PAID':
      return { label: '🏦 給料', cls: 'bg-amber-500/25 text-amber-200 border-amber-400/60', borderHex: '#fbbf24' };
    case 'MARK_GAINED':
      return { label: '🔖 ﾏｰｸ', cls: 'bg-sky-500/25 text-sky-200 border-sky-400/60', borderHex: '#38bdf8' };
    case 'AREA_MONOPOLY':
      return { label: '👑 独占', cls: 'bg-amber-400/30 text-amber-200 border-amber-300', borderHex: '#facc15' };
    case 'CHANCE_DRAWN':
      return { label: '❓ ﾁｬﾝｽ', cls: 'bg-amber-500/25 text-amber-200 border-amber-400/60', borderHex: '#eab308' };
    case 'RARE_LOOT':
      return { label: '🎁 宝箱', cls: 'bg-yellow-500/25 text-yellow-200 border-yellow-400/70', borderHex: '#eab308' };
    case 'CASINO_RESULT':
      return { label: '🎰 ｶｼﾞﾉ', cls: 'bg-fuchsia-500/25 text-fuchsia-200 border-fuchsia-400/60', borderHex: '#d946ef' };
    case 'VACANT_BUILT':
      return { label: '🏛 建設', cls: 'bg-indigo-500/25 text-indigo-200 border-indigo-400/60', borderHex: '#818cf8' };
    case 'SPELL_CAST':
    case 'ITEM_USED':
      return { label: '✨ 魔術', cls: 'bg-purple-500/25 text-purple-200 border-purple-400/60', borderHex: '#a855f7' };
    case 'JOB_CHANGED':
      return { label: '🎭 転職', cls: 'bg-violet-500/25 text-violet-200 border-violet-400/60', borderHex: '#8b5cf6' };
    case 'BATTLE_START':
    case 'BATTLE_CLASH':
    case 'BATTLE_END':
      return { label: '⚔ 戦闘', cls: 'bg-rose-500/25 text-rose-200 border-rose-400/60', borderHex: '#ef4444' };
    case 'FIELD_BOSS_SPAWN':
    case 'FIELD_BOSS_ACTION':
    case 'FIELD_BOSS_LEAVE':
    case 'FIELD_BOSS_DEFEATED':
      return { label: '👑 ﾎﾞｽ', cls: 'bg-rose-600/35 text-amber-200 border-amber-400/80', borderHex: '#f43f5e' };
    case 'DARK_LORD_RISE':
    case 'DARK_LORD_REVERT':
      return { label: '😈 魔王', cls: 'bg-purple-700/35 text-purple-200 border-purple-400', borderHex: '#9333ea' };
    default:
      return { label: '📣 実況', cls: 'bg-slate-700/60 text-slate-200 border-slate-400/50', borderHex: '#64748b' };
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
  return 'bg-slate-950/90 border-amber-400/60 text-amber-200';
}

export const EventFeed: React.FC<EventFeedProps> = ({
  currentPlayer,
  headlineText,
  entries,
  onFocusTile,
}) => {
  const [expanded, setExpanded] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 640 : true,
  );

  const latest = entries[0] ?? null;

  return (
    <div className="flex flex-col items-center sm:items-end gap-1.5 w-full sm:w-[356px] max-w-full">
      {/* 最上段：常時表示ヘッドライン＆展開トグル */}
      <div className="pointer-events-auto dq-wood-bubble rounded-xl px-2.5 py-2 flex items-center gap-2.5 w-full shadow-2xl">
        {latest?.event.bossId ? (
          <BossArtwork
            bossId={latest.event.bossId}
            name={latest.event.bossName}
            size="card"
            className="!w-10 !h-10 rounded-lg shrink-0"
          />
        ) : (
          <CharPortrait
            characterId={currentPlayer.characterId}
            jobId={currentPlayer.jobId}
            playerColor={currentPlayer.color}
            size="xs"
            className="rounded-md border border-amber-300 shrink-0"
          />
        )}
        <div className="min-w-0 flex-1">
          <div className="font-dq font-black text-xs sm:text-[13px] text-amber-200 leading-snug line-clamp-2 break-words">
            {headlineText}
          </div>
          {!expanded && latest && (
            <div className="mt-0.5 flex items-center gap-1 text-[10px] text-amber-100/90 truncate">
              <span className="font-bold text-amber-300">直近:</span>
              <span className="truncate">{latest.event.title}</span>
            </div>
          )}
        </div>
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="shrink-0 px-2 py-1 rounded-lg bg-slate-950/80 hover:bg-slate-900 border border-amber-300/60 text-amber-200 font-dq text-[10px] font-black flex items-center gap-1 transition cursor-pointer"
          title={expanded ? '実況タイムラインをたたむ' : '実況タイムラインを開く'}
        >
          <Radio className="w-3 h-3 text-emerald-400" />
          <span className="hidden sm:inline">実況</span>
          <span className="px-1 rounded bg-amber-400/20 text-amber-200 tabular-nums">
            {entries.length}
          </span>
          {expanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
        </button>
      </div>

      {/* 展開時：直近イベントの構造化カード一覧（オーバーレイ配置でWebGLリサイズなし） */}
      {expanded && entries.length > 0 && (
        <div className="pointer-events-auto dq-window rounded-xl p-1.5 w-full shadow-2xl border-white/50 bg-[#060913]/92 backdrop-blur-sm">
          <div className="max-h-[224px] overflow-y-auto space-y-1 pr-0.5">
            {entries.slice(0, 12).map((item, idx) => {
              const cat = getCategorySpec(item.event.type);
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
                  className={`rounded-lg border border-white/15 border-l-4 px-2 py-1.5 transition ${
                    idx === 0
                      ? 'bg-slate-900/95 ring-1 ring-amber-400/40'
                      : 'bg-slate-950/80'
                  } ${clickable ? 'cursor-pointer hover:bg-slate-800/90' : ''}`}
                >
                  <div className="flex items-center justify-between gap-1.5">
                    <div className="flex items-center gap-1 min-w-0">
                      <span
                        className={`font-dq px-1 py-0.2 rounded border text-[9px] font-black shrink-0 ${cat.cls}`}
                      >
                        {cat.label}
                      </span>
                      <span className="text-[9px] font-mono font-bold text-slate-400 shrink-0">
                        T{item.turn}
                      </span>
                      {item.actorName && (
                        <span className="flex items-center gap-1 text-[10px] font-black text-white truncate">
                          <span
                            className="w-2 h-2 rounded-full border border-white shrink-0"
                            style={{ backgroundColor: item.actorColor ?? '#94a3b8' }}
                          />
                          <span className="truncate">{item.actorName}</span>
                        </span>
                      )}
                    </div>
                    {clickable && (
                      <MapPin className="w-3 h-3 text-sky-300 shrink-0" aria-hidden />
                    )}
                  </div>

                  <div className="mt-0.5 font-dq text-[11px] font-black text-amber-200 leading-tight">
                    {item.event.title}
                  </div>
                  {item.event.detail && (
                    <div className="text-[10px] text-slate-200/90 leading-snug mt-0.5 break-words">
                      {item.event.detail}
                    </div>
                  )}

                  {item.event.impactLines && item.event.impactLines.length > 0 && (
                    <div className="mt-1 flex flex-wrap gap-1">
                      {item.event.impactLines.map((line, li) => (
                        <span
                          key={li}
                          className={`font-dq px-1.5 py-0.2 rounded border text-[9px] font-black tabular-nums ${getChipStyle(line)}`}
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
        </div>
      )}
    </div>
  );
};
