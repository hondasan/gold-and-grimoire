import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Crosshair, Flame, Maximize2, Navigation, ZoomIn, ZoomOut } from 'lucide-react';
import { getBranchPreviewTargets, getValidNextTiles } from '../engine/board';
import { getShopFee } from '../engine/economy';
import { GameState, SuitMark, TileState } from '../types/game';
import { CharPortrait } from './CharPortrait';

export interface FloatingPopup {
  id: string;
  tileId: string;
  text: string;
  color: string;
}

interface BoardViewProps {
  state: GameState;
  canChooseBranch: boolean;
  onSelectBranchDirection: (nextTileId: string) => void;
  selectingTargetTile?: boolean;
  onSelectTargetTile?: (tileId: string) => void;
  floatingPopups: FloatingPopup[];
}

const MARK_SYMBOL: Record<SuitMark, { sym: string; cls: string }> = {
  SPADE: { sym: '♠', cls: 'text-slate-800' },
  HEART: { sym: '♥', cls: 'text-rose-500' },
  DIAMOND: { sym: '♦', cls: 'text-sky-500' },
  CLUB: { sym: '♣', cls: 'text-emerald-600' },
};

const FACILITY_SHORT: Record<string, string> = {
  CHECKPOINT: '🚧関所',
  TAX_OFFICE: '🏛税務',
  ARCANE_TOWER: '🔮魔塔',
  GUILD_BRANCH: '🛡ギルド',
};

const MapBackdrop: React.FC<{ mapId: string }> = ({ mapId }) => {
  if (mapId === 'grand_metro_cross') {
    return (
      <svg width={1000} height={680} className="absolute inset-0 pointer-events-none">
        <defs>
          <linearGradient id="metroStone" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#f8fafc" />
            <stop offset="100%" stopColor="#e2e8f0" />
          </linearGradient>
          <linearGradient id="canalWater" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#7dd3fc" />
            <stop offset="100%" stopColor="#38bdf8" />
          </linearGradient>
        </defs>
        <rect width={1000} height={680} fill="url(#metroStone)" rx={28} />
        {/* 十字の青い運河 */}
        <rect x={470} y={20} width={60} height={640} fill="url(#canalWater)" opacity={0.35} rx={16} />
        <rect x={20} y={310} width={960} height={60} fill="url(#canalWater)" opacity={0.35} rx={16} />
        {/* 4区画の緑の公園パッチ */}
        <rect x={140} y={130} width={220} height={130} rx={24} fill="#bbf7d0" opacity={0.45} />
        <rect x={640} y={130} width={220} height={130} rx={24} fill="#fde68a" opacity={0.4} />
        <rect x={140} y={420} width={220} height={130} rx={24} fill="#bae6fd" opacity={0.4} />
        <rect x={640} y={420} width={220} height={130} rx={24} fill="#fecdd3" opacity={0.38} />
        {/* 中央ロータリー広場 */}
        <circle cx={500} cy={340} r={105} fill="#fef3c7" stroke="#fcd34d" strokeWidth={4} opacity={0.65} />
      </svg>
    );
  }

  if (mapId === 'astral_islands') {
    return (
      <svg width={1000} height={680} className="absolute inset-0 pointer-events-none">
        <defs>
          <linearGradient id="skyGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#bae6fd" />
            <stop offset="50%" stopColor="#e0f2fe" />
            <stop offset="100%" stopColor="#c7d2fe" />
          </linearGradient>
        </defs>
        <rect width={1000} height={680} fill="url(#skyGrad)" rx={28} />
        {/* 浮かぶ雲海 */}
        <ellipse cx={180} cy={120} rx={140} ry={45} fill="#ffffff" opacity={0.65} />
        <ellipse cx={830} cy={140} rx={150} ry={50} fill="#ffffff" opacity={0.65} />
        <ellipse cx={220} cy={590} rx={160} ry={52} fill="#ffffff" opacity={0.6} />
        <ellipse cx={800} cy={570} rx={150} ry={48} fill="#ffffff" opacity={0.6} />
        {/* 5つの浮遊島シルエット */}
        <ellipse cx={500} cy={345} rx={155} ry={130} fill="#d1fae5" stroke="#6ee7b7" strokeWidth={4} opacity={0.85} />
        <ellipse cx={470} cy={100} rx={260} ry={85} fill="#e0f2fe" stroke="#7dd3fc" strokeWidth={3} opacity={0.85} />
        <ellipse cx={830} cy={345} rx={155} ry={175} fill="#ffedd5" stroke="#fdba74" strokeWidth={3} opacity={0.82} />
        <ellipse cx={490} cy={595} rx={270} ry={78} fill="#dcfce7" stroke="#86efac" strokeWidth={3} opacity={0.85} />
        <ellipse cx={180} cy={345} rx={150} ry={175} fill="#ede9fe" stroke="#c4b5fd" strokeWidth={3} opacity={0.82} />
      </svg>
    );
  }

  // 初級: サンライト・リング（海と緑の島）
  return (
    <svg width={1000} height={680} className="absolute inset-0 pointer-events-none">
      <defs>
        <linearGradient id="oceanGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#7dd3fc" />
          <stop offset="100%" stopColor="#38bdf8" />
        </linearGradient>
      </defs>
      <rect width={1000} height={680} fill="url(#oceanGrad)" rx={28} />
      {/* 砂浜＆緑のメイン島 */}
      <rect x={45} y={45} width={910} height={590} rx={75} fill="#fef3c7" opacity={0.95} />
      <rect x={68} y={65} width={864} height={550} rx={62} fill="#dcfce7" />
      {/* 内湖 */}
      <ellipse cx={305} cy={220} rx={110} ry={75} fill="#bae6fd" stroke="#7dd3fc" strokeWidth={3} />
      <ellipse cx={690} cy={475} rx={120} ry={72} fill="#bae6fd" stroke="#7dd3fc" strokeWidth={3} />
      {/* やわらかい木々アクセント */}
      <circle cx={215} cy={490} r={22} fill="#86efac" opacity={0.7} />
      <circle cx={245} cy={505} r={16} fill="#4ade80" opacity={0.6} />
      <circle cx={750} cy={200} r={24} fill="#86efac" opacity={0.7} />
      <circle cx={780} cy={218} r={18} fill="#4ade80" opacity={0.6} />
    </svg>
  );
};

