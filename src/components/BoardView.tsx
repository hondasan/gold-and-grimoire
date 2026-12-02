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
  isMyPreRoll: boolean;
  onRollDice: () => void;
  canChooseBranch: boolean;
  onSelectBranchDirection: (nextTileId: string) => void;
  selectingTargetTile?: boolean;
  onSelectTargetTile?: (tileId: string) => void;
  floatingPopups: FloatingPopup[];
}

const MARK_SYMBOL: Record<SuitMark, { sym: string; cls: string }> = {
  SPADE: { sym: '♠', cls: 'text-slate-900' },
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

const MapBackdrop: React.FC<{ mapId: string; w: number; h: number }> = ({ mapId, w, h }) => {
  if (mapId === 'grand_metro_cross') {
    return (
      <svg width={w} height={h} className="absolute inset-0 pointer-events-none">
        <defs>
          <linearGradient id="metroBase" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#e2e8f0" />
            <stop offset="100%" stopColor="#cbd5e1" />
          </linearGradient>
        </defs>
        <rect width={w} height={h} fill="url(#metroBase)" rx={24} />
        {/* 落ち着いた王都ブロックと十字運河 */}
        <rect x={45} y={40} width={w - 90} height={h - 80} rx={28} fill="#f1f5f9" stroke="#94a3b8" strokeWidth={4} />
        <rect x={w / 2 - 26} y={45} width={52} height={h - 90} fill="#bae6fd" opacity={0.45} rx={12} />
        <rect x={50} y={h / 2 - 24} width={w - 100} height={48} fill="#bae6fd" opacity={0.45} rx={12} />
        <circle cx={w / 2} cy={h / 2} r={85} fill="#fef3c7" stroke="#f59e0b" strokeWidth={3} opacity={0.55} />
      </svg>
    );
  }

  if (mapId === 'astral_islands') {
    return (
      <svg width={w} height={h} className="absolute inset-0 pointer-events-none">
        <defs>
          <linearGradient id="skyBase" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#bae6fd" />
            <stop offset="100%" stopColor="#ddd6fe" />
          </linearGradient>
        </defs>
        <rect width={w} height={h} fill="url(#skyBase)" rx={24} />
        {/* 5つの整列した浮遊島プレート */}
        <rect x={420} y={235} width={360} height={310} rx={28} fill="#eef2ff" stroke="#818cf8" strokeWidth={4} />
        <rect x={365} y={18} width={470} height={178} rx={26} fill="#e0f2fe" stroke="#38bdf8" strokeWidth={4} />
        <rect x={840} y={142} width={335} height={395} rx={26} fill="#fef2f2" stroke="#f87171" strokeWidth={4} />
        <rect x={365} y={584} width={470} height={178} rx={26} fill="#ecfdf5" stroke="#34d399" strokeWidth={4} />
        <rect x={25} y={142} width={335} height={395} rx={26} fill="#f5f3ff" stroke="#a78bfa" strokeWidth={4} />
      </svg>
    );
  }

  // 初級: クローバー・タウン（明るい海と4ブロックの緑の島）
  return (
    <svg width={w} height={h} className="absolute inset-0 pointer-events-none">
      <defs>
        <linearGradient id="oceanClover" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#7dd3fc" />
          <stop offset="100%" stopColor="#38bdf8" />
        </linearGradient>
      </defs>
      <rect width={w} height={h} fill="url(#oceanClover)" rx={24} />
      <rect x={38} y={34} width={w - 76} height={h - 68} rx={48} fill="#fef3c7" />
      <rect x={54} y={48} width={w - 108} height={h - 96} rx={40} fill="#e2f8e9" />
      {/* 4ブロックの内側街区プレート */}
      <rect x={145} y={125} width={270} height={130} rx={20} fill="#d1fae5" opacity={0.8} />
      <rect x={785} y={125} width={270} height={130} rx={20} fill="#d1fae5" opacity={0.8} />
      <rect x={785} y={525} width={270} height={130} rx={20} fill="#d1fae5" opacity={0.8} />
      <rect x={145} y={525} width={270} height={130} rx={20} fill="#d1fae5" opacity={0.8} />
    </svg>
  );
};

function getShopBuildingIcon(shopValue: number, basePrice: number): string {
  if (shopValue >= basePrice * 3) return '🏰';
  if (shopValue >= basePrice * 1.8) return '🏬';
  return '🏠';
}

export const BoardView: React.FC<BoardViewProps> = ({
  state,
  isMyPreRoll,
  onRollDice,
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

  const W = state.canvasWidth || 1200;
  const H = state.canvasHeight || 780;
  const currentPlayer = state.players[state.currentPlayerIndex];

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
    const fit = Math.min(w / (W + 30), h / (H + 30));
    const clamped = Math.max(0.28, Math.min(1.15, fit));
    setScale(clamped);
    setPan({
      x: (w - W * clamped) / 2,
      y: (h - H * clamped) / 2,
    });
  };

  useEffect(() => {
    fitBoard();
    window.addEventListener('resize', fitBoard);
    return () => window.removeEventListener('resize', fitBoard);
  }, [W, H]);

  const focusCurrentPlayer = () => {
    const el = containerRef.current;
    if (!el || !currentPlayer) return;
    const tile = state.tiles[currentPlayer.positionTileId];
    if (!tile) return;
    const targetScale = Math.max(scale, 0.85);
    setScale(targetScale);
    setPan({
      x: el.clientWidth / 2 - tile.x * targetScale,
      y: el.clientHeight / 2 - tile.y * targetScale,
    });
  };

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
    if ((e.target as HTMLElement).closest('button[data-tile], button[data-dir], button[data-token]')) {
      return;
    }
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
    setScale((prev) => Math.max(0.28, Math.min(1.6, prev * factor)));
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
      className="relative w-full h-full overflow-hidden bg-slate-900 select-none touch-none cursor-grab active:cursor-grabbing"
    >
      <div
        style={{
          transform: `translate(${pan.x}px, ${pan.y}px) scale(${scale})`,
          transformOrigin: '0 0',
          width: W,
          height: H,
        }}
        className="relative"
      >
        <MapBackdrop mapId={state.mapId} w={W} h={H} />

        {/* 道路接続線 SVG */}
        <svg width={W} height={H} className="absolute inset-0 pointer-events-none">
          {edges.map((e, i) => (
            <g key={i}>
              <line
                x1={e.from.x}
                y1={e.from.y}
                x2={e.to.x}
                y2={e.to.y}
                stroke="#475569"
                strokeWidth={18}
                strokeLinecap="round"
                opacity={0.45}
              />
              <line
                x1={e.from.x}
                y1={e.from.y}
                x2={e.to.x}
                y2={e.to.y}
                stroke="#ffffff"
                strokeWidth={10}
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
              stroke="#9333ea"
              strokeWidth={4}
              strokeDasharray="10 7"
              opacity={0.8}
            />
          ))}
        </svg>

        {/* エリア名＆独占プレート */}
        {state.areaOrder.map((aid) => {
          const area = state.areas[aid];
          if (!area) return null;
          const owners = area.tileIds.map((tid) => state.tiles[tid]?.ownerId ?? null);
          const monopolyId =
            owners[0] && owners.every((o) => o === owners[0]) ? owners[0] : null;
          const monopolyPlayer = monopolyId
            ? state.players.find((p) => p.id === monopolyId)
            : null;

          return (
            <div
              key={`lbl_${aid}`}
              style={{ left: area.labelX, top: area.labelY }}
              className="absolute -translate-x-1/2 -translate-y-1/2 pointer-events-none z-10 px-2.5 py-1 rounded-xl bg-slate-900/85 text-white border border-white/30 shadow-lg flex items-center gap-1.5 whitespace-nowrap"
            >
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0"
                style={{ backgroundColor: area.color }}
              />
              <span className="text-[11px] font-black">{area.name}</span>
              <span className="text-[10px] text-amber-300 font-bold">{area.stockPrice}G</span>
              {monopolyPlayer && (
                <span
                  className="text-[10px] font-black px-1.5 py-0.2 rounded bg-amber-400 text-slate-950"
                >
                  👑{monopolyPlayer.name.slice(0, 5)}独占
                </span>
              )}
            </div>
          );
        })}

        {/* マスカード（全面所有色塗り対応） */}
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

          let bgClass = 'bg-white border-slate-400 text-slate-800';
          let topBadge = '';
          if (tile.type === 'BANK') {
            bgClass =
              'bg-gradient-to-b from-amber-300 to-yellow-500 border-amber-800 text-amber-950';
            topBadge = '🏦 銀行';
          } else if (tile.type === 'MARK' && tile.mark) {
            bgClass = 'bg-white border-sky-500';
          } else if (tile.type === 'CHANCE') {
            bgClass = 'bg-amber-50 border-amber-500 text-amber-900';
            topBadge = '🃏 チャンス';
          } else if (tile.type === 'CASINO') {
            bgClass = 'bg-fuchsia-50 border-fuchsia-500 text-fuchsia-900';
            topBadge = '🎰 カジノ';
          } else if (tile.type === 'STOCK') {
            bgClass = 'bg-indigo-50 border-indigo-500 text-indigo-900';
            topBadge = '📈 証券所';
          } else if (tile.type === 'MONSTER') {
            bgClass = 'bg-rose-50 border-rose-500 text-rose-900';
            topBadge = `⚔️ 敵Lv${tile.monsterTier ?? 1}`;
          } else if (tile.type === 'ARMORY') {
            bgClass = 'bg-orange-50 border-orange-500 text-orange-900';
            topBadge = '🗡 武具屋';
          } else if (tile.type === 'ARCANE_SHOP') {
            bgClass = 'bg-violet-50 border-violet-500 text-violet-900';
            topBadge = '📖 魔導屋';
          } else if (tile.type === 'WARP') {
            bgClass = 'bg-purple-100 border-purple-600 text-purple-900';
            topBadge = '🌀 ワープ';
          } else if (tile.type === 'TREASURE') {
            bgClass =
              'bg-gradient-to-b from-amber-100 to-yellow-200 border-amber-600 text-amber-950';
            topBadge = '🎁 宝箱';
          } else if (tile.type === 'VACANT') {
            bgClass = owner
              ? 'text-white border-white/80'
              : 'bg-emerald-50 border-emerald-500 text-emerald-950';
            topBadge = tile.facilityType ? FACILITY_SHORT[tile.facilityType] : '🏗 空き地';
          } else if (tile.type === 'HOLIDAY') {
            bgClass = 'bg-teal-50 border-teal-500 text-teal-900';
            topBadge = '🌴 休日';
          } else if (tile.type === 'SHOP' && owner) {
            bgClass = 'text-white border-white';
          }

          const fee =
            owner && (tile.type === 'SHOP' || tile.type === 'VACANT')
              ? getShopFee(state, tile, currentPlayer?.cash ?? 1000)
              : 0;

          const buildingIcon =
            tile.type === 'SHOP' && owner
              ? getShopBuildingIcon(
                  tile.shopValue ?? tile.basePrice ?? 250,
                  tile.basePrice ?? 250,
                )
              : '';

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
                left: tile.x - 46,
                top: tile.y - 33,
                width: 92,
                height: 66,
                backgroundColor: owner ? owner.color : undefined,
                borderColor: owner ? '#ffffff' : undefined,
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
              {/* 所有者ミニ丸バッジ（全面塗りマス左上） */}
              {owner && (
                <div className="absolute -top-2.5 -left-2 z-20 rounded-full border-2 border-white shadow">
                  <CharPortrait
                    characterId={owner.characterId}
                    size="xs"
                    className="!w-5 !h-5 rounded-full border-0"
                  />
                </div>
              )}

              {area ? (
                <div
                  className="w-full h-3.5 rounded-t-md flex items-center justify-center text-[9px] font-black text-white px-1 truncate shadow-inner"
                  style={{ backgroundColor: area.color }}
                >
                  {owner ? `${buildingIcon} ${owner.name.slice(0, 4)}` : '空き店'}
                </div>
              ) : (
                <div className="text-[10px] font-black leading-tight truncate w-full text-center">
                  {tile.type === 'MARK' && tile.mark ? (
                    <span className={`text-lg leading-none ${MARK_SYMBOL[tile.mark].cls}`}>
                      {MARK_SYMBOL[tile.mark].sym}
                    </span>
                  ) : (
                    topBadge
                  )}
                </div>
              )}

              <div
                className={`text-[10px] font-black leading-tight text-center line-clamp-2 w-full px-0.5 ${
                  owner ? 'drop-shadow-[0_1px_1px_rgba(0,0,0,0.65)]' : ''
                }`}
              >
                {tile.name}
              </div>

              {tile.type === 'SHOP' || (tile.type === 'VACANT' && tile.ownerId) ? (
                <div
                  className={`flex items-center gap-1 text-[9px] font-black leading-none px-1.5 py-0.5 rounded-full ${
                    owner ? 'bg-slate-950/65 text-white' : 'text-slate-600'
                  }`}
                >
                  {(tile.cursedTurns ?? 0) > 0 && (
                    <Flame className="w-2.5 h-2.5 text-purple-300" />
                  )}
                  <span>{tile.shopValue ?? tile.basePrice}G</span>
                  {fee > 0 && <span className="text-amber-300">({fee})</span>}
                </div>
              ) : (
                <div className="h-1" />
              )}
            </button>
          );
        })}

        {/* プレイヤーコマ群 */}
        {state.players.map((p) => {
          if (p.isEliminated) return null;
          const tile = state.tiles[p.positionTileId];
          if (!tile) return null;
          const siblings = playersByTile[p.positionTileId] ?? [p];
          const sibIdx = siblings.findIndex((s) => s.id === p.id);
          const count = siblings.length;
          const offsetX = count === 1 ? 0 : (sibIdx - (count - 1) / 2) * 18;
          const offsetY = -30 + (count > 2 && sibIdx % 2 === 1 ? 8 : 0);
          const isCurrent = p.id === currentPlayer?.id;
          const isHopping = hoppingPlayerId === p.id;
          const clickableToRoll = isCurrent && isMyPreRoll;

          return (
            <button
              key={`tok_${p.id}`}
              type="button"
              data-token={p.id}
              onClick={() => {
                if (clickableToRoll) onRollDice();
              }}
              style={{
                left: tile.x + offsetX,
                top: tile.y + offsetY,
                transition: 'left 210ms ease-out, top 210ms ease-out',
              }}
              className={`absolute -translate-x-1/2 -translate-y-1/2 ${
                clickableToRoll ? 'cursor-pointer pointer-events-auto' : 'pointer-events-none'
              } ${isCurrent ? 'z-30' : 'z-20'} ${isHopping ? 'animate-token-hop' : ''}`}
              title={clickableToRoll ? 'クリックしてサイコロを振る' : p.name}
            >
              {isCurrent && state.phase === 'MOVING' && state.stepMove && (
                <div className="absolute -top-7 left-1/2 -translate-x-1/2 px-2.5 py-0.5 rounded-full bg-amber-400 border-2 border-white text-slate-950 font-black text-[11px] shadow-md whitespace-nowrap">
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
            </button>
          );
        })}

        {/* 進行方向ガイド矢印 */}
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
            const arrowX = currentTile.x + ux * 58;
            const arrowY = currentTile.y + uy * 50;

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
                  className="absolute -translate-x-1/2 -translate-y-1/2 z-40 w-11 h-11 rounded-full bg-amber-500 hover:bg-amber-400 border-2 border-white shadow-xl flex items-center justify-center animate-arrow-pulse cursor-pointer"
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
                  className="absolute -translate-x-1/2 -translate-y-1/2 z-20 w-7 h-7 rounded-full bg-indigo-600/85 border-2 border-white shadow flex items-center justify-center pointer-events-none"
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

        {/* フローティング数値ポップ */}
        {floatingPopups.map((pop) => {
          const tile = state.tiles[pop.tileId];
          if (!tile) return null;
          return (
            <div
              key={pop.id}
              style={{ left: tile.x, top: tile.y - 40, color: pop.color }}
              className="absolute z-40 pointer-events-none animate-float-up font-black text-sm sm:text-base whitespace-nowrap bg-white/95 px-2.5 py-0.5 rounded-full border-2 border-amber-300 shadow-lg"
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
          onClick={() => setScale((s) => Math.min(1.6, s + 0.15))}
          className="p-2 rounded-xl bg-slate-900/90 text-amber-300 shadow-lg border border-amber-400/40 hover:bg-slate-800"
          title="拡大"
        >
          <ZoomIn className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => setScale((s) => Math.max(0.28, s - 0.15))}
          className="p-2 rounded-xl bg-slate-900/90 text-amber-300 shadow-lg border border-amber-400/40 hover:bg-slate-800"
          title="縮小"
        >
          <ZoomOut className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={focusCurrentPlayer}
          className="p-2 rounded-xl bg-slate-900/90 text-sky-300 shadow-lg border border-amber-400/40 hover:bg-slate-800"
          title="手番プレイヤーへ移動"
        >
          <Crosshair className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={fitBoard}
          className="p-2 rounded-xl bg-slate-900/90 text-white shadow-lg border border-amber-400/40 hover:bg-slate-800"
          title="全体表示"
        >
          <Maximize2 className="w-4 h-4" />
        </button>
      </div>

      {/* マス詳細ポップアップ */}
      {inspectedTile && (
        <div className="absolute top-14 left-3 z-30 bg-slate-950/95 text-white backdrop-blur border-2 border-amber-400 rounded-2xl p-3 shadow-2xl max-w-xs text-xs">
          <div className="flex items-center justify-between gap-4 mb-1">
            <span className="font-black text-sm text-amber-300">{inspectedTile.name}</span>
            <button
              type="button"
              onClick={() => setInspectedTile(null)}
              className="text-slate-400 hover:text-white font-bold"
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
              <span className="font-bold text-sky-200">
                {state.areas[inspectedTile.areaId].name}
              </span>
            </div>
          )}
          {inspectedTile.type === 'SHOP' && (
            <div className="space-y-0.5 text-slate-300">
              <div>
                店舗価格:{' '}
                <span className="font-bold text-white">
                  {inspectedTile.shopValue ?? inspectedTile.basePrice}G
                </span>
              </div>
              <div>
                所有者:{' '}
                <span className="font-bold text-amber-200">
                  {inspectedTile.ownerId
                    ? state.players.find((p) => p.id === inspectedTile.ownerId)?.name
                    : 'なし（購入可能）'}
                </span>
              </div>
              {inspectedTile.ownerId && (
                <div>
                  現在買い物料:{' '}
                  <span className="font-bold text-rose-400">
                    {getShopFee(state, inspectedTile, currentPlayer?.cash ?? 1000)}G
                  </span>
                </div>
              )}
              {(inspectedTile.cursedTurns ?? 0) > 0 && (
                <div className="text-purple-300 font-bold">
                  🔥 呪い状態（残り{inspectedTile.cursedTurns}ターン・通行料半減＆増資不可）
                </div>
              )}
            </div>
          )}
          {inspectedTile.type === 'TREASURE' && (
            <div className="text-amber-200">
              🎁 止まるとランダムで武器・防具・魔法・大金が手に入る宝箱マス！
            </div>
          )}
          {inspectedTile.type === 'VACANT' && (
            <div className="text-slate-300">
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
