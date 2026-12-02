import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Crosshair,
  Flame,
  Maximize2,
  Navigation,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { getBranchPreviewTargets, getValidNextTiles } from '../engine/board';
import { getShopFee } from '../engine/economy';
import { calculateCombatPower, getScaledMonsterLevelDisplay } from '../engine/rpg';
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
  viewerPlayerId?: string | null;
  highlightedAreaId?: string | null;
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
  HEART: { sym: '♥', cls: 'text-rose-600' },
  DIAMOND: { sym: '♦', cls: 'text-sky-600' },
  CLUB: { sym: '♣', cls: 'text-emerald-700' },
};

const FACILITY_SHORT: Record<string, string> = {
  CHECKPOINT: '🚧関所',
  TAX_OFFICE: '🏛税務',
  ARCANE_TOWER: '🔮魔塔',
  GUILD_BRANCH: '🛡ギルド',
};

const MapBackdrop: React.FC<{ mapId: string; w: number; h: number }> = ({ mapId, w, h }) => {
  if (mapId === 'simple_ring') {
    return (
      <svg width={w} height={h} className="absolute inset-0 pointer-events-none">
        <defs>
          <radialGradient id="simpleSlate" cx="50%" cy="50%" r="70%">
            <stop offset="0%" stopColor="#1e293b" />
            <stop offset="100%" stopColor="#0f172a" />
          </radialGradient>
        </defs>
        <rect width={w} height={h} fill="url(#simpleSlate)" rx={24} />
        <rect
          x={28}
          y={28}
          width={w - 56}
          height={h - 56}
          rx={24}
          fill="#162033"
          stroke="#b45309"
          strokeOpacity={0.45}
          strokeWidth={2}
        />
        <rect
          x={95}
          y={68}
          width={w - 190}
          height={h - 136}
          rx={30}
          fill="#1e293b"
          stroke="#475569"
          strokeWidth={2}
        />
        <line x1={w / 2} y1={95} x2={w / 2} y2={h - 95} stroke="#f59e0b" strokeOpacity={0.2} strokeWidth={3} />
        <circle cx={w / 2} cy={h / 2} r={82} fill="#0f172a" stroke="#f59e0b" strokeOpacity={0.5} strokeWidth={2.5} />
      </svg>
    );
  }

  if (mapId === 'grand_metro_cross') {
    return (
      <svg width={w} height={h} className="absolute inset-0 pointer-events-none">
        <defs>
          <radialGradient id="metroDark" cx="50%" cy="50%" r="70%">
            <stop offset="0%" stopColor="#1e2538" />
            <stop offset="100%" stopColor="#0c1220" />
          </radialGradient>
        </defs>
        <rect width={w} height={h} fill="url(#metroDark)" rx={24} />
        <rect
          x={45}
          y={40}
          width={w - 90}
          height={h - 80}
          rx={26}
          fill="#172033"
          stroke="#64748b"
          strokeOpacity={0.5}
          strokeWidth={2.5}
        />
        <rect x={w / 2 - 22} y={50} width={44} height={h - 100} fill="#0f172a" opacity={0.55} rx={12} />
        <rect x={55} y={h / 2 - 22} width={w - 110} height={44} fill="#0f172a" opacity={0.55} rx={12} />
        <circle cx={w / 2} cy={h / 2} r={85} fill="#111827" stroke="#eab308" strokeOpacity={0.45} strokeWidth={2.5} />
      </svg>
    );
  }

  if (mapId === 'astral_islands') {
    return (
      <svg width={w} height={h} className="absolute inset-0 pointer-events-none">
        <defs>
          <radialGradient id="skyAstral" cx="50%" cy="45%" r="70%">
            <stop offset="0%" stopColor="#1e1b4b" />
            <stop offset="100%" stopColor="#090d1b" />
          </radialGradient>
        </defs>
        <rect width={w} height={h} fill="url(#skyAstral)" rx={24} />
        <rect x={390} y={225} width={420} height={330} rx={28} fill="#172038" stroke="#6366f1" strokeOpacity={0.45} strokeWidth={2.5} />
        <rect x={342} y={18} width={516} height={178} rx={26} fill="#162238" stroke="#64748b" strokeOpacity={0.5} strokeWidth={2.5} />
        <rect x={855} y={195} width={285} height={390} rx={26} fill="#162238" stroke="#64748b" strokeOpacity={0.5} strokeWidth={2.5} />
        <rect x={342} y={584} width={516} height={178} rx={26} fill="#162238" stroke="#64748b" strokeOpacity={0.5} strokeWidth={2.5} />
        <rect x={60} y={195} width={285} height={390} rx={26} fill="#162238" stroke="#64748b" strokeOpacity={0.5} strokeWidth={2.5} />
      </svg>
    );
  }

  return (
    <svg width={w} height={h} className="absolute inset-0 pointer-events-none">
      <defs>
        <radialGradient id="cloverLuxury" cx="50%" cy="50%" r="70%">
          <stop offset="0%" stopColor="#162636" />
          <stop offset="100%" stopColor="#0b1320" />
        </radialGradient>
      </defs>
      <rect width={w} height={h} fill="url(#cloverLuxury)" rx={24} />
      <rect x={40} y={36} width={w - 80} height={h - 72} rx={42} fill="#132232" stroke="#b45309" strokeOpacity={0.4} strokeWidth={2.5} />
      <rect x={75} y={58} width={w - 150} height={h - 116} rx={34} fill="#172a3a" stroke="#475569" strokeOpacity={0.45} strokeWidth={2} />
      <circle cx={w / 2} cy={h / 2} r={76} fill="#0f172a" stroke="#f59e0b" strokeOpacity={0.45} strokeWidth={2.5} />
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
  viewerPlayerId = null,
  highlightedAreaId = null,
  isMyPreRoll,
  onRollDice,
  canChooseBranch,
  onSelectBranchDirection,
  selectingTargetTile = false,
  onSelectTargetTile,
  floatingPopups,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [autoFollow, setAutoFollow] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : false,
  );
  const [scale, setScale] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const dragStartRef = useRef<{ x: number; y: number; panX: number; panY: number } | null>(null);
  const pointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const pinchStartRef = useRef<{
    dist: number;
    scale: number;
    midX: number;
    midY: number;
    panX: number;
    panY: number;
  } | null>(null);
  const [inspectedTile, setInspectedTile] = useState<TileState | null>(null);
  const [hoveredBranchTileId, setHoveredBranchTileId] = useState<string | null>(null);
  const [hoppingPlayerId, setHoppingPlayerId] = useState<string | null>(null);
  const prevPositionsRef = useRef<Record<string, string>>({});

  const W = state.canvasWidth || 1200;
  const H = state.canvasHeight || 780;
  const currentPlayer = state.players[state.currentPlayerIndex];
  const viewer =
    (viewerPlayerId ? state.players.find((p) => p.id === viewerPlayerId) : null) ?? currentPlayer;
  const viewerPower = viewer ? calculateCombatPower(viewer) : 100;

  const tileSize =
    state.mapId === 'simple_ring'
      ? { w: 112, h: 84 }
      : state.mapId === 'astral_islands'
        ? { w: 94, h: 68 }
        : { w: 100, h: 74 };

  const isCompactZoom = scale < 0.72;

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

  const focusPlayerCamera = (targetTileId: string | undefined, zoomIn = true) => {
    const el = containerRef.current;
    if (!el || !targetTileId) return;
    const tile = state.tiles[targetTileId];
    if (!tile) return;
    const cw = el.clientWidth;
    const ch = el.clientHeight;
    const targetScale = zoomIn
      ? Math.max(0.84, Math.min(1.12, cw / 430))
      : Math.max(scale, 0.85);
    setScale(targetScale);
    setPan({
      x: cw / 2 - tile.x * targetScale,
      y: ch / 2 - tile.y * targetScale,
    });
  };

  // スマホ自動追従カメラ（手番キャラが変わったり1マス進むたびに滑らか追従）
  useEffect(() => {
    if (!autoFollow || !currentPlayer) return;
    focusPlayerCamera(currentPlayer.positionTileId, true);
  }, [autoFollow, currentPlayer?.id, currentPlayer?.positionTileId, W, H]);

  // PC時や追従OFF時はリサイズに合わせて全体フィット
  useEffect(() => {
    if (!autoFollow) {
      fitBoard();
    } else if (currentPlayer) {
      focusPlayerCamera(currentPlayer.positionTileId, true);
    }
    const onResize = () => {
      if (!autoFollow) fitBoard();
      else if (currentPlayer) focusPlayerCamera(currentPlayer.positionTileId, true);
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [W, H, autoFollow]);

  const areaTagById = useMemo(() => {
    const map: Record<string, string> = {};
    state.areaOrder.forEach((aid, idx) => {
      map[aid] = String.fromCharCode(65 + idx);
    });
    return map;
  }, [state.areaOrder]);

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

  const areaBounds = useMemo(() => {
    const padX = tileSize.w / 2 + 10;
    const padY = tileSize.h / 2 + 8;
    return state.areaOrder
      .map((aid, idx) => {
        const area = state.areas[aid];
        const tiles = area.tileIds.map((id) => state.tiles[id]).filter(Boolean);
        if (tiles.length === 0) return null;
        const minX = Math.min(...tiles.map((t) => t.x)) - padX;
        const maxX = Math.max(...tiles.map((t) => t.x)) + padX;
        const minY = Math.min(...tiles.map((t) => t.y)) - padY;
        const maxY = Math.max(...tiles.map((t) => t.y)) + padY;
        return {
          id: aid,
          tag: String.fromCharCode(65 + idx),
          x: minX,
          y: minY,
          w: maxX - minX,
          h: maxY - minY,
          color: area.color,
        };
      })
      .filter((b): b is NonNullable<typeof b> => Boolean(b));
  }, [state.areaOrder, state.areas, state.tiles, tileSize.w, tileSize.h]);

  const handlePointerDown = (e: React.PointerEvent) => {
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (pointersRef.current.size === 2) {
      const pts = Array.from(pointersRef.current.values());
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      const midX = (pts[0].x + pts[1].x) / 2;
      const midY = (pts[0].y + pts[1].y) / 2;
      const rect = containerRef.current?.getBoundingClientRect();
      pinchStartRef.current = {
        dist: Math.max(10, dist),
        scale,
        midX: midX - (rect?.left ?? 0),
        midY: midY - (rect?.top ?? 0),
        panX: pan.x,
        panY: pan.y,
      };
      setDragging(false);
      dragStartRef.current = null;
      setAutoFollow(false);
      return;
    }

    if ((e.target as HTMLElement).closest('button[data-tile], button[data-dir], button[data-token]')) {
      return;
    }
    setDragging(true);
    dragStartRef.current = { x: e.clientX, y: e.clientY, panX: pan.x, panY: pan.y };
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (pointersRef.current.has(e.pointerId)) {
      pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }

    if (pointersRef.current.size === 2 && pinchStartRef.current) {
      const pts = Array.from(pointersRef.current.values());
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      const st = pinchStartRef.current;
      const nextScale = Math.max(0.28, Math.min(1.65, st.scale * (dist / st.dist)));
      const ratio = nextScale / st.scale;
      const rect = containerRef.current?.getBoundingClientRect();
      const curMidX = (pts[0].x + pts[1].x) / 2 - (rect?.left ?? 0);
      const curMidY = (pts[0].y + pts[1].y) / 2 - (rect?.top ?? 0);
      setScale(nextScale);
      setPan({
        x: curMidX - (st.midX - st.panX) * ratio,
        y: curMidY - (st.midY - st.panY) * ratio,
      });
      return;
    }

    if (!dragging || !dragStartRef.current) return;
    const dx = e.clientX - dragStartRef.current.x;
    const dy = e.clientY - dragStartRef.current.y;
    if (Math.hypot(dx, dy) > 8 && autoFollow) {
      setAutoFollow(false);
    }
    setPan({ x: dragStartRef.current.panX + dx, y: dragStartRef.current.panY + dy });
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    pointersRef.current.delete(e.pointerId);
    if (pointersRef.current.size < 2) {
      pinchStartRef.current = null;
    }
    if (pointersRef.current.size === 0) {
      setDragging(false);
      dragStartRef.current = null;
    }
  };

  const handleWheel = (e: React.WheelEvent) => {
    setAutoFollow(false);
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
      onPointerCancel={handlePointerUp}
      onPointerLeave={handlePointerUp}
      onWheel={handleWheel}
      className="relative w-full h-full overflow-hidden bg-slate-950 select-none touch-none cursor-grab active:cursor-grabbing"
    >
      <div
        style={{
          transform: `translate(${pan.x}px, ${pan.y}px) scale(${scale})`,
          transformOrigin: '0 0',
          width: W,
          height: H,
          transition: dragging || pinchStartRef.current ? 'none' : 'transform 260ms ease-out',
        }}
        className="relative"
      >
        <MapBackdrop mapId={state.mapId} w={W} h={H} />

        {/* 道路接続線 & エリア区画線 SVG */}
        <svg width={W} height={H} className="absolute inset-0 pointer-events-none">
          {areaBounds.map((b) => {
            const isHi = highlightedAreaId === b.id;
            return (
              <rect
                key={`zone_${b.id}`}
                x={b.x}
                y={b.y}
                width={b.w}
                height={b.h}
                rx={18}
                fill={isHi ? '#fbbf24' : 'none'}
                fillOpacity={isHi ? 0.14 : 0}
                stroke={isHi ? '#fbbf24' : '#94a3b8'}
                strokeOpacity={isHi ? 0.95 : 0.25}
                strokeWidth={isHi ? 3.5 : 1.5}
                strokeDasharray={isHi ? undefined : '6 5'}
              />
            );
          })}
          {edges.map((e, i) => (
            <g key={i}>
              <line
                x1={e.from.x}
                y1={e.from.y}
                x2={e.to.x}
                y2={e.to.y}
                stroke="#0f172a"
                strokeWidth={18}
                strokeLinecap="round"
                opacity={0.75}
              />
              <line
                x1={e.from.x}
                y1={e.from.y}
                x2={e.to.x}
                y2={e.to.y}
                stroke="#cbd5e1"
                strokeOpacity={0.72}
                strokeWidth={8}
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
              strokeDasharray="10 7"
              opacity={0.85}
            />
          ))}
        </svg>

        {/* エリア名＆株タグ＆独占プレート */}
        {state.areaOrder.map((aid, idx) => {
          const area = state.areas[aid];
          if (!area) return null;
          const tag = String.fromCharCode(65 + idx);
          const owners = area.tileIds.map((tid) => state.tiles[tid]?.ownerId ?? null);
          const monopolyId =
            owners[0] && owners.every((o) => o === owners[0]) ? owners[0] : null;
          const monopolyPlayer = monopolyId
            ? state.players.find((p) => p.id === monopolyId)
            : null;
          const isHi = highlightedAreaId === aid;

          return (
            <div
              key={`lbl_${aid}`}
              style={{ left: area.labelX, top: area.labelY }}
              className={`absolute -translate-x-1/2 -translate-y-1/2 pointer-events-none z-10 px-2.5 py-0.5 rounded-xl bg-slate-950/90 text-white border shadow-lg flex items-center gap-1.5 whitespace-nowrap transition ${
                isHi
                  ? 'border-amber-400 ring-2 ring-amber-400/70 scale-105'
                  : 'border-amber-500/35'
              }`}
            >
              <span className="px-1 rounded bg-slate-800 border border-amber-400/50 text-amber-300 font-black text-[10px]">
                {tag}
              </span>
              {!isCompactZoom && <span className="text-[11px] font-black">{area.name}</span>}
              <span className="text-[11px] text-amber-300 font-black">{area.stockPrice}G</span>
              {monopolyPlayer && (
                <span className="text-[10px] font-black px-1.5 rounded bg-amber-400 text-slate-950">
                  👑{monopolyPlayer.name.replace('(CPU)', '').slice(0, 4)}
                </span>
              )}
            </div>
          );
        })}

        {/* 大型マスカード（数字＆アイコン主役 LOD対応） */}
        {state.tileOrder.map((tid) => {
          const tile = state.tiles[tid];
          const area = tile.areaId ? state.areas[tile.areaId] : null;
          const areaTag = tile.areaId ? areaTagById[tile.areaId] : null;
          const owner = tile.ownerId
            ? state.players.find((p) => p.id === tile.ownerId)
            : null;
          const isOwnShop = Boolean(owner && viewer && owner.id === viewer.id);
          const isRivalShop = Boolean(owner && (!viewer || owner.id !== viewer.id));
          const isBranchNext = branchSet.has(tile.id);
          const isPreviewTarget = branchPreviewTargetSet.has(tile.id);
          const isTargetCandidate =
            selectingTargetTile && (tile.type === 'SHOP' || tile.type === 'VACANT');

          const isAreaHighlighted = highlightedAreaId ? tile.areaId === highlightedAreaId : false;
          const isDimmedByArea = Boolean(highlightedAreaId && !isAreaHighlighted);

          let bgClass = 'bg-stone-100 border-slate-500 text-slate-800';
          let heroIcon = '';
          let shortLabel = '';

          if (tile.type === 'BANK') {
            bgClass =
              'bg-gradient-to-b from-amber-300 via-yellow-400 to-amber-500 border-amber-800 text-amber-950';
            heroIcon = '🏦';
            shortLabel = '銀行';
          } else if (tile.type === 'MARK' && tile.mark) {
            bgClass = 'bg-white border-amber-600';
          } else if (tile.type === 'CHANCE') {
            bgClass = 'bg-stone-100 border-amber-500 text-amber-900';
            heroIcon = '🃏';
            shortLabel = 'チャンス';
          } else if (tile.type === 'CASINO') {
            bgClass = 'bg-slate-800 border-amber-500/70 text-amber-200';
            heroIcon = '🎰';
            shortLabel = 'カジノ';
          } else if (tile.type === 'STOCK') {
            bgClass = 'bg-slate-800 border-sky-400/70 text-sky-200';
            heroIcon = '📈';
            shortLabel = '証券所';
          } else if (tile.type === 'MONSTER') {
            const scaledLv = getScaledMonsterLevelDisplay(tile.monsterTier ?? 1, state.turn);
            bgClass = 'bg-stone-100 border-rose-600 text-rose-900';
            heroIcon = '⚔️';
            shortLabel = `敵Lv${scaledLv}`;
          } else if (tile.type === 'ARMORY') {
            bgClass = 'bg-slate-800 border-amber-500/70 text-amber-200';
            heroIcon = '🗡';
            shortLabel = '武具屋';
          } else if (tile.type === 'ARCANE_SHOP') {
            bgClass = 'bg-slate-800 border-indigo-400/70 text-indigo-200';
            heroIcon = '📖';
            shortLabel = '魔導屋';
          } else if (tile.type === 'WARP') {
            bgClass = 'bg-slate-800 border-purple-400/80 text-purple-200';
            heroIcon = '🌀';
            shortLabel = 'ワープ';
          } else if (tile.type === 'TREASURE') {
            bgClass =
              'bg-gradient-to-b from-amber-100 to-amber-200 border-amber-600 text-amber-950';
            heroIcon = '🎁';
            shortLabel = '宝箱';
          } else if (tile.type === 'VACANT') {
            bgClass = owner
              ? 'text-white border-white/90'
              : 'bg-stone-100 border-slate-500 text-slate-800';
            heroIcon = tile.facilityType ? '' : '🏗';
            shortLabel = tile.facilityType ? FACILITY_SHORT[tile.facilityType] : '空き地';
          } else if (tile.type === 'HOLIDAY') {
            bgClass = 'bg-stone-100 border-slate-500 text-slate-700';
            heroIcon = '🌴';
            shortLabel = '休日';
          } else if (tile.type === 'SHOP') {
            bgClass = owner
              ? 'text-white border-white'
              : 'bg-stone-50 border-slate-500 text-slate-900';
          }

          const shopPrice = tile.shopValue ?? tile.basePrice ?? 250;
          const canAffordEmptyShop =
            tile.type === 'SHOP' && !owner && (viewer?.cash ?? 0) >= shopPrice;
          const fee =
            owner && (tile.type === 'SHOP' || tile.type === 'VACANT')
              ? getShopFee(state, tile, viewer?.cash ?? 1000)
              : 0;

          const buildingIcon =
            tile.type === 'SHOP' && owner
              ? getShopBuildingIcon(shopPrice, tile.basePrice ?? 250)
              : '';

          const standingRivals =
            tile.type !== 'BANK'
              ? (playersByTile[tile.id] ?? []).filter(
                  (p) => (!viewer || p.id !== viewer.id) && p.downTurns === 0,
                )
              : [];
          const primaryRival = standingRivals[0] ?? null;
          const rivalPower = primaryRival ? calculateCombatPower(primaryRival) : 0;
          const pvpBadgeCls =
            primaryRival && viewerPower > rivalPower * 1.1
              ? 'bg-emerald-600 border-emerald-200 text-white'
              : primaryRival && rivalPower > viewerPower * 1.1
                ? 'bg-rose-600 border-rose-200 text-white'
                : 'bg-amber-500 border-white text-slate-950';

          let previewCallout: string | null = null;
          if (isPreviewTarget) {
            if (primaryRival) {
              previewCallout = `⚔ VS ${primaryRival.name.replace('(CPU)', '').slice(0, 5)}`;
            } else if (isRivalShop && fee > 0) {
              previewCallout = `💸 払 ${fee}G`;
            } else if (tile.type === 'SHOP' && !owner) {
              previewCallout = canAffordEmptyShop ? `🏪 買 ${shopPrice}G` : `🔒 資金不足`;
            } else if (tile.type === 'TREASURE') {
              previewCallout = `🎁 宝箱!`;
            } else if (tile.type === 'MONSTER') {
              previewCallout = `⚔ 戦闘!`;
            }
          }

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
                left: tile.x - tileSize.w / 2,
                top: tile.y - tileSize.h / 2,
                width: tileSize.w,
                height: tileSize.h,
                backgroundColor: owner ? owner.color : undefined,
                borderColor: owner ? '#ffffff' : undefined,
              }}
              className={`absolute rounded-2xl border-2 border-b-[5px] shadow-md flex flex-col items-center justify-between p-1 transition hover:scale-105 ${bgClass} ${
                (tile.cursedTurns ?? 0) > 0 ? 'animate-curse' : ''
              } ${
                isAreaHighlighted
                  ? 'ring-4 ring-amber-400 scale-105 z-25 shadow-[0_0_20px_rgba(251,191,36,0.75)]'
                  : isBranchNext
                    ? 'ring-4 ring-amber-400 scale-110 z-20 cursor-pointer'
                    : isPreviewTarget
                      ? 'ring-4 ring-sky-400 scale-105 z-20'
                      : isTargetCandidate
                        ? 'ring-4 ring-purple-500 scale-105 z-20 cursor-pointer'
                        : 'z-10'
              } ${isDimmedByArea ? 'opacity-40' : 'opacity-100'}`}
            >
              {/* 所有者ミニ丸バッジ */}
              {owner && (
                <div className="absolute -top-2.5 -left-2 z-20 rounded-full border-2 border-white shadow">
                  <CharPortrait
                    characterId={owner.characterId}
                    size="xs"
                    className="!w-5 !h-5 rounded-full border-0"
                  />
                </div>
              )}

              {/* PvP対戦相手予告バッジ */}
              {primaryRival && (
                <div
                  className={`absolute -top-6 left-1/2 -translate-x-1/2 z-25 px-1.5 py-0.5 rounded-full border text-[10px] font-black whitespace-nowrap shadow-md ${pvpBadgeCls}`}
                >
                  ⚔ VS {primaryRival.name.replace('(CPU)', '').slice(0, 5)}
                </div>
              )}

              {/* 分岐ホバー到達プレビューコールアウト */}
              {previewCallout && (
                <div className="absolute -bottom-6 left-1/2 -translate-x-1/2 z-30 px-2 py-0.5 rounded-full bg-slate-950 text-amber-300 border border-amber-400 text-[10px] font-black whitespace-nowrap shadow-lg">
                  {previewCallout}
                </div>
              )}

              {/* 店舗タイル：数字＆アイコン主役表示 */}
              {area && areaTag ? (
                <>
                  <div className="w-full flex items-center justify-between gap-0.5 rounded-t-lg bg-slate-900/80 text-white px-1 py-0.5 text-[9px] font-black">
                    <span className="px-1 rounded bg-amber-400/25 text-amber-300 border border-amber-400/40 leading-tight">
                      {areaTag}
                    </span>
                    {owner ? (
                      <span className="truncate">
                        {buildingIcon} {isOwnShop ? '★自店' : owner.name.replace('(CPU)', '').slice(0, 4)}
                      </span>
                    ) : (
                      <span className={canAffordEmptyShop ? 'text-emerald-300' : 'text-slate-300'}>
                        {canAffordEmptyShop ? '買える' : '空き店'}
                      </span>
                    )}
                  </div>

                  {/* 中央の超見やすい金額表示 */}
                  <div
                    className={`my-auto flex items-center gap-0.5 px-1.5 py-0.5 rounded-lg border font-black leading-none ${
                      isRivalShop
                        ? 'bg-slate-950/90 text-rose-300 border-rose-400/80 text-xs sm:text-[13px]'
                        : isOwnShop
                          ? 'bg-slate-950/90 text-amber-300 border-amber-300/80 text-xs sm:text-[13px]'
                          : canAffordEmptyShop
                            ? 'bg-emerald-600 text-white border-emerald-300 text-xs sm:text-[13px] shadow'
                            : 'bg-slate-200 text-slate-700 border-slate-400 text-[11px]'
                    }`}
                  >
                    {(tile.cursedTurns ?? 0) > 0 && (
                      <Flame className="w-3 h-3 text-purple-300 shrink-0" />
                    )}
                    <span>
                      {owner
                        ? isRivalShop
                          ? `払${fee}G`
                          : `料${fee}G`
                        : `買${shopPrice}G`}
                    </span>
                  </div>

                  {/* 拡大時のみ店名を表示 */}
                  {!isCompactZoom ? (
                    <div
                      className={`text-[9px] font-bold leading-tight truncate w-full text-center px-0.5 ${
                        owner ? 'text-white/95 drop-shadow-[0_1px_1px_rgba(0,0,0,0.8)]' : 'text-slate-600'
                      }`}
                    >
                      {tile.name}
                    </div>
                  ) : (
                    <div className="h-0.5" />
                  )}
                </>
              ) : (
                /* 特殊マス：特大アイコン＋明確ラベル */
                <>
                  {tile.type === 'MARK' && tile.mark ? (
                    <div className="my-auto flex flex-col items-center">
                      <span className={`text-2xl sm:text-3xl leading-none font-black ${MARK_SYMBOL[tile.mark].cls}`}>
                        {MARK_SYMBOL[tile.mark].sym}
                      </span>
                    </div>
                  ) : (
                    <div className="my-auto flex flex-col items-center justify-center leading-tight">
                      {heroIcon && <span className="text-lg sm:text-xl leading-none">{heroIcon}</span>}
                      <span className="text-[11px] font-black mt-0.5">{shortLabel}</span>
                    </div>
                  )}

                  {tile.type === 'VACANT' && tile.ownerId ? (
                    <div className="px-1.5 py-0.5 rounded-full bg-slate-950/85 border border-rose-400/60 text-rose-300 text-[10px] font-black leading-none">
                      {isRivalShop ? `払${fee}G` : `料${fee}G`}
                    </div>
                  ) : !isCompactZoom ? (
                    <div className="text-[8px] font-bold opacity-80 truncate w-full text-center leading-tight">
                      {tile.name}
                    </div>
                  ) : null}
                </>
              )}
            </button>
          );
        })}

        {/* プレイヤーコマ群（常時ネームプレート付き） */}
        {state.players.map((p) => {
          if (p.isEliminated) return null;
          const tile = state.tiles[p.positionTileId];
          if (!tile) return null;
          const siblings = playersByTile[p.positionTileId] ?? [p];
          const sibIdx = siblings.findIndex((s) => s.id === p.id);
          const count = siblings.length;
          const offsetX = count === 1 ? 0 : (sibIdx - (count - 1) / 2) * 28;
          const offsetY = -30 + (count > 2 && sibIdx % 2 === 1 ? 10 : 0);
          const isCurrent = p.id === currentPlayer?.id;
          const isMe = Boolean(viewer && p.id === viewer.id);
          const isHopping = hoppingPlayerId === p.id;
          const clickableToRoll = isCurrent && isMyPreRoll;
          const shortName = isMe ? 'あなた' : p.name.replace('(CPU)', '').slice(0, 5);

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
                  className="!w-8 !h-8 rounded-full border-2 border-white"
                />
              </div>
              <div
                style={{ backgroundColor: p.color }}
                className="mt-0.5 px-1.5 py-0.2 rounded-full border border-white text-white font-black text-[9px] leading-tight whitespace-nowrap shadow-md text-center"
              >
                {shortName}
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
            const arrowX = currentTile.x + ux * 64;
            const arrowY = currentTile.y + uy * 56;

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
                  className="absolute -translate-x-1/2 -translate-y-1/2 z-40 w-12 h-12 rounded-full bg-gradient-to-b from-amber-400 to-amber-600 hover:brightness-110 border-2 border-white shadow-[0_0_18px_rgba(251,191,36,0.85)] flex items-center justify-center animate-arrow-pulse cursor-pointer"
                  title={`${nextTile.name} 方面へ進む`}
                >
                  <Navigation
                    className="w-6 h-6 text-slate-950 fill-slate-950"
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
                  className="absolute -translate-x-1/2 -translate-y-1/2 z-20 w-7 h-7 rounded-full bg-amber-500/90 border-2 border-white shadow flex items-center justify-center pointer-events-none"
                >
                  <Navigation
                    className="w-3.5 h-3.5 text-slate-950 fill-slate-950"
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
              style={{ left: tile.x, top: tile.y - 48, color: pop.color }}
              className="absolute z-40 pointer-events-none animate-float-up font-black text-sm sm:text-base whitespace-nowrap bg-slate-950/95 px-2.5 py-0.5 rounded-full border-2 border-amber-400 shadow-lg"
            >
              {pop.text}
            </div>
          );
        })}
      </div>

      {/* 盤面右下コントロール：追従⇔全体ワンタップ切替＋ズーム */}
      <div className="absolute bottom-3 right-3 z-20 flex flex-col items-end gap-1.5">
        <button
          type="button"
          onClick={() => {
            if (autoFollow) {
              setAutoFollow(false);
              fitBoard();
            } else {
              setAutoFollow(true);
              if (currentPlayer) focusPlayerCamera(currentPlayer.positionTileId, true);
            }
          }}
          className={`px-2.5 py-1.5 rounded-xl font-black text-[11px] shadow-lg border transition flex items-center gap-1 ${
            autoFollow
              ? 'bg-amber-400 text-slate-950 border-white'
              : 'bg-slate-900/95 text-amber-300 border-amber-400/60 hover:bg-slate-800'
          }`}
          title="追従拡大と全体俯瞰を切り替え"
        >
          {autoFollow ? (
            <>
              <Maximize2 className="w-3.5 h-3.5" />
              <span>全体を見る</span>
            </>
          ) : (
            <>
              <Crosshair className="w-3.5 h-3.5" />
              <span>手番を追従</span>
            </>
          )}
        </button>

        <div className="flex flex-col gap-1.5">
          <button
            type="button"
            onClick={() => {
              setAutoFollow(false);
              setScale((s) => Math.min(1.65, s + 0.18));
            }}
            className="p-2 rounded-xl bg-slate-900/90 text-amber-300 shadow-lg border border-amber-400/40 hover:bg-slate-800"
            title="拡大"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              setAutoFollow(false);
              setScale((s) => Math.max(0.28, s - 0.18));
            }}
            className="p-2 rounded-xl bg-slate-900/90 text-amber-300 shadow-lg border border-amber-400/40 hover:bg-slate-800"
            title="縮小"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* マス詳細ポップアップ（タップで店名・所有者・買い物料・株詳細をすべて表示） */}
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
              <span className="px-1 rounded bg-slate-800 border border-amber-400/50 text-amber-300 font-black text-[10px]">
                {areaTagById[inspectedTile.areaId]}
              </span>
              <span className="font-bold text-sky-200">
                {state.areas[inspectedTile.areaId].name}（株価 {state.areas[inspectedTile.areaId].stockPrice}G）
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
                    {getShopFee(state, inspectedTile, viewer?.cash ?? 1000)}G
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
          {inspectedTile.type === 'MONSTER' && (
            <div className="text-rose-200">
              ⚔️ 現在の目安: 敵Lv{getScaledMonsterLevelDisplay(inspectedTile.monsterTier ?? 1, state.turn)}（ターン経過で敵も成長＆報酬UP）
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
