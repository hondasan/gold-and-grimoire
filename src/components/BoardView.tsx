import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Box,
  Compass,
  Crosshair,
  Crown,
  Dices,
  Eye,
  Flame,
  Gift,
  HelpCircle,
  Landmark,
  Map as MapIcon,
  Maximize2,
  Navigation,
  Palmtree,
  Skull,
  Sparkles,
  Star,
  Store,
  Swords,
  Target,
  TrendingUp,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { getValidNextTiles } from '../engine/board';
import { getShopFee } from '../engine/economy';
import { calculateCombatPower, getScaledMonsterLevelDisplay } from '../engine/rpg';
import { GameState, SuitMark, TileState } from '../types/game';
import { Board3DTiltPreset, Board3DView } from './Board3DView';
import { BossArtwork } from './BossArtwork';
import {
  BranchDirectionSummary,
  buildBranchSummaries,
  HighlightCategory,
  LandingIconKind,
} from './branchPreviewUtils';
import { CharPortrait } from './CharPortrait';
import { MiniMap, MiniMapBranchMarker } from './MiniMap';
import {
  CharacterPixelSprite,
  CoffinPixelSprite,
  FacilityPixelSprite,
  getShopBuildingTier,
  getShopBuildingTierLabel,
  MonsterPixelSprite,
  ShopBuildingSprite,
} from './PixelSprites';

export type CameraMode = 'FOLLOW' | 'OVERVIEW' | 'FREE';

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
  pinnedAreaId?: string | null;
  isMyPreRoll: boolean;
  onRollDice: () => void;
  canChooseBranch: boolean;
  onSelectBranchDirection: (nextTileId: string) => void;
  selectingTargetTile?: boolean;
  onSelectTargetTile?: (tileId: string) => void;
  floatingPopups: FloatingPopup[];
  focusTileRequest?: { seq: number; tileId: string } | null;
}

const MARK_SYMBOL: Record<SuitMark, { sym: string; cls: string }> = {
  SPADE: { sym: '♠', cls: 'text-slate-900' },
  HEART: { sym: '♥', cls: 'text-rose-600' },
  DIAMOND: { sym: '♦', cls: 'text-sky-600' },
  CLUB: { sym: '♣', cls: 'text-emerald-700' },
};

const FACILITY_SHORT: Record<string, string> = {
  CHECKPOINT: '関所',
  TAX_OFFICE: '税務署',
  ARCANE_TOWER: '魔導塔',
  GUILD_BRANCH: 'ギルド',
};

const BRANCH_HIGHLIGHT_CLS: Record<HighlightCategory, string> = {
  EMPTY_SHOP: 'border-emerald-400 text-emerald-200',
  HIGH_FEE: 'border-rose-400 text-rose-200',
  MISSING_MARK: 'border-amber-300 text-amber-200',
  BANK: 'border-sky-400 text-sky-200',
  OTHER: 'border-slate-500 text-slate-200',
};

function renderBranchIcon(kind: LandingIconKind, cat: HighlightCategory) {
  const colorCls =
    cat === 'EMPTY_SHOP'
      ? 'text-emerald-300'
      : cat === 'HIGH_FEE'
        ? 'text-rose-300'
        : cat === 'MISSING_MARK'
          ? 'text-amber-300'
          : cat === 'BANK'
            ? 'text-sky-300'
            : 'text-slate-300';
  const cls = `w-3.5 h-3.5 shrink-0 ${colorCls}`;
  switch (kind) {
    case 'BOSS':
      return <Crown className={cls} />;
    case 'RAID':
      return <Skull className={cls} />;
    case 'PVP':
    case 'MONSTER':
    case 'ARMORY':
      return <Swords className={cls} />;
    case 'SHOP_BUY':
    case 'SHOP_LOCKED':
    case 'SHOP_OWN':
      return <Store className={cls} />;
    case 'SHOP_FEE':
      return <Flame className={cls} />;
    case 'BANK':
      return <Landmark className={cls} />;
    case 'MARK':
      return <Star className={cls} />;
    case 'TREASURE':
      return <Gift className={cls} />;
    case 'CHANCE':
      return <HelpCircle className={cls} />;
    case 'CASINO':
      return <Dices className={cls} />;
    case 'STOCK':
      return <TrendingUp className={cls} />;
    case 'ARCANE':
    case 'WARP':
      return <Sparkles className={cls} />;
    case 'HOLIDAY':
      return <Palmtree className={cls} />;
    default:
      return <Target className={cls} />;
  }
}

const MapBackdrop: React.FC<{ mapId: string; w: number; h: number }> = ({ mapId, w, h }) => {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [mapId]);

  const mapArtUrl = `${import.meta.env.BASE_URL}assets/maps/${mapId}.jpg`;

  if (!imgFailed) {
    return (
      <div
        className="absolute inset-0 pointer-events-none overflow-hidden rounded-3xl border-4 border-amber-500/40 shadow-2xl"
        style={{ width: w, height: h }}
      >
        <img
          src={mapArtUrl}
          alt={mapId}
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover select-none"
          draggable={false}
        />
        {/* 盤面マスの視認性を高めるほんのり落ち着いたビネットオーバーレイ */}
        <div className="absolute inset-0 bg-gradient-to-b from-slate-950/15 via-transparent to-slate-950/35" />
      </div>
    );
  }

  // 画像ロード失敗時用フォールバックSVG
  const pixelTree = (x: number, y: number, key: string, treeColor = '#15803d', topColor = '#22c55e') => (
    <g key={key} transform={`translate(${x}, ${y})`}>
      <rect x={8} y={20} width={8} height={8} fill="#78350f" />
      <polygon points="12,0 2,14 22,14" fill={topColor} stroke="#052e16" strokeWidth={1.5} />
      <polygon points="12,8 0,22 24,22" fill={treeColor} stroke="#052e16" strokeWidth={1.5} />
    </g>
  );

  if (mapId === 'simple_ring') {
    // 王道草原王国フィールド（SFCドラクエ風）
    const trees: [number, number][] = [
      [56, 48], [86, 62], [230, 195], [270, 215], [910, 195], [948, 220],
      [235, 515], [285, 535], [895, 515], [940, 540], [60, 690], [1110, 680],
    ];
    return (
      <svg width={w} height={h} className="absolute inset-0 pointer-events-none">
        <defs>
          <pattern id="dqGrassPattern" width="32" height="32" patternUnits="userSpaceOnUse">
            <rect width="32" height="32" fill="#3f8f3d" />
            <rect x="0" y="0" width="16" height="16" fill="#469b43" />
            <rect x="16" y="16" width="16" height="16" fill="#469b43" />
            <rect x="6" y="20" width="3" height="3" fill="#86efac" opacity="0.45" />
            <rect x="22" y="8" width="3" height="3" fill="#fde047" opacity="0.45" />
          </pattern>
          <pattern id="dqWaterPattern" width="24" height="24" patternUnits="userSpaceOnUse">
            <rect width="24" height="24" fill="#1d6fd6" />
            <rect x="4" y="6" width="8" height="2" fill="#93c5fd" opacity="0.7" />
            <rect x="12" y="16" width="8" height="2" fill="#93c5fd" opacity="0.7" />
          </pattern>
        </defs>
        <rect width={w} height={h} fill="url(#dqGrassPattern)" rx={24} />
        {/* 外周の深い森・山地枠 */}
        <rect x={14} y={14} width={w - 28} height={h - 28} rx={22} fill="none" stroke="#14532d" strokeWidth={12} opacity={0.45} />
        {/* 西・東のきれいな湖と小川 */}
        <path d="M 330 230 Q 430 280 410 390 T 340 540 L 290 520 Q 350 400 300 260 Z" fill="url(#dqWaterPattern)" stroke="#1e3a8a" strokeWidth={3} />
        <ellipse cx={830} cy={390} rx={78} ry={95} fill="url(#dqWaterPattern)" stroke="#1e3a8a" strokeWidth={3} />
        {/* 中央王城石畳広場 */}
        <rect x={w / 2 - 115} y={h / 2 - 85} width={230} height={170} rx={24} fill="#d6c4a0" stroke="#78350f" strokeWidth={4} />
        <rect x={w / 2 - 102} y={h / 2 - 72} width={204} height={144} rx={18} fill="#e7d9bc" stroke="#a16207" strokeWidth={2} strokeDasharray="6 4" />
        {/* ドット木々 */}
        {trees.map(([tx, ty], i) => pixelTree(tx, ty, `sr_tr_${i}`))}
      </svg>
    );
  }

  // デフォルト：港町と大海原（sunlight_ring）
  return (
    <svg width={w} height={h} className="absolute inset-0 pointer-events-none">
      <defs>
        <pattern id="dqSeaTiles" width="32" height="32" patternUnits="userSpaceOnUse">
          <rect width="32" height="32" fill="#0ea5e9" />
          <rect x="4" y="8" width="10" height="3" fill="#bae6fd" opacity="0.65" />
          <rect x="18" y="22" width="10" height="3" fill="#bae6fd" opacity="0.65" />
        </pattern>
        <pattern id="dqSandIsland" width="32" height="32" patternUnits="userSpaceOnUse">
          <rect width="32" height="32" fill="#469b43" />
          <rect x="0" y="0" width="16" height="16" fill="#3f8f3d" />
          <rect x="16" y="16" width="16" height="16" fill="#3f8f3d" />
        </pattern>
      </defs>
      <rect width={w} height={h} fill="url(#dqSeaTiles)" rx={24} />
      {/* 砂浜＆緑の大島 */}
      <rect x={42} y={36} width={w - 84} height={h - 72} rx={44} fill="#fde68a" stroke="#d97706" strokeWidth={4} />
      <rect x={68} y={56} width={w - 136} height={h - 112} rx={36} fill="url(#dqSandIsland)" stroke="#15803d" strokeWidth={3} />
      <circle cx={w / 2} cy={h / 2} r={86} fill="#e7d9bc" stroke="#92400e" strokeWidth={4} />
      {[
        [240, 190], [930, 190], [240, 550], [930, 550],
      ].map(([tx, ty], i) => pixelTree(tx, ty, `sl_tr_${i}`))}
    </svg>
  );
};

