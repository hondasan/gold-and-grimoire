import React, { useMemo, useState } from 'react';
import { Award, ShieldAlert, Store, Swords, TrendingUp } from 'lucide-react';
import { JOBS } from '../data/jobs';
import { calculatePlayerAssetBreakdown } from '../engine/economy';
import { createDefaultPlayerMatchStats } from '../engine/rpg';
import { GameState, NetWorthHistoryPoint } from '../types/game';

interface ResultStatsViewProps {
  state: GameState;
}

export const ResultStatsView: React.FC<ResultStatsViewProps> = ({ state }) => {
  const historyPoints: NetWorthHistoryPoint[] = useMemo(() => {
    const raw = state.netWorthHistory ?? [];
    if (raw.length >= 2) return raw;
    const startWorths =
      raw.length === 1
        ? raw[0].worthByPlayerId
        : Object.fromEntries(state.players.map((p) => [p.id, 1500]));
    const endWorths = Object.fromEntries(
      state.players.map((p) => [p.id, calculatePlayerAssetBreakdown(state, p.id).total]),
    );
    return [
      { turn: raw[0]?.turn ?? 1, worthByPlayerId: startWorths },
      { turn: Math.max(2, state.turn), worthByPlayerId: endWorths },
    ];
  }, [state]);

  const [selectedIdx, setSelectedIdx] = useState<number>(historyPoints.length - 1);
  const clampedIdx = Math.min(Math.max(0, selectedIdx), historyPoints.length - 1);
  const selectedPoint = historyPoints[clampedIdx];

  const statsList = useMemo(() => {
    return state.players.map((p) => {
      const breakdown = calculatePlayerAssetBreakdown(state, p.id);
      const st = state.matchStats?.[p.id] ?? createDefaultPlayerMatchStats(breakdown.total);
      return {
        player: p,
        breakdown,
        stats: {
          ...st,
          peakNetWorth: Math.max(st.peakNetWorth, breakdown.total),
        },
      };
    });
  }, [state]);

  const topBattleWinner = useMemo(() => {
    const sorted = [...statsList].sort((a, b) => b.stats.battleWins - a.stats.battleWins);
    return sorted[0]?.stats.battleWins > 0 ? sorted[0].player : null;
  }, [statsList]);

  const topFeeCollector = useMemo(() => {
    const sorted = [...statsList].sort(
      (a, b) => b.stats.maxFeeCollected - a.stats.maxFeeCollected,
    );
    return sorted[0]?.stats.maxFeeCollected > 0 ? sorted[0].player : null;
  }, [statsList]);

  const topShopBuyer = useMemo(() => {
    const sorted = [...statsList].sort((a, b) => b.stats.shopsBought - a.stats.shopsBought);
    return sorted[0]?.stats.shopsBought > 0 ? sorted[0].player : null;
  }, [statsList]);

  // SVG グラフ座標計算
  const svgW = 560;
  const svgH = 220;
  const padL = 56;
  const padR = 16;
  const padT = 18;
  const padB = 28;
  const plotW = svgW - padL - padR;
  const plotH = svgH - padT - padB;

  const allValues = historyPoints.flatMap((pt) =>
    state.players.map((p) => pt.worthByPlayerId[p.id] ?? 0),
  );
  const targetLine =
    state.settings.victoryMode === 'TARGET_NET_WORTH' ? state.settings.targetNetWorth : 0;
  const rawMax = Math.max(2000, targetLine, ...allValues);
  const yMax = Math.ceil(rawMax / 1000) * 1000;

  const getX = (idx: number) => {
    if (historyPoints.length <= 1) return padL;
    return padL + (idx / (historyPoints.length - 1)) * plotW;
  };
  const getY = (val: number) => {
    const clamped = Math.max(0, Math.min(yMax, val));
    return padT + plotH - (clamped / Math.max(1, yMax)) * plotH;
  };

  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((r) => Math.round(yMax * r));

  return (
    <div className="space-y-3 text-xs">
      {/* 資産推移グラフ */}
      <div className="p-3 rounded-xl bg-slate-900/95 border border-amber-400/40 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="font-dq font-black text-amber-300 flex items-center gap-1.5 text-sm">
            <TrendingUp className="w-4 h-4 text-emerald-400" />
            総資産推移グラフ
          </div>
          <div className="flex flex-wrap gap-2">
            {state.players.map((p) => (
              <div key={p.id} className="flex items-center gap-1 text-[11px] font-bold">
                <span
                  className="w-2.5 h-2.5 rounded-full border border-white/70 shrink-0"
                  style={{ backgroundColor: p.color }}
                />
                <span className="text-slate-200 truncate max-w-[84px]">{p.name}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="w-full overflow-x-auto">
          <svg
            viewBox={`0 0 ${svgW} ${svgH}`}
            className="w-full h-auto min-w-[320px] select-none"
          >
            {/* 横グリッド & Y軸目盛り */}
            {yTicks.map((tick) => {
              const y = getY(tick);
              return (
                <g key={tick}>
                  <line
                    x1={padL}
                    y1={y}
                    x2={svgW - padR}
                    y2={y}
                    stroke="rgba(148,163,184,0.2)"
                    strokeWidth={1}
                  />
                  <text
                    x={padL - 6}
                    y={y + 3}
                    textAnchor="end"
                    fill="#94a3b8"
                    fontSize={9}
                    fontWeight="bold"
                  >
                    {tick >= 1000 ? `${(tick / 1000).toFixed(tick % 1000 === 0 ? 0 : 1)}k` : tick}
                  </text>
                </g>
              );
            })}

            {/* 目標総資産ライン */}
            {targetLine > 0 && targetLine <= yMax && (
              <g>
                <line
                  x1={padL}
                  y1={getY(targetLine)}
                  x2={svgW - padR}
                  y2={getY(targetLine)}
                  stroke="#fbbf24"
                  strokeWidth={1.5}
                  strokeDasharray="5 4"
                  opacity={0.85}
                />
                <text
                  x={svgW - padR - 2}
                  y={getY(targetLine) - 4}
                  textAnchor="end"
                  fill="#fde68a"
                  fontSize={9}
                  fontWeight="bold"
                >
                  目標 {targetLine.toLocaleString()}G
                </text>
              </g>
            )}

            {/* 選択中ターンの縦ガイド */}
            <line
              x1={getX(clampedIdx)}
              y1={padT}
              x2={getX(clampedIdx)}
              y2={svgH - padB}
              stroke="rgba(251,191,36,0.45)"
              strokeWidth={1.5}
            />

            {/* 各プレイヤー折れ線 */}
            {state.players.map((p) => {
              const pointsAttr = historyPoints
                .map((pt, i) => `${getX(i)},${getY(pt.worthByPlayerId[p.id] ?? 0)}`)
                .join(' ');
              const selVal = selectedPoint.worthByPlayerId[p.id] ?? 0;
              return (
                <g key={p.id}>
                  <polyline
                    fill="none"
                    stroke={p.color}
                    strokeWidth={2.5}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    points={pointsAttr}
                  />
                  <circle
                    cx={getX(clampedIdx)}
                    cy={getY(selVal)}
                    r={4}
                    fill={p.color}
                    stroke="#ffffff"
                    strokeWidth={1.5}
                  />
                </g>
              );
            })}

            {/* クリック選択用の透明コラム */}
            {historyPoints.map((pt, idx) => {
              const x = getX(idx);
              const colW = historyPoints.length > 1 ? plotW / historyPoints.length : plotW;
              return (
                <rect
                  key={`${pt.turn}_${idx}`}
                  x={x - colW / 2}
                  y={padT}
                  width={colW}
                  height={plotH}
                  fill="transparent"
                  className="cursor-pointer"
                  onMouseEnter={() => setSelectedIdx(idx)}
                  onClick={() => setSelectedIdx(idx)}
                />
              );
            })}

            {/* X軸ターン表示 */}
            <text x={padL} y={svgH - 8} fill="#94a3b8" fontSize={9} fontWeight="bold">
              T{historyPoints[0].turn}
            </text>
            <text
              x={getX(clampedIdx)}
              y={svgH - 8}
              textAnchor="middle"
              fill="#fde68a"
              fontSize={9}
              fontWeight="bold"
            >
              選択: T{selectedPoint.turn}
            </text>
            <text
              x={svgW - padR}
              y={svgH - 8}
              textAnchor="end"
              fill="#94a3b8"
              fontSize={9}
              fontWeight="bold"
            >
              T{historyPoints[historyPoints.length - 1].turn}
            </text>
          </svg>
        </div>

        {/* スライダー＋選択ターンの数値表示 */}
        <div className="space-y-1.5 pt-1 border-t border-white/10">
          {historyPoints.length > 2 && (
            <input
              type="range"
              aria-label="確認ターン選択"
              min={0}
              max={historyPoints.length - 1}
              value={clampedIdx}
              onChange={(e) => setSelectedIdx(Number(e.target.value))}
              className="w-full accent-amber-400 cursor-pointer"
            />
          )}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
            {state.players.map((p) => {
              const val = selectedPoint.worthByPlayerId[p.id] ?? 0;
              return (
                <div
                  key={p.id}
                  className="px-2 py-1 rounded-lg bg-slate-950 border border-white/20 flex items-center justify-between gap-1"
                >
                  <span className="truncate font-bold" style={{ color: p.color }}>
                    {p.name}
                  </span>
                  <span className="font-dq font-black text-amber-200 shrink-0">
                    {val.toLocaleString()}G
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* アワードハイライト */}
      {(topBattleWinner || topFeeCollector || topShopBuyer) && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          {topBattleWinner && (
            <div className="p-2.5 rounded-xl bg-rose-950/50 border border-rose-400/50 flex items-center gap-2">
              <Swords className="w-4 h-4 text-rose-300 shrink-0" />
              <div className="min-w-0">
                <div className="text-[11px] text-rose-200 font-bold">バトル王</div>
                <div className="font-dq font-black text-white truncate">
                  {topBattleWinner.name}（
                  {statsList.find((x) => x.player.id === topBattleWinner.id)?.stats.battleWins ?? 0}
                  勝）
                </div>
              </div>
            </div>
          )}
          {topFeeCollector && (
            <div className="p-2.5 rounded-xl bg-amber-950/50 border border-amber-400/50 flex items-center gap-2">
              <Award className="w-4 h-4 text-amber-300 shrink-0" />
              <div className="min-w-0">
                <div className="text-[11px] text-amber-200 font-bold">一撃最高収入</div>
                <div className="font-dq font-black text-white truncate">
                  {topFeeCollector.name}（
                  {(
                    statsList.find((x) => x.player.id === topFeeCollector.id)?.stats
                      .maxFeeCollected ?? 0
                  ).toLocaleString()}
                  G）
                </div>
              </div>
            </div>
          )}
          {topShopBuyer && (
            <div className="p-2.5 rounded-xl bg-sky-950/50 border border-sky-400/50 flex items-center gap-2">
              <Store className="w-4 h-4 text-sky-300 shrink-0" />
              <div className="min-w-0">
                <div className="text-[11px] text-sky-200 font-bold">不動産王</div>
                <div className="font-dq font-black text-white truncate">
                  {topShopBuyer.name}（購入{' '}
                  {statsList.find((x) => x.player.id === topShopBuyer.id)?.stats.shopsBought ?? 0}軒）
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 詳細戦績テーブル */}
      <div className="rounded-xl bg-slate-900/95 border border-white/25 overflow-x-auto">
        <table className="w-full text-left border-collapse text-[11px]">
          <thead>
            <tr className="border-b border-white/20 text-slate-400 bg-slate-950/70">
              <th className="py-2 px-2.5 font-bold">プレイヤー</th>
              <th className="py-2 px-2 font-bold text-center">戦闘勝利</th>
              <th className="py-2 px-2 font-bold text-center">敗北</th>
              <th className="py-2 px-2 font-bold text-center">購入店</th>
              <th className="py-2 px-2 font-bold text-right">最高買い物料</th>
              <th className="py-2 px-2.5 font-bold text-right">最高総資産</th>
            </tr>
          </thead>
          <tbody>
            {statsList.map(({ player, stats }) => (
              <tr key={player.id} className="border-b border-white/10 last:border-0">
                <td className="py-2 px-2.5">
                  <div className="flex items-center gap-1.5">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: player.color }}
                    />
                    <span className="font-dq font-black text-white truncate max-w-[95px]">
                      {player.name}
                    </span>
                    <span className="text-[11px] text-sky-300 shrink-0 tabular-nums">
                      {JOBS[player.jobId].name} Lv{player.level}
                    </span>
                  </div>
                </td>
                <td className="py-2 px-2 text-center font-dq font-black text-emerald-300">
                  {stats.battleWins}勝
                  <span className="block text-[11px] text-slate-400 font-sans tabular-nums">
                    (対人{stats.pvpWins}/敵{stats.monsterWins})
                  </span>
                </td>
                <td className="py-2 px-2 text-center font-dq font-bold text-rose-300">
                  <span className="inline-flex items-center gap-0.5">
                    {stats.battleLosses > 0 && <ShieldAlert className="w-3 h-3" />}
                    {stats.battleLosses}敗
                  </span>
                </td>
                <td className="py-2 px-2 text-center font-dq font-bold text-sky-200">
                  {stats.shopsBought}軒
                </td>
                <td className="py-2 px-2 text-right font-dq font-bold text-amber-200">
                  {stats.maxFeeCollected.toLocaleString()}G
                </td>
                <td className="py-2 px-2.5 text-right font-dq font-black text-amber-300">
                  {stats.peakNetWorth.toLocaleString()}G
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
