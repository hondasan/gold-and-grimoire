import React, { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { JOBS } from '../data/jobs';
import { calculatePlayerAssetBreakdown } from '../engine/economy';
import { calculateCombatPower, getEffectiveStats, getPowerRank } from '../engine/rpg';
import { GameState, SuitMark } from '../types/game';
import { CharPortrait } from './CharPortrait';
import { CoffinPixelSprite } from './PixelSprites';

export interface PlayerImpactBadge {
  id: string;
  playerId: string;
  text: string;
  color: string;
}

interface PlayerHudProps {
  state: GameState;
  myPlayerId: string | null;
  playerImpacts?: PlayerImpactBadge[];
  onInspectPlayer: (playerId: string) => void;
}

const MARK_BADGES: { mark: SuitMark; symbol: string; color: string }[] = [
  { mark: 'SPADE', symbol: '♠', color: 'text-slate-100' },
  { mark: 'HEART', symbol: '♥', color: 'text-rose-400' },
  { mark: 'DIAMOND', symbol: '♦', color: 'text-sky-400' },
  { mark: 'CLUB', symbol: '♣', color: 'text-emerald-400' },
];

const RANK_SHORT = ['🥇1位', '🥈2位', '🥉3位', '4位'];

export const PlayerHud: React.FC<PlayerHudProps> = ({
  state,
  myPlayerId,
  playerImpacts = [],
  onInspectPlayer,
}) => {
  const [mobileExpanded, setMobileExpanded] = useState(false);

  const currentPlayer = state.players[state.currentPlayerIndex];
  const refPlayerId =
    myPlayerId ?? state.players.find((p) => !p.isCpu)?.id ?? state.players[0]?.id;

  const netWorths = Object.fromEntries(
    state.players.map((p) => [p.id, calculatePlayerAssetBreakdown(state, p.id).total]),
  );
  const sortedIds = [...state.players]
    .sort((a, b) => netWorths[b.id] - netWorths[a.id])
    .map((p) => p.id);

  const myPlayer = state.players.find((p) => p.id === refPlayerId) ?? state.players[0];
  const myPower = myPlayer ? calculateCombatPower(myPlayer) : 0;

  return (
    <>
      {/* スマホ縦画面専用：上部2段・大きな文字で読めるHUD */}
      <div className="sm:hidden bg-[#070b14] border-b-2 border-amber-400/70 px-1.5 py-1 space-y-1 shrink-0">
        {/* 上段：主役（自分）の特大ステータスバー ＋ 展開ボタン */}
        {myPlayer && (() => {
          const myWorth = netWorths[myPlayer.id] ?? 0;
          const myRank = sortedIds.indexOf(myPlayer.id);
          const myRankInfo = getPowerRank(myPower);
          const isMyCur = myPlayer.id === currentPlayer?.id;
          return (
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => onInspectPlayer(myPlayer.id)}
                className={`flex-1 rounded-lg overflow-hidden border-2 text-left transition ${
                  isMyCur ? 'border-amber-300 ring-1 ring-amber-300' : 'border-amber-500/60'
                }`}
              >
                <div className="bg-[#1a120b] px-1.5 py-0.5 flex items-center justify-between gap-1 text-[11px]">
                  <div className="flex items-center gap-1 min-w-0">
                    {isMyCur && <span className="text-amber-300 font-black">▶</span>}
                    {!myPlayer.isEliminated && (myPlayer.downTurns > 0 || myPlayer.stats.hp <= 0) && (
                      <span className="text-rose-300 font-black" title="棺桶">⚰</span>
                    )}
                    <span className="font-dq font-black text-white truncate">
                      {myPlayer.name}
                    </span>
                    <span className="font-dq px-1.5 rounded bg-amber-400/25 border border-amber-300/70 text-amber-200 font-black tabular-nums">
                      Lv{myPlayer.level}
                    </span>
                    <span className={`font-dq px-1.5 py-0.2 rounded text-[11px] font-black tabular-nums shadow-sm ${myRankInfo.badgeClass}`}>
                      ⚔{myPower}[{myRankInfo.rank}]
                    </span>
                    {myPlayer.darkLordTurns > 0 && (
                      <span className="font-dq px-1 rounded bg-purple-700 text-white text-[9px] font-black">
                        😈魔王
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-0.5 shrink-0">
                    {MARK_BADGES.map((mb) => (
                      <span
                        key={mb.mark}
                        className={`text-[10px] ${
                          myPlayer.marks.includes(mb.mark) ? mb.color : 'text-slate-700'
                        }`}
                      >
                        {mb.symbol}
                      </span>
                    ))}
                  </div>
                </div>
                <div
                  style={{ backgroundColor: myPlayer.color }}
                  className="px-2 py-0.5 flex items-baseline justify-between font-dq font-black text-white itadaki-num-shadow"
                >
                  <span className="text-xs">
                    {RANK_SHORT[myRank] ?? '4位'} / 現金{' '}
                    <span className="text-[15px]">{myPlayer.cash.toLocaleString()}</span>G
                  </span>
                  <span className="text-[15px] text-amber-200">
                    総 {myWorth.toLocaleString()}G
                  </span>
                </div>
              </button>
              <button
                type="button"
                onClick={() => setMobileExpanded((v) => !v)}
                className="shrink-0 px-2 py-3 rounded-lg bg-[#1a120b] border-2 border-amber-400/70 text-amber-300 text-xs font-black"
                title="全員の詳細切替"
              >
                {mobileExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </button>
            </div>
          );
        })()}

        {/* 2段目：他プレイヤー（折りたたみ時3列大文字、展開時4人詳細） */}
        {!mobileExpanded ? (
          <div className="grid grid-cols-3 gap-1">
            {state.players
              .filter((p) => p.id !== myPlayer?.id)
              .map((p) => {
                const worth = netWorths[p.id] ?? 0;
                const power = calculateCombatPower(p);
                const isCur = p.id === currentPlayer?.id;
                const eff = getEffectiveStats(p);
                return (
                  <button
                    key={`m3_${p.id}`}
                    type="button"
                    onClick={() => onInspectPlayer(p.id)}
                    className={`rounded-md overflow-hidden border text-left ${
                      p.isEliminated
                        ? 'opacity-40 border-slate-700'
                        : isCur
                          ? 'border-amber-300 ring-1 ring-amber-300'
                          : 'border-white/40'
                    }`}
                  >
                    <div className="bg-[#1a120b] px-1 py-0.5 flex items-center justify-between text-[10px] font-dq text-white">
                      <span className="truncate">
                        {isCur ? '▶' : ''}
                        {p.darkLordTurns > 0 ? '😈' : ''}
                        {!p.isEliminated && (p.downTurns > 0 || p.stats.hp <= 0) ? '⚰' : ''}
                        {p.name.replace('(CPU)', '').slice(0, 3)}
                      </span>
                      <span className="text-amber-300 font-black tabular-nums shrink-0">
                        Lv{p.level} ⚔{power} ♥{eff.hp}
                      </span>
                    </div>
                    <div
                      style={{ backgroundColor: p.color }}
                      className="px-1 py-0.5 flex items-center justify-between font-dq font-black text-white itadaki-num-shadow text-[12px]"
                    >
                      <span>{p.cash.toLocaleString()}</span>
                      <span className="text-amber-200">{worth.toLocaleString()}</span>
                    </div>
                  </button>
                );
              })}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-1">
            {state.players.map((p) => {
              const worth = netWorths[p.id] ?? 0;
              const power = calculateCombatPower(p);
              const { rank: pRank, badgeClass } = getPowerRank(power);
              const isCur = p.id === currentPlayer?.id;
              return (
                <button
                  key={`mexp_${p.id}`}
                  type="button"
                  onClick={() => onInspectPlayer(p.id)}
                  className={`rounded-lg overflow-hidden border-2 text-left ${
                    isCur ? 'border-amber-300' : 'border-white/50'
                  }`}
                >
                  <div className="bg-[#1a120b] px-1.5 py-0.5 flex items-center justify-between text-[10px] font-dq text-white">
                    <span className="truncate">{p.name}</span>
                    <span className={`px-1 rounded ${badgeClass}`}>
                      Lv{p.level} ⚔{power}[{pRank}]
                    </span>
                  </div>
                  <div
                    style={{ backgroundColor: p.color }}
                    className="px-1.5 py-0.5 flex items-baseline justify-between font-dq font-black text-white itadaki-num-shadow text-[13px]"
                  >
                    <span>G:{p.cash.toLocaleString()}</span>
                    <span className="text-amber-200">総:{worth.toLocaleString()}</span>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* PC・タブレット：画面右下フローティング「いたスト風 4人ゴールドリボンHUD」 */}
      <div className="hidden sm:flex flex-col gap-1.5 absolute bottom-3 right-3 z-25 w-[310px] lg:w-[348px] pointer-events-auto">
        {state.players.map((p) => {
          const isCurrent = p.id === currentPlayer?.id;
          const isMe = p.id === myPlayerId;
          const worth = netWorths[p.id] ?? 0;
          const rankIdx = sortedIds.indexOf(p.id);
          const power = calculateCombatPower(p);
          const eff = getEffectiveStats(p);
          const { rank: pRank, badgeClass } = getPowerRank(power);
          const activeImpacts = playerImpacts.filter((imp) => imp.playerId === p.id);

          return (
            <div key={p.id} className="relative flex items-center">
              {/* プレイヤー別イベント影響フローティングバッジ */}
              {activeImpacts.length > 0 && (
                <div className="absolute -top-4 right-1 z-40 flex items-center gap-1 pointer-events-none">
                  {activeImpacts.slice(-2).map((imp) => (
                    <span
                      key={imp.id}
                      style={{ borderColor: imp.color, color: imp.color }}
                      className="font-dq px-2 py-0.5 rounded-full bg-slate-950/95 border-2 text-[11px] font-black whitespace-nowrap shadow-xl animate-bounce"
                    >
                      {imp.text}
                    </span>
                  ))}
                </div>
              )}
              {/* 手番を示す輝くゴールド矢印 */}
              {isCurrent && (
                <div className="font-dq absolute -left-7 z-30 text-2xl font-black text-amber-300 drop-shadow-[0_0_8px_rgba(251,191,36,0.95)] animate-pulse select-none">
                  ➤
                </div>
              )}

              <button
                type="button"
                onClick={() => onInspectPlayer(p.id)}
                className={`w-full text-left transition transform hover:-translate-x-1 ${
                  p.isEliminated ? 'opacity-45 grayscale' : ''
                }`}
              >
                <div
                  className={`rounded-r-lg rounded-tl-md overflow-hidden border-2 shadow-[0_6px_16px_rgba(0,0,0,0.75)] ${
                    isCurrent
                      ? 'border-amber-300 ring-2 ring-amber-400/70 shadow-[0_0_18px_rgba(251,191,36,0.65)]'
                      : 'border-amber-500/70 hover:border-amber-300'
                  }`}
                >
                  {/* 上段：顔アイコン ＋ 名前 ＋ Lv・強さ ＋ 4マーク */}
                  <div className="bg-gradient-to-r from-[#241911] via-[#362516] to-[#1a120b] px-2 py-0.5 flex items-center justify-between gap-1.5 border-b border-amber-400/50">
                    <div className="flex items-center gap-1.5 min-w-0">
                      {!p.isEliminated && (p.downTurns > 0 || p.stats.hp <= 0) ? (
                        <div
                          className="w-6 h-6 rounded border border-rose-400/90 bg-slate-950 flex items-center justify-center shrink-0"
                          title="棺桶（1ターン休み）"
                        >
                          <CoffinPixelSprite size={20} ribbonColor={p.color} floatingSoul={false} />
                        </div>
                      ) : (
                        <CharPortrait
                          characterId={p.characterId}
                          jobId={p.jobId}
                          playerColor={p.color}
                          isDarkLord={p.darkLordTurns > 0}
                          size="xs"
                          className="!w-6 !h-6 rounded border border-amber-300/80"
                        />
                      )}
                      <span className="font-dq font-black text-xs text-white truncate">
                        {p.name}
                      </span>
                      {!p.isEliminated && (p.downTurns > 0 || p.stats.hp <= 0) && (
                        <span className="font-dq px-1 rounded bg-rose-700 border border-rose-300 text-white text-[9px] font-black shrink-0">
                          ⚰休み
                        </span>
                      )}
                      {isMe && (
                        <span className="font-dq px-1 rounded bg-amber-400 text-slate-950 text-[9px] font-black shrink-0">
                          YOU
                        </span>
                      )}
                      {p.darkLordTurns > 0 && (
                        <span className="font-dq px-1 rounded bg-purple-700 border border-fuchsia-300 text-white text-[9px] font-black shrink-0">
                          😈魔王
                        </span>
                      )}
                      <span className="font-dq px-1.5 py-0.2 rounded bg-slate-900/95 border border-amber-300/70 text-amber-200 text-[11px] font-black tabular-nums shrink-0">
                        {JOBS[p.jobId].name.slice(0, 3)} Lv{p.level}
                      </span>
                      <span className={`font-dq px-1.5 py-0.2 rounded text-[11px] font-black tabular-nums shadow-sm shrink-0 ${badgeClass}`}>
                        ⚔{power}[{pRank}]
                      </span>
                      <span className="font-dq px-1.5 rounded bg-emerald-950/90 border border-emerald-400/50 text-emerald-300 text-[11px] font-black tabular-nums shrink-0">
                        ♥{eff.hp}/{eff.maxHp}
                      </span>
                    </div>

                    <div className="flex items-center gap-0.5 shrink-0 bg-slate-950/75 px-1 py-0.5 rounded border border-amber-500/40">
                      {MARK_BADGES.map((mb) => (
                        <span
                          key={mb.mark}
                          className={`text-[11px] leading-none ${
                            p.marks.includes(mb.mark) ? mb.color + ' font-black' : 'text-slate-700'
                          }`}
                        >
                          {mb.symbol}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* 下段：カラーリボン帯の上に特大の「現金」と「総資産」 */}
                  <div
                    style={{ backgroundColor: p.color }}
                    className="ribbon-card-clip px-3 py-0.5 flex items-baseline justify-between font-dq font-black text-white itadaki-num-shadow"
                  >
                    <div className="flex items-baseline gap-1.5">
                      <span className="text-[10px] px-1 rounded bg-black/35 text-amber-200">
                        {RANK_SHORT[rankIdx] ?? '4位'}
                      </span>
                      <span className="text-[17px] lg:text-[18px] tracking-tight">
                        {p.cash.toLocaleString()}
                      </span>
                    </div>
                    <div className="flex items-baseline gap-1">
                      <span className="text-[10px] text-white/90">総</span>
                      <span className="text-[17px] lg:text-[18px] text-amber-200 tracking-tight">
                        {worth.toLocaleString()}
                      </span>
                    </div>
                  </div>
                </div>
              </button>
            </div>
          );
        })}
      </div>
    </>
  );
};