export const BoardView: React.FC<BoardViewProps> = ({
  state,
  canChooseBranch,
  onSelectBranchDirection,
  selectingTargetTile = false,
  onSelectTargetTile,
  floatingPopups,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const dragStartRef = useRef<{ x: number; y: number; panX: number; panY: number } | null>(null);
  const [inspectedTile, setInspectedTile] = useState<TileState | null>(null);
  const [hoveredBranchTileId, setHoveredBranchTileId] = useState<string | null>(null);
  const [hoppingPlayerId, setHoppingPlayerId] = useState<string | null>(null);
  const prevPositionsRef = useRef<Record<string, string>>({});

  const currentPlayer = state.players[state.currentPlayerIndex];

  // コマが移動した時に跳ねるアニメーションをトリガー
  useEffect(() => {
    for (const p of state.players) {
      const prev = prevPositionsRef.current[p.id];
      if (prev && prev !== p.positionTileId) {
        setHoppingPlayerId(p.id);
        const t = window.setTimeout(() => setHoppingPlayerId(null), 240);
        prevPositionsRef.current[p.id] = p.positionTileId;
        return () => window.clearTimeout(t);
      }
      prevPositionsRef.current[p.id] = p.positionTileId;
    }
  }, [state.players]);

  useEffect(() => {
    if (!canChooseBranch) setHoveredBranchTileId(null);
  }, [canChooseBranch]);

  const fitBoard = () => {
    const el = containerRef.current;
    if (!el) return;
    const w = el.clientWidth;
    const h = el.clientHeight;
    const fit = Math.min(w / 1020, h / 700);
    const clamped = Math.max(0.35, Math.min(1.22, fit));
    setScale(clamped);
    setPan({
      x: (w - 1000 * clamped) / 2,
      y: (h - 680 * clamped) / 2,
    });
  };

  useEffect(() => {
    fitBoard();
    window.addEventListener('resize', fitBoard);
    return () => window.removeEventListener('resize', fitBoard);
  }, []);

  const focusCurrentPlayer = () => {
    const el = containerRef.current;
    if (!el || !currentPlayer) return;
    const tile = state.tiles[currentPlayer.positionTileId];
    if (!tile) return;
    const targetScale = Math.max(scale, 0.92);
    setScale(targetScale);
    setPan({
      x: el.clientWidth / 2 - tile.x * targetScale,
      y: el.clientHeight / 2 - tile.y * targetScale,
    });
  };

  // エッジリスト
  const edges = useMemo(() => {
    const seen = new Set<string>();
    const list: { from: TileState; to: TileState }[] = [];
    for (const id of state.tileOrder) {
      const tile = state.tiles[id];
      for (const nId of tile.neighbors) {
        const key = id < nId ? `${id}__${nId}` : `${nId}__${id}`;
        if (!seen.has(key) && state.tiles[nId]) {
          seen.add(key);
          list.push({ from: tile, to: state.tiles[nId] });
        }
      }
    }
    return list;
  }, [state.tileOrder, state.tiles]);

  // ワープペア
  const warpLines = useMemo(() => {
    const seen = new Set<string>();
    const list: { from: TileState; to: TileState }[] = [];
    for (const id of state.tileOrder) {
      const tile = state.tiles[id];
      if (tile.type === 'WARP' && tile.warpTargetId && state.tiles[tile.warpTargetId]) {
        const key =
          id < tile.warpTargetId ? `${id}_${tile.warpTargetId}` : `${tile.warpTargetId}_${id}`;
        if (!seen.has(key)) {
          seen.add(key);
          list.push({ from: tile, to: state.tiles[tile.warpTargetId] });
        }
      }
    }
    return list;
  }, [state.tileOrder, state.tiles]);

  // PRE_ROLL時とMOVING時の進行方向候補
  const directionCandidateIds = useMemo(() => {
    if (!currentPlayer) return [];
    if (state.phase === 'MOVING' && state.stepMove) {
      return state.stepMove.validNextTileIds;
    }
    if (state.phase === 'PRE_ROLL') {
      return getValidNextTiles(
        state.tiles,
        currentPlayer.positionTileId,
        currentPlayer.prevTileId,
      );
    }
    return [];
  }, [state.phase, state.stepMove, state.tiles, currentPlayer]);

  // 分岐ホバー時の到達予想マス一覧
  const branchPreviewTargetSet = useMemo(() => {
    if (!canChooseBranch || !hoveredBranchTileId || !currentPlayer || !state.stepMove) {
      return new Set<string>();
    }
    const holidayMap: Record<string, boolean> = {};
    for (const p of state.players) holidayMap[p.id] = p.holidayTurns > 0;
    const targets = getBranchPreviewTargets(
      state.tiles,
      currentPlayer.positionTileId,
      hoveredBranchTileId,
      state.stepMove.remainingSteps,
      currentPlayer.id,
      holidayMap,
    );
    return new Set(targets);
  }, [canChooseBranch, hoveredBranchTileId, currentPlayer, state.stepMove, state.players, state.tiles]);

  // マスごとに滞在プレイヤーをグループ化（座標オフセット用）
  const playersByTile = useMemo(() => {
    const map: Record<string, typeof state.players> = {};
    for (const p of state.players) {
      if (p.isEliminated) continue;
      if (!map[p.positionTileId]) map[p.positionTileId] = [];
      map[p.positionTileId].push(p);
    }
    return map;
  }, [state.players]);

  const handlePointerDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest('button[data-tile], button[data-dir]')) return;
    setDragging(true);
    dragStartRef.current = { x: e.clientX, y: e.clientY, panX: pan.x, panY: pan.y };
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!dragging || !dragStartRef.current) return;
    const dx = e.clientX - dragStartRef.current.x;
    const dy = e.clientY - dragStartRef.current.y;
    setPan({ x: dragStartRef.current.panX + dx, y: dragStartRef.current.panY + dy });
  };

  const handlePointerUp = () => {
    setDragging(false);
    dragStartRef.current = null;
  };

  const handleWheel = (e: React.WheelEvent) => {
    const factor = e.deltaY < 0 ? 1.09 : 0.92;
    setScale((prev) => Math.max(0.35, Math.min(1.65, prev * factor)));
  };

  const currentTile = currentPlayer ? state.tiles[currentPlayer.positionTileId] : null;
  const branchSet = useMemo(
    () => (canChooseBranch ? new Set(state.stepMove?.validNextTileIds ?? []) : new Set<string>()),
    [canChooseBranch, state.stepMove],
  );

  return (
    <div
      ref={containerRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerLeave={handlePointerUp}
      onWheel={handleWheel}
      className="relative w-full h-full overflow-hidden bg-sky-200 select-none touch-none cursor-grab active:cursor-grabbing"
    >
      <div
        style={{
          transform: `translate(${pan.x}px, ${pan.y}px) scale(${scale})`,
          transformOrigin: '0 0',
          width: 1000,
          height: 680,
        }}
        className="relative"
      >
        {/* マップ別イラスト背景 */}
        <MapBackdrop mapId={state.mapId} />

        {/* 道路接続線 SVG */}
        <svg width={1000} height={680} className="absolute inset-0 pointer-events-none">
          {edges.map((e, i) => (
            <g key={i}>
              <line
                x1={e.from.x}
                y1={e.from.y}
                x2={e.to.x}
                y2={e.to.y}
                stroke="#94a3b8"
                strokeWidth={13}
                strokeLinecap="round"
                opacity={0.5}
              />
              <line
                x1={e.from.x}
                y1={e.from.y}
                x2={e.to.x}
                y2={e.to.y}
                stroke="#ffffff"
                strokeWidth={7}
                strokeLinecap="round"
              />
            </g>
          ))}
          {warpLines.map((w, i) => (
            <line
              key={`w_${i}`}
              x1={w.from.x}
              y1={w.from.y}
              x2={w.to.x}
              y2={w.to.y}
              stroke="#a855f7"
              strokeWidth={3.5}
              strokeDasharray="8 6"
              opacity={0.7}
            />
          ))}
        </svg>

        {/* マスカード（立体ボードタイル） */}
        {state.tileOrder.map((tid) => {
          const tile = state.tiles[tid];
          const area = tile.areaId ? state.areas[tile.areaId] : null;
          const owner = tile.ownerId
            ? state.players.find((p) => p.id === tile.ownerId)
            : null;
          const isBranchNext = branchSet.has(tile.id);
          const isPreviewTarget = branchPreviewTargetSet.has(tile.id);
          const isTargetCandidate =
            selectingTargetTile && (tile.type === 'SHOP' || tile.type === 'VACANT');

          let bgClass = 'bg-white border-slate-300 text-slate-800';
          let topBadge = '';
          if (tile.type === 'BANK') {
            bgClass =
              'bg-gradient-to-b from-amber-300 to-yellow-400 border-amber-700 text-amber-950';
            topBadge = '🏦 銀行';
          } else if (tile.type === 'MARK' && tile.mark) {
            bgClass = 'bg-white border-sky-400';
          } else if (tile.type === 'CHANCE') {
            bgClass = 'bg-amber-50 border-amber-500 text-amber-900';
            topBadge = '🃏 チャンス';
          } else if (tile.type === 'CASINO') {
            bgClass = 'bg-fuchsia-50 border-fuchsia-500 text-fuchsia-900';
            topBadge = '🎰 カジノ';
          } else if (tile.type === 'STOCK') {
            bgClass = 'bg-indigo-50 border-indigo-500 text-indigo-900';
            topBadge = '📈 株';
          } else if (tile.type === 'MONSTER') {
            bgClass = 'bg-rose-50 border-rose-500 text-rose-900';
            topBadge = `⚔️ Lv${tile.monsterTier ?? 1}`;
          } else if (tile.type === 'ARMORY') {
            bgClass = 'bg-orange-50 border-orange-500 text-orange-900';
            topBadge = '🗡 武具屋';
          } else if (tile.type === 'ARCANE_SHOP') {
            bgClass = 'bg-violet-50 border-violet-500 text-violet-900';
            topBadge = '📖 魔導屋';
          } else if (tile.type === 'WARP') {
            bgClass = 'bg-purple-100 border-purple-600 text-purple-900';
            topBadge = '🌀 ワープ';
          } else if (tile.type === 'VACANT') {
            bgClass = 'bg-emerald-50 border-emerald-500 text-emerald-950';
            topBadge = tile.facilityType ? FACILITY_SHORT[tile.facilityType] : '🏗 空き地';
          } else if (tile.type === 'HOLIDAY') {
            bgClass = 'bg-teal-50 border-teal-500 text-teal-900';
            topBadge = '🌴 休日';
          }

          const fee =
            owner && (tile.type === 'SHOP' || tile.type === 'VACANT')
              ? getShopFee(state, tile, currentPlayer?.cash ?? 1000)
              : 0;

          return (
            <button
              key={tile.id}
              type="button"
              data-tile={tile.id}
              onMouseEnter={() => {
                if (isBranchNext) setHoveredBranchTileId(tile.id);
              }}
              onMouseLeave={() => {
                if (isBranchNext) setHoveredBranchTileId(null);
              }}
              onClick={() => {
                if (isBranchNext) {
                  onSelectBranchDirection(tile.id);
                } else if (isTargetCandidate && onSelectTargetTile) {
                  onSelectTargetTile(tile.id);
                } else {
                  setInspectedTile(tile);
                }
              }}
              style={{
                left: tile.x - 43,
                top: tile.y - 31,
                width: 86,
                height: 62,
                borderColor: owner ? owner.color : undefined,
              }}
              className={`absolute rounded-xl border-2 border-b-[5px] shadow-md flex flex-col items-center justify-between p-1 transition-transform hover:scale-105 ${bgClass} ${
                (tile.cursedTurns ?? 0) > 0 ? 'animate-curse' : ''
              } ${
                isBranchNext
                  ? 'ring-4 ring-amber-400 scale-110 z-20 cursor-pointer'
                  : isPreviewTarget
                    ? 'ring-4 ring-sky-400 scale-105 z-20'
                    : isTargetCandidate
                      ? 'ring-4 ring-purple-500 scale-105 z-20 cursor-pointer'
                      : 'z-10'
              }`}
            >
              {area ? (
                <div
                  className="w-full h-3 rounded-t-md flex items-center justify-center text-[8px] font-black text-white px-1 truncate"
                  style={{ backgroundColor: area.color }}
                >
                  {owner ? `🚩${owner.name.slice(0, 4)}` : '空き店'}
                </div>
              ) : (
                <div className="text-[9px] font-black leading-tight truncate w-full text-center">
                  {tile.type === 'MARK' && tile.mark ? (
                    <span className={`text-base leading-none ${MARK_SYMBOL[tile.mark].cls}`}>
                      {MARK_SYMBOL[tile.mark].sym}
                    </span>
                  ) : (
                    topBadge
                  )}
                </div>
              )}

              <div className="text-[9px] font-bold leading-tight text-center line-clamp-2 w-full px-0.5">
                {tile.name}
              </div>

              {tile.type === 'SHOP' || (tile.type === 'VACANT' && tile.ownerId) ? (
                <div className="flex items-center gap-1 text-[8px] font-black leading-none">
                  {(tile.cursedTurns ?? 0) > 0 && (
                    <Flame className="w-2.5 h-2.5 text-purple-600" />
                  )}
                  <span className={owner ? 'text-indigo-700' : 'text-slate-500'}>
                    {tile.shopValue ?? tile.basePrice}G
                  </span>
                  {fee > 0 && <span className="text-rose-600">({fee})</span>}
                </div>
              ) : (
                <div className="h-1" />
              )}
            </button>
          );
        })}

        {/* 独立座標で滑らかに1マス移動するプレイヤーコマ群 */}
        {state.players.map((p) => {
          if (p.isEliminated) return null;
          const tile = state.tiles[p.positionTileId];
          if (!tile) return null;
          const siblings = playersByTile[p.positionTileId] ?? [p];
          const sibIdx = siblings.findIndex((s) => s.id === p.id);
          const count = siblings.length;
          const offsetX = count === 1 ? 0 : (sibIdx - (count - 1) / 2) * 16;
          const offsetY = -28 + (count > 2 && sibIdx % 2 === 1 ? 8 : 0);
          const isCurrent = p.id === currentPlayer?.id;
          const isHopping = hoppingPlayerId === p.id;

          return (
            <div
              key={`tok_${p.id}`}
              style={{
                left: tile.x + offsetX,
                top: tile.y + offsetY,
                transition: 'left 210ms ease-out, top 210ms ease-out',
              }}
              className={`absolute -translate-x-1/2 -translate-y-1/2 pointer-events-none ${
                isCurrent ? 'z-30' : 'z-20'
              } ${isHopping ? 'animate-token-hop' : ''}`}
            >
              {/* 移動中の残り歩数バブル */}
              {isCurrent && state.phase === 'MOVING' && state.stepMove && (
                <div className="absolute -top-7 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-full bg-amber-400 border-2 border-white text-slate-950 font-black text-[11px] shadow-md whitespace-nowrap">
                  あと {state.stepMove.remainingSteps} 歩
                </div>
              )}
              <div
                className={`rounded-full p-0.5 shadow-xl ${
                  isCurrent ? 'ring-3 ring-amber-400 scale-115' : ''
                }`}
                style={{ backgroundColor: p.color }}
              >
                <CharPortrait
                  characterId={p.characterId}
                  size="xs"
                  isDarkLord={p.darkLordTurns > 0}
                  className="rounded-full border border-white"
                />
              </div>
            </div>
          );
        })}

        {/* 進行方向ガイド矢印（PRE_ROLL時は小ガイド / 分岐時はクリック可能な大型矢印） */}
        {currentTile &&
          directionCandidateIds.map((nextId) => {
            const nextTile = state.tiles[nextId];
            if (!nextTile) return null;
            const dx = nextTile.x - currentTile.x;
            const dy = nextTile.y - currentTile.y;
            const len = Math.max(1, Math.hypot(dx, dy));
            const ux = dx / len;
            const uy = dy / len;
            const angleDeg = (Math.atan2(dy, dx) * 180) / Math.PI + 90;
            const arrowX = currentTile.x + ux * 54;
            const arrowY = currentTile.y + uy * 46;

            if (canChooseBranch) {
              return (
                <button
                  key={`dir_${nextId}`}
                  type="button"
                  data-dir={nextId}
                  onMouseEnter={() => setHoveredBranchTileId(nextId)}
                  onMouseLeave={() => setHoveredBranchTileId(null)}
                  onClick={() => onSelectBranchDirection(nextId)}
                  style={{ left: arrowX, top: arrowY }}
                  className="absolute -translate-x-1/2 -translate-y-1/2 z-40 w-10 h-10 rounded-full bg-amber-500 hover:bg-amber-400 border-2 border-white shadow-xl flex items-center justify-center animate-arrow-pulse cursor-pointer"
                  title={`${nextTile.name} 方面へ進む`}
                >
                  <Navigation
                    className="w-5 h-5 text-white fill-white"
                    style={{ transform: `rotate(${angleDeg}deg)` }}
                  />
                </button>
              );
            }

            if (state.phase === 'PRE_ROLL') {
              return (
                <div
                  key={`guide_${nextId}`}
                  style={{ left: arrowX, top: arrowY }}
                  className="absolute -translate-x-1/2 -translate-y-1/2 z-20 w-6 h-6 rounded-full bg-indigo-600/80 border border-white shadow flex items-center justify-center pointer-events-none"
                >
                  <Navigation
                    className="w-3.5 h-3.5 text-white fill-white"
                    style={{ transform: `rotate(${angleDeg}deg)` }}
                  />
                </div>
              );
            }
            return null;
          })}

        {/* フローティング数値ポップ（+600G!, Lv.UP!, ♠ GET! 等） */}
        {floatingPopups.map((pop) => {
          const tile = state.tiles[pop.tileId];
          if (!tile) return null;
          return (
            <div
              key={pop.id}
              style={{ left: tile.x, top: tile.y - 36, color: pop.color }}
              className="absolute z-40 pointer-events-none animate-float-up font-black text-sm sm:text-base whitespace-nowrap drop-shadow-[0_2px_2px_rgba(255,255,255,0.95)] bg-white/85 px-2 py-0.5 rounded-full border border-slate-200 shadow"
            >
              {pop.text}
            </div>
          );
        })}
      </div>

      {/* 盤面右下のズーム＆フォーカスコントロール */}
      <div className="absolute bottom-3 right-3 z-20 flex flex-col gap-1.5">
        <button
          type="button"
          onClick={() => setScale((s) => Math.min(1.65, s + 0.15))}
          className="p-2 rounded-xl bg-white/95 shadow-md border border-slate-200 hover:bg-sky-50"
          title="拡大"
        >
          <ZoomIn className="w-4 h-4 text-slate-700" />
        </button>
        <button
          type="button"
          onClick={() => setScale((s) => Math.max(0.35, s - 0.15))}
          className="p-2 rounded-xl bg-white/95 shadow-md border border-slate-200 hover:bg-sky-50"
          title="縮小"
        >
          <ZoomOut className="w-4 h-4 text-slate-700" />
        </button>
        <button
          type="button"
          onClick={focusCurrentPlayer}
          className="p-2 rounded-xl bg-white/95 shadow-md border border-slate-200 hover:bg-sky-50"
          title="手番プレイヤーへ移動"
        >
          <Crosshair className="w-4 h-4 text-indigo-600" />
        </button>
        <button
          type="button"
          onClick={fitBoard}
          className="p-2 rounded-xl bg-white/95 shadow-md border border-slate-200 hover:bg-sky-50"
          title="全体表示"
        >
          <Maximize2 className="w-4 h-4 text-slate-700" />
        </button>
      </div>

      {/* マス詳細ポップアップ */}
      {inspectedTile && (
        <div className="absolute top-14 left-3 z-30 bg-white/95 backdrop-blur border-2 border-sky-300 rounded-2xl p-3 shadow-xl max-w-xs text-xs">
          <div className="flex items-center justify-between gap-4 mb-1">
            <span className="font-black text-sm text-slate-900">{inspectedTile.name}</span>
            <button
              type="button"
              onClick={() => setInspectedTile(null)}
              className="text-slate-400 hover:text-slate-700 font-bold"
            >
              ✕
            </button>
          </div>
          {inspectedTile.areaId && state.areas[inspectedTile.areaId] && (
            <div className="flex items-center gap-1.5 mb-1">
              <span
                className="w-2.5 h-2.5 rounded-full"
                style={{ backgroundColor: state.areas[inspectedTile.areaId].color }}
              />
              <span className="font-bold text-slate-700">
                {state.areas[inspectedTile.areaId].name}
              </span>
            </div>
          )}
          {inspectedTile.type === 'SHOP' && (
            <div className="space-y-0.5 text-slate-600">
              <div>
                店舗価格:{' '}
                <span className="font-bold text-slate-900">
                  {inspectedTile.shopValue ?? inspectedTile.basePrice}G
                </span>
              </div>
              <div>
                所有者:{' '}
                <span className="font-bold">
                  {inspectedTile.ownerId
                    ? state.players.find((p) => p.id === inspectedTile.ownerId)?.name
                    : 'なし（購入可能）'}
                </span>
              </div>
              {inspectedTile.ownerId && (
                <div>
                  現在買い物料:{' '}
                  <span className="font-bold text-rose-600">
                    {getShopFee(state, inspectedTile, currentPlayer?.cash ?? 1000)}G
                  </span>
                </div>
              )}
              {(inspectedTile.cursedTurns ?? 0) > 0 && (
                <div className="text-purple-700 font-bold">
                  🔥 呪い状態（残り{inspectedTile.cursedTurns}ターン・通行料半減＆増資不可）
                </div>
              )}
            </div>
          )}
          {inspectedTile.type === 'VACANT' && (
            <div className="text-slate-600">
              {inspectedTile.facilityType
                ? `建設済み施設: ${FACILITY_SHORT[inspectedTile.facilityType]}`
                : '空き地：購入して関所・税務署・魔導塔・ギルド支部を建設できます。'}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