export const BoardView: React.FC<BoardViewProps> = ({
  state,
  viewerPlayerId = null,
  highlightedAreaId = null,
  pinnedAreaId = null,
  isMyPreRoll,
  onRollDice,
  canChooseBranch,
  onSelectBranchDirection,
  selectingTargetTile = false,
  onSelectTargetTile,
  floatingPopups,
  focusTileRequest = null,
}) => {
  const isLargeMap = state.tileOrder.length >= 36;
  const containerRef = useRef<HTMLDivElement>(null);
  const viewportBoxRef = useRef<HTMLDivElement | null>(null);
  const [viewMode, setViewMode] = useState<'3D' | '2D'>('3D');
  const [tiltPreset, setTiltPreset] = useState<Board3DTiltPreset>('TILT');
  const [cameraCommand, setCameraCommand] = useState<{
    seq: number;
    kind: 'FIT' | 'FOCUS' | 'ZOOM_IN' | 'ZOOM_OUT';
  } | null>(null);
  const [jumpTarget, setJumpTarget] = useState<{ seq: number; x: number; y: number } | null>(null);
  const [cameraMode, setCameraMode] = useState<CameraMode>('FOLLOW');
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
      : state.mapId === 'alefgard' ||
          state.mapId === 'dharma_shrine' ||
          state.mapId === 'slime_island'
        ? { w: 92, h: 66 }
        : state.mapId === 'royal_twin_ring' ||
            state.mapId === 'pirate_wind_fort' ||
            state.mapId === 'theater_aria' ||
            state.mapId === 'oracle_casino_palace' ||
            state.mapId === 'clover_land'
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
    // PCでは右下PlayerHud(w-[348px])と右上実況窓に右下マスが隠れにくいよう左寄りフィット
    const hudReserveX = w >= 1024 ? 190 : w >= 768 ? 140 : 0;
    const fit = Math.min((w - hudReserveX - 24) / W, (h - 32) / H);
    const clamped = Math.max(0.28, Math.min(1.12, fit));
    setScale(clamped);
    setPan({
      x: Math.max(12, (w - hudReserveX - W * clamped) / 2),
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
    const isDesktop = cw >= 768;
    const hudReserveX = cw >= 1024 ? 190 : isDesktop ? 140 : 0;
    const desktopScale = isLargeMap ? 0.86 : 0.94;
    const targetScale = zoomIn
      ? isDesktop
        ? desktopScale
        : Math.max(0.84, Math.min(1.12, cw / 430))
      : Math.max(scale, 0.85);
    setScale(targetScale);
    setPan({
      x: (cw - hudReserveX) / 2 - tile.x * targetScale,
      y: ch / 2 - tile.y * targetScale,
    });
  };

  // マップ切り替え時は標準の手番自動追従(FOLLOW)へ初期化
  useEffect(() => {
    setCameraMode('FOLLOW');
  }, [state.mapId]);

  // 2Dモード用カメラ追従＆全体固定（FOLLOW時は人間・CPU双方を追従、OVERVIEW時は全体表示を最優先ロック）
  useEffect(() => {
    if (viewMode !== '2D') return;
    if (cameraMode === 'OVERVIEW') {
      fitBoard();
    } else if (cameraMode === 'FOLLOW' && currentPlayer) {
      focusPlayerCamera(currentPlayer.positionTileId, true);
    }
    const onResize = () => {
      if (cameraMode === 'OVERVIEW') fitBoard();
      else if (cameraMode === 'FOLLOW' && currentPlayer) {
        focusPlayerCamera(currentPlayer.positionTileId, true);
      }
    };
    window.addEventListener('resize', onResize);

    const el = containerRef.current;
    let lastW = el?.clientWidth ?? 0;
    let lastH = el?.clientHeight ?? 0;
    const ro =
      el && typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => {
            const w = el.clientWidth;
            const h = el.clientHeight;
            if (w === lastW && h === lastH) return;
            lastW = w;
            lastH = h;
            onResize();
          })
        : null;
    if (ro && el) ro.observe(el);

    return () => {
      window.removeEventListener('resize', onResize);
      ro?.disconnect();
    };
  }, [
    viewMode,
    cameraMode,
    currentPlayer?.id,
    currentPlayer?.positionTileId,
    W,
    H,
  ]);

  // 2Dモード時のミニマップ視野枠同期
  useEffect(() => {
    if (viewMode !== '2D' || !viewportBoxRef.current || !containerRef.current) return;
    const cw = containerRef.current.clientWidth || 1000;
    const ch = containerRef.current.clientHeight || 680;
    const leftBoard = -pan.x / scale;
    const topBoard = -pan.y / scale;
    const wBoard = cw / scale;
    const hBoard = ch / scale;
    viewportBoxRef.current.style.left = `${Math.max(0, Math.min(100, (leftBoard / W) * 100)).toFixed(1)}%`;
    viewportBoxRef.current.style.top = `${Math.max(0, Math.min(100, (topBoard / H) * 100)).toFixed(1)}%`;
    viewportBoxRef.current.style.width = `${Math.max(8, Math.min(100, (wBoard / W) * 100)).toFixed(1)}%`;
    viewportBoxRef.current.style.height = `${Math.max(8, Math.min(100, (hBoard / H) * 100)).toFixed(1)}%`;
  }, [viewMode, pan.x, pan.y, scale, W, H]);

  const setModeOverview = () => {
    setCameraMode('OVERVIEW');
    if (viewMode === '2D') fitBoard();
    else setCameraCommand((prev) => ({ seq: (prev?.seq ?? 0) + 1, kind: 'FIT' }));
  };

  const setModeFollow = () => {
    setCameraMode('FOLLOW');
    if (viewMode === '2D' && currentPlayer) focusPlayerCamera(currentPlayer.positionTileId, true);
    else setCameraCommand((prev) => ({ seq: (prev?.seq ?? 0) + 1, kind: 'FOCUS' }));
  };

  const handleToggleCameraMode = () => {
    if (cameraMode === 'OVERVIEW') setModeFollow();
    else setModeOverview();
  };

  const handleJumpToBoardPos = (bx: number, by: number) => {
    setCameraMode('FREE');
    if (viewMode === '2D') {
      const el = containerRef.current;
      if (!el) return;
      const cw = el.clientWidth;
      const ch = el.clientHeight;
      const nextScale = Math.max(scale, isLargeMap ? 0.78 : 0.88);
      setScale(nextScale);
      setPan({
        x: cw / 2 - bx * nextScale,
        y: ch / 2 - by * nextScale,
      });
    } else {
      setJumpTarget((prev) => ({ seq: (prev?.seq ?? 0) + 1, x: bx, y: by }));
    }
  };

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

  const branchSummaries: BranchDirectionSummary[] = useMemo(() => {
    if (!canChooseBranch) return [];
    return buildBranchSummaries(state, currentPlayer, viewer ?? null);
  }, [canChooseBranch, state, currentPlayer, viewer]);

  const branchLandingMap = useMemo(() => {
    const map = new Map<
      string,
      {
        badges: string;
        primaryHex: string;
        shortLabel: string;
        iconKind: LandingIconKind;
        highlightCategory: HighlightCategory;
        isHovered: boolean;
      }
    >();
    branchSummaries.forEach((bs) => {
      const isDirHov = hoveredBranchTileId === bs.nextTileId;
      bs.landings.forEach((l) => {
        const prev = map.get(l.targetTileId);
        if (!prev) {
          map.set(l.targetTileId, {
            badges: bs.color.badge,
            primaryHex: bs.color.hex,
            shortLabel: l.shortLabel,
            iconKind: l.iconKind,
            highlightCategory: l.highlightCategory,
            isHovered: isDirHov,
          });
        } else {
          if (!prev.badges.includes(bs.color.badge)) prev.badges += bs.color.badge;
          if (isDirHov) {
            prev.isHovered = true;
            prev.primaryHex = bs.color.hex;
          }
        }
      });
    });
    return map;
  }, [branchSummaries, hoveredBranchTileId]);

  const branchDirColorMap = useMemo(() => {
    const map = new Map<string, BranchDirectionSummary['color']>();
    branchSummaries.forEach((bs) => map.set(bs.nextTileId, bs.color));
    return map;
  }, [branchSummaries]);

  const miniMapBranchMarkers: MiniMapBranchMarker[] = useMemo(() => {
    const list: MiniMapBranchMarker[] = [];
    branchLandingMap.forEach((v, tileId) => {
      list.push({
        tileId,
        badges: v.badges,
        colorHex: v.primaryHex,
        highlighted: v.isHovered,
      });
    });
    return list;
  }, [branchLandingMap]);

  useEffect(() => {
    if (!focusTileRequest) return;
    const t = state.tiles[focusTileRequest.tileId];
    if (!t) return;
    handleJumpToBoardPos(t.x, t.y);
  }, [focusTileRequest?.seq]);

  useEffect(() => {
    if (viewMode !== '2D' || !pinnedAreaId) return;
    const area = state.areas[pinnedAreaId];
    if (!area || area.tileIds.length === 0) return;
    const areaTiles = area.tileIds.map((id) => state.tiles[id]).filter(Boolean);
    if (areaTiles.length === 0) return;
    const avgX = areaTiles.reduce((s, t) => s + t.x, 0) / areaTiles.length;
    const avgY = areaTiles.reduce((s, t) => s + t.y, 0) / areaTiles.length;
    handleJumpToBoardPos(avgX, avgY);
  }, [pinnedAreaId, viewMode]);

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
      setCameraMode('FREE');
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
    if (Math.hypot(dx, dy) > 8 && cameraMode !== 'FREE') {
      setCameraMode('FREE');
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
    setCameraMode('FREE');
    const factor = e.deltaY < 0 ? 1.09 : 0.92;
    setScale((prev) => Math.max(0.28, Math.min(1.6, prev * factor)));
  };

  const currentTile = currentPlayer ? state.tiles[currentPlayer.positionTileId] : null;
  const branchSet = useMemo(
    () => (canChooseBranch ? new Set(state.stepMove?.validNextTileIds ?? []) : new Set<string>()),
    [canChooseBranch, state.stepMove],
  );

  return (
    <div className="relative w-full h-full overflow-hidden bg-slate-950 select-none">
      {/* 左上：3Dジオラマ / 2D真上 切替＆カメラ角度プリセット */}
      <div className="absolute top-2.5 left-2.5 z-30 flex flex-wrap items-center gap-1.5">
        <div className="dq-window rounded-xl p-1 flex items-center gap-1 shadow-xl">
          <button
            type="button"
            onClick={() => setViewMode('3D')}
            className={`font-dq px-2.5 py-1 rounded-lg text-[11px] font-black flex items-center gap-1 transition ${
              viewMode === '3D'
                ? 'bg-gradient-to-r from-amber-400 to-yellow-300 text-slate-950 shadow'
                : 'text-slate-200 hover:bg-white/10'
            }`}
          >
            <Box className="w-3.5 h-3.5" />
            3Dジオラマ
          </button>
          <button
            type="button"
            onClick={() => setViewMode('2D')}
            className={`font-dq px-2.5 py-1 rounded-lg text-[11px] font-black flex items-center gap-1 transition ${
              viewMode === '2D'
                ? 'bg-gradient-to-r from-sky-400 to-cyan-300 text-slate-950 shadow'
                : 'text-slate-200 hover:bg-white/10'
            }`}
          >
            <MapIcon className="w-3.5 h-3.5" />
            2D真上
          </button>
        </div>
        {viewMode === '3D' && (
          <div className="dq-window rounded-xl p-1 flex items-center gap-1 shadow-xl">
            {(
              [
                ['TILT', '斜め48°'],
                ['LOW', '迫力34°'],
                ['HIGH', '俯瞰68°'],
              ] as const
            ).map(([presetKey, label]) => (
              <button
                key={presetKey}
                type="button"
                onClick={() => setTiltPreset(presetKey)}
                className={`px-2 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                  tiltPreset === presetKey
                    ? 'bg-amber-400/95 text-slate-950'
                    : 'text-slate-300 hover:bg-white/10'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        )}
      </div>

      {viewMode === '3D' ? (
        <Board3DView
          state={state}
          viewerPlayerId={viewerPlayerId}
          highlightedAreaId={highlightedAreaId}
          pinnedAreaId={pinnedAreaId}
          isMyPreRoll={isMyPreRoll}
          onRollDice={onRollDice}
          canChooseBranch={canChooseBranch}
          onSelectBranchDirection={onSelectBranchDirection}
          selectingTargetTile={selectingTargetTile}
          onSelectTargetTile={onSelectTargetTile}
          onInspectTile={(tile) => setInspectedTile(tile)}
          floatingPopups={floatingPopups}
          cameraMode={cameraMode}
          onChangeCameraMode={setCameraMode}
          tiltPreset={tiltPreset}
          cameraCommand={cameraCommand}
          jumpTarget={jumpTarget}
          viewportBoxRef={viewportBoxRef}
          directionCandidateIds={directionCandidateIds}
          branchSummaries={branchSummaries}
          hoveredBranchTileId={hoveredBranchTileId}
          onHoverBranchTile={setHoveredBranchTileId}
          onWebGLFallback={() => setViewMode('2D')}
        />
      ) : (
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

        {/* 石畳のRPG街道 & エリア区画線 SVG */}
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
                fill={isHi ? '#fbbf24' : '#0f172a'}
                fillOpacity={isHi ? 0.18 : 0.12}
                stroke={isHi ? '#fbbf24' : '#f8fafc'}
                strokeOpacity={isHi ? 0.95 : 0.35}
                strokeWidth={isHi ? 4 : 2}
                strokeDasharray={isHi ? undefined : '8 6'}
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
                stroke="#451a03"
                strokeWidth={22}
                strokeLinecap="round"
                opacity={0.9}
              />
              <line
                x1={e.from.x}
                y1={e.from.y}
                x2={e.to.x}
                y2={e.to.y}
                stroke="#d6b88d"
                strokeWidth={14}
                strokeLinecap="round"
              />
              <line
                x1={e.from.x}
                y1={e.from.y}
                x2={e.to.x}
                y2={e.to.y}
                stroke="#fef3c7"
                strokeOpacity={0.75}
                strokeWidth={4}
                strokeDasharray="6 10"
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
              stroke={w.from.warpColor ?? '#a855f7'}
              strokeWidth={4}
              strokeDasharray="10 7"
              opacity={0.9}
            />
          ))}
          {canChooseBranch &&
            branchSummaries.map((dir) =>
              dir.options.map((opt, oi) => {
                if (opt.path.length < 2) return null;
                const pts = opt.path
                  .map((id) => state.tiles[id])
                  .filter(Boolean)
                  .map((t) => `${t.x},${t.y}`)
                  .join(' ');
                const isHov = hoveredBranchTileId === dir.nextTileId;
                const op = !hoveredBranchTileId ? 0.88 : isHov ? 1 : 0.25;
                const targetTile = state.tiles[opt.targetTileId];
                return (
                  <g key={`br_svg_${dir.nextTileId}_${oi}`} opacity={op}>
                    <polyline
                      points={pts}
                      fill="none"
                      stroke={dir.color.hex}
                      strokeWidth={isHov ? 10 : 7}
                      strokeDasharray="12 8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    {targetTile && (
                      <circle
                        cx={targetTile.x}
                        cy={targetTile.y}
                        r={isHov ? 52 : 44}
                        fill="none"
                        stroke={dir.color.hex}
                        strokeWidth={5}
                        strokeDasharray="8 6"
                      />
                    )}
                  </g>
                );
              }),
            )}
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
              className={`dq-window absolute -translate-x-1/2 -translate-y-1/2 pointer-events-none z-10 px-2.5 py-0.5 rounded-lg flex items-center gap-1.5 whitespace-nowrap transition ${
                isHi ? 'border-[#d4af37] scale-105' : ''
              }`}
            >
              <span className="px-1 rounded bg-slate-800 border border-[#d4af37]/60 text-[#fde68a] font-bold text-[11px]">
                {tag}
              </span>
              {!isCompactZoom && <span className="text-xs font-bold">{area.name}</span>}
              <span className="font-dq text-xs text-[#fde68a] font-black tabular-nums">{area.stockPrice}G</span>
              {monopolyPlayer && (
                <span className="inline-flex items-center gap-0.5 text-[11px] font-bold px-1.5 rounded bg-amber-400 text-slate-950">
                  <Crown className="w-3 h-3" />
                  {monopolyPlayer.name.replace('(CPU)', '').slice(0, 4)}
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
          const landingInfo = canChooseBranch ? branchLandingMap.get(tile.id) : undefined;
          const isPreviewTarget = Boolean(landingInfo);
          const isTargetCandidate = Boolean(selectingTargetTile);

          const isAreaHighlighted = highlightedAreaId ? tile.areaId === highlightedAreaId : false;
          const isDimmedByArea = Boolean(highlightedAreaId && !isAreaHighlighted);

          let bgClass = 'bg-amber-50 border-amber-900 text-slate-900';
          let shortLabel = '';

          if (tile.type === 'BANK') {
            bgClass =
              'bg-gradient-to-b from-amber-300 via-yellow-400 to-amber-500 border-amber-950 text-amber-950';
            shortLabel = '王城銀行';
          } else if (tile.type === 'MARK' && tile.mark) {
            bgClass = 'bg-amber-50 border-amber-700';
          } else if (tile.type === 'CHANCE') {
            bgClass = 'bg-amber-100 border-amber-700 text-amber-950';
            shortLabel = 'チャンス';
          } else if (tile.type === 'CASINO') {
            bgClass = 'bg-slate-900 border-amber-400 text-amber-200';
            shortLabel = 'カジノ';
          } else if (tile.type === 'STOCK') {
            bgClass = 'bg-slate-900 border-sky-400 text-sky-200';
            shortLabel = '証券所';
          } else if (tile.type === 'MONSTER') {
            const scaledLv = getScaledMonsterLevelDisplay(tile.monsterTier ?? 1, state);
            bgClass = 'bg-rose-50 border-rose-700 text-rose-950';
            shortLabel = `敵Lv.${scaledLv}`;
          } else if (tile.type === 'ARMORY') {
            bgClass = 'bg-slate-900 border-amber-400 text-amber-200';
            shortLabel = '武器屋';
          } else if (tile.type === 'ARCANE_SHOP') {
            bgClass = 'bg-slate-900 border-indigo-400 text-indigo-200';
            shortLabel = '魔法屋';
          } else if (tile.type === 'WARP') {
            bgClass = 'bg-slate-900 border-purple-400 text-purple-200';
            shortLabel = tile.warpLabel ?? '旅の扉';
          } else if (tile.type === 'TREASURE') {
            bgClass = 'bg-gradient-to-b from-amber-100 to-amber-200 border-amber-700 text-amber-950';
            shortLabel = '宝箱';
          } else if (tile.type === 'VACANT') {
            bgClass = owner
              ? 'text-white border-white'
              : 'bg-emerald-50 border-emerald-800 text-emerald-950';
            shortLabel = tile.facilityType ? FACILITY_SHORT[tile.facilityType] : '空き地';
          } else if (tile.type === 'HOLIDAY') {
            bgClass = 'bg-emerald-50 border-emerald-700 text-emerald-900';
            shortLabel = '宿屋';
          } else if (tile.type === 'SHOP') {
            bgClass = owner
              ? 'text-white border-white'
              : 'bg-amber-50/95 border-amber-900/90 text-slate-900';
          }

          const shopPrice = tile.shopValue ?? tile.basePrice ?? 250;
          const canAffordEmptyShop =
            tile.type === 'SHOP' && !owner && (viewer?.cash ?? 0) >= shopPrice;
          const fee =
            owner && (tile.type === 'SHOP' || tile.type === 'VACANT')
              ? getShopFee(state, tile, viewer?.cash ?? 1000, viewer ?? undefined)
              : 0;

          const buildingTier =
            tile.type === 'SHOP'
              ? getShopBuildingTier(owner?.id, shopPrice, tile.basePrice ?? 250)
              : 0;
          const monsterTierSpriteId =
            (tile.monsterTier ?? 1) >= 3
              ? 'm_ancient_dragon'
              : (tile.monsterTier ?? 1) === 2
                ? 'm_crimson_gargoyle'
                : 'm_slime_knight';

          const standingRivals =
            tile.type !== 'BANK'
              ? (playersByTile[tile.id] ?? []).filter(
                  (p) => (!viewer || p.id !== viewer.id) && p.downTurns === 0,
                )
              : [];
          const primaryRival = standingRivals[0] ?? null;
          const rivalPower = primaryRival ? calculateCombatPower(primaryRival) : 0;
          const pvpMatchLabel = primaryRival
            ? viewerPower > rivalPower * 1.1
              ? '勝てる'
              : rivalPower > viewerPower * 1.1
                ? '強敵!'
                : '互角'
            : '';
          const pvpBadgeCls =
            primaryRival && viewerPower > rivalPower * 1.1
              ? 'bg-emerald-600 border-emerald-200 text-white'
              : primaryRival && rivalPower > viewerPower * 1.1
                ? 'bg-rose-600 border-rose-200 text-white'
                : 'bg-amber-500 border-white text-slate-950';

          const bossOnTile =
            state.fieldBoss && state.fieldBoss.tileId === tile.id ? state.fieldBoss : null;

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
                backgroundColor: owner ? owner.color : area ? area.color : undefined,
                borderColor: owner
                  ? '#ffffff'
                  : tile.type === 'WARP' && tile.warpColor
                    ? tile.warpColor
                    : area
                      ? '#1e293b'
                      : undefined,
                boxShadow:
                  '0 7px 0 rgba(15,23,42,0.72), 0 10px 18px rgba(0,0,0,0.65), inset 0 2px 0 rgba(255,255,255,0.45)',
              }}
              className={`absolute rounded-xl border-2 border-b-[6px] flex flex-col items-center justify-between p-[3px] transition hover:scale-105 ${bgClass} ${
                bossOnTile
                  ? 'ring-4 ring-rose-500'
                  : (tile.cursedTurns ?? 0) > 0
                    ? 'animate-curse'
                    : ''
              } ${
                isAreaHighlighted
                  ? 'ring-4 ring-amber-400 scale-105 z-20 shadow-[0_0_22px_rgba(251,191,36,0.9)]'
                  : isBranchNext
                    ? 'ring-4 ring-amber-400 scale-110 z-20 cursor-pointer'
                    : isPreviewTarget
                      ? 'ring-4 ring-sky-400 scale-105 z-20'
                      : isTargetCandidate
                        ? 'ring-4 ring-purple-500 scale-105 z-20 cursor-pointer'
                        : 'z-10'
              } ${isDimmedByArea ? 'opacity-45' : 'opacity-100'}`}
            >
              {/* 所有者明示バッジ */}
              {owner && (
                <div
                  style={{ backgroundColor: owner.color }}
                  className="absolute -top-3 left-1/2 -translate-x-1/2 z-20 px-1.5 py-0.5 rounded-full border border-white text-white text-[11px] font-bold whitespace-nowrap shadow-md flex items-center gap-0.5 leading-none"
                >
                  <CharPortrait
                    characterId={owner.characterId}
                    jobId={owner.jobId}
                    playerColor={owner.color}
                    size="xs"
                    className="!w-3.5 !h-3.5 rounded-full border border-white/90"
                  />
                  <span>{isOwnShop ? 'あなた' : owner.name.replace('(CPU)', '').slice(0, 3)}</span>
                </div>
              )}

              {/* フィールドボス降臨バッジ＆大型イラスト */}
              {bossOnTile && (
                <div className="pointer-events-none absolute -top-20 left-1/2 -translate-x-1/2 z-30 flex flex-col items-center">
                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-gradient-to-r from-rose-700 to-amber-500 border border-white text-[11px] font-bold text-white whitespace-nowrap shadow-lg mb-0.5 leading-none tabular-nums">
                    <Crown className="w-3 h-3" />
                    BOSS {bossOnTile.stats.hp}
                  </span>
                  <BossArtwork
                    bossId={bossOnTile.bossId}
                    spriteDefId={bossOnTile.spriteDefId}
                    name={bossOnTile.name}
                    size="board"
                  />
                </div>
              )}

              {/* PvP対戦相手＋レベル＋強さ予告バッジ */}
              {primaryRival && (
                <div
                  className={`inline-flex items-center gap-0.5 absolute -top-6 left-1/2 -translate-x-1/2 z-20 px-1.5 py-0.5 rounded-full border text-[11px] font-bold whitespace-nowrap shadow-md leading-none ${pvpBadgeCls}`}
                >
                  <Swords className="w-3 h-3" />
                  VS {primaryRival.name.replace('(CPU)', '').slice(0, 4)} Lv{primaryRival.level}({pvpMatchLabel})
                </div>
              )}

              {/* 分岐到達予定プレビューコールアウト（種別カラー枠＋アイコン） */}
              {landingInfo && (
                <div
                  style={{
                    borderColor: landingInfo.primaryHex,
                    backgroundColor: '#0b1120',
                  }}
                  className={`inline-flex items-center gap-1 absolute -bottom-7 left-1/2 -translate-x-1/2 z-30 px-2 py-0.5 rounded-full text-[#fde68a] border-2 text-[11px] font-bold whitespace-nowrap shadow-lg leading-none ${
                    landingInfo.isHovered ? 'scale-110 ring-2 ring-white' : ''
                  }`}
                >
                  {renderBranchIcon(landingInfo.iconKind, landingInfo.highlightCategory)}
                  <span>{landingInfo.badges} {landingInfo.shortLabel}</span>
                </div>
              )}

              {/* 店舗タイル */}
              {area && areaTag ? (
                <div className="w-full h-full flex flex-col justify-between gap-[2px]">
                  <div className="relative flex-1 rounded-t-md bg-gradient-to-b from-stone-200 to-stone-300 border border-stone-600/80 shadow-inner flex items-center justify-center px-1 overflow-hidden">
                    <span className="absolute top-0 left-0 px-1 rounded-br bg-slate-950/90 text-[#fde68a] font-bold text-[11px] leading-tight">
                      {areaTag}
                    </span>
                    {owner && (
                      <span className="absolute top-0 right-0.5 flex items-center text-slate-900 leading-tight">
                        {buildingTier === 4 ? (
                          <Crown className="w-3 h-3 text-amber-600" />
                        ) : (
                          Array.from({ length: buildingTier }).map((_, si) => (
                            <Star key={si} className="w-2.5 h-2.5 fill-amber-500 text-amber-700" />
                          ))
                        )}
                      </span>
                    )}
                    <ShopBuildingSprite
                      tier={buildingTier}
                      roofColor={owner?.color ?? '#92400e'}
                      size={isCompactZoom ? 28 : 32}
                    />
                  </div>

                  <div
                    className={`rounded-b-md bg-[#0b1120] border px-1 py-0.5 flex items-center justify-between gap-1 leading-none ${
                      isRivalShop
                        ? 'border-rose-400/90'
                        : isOwnShop
                          ? 'border-amber-300/90'
                          : canAffordEmptyShop
                            ? 'border-emerald-400'
                            : 'border-slate-700'
                    }`}
                  >
                    {(tile.cursedTurns ?? 0) > 0 && (
                      <Flame className="w-3 h-3 text-purple-300 shrink-0" />
                    )}
                    {tile.raidedMonsterTier && (
                      <Skull className="w-3 h-3 text-rose-400 shrink-0" />
                    )}
                    {owner ? (
                      <div className="w-full flex items-center justify-between text-[11px] font-bold tabular-nums">
                        <span className="text-slate-300">価{shopPrice}</span>
                        <span className={isRivalShop ? 'text-rose-300' : 'text-[#fde68a]'}>
                          {isRivalShop ? `払${fee}` : `料${fee}`}
                        </span>
                      </div>
                    ) : (
                      <div className="w-full flex items-center justify-between font-bold tabular-nums">
                        <span
                          className={`text-[11px] ${
                            canAffordEmptyShop ? 'text-emerald-300' : 'text-slate-400'
                          }`}
                        >
                          {canAffordEmptyShop ? '買' : '空'}
                        </span>
                        <span
                          className={`text-xs ${
                            canAffordEmptyShop ? 'text-emerald-300' : 'text-white'
                          }`}
                        >
                          {shopPrice}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-between">
                  {tile.type === 'MARK' && tile.mark ? (
                    <div
                      className="w-full h-full rounded-md border border-stone-500 flex items-center justify-center"
                      style={{
                        backgroundImage:
                          'linear-gradient(45deg, #e7e5e4 25%, transparent 25%), linear-gradient(-45deg, #e7e5e4 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #e7e5e4 75%), linear-gradient(-45deg, transparent 75%, #e7e5e4 75%)',
                        backgroundSize: '14px 14px',
                        backgroundColor: '#f5f5f4',
                      }}
                    >
                      <span
                        className={`text-3xl sm:text-4xl leading-none font-black drop-shadow ${MARK_SYMBOL[tile.mark].cls}`}
                      >
                        {MARK_SYMBOL[tile.mark].sym}
                      </span>
                    </div>
                  ) : tile.type === 'CHANCE' ? (
                    <div
                      className="w-full h-full rounded-md border border-amber-700 flex flex-col items-center justify-center"
                      style={{
                        backgroundImage:
                          'linear-gradient(45deg, #fbbf24 25%, transparent 25%), linear-gradient(-45deg, #fbbf24 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #fbbf24 75%), linear-gradient(-45deg, transparent 75%, #fbbf24 75%)',
                        backgroundSize: '14px 14px',
                        backgroundColor: '#f59e0b',
                      }}
                    >
                      <span className="font-dq text-2xl font-black text-sky-900 drop-shadow-[0_1px_0_#fff]">
                        ?
                      </span>
                      <span className="px-1.5 rounded bg-slate-950/90 text-[#fde68a] text-[11px] font-bold">
                        CHANCE
                      </span>
                    </div>
                  ) : tile.type === 'STOCK' ? (
                    <div className="w-full h-full rounded-md bg-stone-200 border border-stone-500 flex flex-col items-center justify-between p-0.5">
                      <FacilityPixelSprite type="STOCK" size={isCompactZoom ? 24 : 28} />
                      <span className="font-dq w-full text-center rounded bg-[#0b1120] text-emerald-400 text-sm font-black leading-tight border border-emerald-500/60">
                        株
                      </span>
                    </div>
                  ) : tile.type === 'BANK' ? (
                    <div className="w-full h-full rounded-md bg-gradient-to-b from-amber-200 to-amber-400 border border-amber-800 flex flex-col items-center justify-between p-0.5">
                      <FacilityPixelSprite type="BANK" size={isCompactZoom ? 32 : 36} />
                      <span className="w-full text-center rounded bg-[#0b1120] text-[#fde68a] text-[11px] font-bold tracking-wider border border-[#d4af37]">
                        BANK
                      </span>
                    </div>
                  ) : tile.type === 'MONSTER' ? (
                    <div className="my-auto flex flex-col items-center justify-center leading-tight">
                      <MonsterPixelSprite
                        monsterId={monsterTierSpriteId}
                        size={isCompactZoom ? 32 : 36}
                      />
                      <span className="px-1.5 rounded bg-rose-700 text-white text-[11px] font-bold mt-0.5 border border-white/70 tabular-nums">
                        {shortLabel}
                      </span>
                    </div>
                  ) : (
                    <div className="my-auto flex flex-col items-center justify-center leading-tight">
                      <FacilityPixelSprite
                        type={tile.type}
                        facilityType={tile.facilityType}
                        size={isCompactZoom ? 30 : 34}
                      />
                      <span className="text-[11px] font-bold mt-0.5">{shortLabel}</span>
                    </div>
                  )}

                  {tile.type === 'VACANT' && tile.ownerId && (
                    <div className="px-1.5 py-0.5 rounded bg-[#0b1120] border border-rose-400/70 text-rose-300 text-[11px] font-bold leading-none tabular-nums">
                      {isRivalShop ? `払${fee}G` : `料${fee}G`}
                    </div>
                  )}
                </div>
              )}
            </button>
          );
        })}

        {/* プレイヤーコマ群（ドット絵×職業×カラー＋足踏み＋名前＆Lv表示） */}
        {state.players.map((p) => {
          if (p.isEliminated) return null;
          const tile = state.tiles[p.positionTileId];
          if (!tile) return null;
          const siblings = playersByTile[p.positionTileId] ?? [p];
          const sibIdx = siblings.findIndex((s) => s.id === p.id);
          const count = siblings.length;
          const offsetX = count === 1 ? 0 : (sibIdx - (count - 1) / 2) * 30;
          const offsetY = -28 + (count > 2 && sibIdx % 2 === 1 ? 12 : 0);
          const isCurrent = p.id === currentPlayer?.id;
          const isMe = Boolean(viewer && p.id === viewer.id);
          const isHopping = hoppingPlayerId === p.id;
          const clickableToRoll = isCurrent && isMyPreRoll;
          const shortName = isMe ? 'あなた' : p.name.replace('(CPU)', '').slice(0, 4);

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
              className={`absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center ${
                clickableToRoll ? 'cursor-pointer pointer-events-auto' : 'pointer-events-none'
              } ${isCurrent ? 'z-30' : 'z-20'} ${isHopping ? 'animate-token-hop' : ''}`}
              title={clickableToRoll ? 'クリックしてサイコロを振る' : `${p.name} Lv.${p.level}`}
            >
              {clickableToRoll && (
                /* 2枚目参考画像風：自キャラ頭上の大きな立体白サイコロ（赤の1の目） */
                <div
                  className="animate-overhead-dice absolute -top-12 left-1/2 z-40 w-10 h-10 rounded-xl bg-gradient-to-br from-white via-slate-100 to-slate-300 border-2 border-slate-800 shadow-[0_6px_14px_rgba(0,0,0,0.65)] flex items-center justify-center"
                  title="タップしてサイコロを振る！"
                >
                  <span className="w-3.5 h-3.5 rounded-full bg-rose-600 shadow-inner border border-rose-800" />
                </div>
              )}
              {isCurrent && state.phase === 'MOVING' && state.stepMove && (
                <div className="font-dq absolute -top-6 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-full bg-amber-400 border-2 border-white text-slate-950 font-black text-[11px] shadow-md whitespace-nowrap">
                  あと{state.stepMove.remainingSteps}歩
                </div>
              )}
              <div
                className={`relative flex flex-col items-center ${
                  isCurrent ? 'scale-115 drop-shadow-[0_0_12px_rgba(251,191,36,0.95)]' : 'drop-shadow-[0_3px_4px_rgba(0,0,0,0.8)]'
                }`}
              >
                {isCurrent && (
                  <div className="absolute -bottom-1 w-12 h-4 rounded-full bg-amber-400/55 border-2 border-amber-200 pointer-events-none" />
                )}
                {!p.isEliminated && (p.downTurns > 0 || p.stats.hp <= 0) ? (
                  <CoffinPixelSprite
                    size={isCurrent ? 40 : 34}
                    ribbonColor={p.color}
                    floatingSoul
                  />
                ) : (
                  <CharacterPixelSprite
                    characterId={p.characterId}
                    jobId={p.jobId}
                    playerColor={p.color}
                    isDarkLord={p.darkLordTurns > 0}
                    animated
                    size={isCurrent ? 44 : 38}
                  />
                )}
                <div
                  className="w-7 h-2 rounded-full border border-white/90 -mt-1 relative z-10"
                  style={{ backgroundColor: p.color }}
                />
              </div>
              <div
                style={{ backgroundColor: p.color }}
                className="-mt-0.5 px-1.5 py-0.5 rounded-full border border-white text-white font-bold text-[11px] leading-tight whitespace-nowrap shadow-md text-center flex items-center gap-0.5"
              >
                {!p.isEliminated && (p.downTurns > 0 || p.stats.hp <= 0) && (
                  <Skull className="w-3 h-3 text-amber-200" />
                )}
                <span>{shortName}</span>
                <span className="text-amber-200 tabular-nums">Lv{p.level}</span>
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
              const bColor = branchDirColorMap.get(nextId);
              return (
                <button
                  key={`dir_${nextId}`}
                  type="button"
                  data-dir={nextId}
                  onMouseEnter={() => setHoveredBranchTileId(nextId)}
                  onMouseLeave={() => setHoveredBranchTileId(null)}
                  onClick={() => onSelectBranchDirection(nextId)}
                  style={{
                    left: arrowX,
                    top: arrowY,
                    backgroundColor: bColor?.hex ?? '#f59e0b',
                    boxShadow: `0 0 18px ${bColor?.hex ?? 'rgba(251,191,36,0.85)'}`,
                  }}
                  className="absolute -translate-x-1/2 -translate-y-1/2 z-40 w-12 h-12 rounded-full hover:brightness-110 border-2 border-white flex items-center justify-center animate-arrow-pulse cursor-pointer"
                  title={`${nextTile.name} 方面へ進む`}
                >
                  {bColor && (
                    <span className="absolute -top-2.5 px-1.5 rounded-full bg-slate-950 text-white border border-white text-[11px] font-black leading-tight">
                      {bColor.badge}
                    </span>
                  )}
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
      </div>
      )}

      {/* 盤面上部中央：分岐進路比較カード（HUD・MiniMapと非干渉の安全オーバーレイ配置） */}
      {canChooseBranch && branchSummaries.length > 0 && state.stepMove && (
        <div className="pointer-events-none absolute top-14 left-1/2 -translate-x-1/2 z-30 w-full max-w-[600px] px-2 flex justify-center">
          <div className="pointer-events-auto dq-window-gold rounded-2xl p-2 sm:p-2.5 shadow-2xl w-full">
            <div className="flex items-center justify-between gap-2 mb-1.5 px-1">
              <span className="inline-flex items-center gap-1.5 font-dq text-sm font-black text-[#fde68a]">
                <Compass className="w-4 h-4 text-amber-300" />
                進路を選択（残り {state.stepMove.remainingSteps} 歩）
              </span>
              <span className="text-xs text-sky-200 hidden sm:inline">
                ホバーでルート強調 / 目のアイコンで到着先確認
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-44 overflow-y-auto">
              {branchSummaries.map((dir) => {
                const isHov = hoveredBranchTileId === dir.nextTileId;
                const firstLanding = dir.landings[0];
                const firstTile = firstLanding ? state.tiles[firstLanding.targetTileId] : null;
                return (
                  <div
                    key={`bcard_${dir.nextTileId}`}
                    role="button"
                    tabIndex={0}
                    onMouseEnter={() => setHoveredBranchTileId(dir.nextTileId)}
                    onMouseLeave={() => setHoveredBranchTileId(null)}
                    onClick={() => onSelectBranchDirection(dir.nextTileId)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onSelectBranchDirection(dir.nextTileId);
                      }
                    }}
                    style={{ borderColor: dir.color.hex }}
                    className={`rounded-xl border-2 bg-[#0b1120]/95 px-2.5 py-1.5 text-left transition cursor-pointer flex flex-col gap-1 ${
                      isHov ? 'bg-[#131c31] ring-2 ring-white/80' : 'hover:bg-[#131c31]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span
                          className={`w-5 h-5 rounded-full flex items-center justify-center text-xs font-black shrink-0 ${dir.color.bgCls}`}
                        >
                          {dir.color.badge}
                        </span>
                        <span className="text-[11px] font-bold text-slate-300 shrink-0">
                          {dir.compass}
                        </span>
                        <span className="text-xs font-bold text-white truncate">
                          {dir.nextTileName}方面
                        </span>
                      </div>
                      {firstTile && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setHoveredBranchTileId(dir.nextTileId);
                            handleJumpToBoardPos(firstTile.x, firstTile.y);
                          }}
                          title="到着予定マスへカメラを合わせる"
                          className="p-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-white/25 text-sky-200 shrink-0 cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    <div className="flex flex-col gap-1 pl-6">
                      {dir.landings.slice(0, 3).map((l) => {
                        const toneCls =
                          l.tone === 'boss' || l.tone === 'danger'
                            ? 'text-rose-300'
                            : l.tone === 'positive'
                              ? 'text-emerald-300'
                              : 'text-[#fde68a]';
                        return (
                          <div
                            key={`${dir.nextTileId}_${l.targetTileId}`}
                            className="flex flex-wrap items-center gap-1 text-xs leading-tight"
                          >
                            {renderBranchIcon(l.iconKind, l.highlightCategory)}
                            <span className="font-bold text-white">{l.tileName}</span>
                            <span
                              className={`px-1 rounded border text-[11px] font-bold ${BRANCH_HIGHLIGHT_CLS[l.highlightCategory]} ${toneCls}`}
                            >
                              {l.actionLabel}
                            </span>
                            {l.bonuses.map((b, bi) => (
                              <span
                                key={bi}
                                className="px-1.5 py-0.5 rounded bg-amber-400/20 border border-amber-400/50 text-[#fde68a] text-[11px] font-bold"
                              >
                                {b}
                              </span>
                            ))}
                          </div>
                        );
                      })}
                      {dir.landings.length > 3 && (
                        <span className="text-[11px] text-slate-400">
                          他 {dir.landings.length - 3} 候補あり
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* 盤面左下：商用レーダーミニマップ ＋ カメラ操作ボタン */}
      <div className="absolute bottom-3 left-3 z-20 flex items-end gap-2">
        <MiniMap
          state={state}
          viewerPlayerId={viewerPlayerId}
          cameraMode={cameraMode}
          onToggleCameraMode={handleToggleCameraMode}
          onJumpToBoardPos={handleJumpToBoardPos}
          viewportBoxRef={viewportBoxRef}
          branchMarkers={miniMapBranchMarkers}
        />
        <div className="flex flex-col gap-1.5">
          <button
            type="button"
            onClick={() => {
              setCameraMode('FREE');
              if (viewMode === '2D') setScale((s) => Math.min(1.65, s + 0.18));
              else setCameraCommand((prev) => ({ seq: (prev?.seq ?? 0) + 1, kind: 'ZOOM_IN' }));
            }}
            className="p-2 rounded-xl bg-slate-900/95 text-amber-300 shadow-lg border border-amber-400/60 hover:bg-slate-800"
            title="拡大"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              setCameraMode('FREE');
              if (viewMode === '2D') setScale((s) => Math.max(0.28, s - 0.18));
              else setCameraCommand((prev) => ({ seq: (prev?.seq ?? 0) + 1, kind: 'ZOOM_OUT' }));
            }}
            className="p-2 rounded-xl bg-slate-900/95 text-amber-300 shadow-lg border border-amber-400/60 hover:bg-slate-800"
            title="縮小"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={setModeOverview}
            className={`px-2.5 py-1.5 rounded-xl shadow-lg border transition flex items-center gap-1 text-[11px] font-bold cursor-pointer ${
              cameraMode === 'OVERVIEW'
                ? 'bg-sky-400 text-slate-950 border-white ring-2 ring-sky-300'
                : 'bg-[#0b1120]/95 text-sky-200 border-sky-400/60 hover:bg-slate-800'
            }`}
            title="盤面全体を見渡す（優先固定）"
          >
            <Maximize2 className="w-3.5 h-3.5" />
            <span className="hidden lg:inline">全体を見る</span>
          </button>
          <button
            type="button"
            onClick={setModeFollow}
            className={`px-2.5 py-1.5 rounded-xl shadow-lg border transition flex items-center gap-1 text-[11px] font-bold cursor-pointer ${
              cameraMode === 'FOLLOW'
                ? 'bg-amber-400 text-slate-950 border-white ring-2 ring-amber-300'
                : 'bg-[#0b1120]/95 text-[#fde68a] border-[#d4af37]/60 hover:bg-slate-800'
            }`}
            title="手番キャラ（自分・CPU）をカメラ追従"
          >
            <Crosshair className="w-3.5 h-3.5" />
            <span className="hidden lg:inline">手番を追従</span>
          </button>
        </div>
      </div>

      {/* スマホ用 右下追従／全体切替ボタン */}
      <div className="sm:hidden absolute bottom-3 right-3 z-20 flex items-center gap-1">
        <button
          type="button"
          onClick={handleToggleCameraMode}
          className={`px-2.5 py-1.5 rounded-xl font-black text-[11px] shadow-lg border transition flex items-center gap-1 ${
            cameraMode === 'OVERVIEW'
              ? 'bg-sky-400 text-slate-950 border-white'
              : 'bg-amber-400 text-slate-950 border-white'
          }`}
          title="全体表示と手番追従を切り替え"
        >
          {cameraMode === 'OVERVIEW' ? (
            <>
              <Crosshair className="w-3.5 h-3.5" />
              <span>手番を追従</span>
            </>
          ) : (
            <>
              <Maximize2 className="w-3.5 h-3.5" />
              <span>全体を見る</span>
            </>
          )}
        </button>
      </div>

      {/* マス詳細ポップアップ（ドラクエ風ウィンドウ＋建物グレード表示） */}
      {inspectedTile && (
        <div className="dq-window absolute top-16 left-3 z-30 rounded-xl p-3 max-w-xs text-xs">
          <div className="flex items-center justify-between gap-4 mb-1.5">
            <span className="font-dq font-black text-sm text-amber-300">{inspectedTile.name}</span>
            <button
              type="button"
              onClick={() => setInspectedTile(null)}
              className="text-slate-400 hover:text-white font-bold"
            >
              ✕
            </button>
          </div>
          {state.fieldBoss && state.fieldBoss.tileId === inspectedTile.id && (
            <div className="mb-2 p-2 rounded-xl bg-rose-950/85 border border-rose-400 space-y-1 text-rose-100">
              <div className="flex items-center gap-2.5">
                <BossArtwork
                  bossId={state.fieldBoss.bossId}
                  spriteDefId={state.fieldBoss.spriteDefId}
                  name={state.fieldBoss.name}
                  size="card"
                />
                <div>
                  <div className="font-dq font-black text-xs text-[#fde68a] flex items-center gap-1">
                    <Crown className="w-3.5 h-3.5" />
                    {state.fieldBoss.name}（{state.fieldBoss.title}）
                  </div>
                  <div className="text-xs font-bold tabular-nums">
                    HP {state.fieldBoss.stats.hp}/{state.fieldBoss.stats.maxHp} ・ AT{' '}
                    {state.fieldBoss.stats.at} ・ DF {state.fieldBoss.stats.df}
                  </div>
                </div>
              </div>
              <div className="text-xs text-[#fde68a]">{state.fieldBoss.lastSpeech}</div>
              <div className="text-[11px] text-emerald-300 font-bold">
                ピッタリ止まるとボス戦！討伐で激レア武具＆大EXP獲得！
              </div>
            </div>
          )}
          {inspectedTile.areaId && state.areas[inspectedTile.areaId] && (
            <div className="flex items-center gap-1.5 mb-1">
              <span className="px-1.5 py-0.5 rounded bg-slate-800 border border-[#d4af37]/50 text-[#fde68a] font-bold text-[11px]">
                {areaTagById[inspectedTile.areaId]}
              </span>
              <span className="font-bold text-sky-200 tabular-nums">
                {state.areas[inspectedTile.areaId].name}（株価 {state.areas[inspectedTile.areaId].stockPrice}G）
              </span>
            </div>
          )}
          {inspectedTile.type === 'SHOP' && (
            <div className="space-y-1 text-slate-200">
              <div className="flex items-center gap-2 bg-slate-900/90 border border-white/20 rounded-lg px-2 py-1">
                <ShopBuildingSprite
                  tier={getShopBuildingTier(
                    inspectedTile.ownerId,
                    inspectedTile.shopValue ?? inspectedTile.basePrice ?? 250,
                    inspectedTile.basePrice ?? 250,
                  )}
                  roofColor={
                    inspectedTile.ownerId
                      ? state.players.find((p) => p.id === inspectedTile.ownerId)?.color ?? '#2563eb'
                      : '#92400e'
                  }
                  size={30}
                />
                <span className="font-dq text-[11px] font-black text-amber-200">
                  規模:{' '}
                  {getShopBuildingTierLabel(
                    getShopBuildingTier(
                      inspectedTile.ownerId,
                      inspectedTile.shopValue ?? inspectedTile.basePrice ?? 250,
                      inspectedTile.basePrice ?? 250,
                    ),
                  )}
                </span>
              </div>
              <div>
                店舗価格:{' '}
                <span className="font-dq font-bold text-white">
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
                  <span className="font-dq font-bold text-rose-400">
                    {getShopFee(state, inspectedTile, viewer?.cash ?? 1000, viewer ?? undefined)}G
                  </span>
                </div>
              )}
              {(inspectedTile.cursedTurns ?? 0) > 0 && (
                <div className="inline-flex items-center gap-1 text-purple-300 font-bold">
                  <Flame className="w-3.5 h-3.5" />
                  のろい状態（残り{inspectedTile.cursedTurns}ターン・通行料半減＆増資不可）
                </div>
              )}
              {inspectedTile.raidedMonsterTier && (
                <div className="inline-flex items-center gap-1 text-rose-300 font-bold">
                  <Skull className="w-3.5 h-3.5" />
                  魔物が駐留中（Tier {inspectedTile.raidedMonsterTier}）撃破または浄化まで買い物料0G！
                </div>
              )}
            </div>
          )}
          {inspectedTile.type === 'MONSTER' && (
            <div className="text-rose-200 flex items-center gap-2">
              <MonsterPixelSprite
                monsterId={
                  (inspectedTile.monsterTier ?? 1) >= 3
                    ? 'm_ancient_dragon'
                    : (inspectedTile.monsterTier ?? 1) === 2
                      ? 'm_crimson_gargoyle'
                      : 'm_slime_knight'
                }
                size={36}
              />
              <span>
                現在の目安: <strong className="font-dq text-[#fde68a]">敵Lv.{getScaledMonsterLevelDisplay(inspectedTile.monsterTier ?? 1, state)}</strong>（進行度に応じて敵も成長＆報酬UP）
              </span>
            </div>
          )}
          {inspectedTile.type === 'TREASURE' && (
            <div className="text-[#fde68a]">
              止まるとランダムで武器・防具・魔法・大金が手に入る宝箱マス！
            </div>
          )}
          {inspectedTile.type === 'WARP' && (
            <div className="text-sky-200">
              ピッタリ止まった時だけ「{state.tiles[inspectedTile.warpTargetId ?? '']?.name ?? '対となる扉'}」へワープします（通過時は素通り）。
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
