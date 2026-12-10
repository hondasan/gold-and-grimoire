import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  Building2,
  Dices,
  Flame,
  Gift,
  Heart,
  HelpCircle,
  Landmark,
  Navigation,
  Palmtree,
  Skull,
  Sparkles,
  Swords,
  TrendingUp,
} from 'lucide-react';
import {
  buildArcaneShopStructure3D,
  buildArmoryStructure3D,
  buildBankStructure3D,
  buildCasinoStructure3D,
  buildChanceStructure3D,
  buildHolidayStructure3D,
  buildMonsterStructure3D,
  buildShopStructure3D,
  buildStockStructure3D,
  buildTreasureStructure3D,
  buildVacantStructure3D,
  buildWarpStructure3D,
  FloatingItem,
  getCobbleRoadTexture,
} from './Board3DStructures';
import { BranchDirectionSummary, HighlightCategory } from './branchPreviewUtils';
import { getShopFee } from '../engine/economy';
import { calculateCombatPower, getScaledMonsterLevelDisplay } from '../engine/rpg';
import { GameState, SuitMark, TileState } from '../types/game';
import type { CameraMode, FloatingPopup } from './BoardView';
import { BossArtwork } from './BossArtwork';
import {
  CharacterPixelSprite,
  CoffinPixelSprite,
  getShopBuildingTier,
  MonsterPixelSprite,
} from './PixelSprites';

export type Board3DTiltPreset = 'TILT' | 'LOW' | 'HIGH';

interface Board3DViewProps {
  state: GameState;
  viewerPlayerId?: string | null;
  highlightedAreaId?: string | null;
  pinnedAreaId?: string | null;
  onTogglePinArea?: (areaId: string) => void;
  isMyPreRoll: boolean;
  onRollDice: () => void;
  canChooseBranch: boolean;
  onSelectBranchDirection: (nextTileId: string) => void;
  selectingTargetTile?: boolean;
  onSelectTargetTile?: (tileId: string) => void;
  onInspectTile: (tile: TileState) => void;
  floatingPopups: FloatingPopup[];
  cameraMode: CameraMode;
  onChangeCameraMode: (mode: CameraMode) => void;
  tiltPreset: Board3DTiltPreset;
  cameraCommand: { seq: number; kind: 'FIT' | 'FOCUS' | 'ZOOM_IN' | 'ZOOM_OUT' } | null;
  jumpTarget?: { seq: number; x: number; y: number } | null;
  viewportBoxRef?: React.RefObject<HTMLDivElement | null>;
  directionCandidateIds: string[];
  branchSummaries: BranchDirectionSummary[];
  branchFocusBox?: { minX: number; maxX: number; minY: number; maxY: number } | null;
  hoveredBranchTileId: string | null;
  onHoverBranchTile: (tileId: string | null) => void;
  onWebGLFallback?: () => void;
}

const WORLD_SCALE = 0.05;

// モジュール全体でマップ背景テクスチャをキャッシュし、再読込によるチラつきを完全根絶
const mapTextureCache = new Map<string, THREE.Texture>();
const sharedTexLoader = new THREE.TextureLoader();

const MARK_SYMBOL: Record<SuitMark, { sym: string; colorCls: string }> = {
  SPADE: { sym: '♠', colorCls: 'text-slate-100' },
  HEART: { sym: '♥', colorCls: 'text-rose-400' },
  DIAMOND: { sym: '♦', colorCls: 'text-sky-400' },
  CLUB: { sym: '♣', colorCls: 'text-emerald-400' },
};

const FACILITY_SHORT: Record<string, string> = {
  CHECKPOINT: '関所',
  TAX_OFFICE: '税務署',
  ARCANE_TOWER: '魔導塔',
  GUILD_BRANCH: 'ギルド',
};

const HIGHLIGHT_CATEGORY_CLS: Record<HighlightCategory, string> = {
  EMPTY_SHOP: 'border-emerald-400 text-emerald-200',
  HIGH_FEE: 'border-rose-400 text-rose-200',
  MISSING_MARK: 'border-amber-300 text-amber-200',
  BANK: 'border-sky-400 text-sky-200',
  OTHER: 'border-slate-400 text-slate-200',
};

function boardToWorld(x: number, y: number, w: number, h: number): [number, number] {
  return [(x - w / 2) * WORLD_SCALE, (y - h / 2) * WORLD_SCALE];
}

function getTileBaseHex(tile: TileState, ownerColor?: string, areaColor?: string): string {
  if (tile.type === 'SHOP' && areaColor) return areaColor;
  if (ownerColor) return ownerColor;
  if (areaColor) return areaColor;
  switch (tile.type) {
    case 'BANK':
      return '#f59e0b';
    case 'MARK':
      return '#e2e8f0';
    case 'CHANCE':
      return '#f59e0b';
    case 'STOCK':
      return '#10b981';
    case 'CASINO':
      return '#c026d3';
    case 'MONSTER':
      return '#dc2626';
    case 'ARMORY':
      return '#475569';
    case 'ARCANE_SHOP':
      return '#6d28d9';
    case 'WARP':
      return tile.warpColor ?? '#0284c7';
    case 'HOLIDAY':
      return '#4f46e5';
    case 'TREASURE':
      return '#ca8a04';
    case 'VACANT':
      return '#78716c';
    default:
      return '#94a3b8';
  }
}

function getPitchRad(preset: Board3DTiltPreset): number {
  if (preset === 'LOW') return (35 * Math.PI) / 180;
  if (preset === 'HIGH') return (68 * Math.PI) / 180;
  return (48 * Math.PI) / 180;
}

function disposeGroupHierarchy(group: THREE.Object3D) {
  while (group.children.length > 0) {
    const child = group.children[0];
    group.remove(child);
    child.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (mesh.geometry) mesh.geometry.dispose();
      if (mesh.material) {
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        mats.forEach((m) => {
          // mapTextureCache・共有プロシージャルテクスチャは破棄しない
          const std = m as THREE.MeshStandardMaterial;
          if (std.map) {
            let isShared = Boolean(std.map.userData?.shared);
            if (!isShared && mapTextureCache.size > 0) {
              mapTextureCache.forEach((cached) => {
                if (cached === std.map) isShared = true;
              });
            }
            if (!isShared) std.map.dispose();
          }
          if (std.emissiveMap && !std.emissiveMap.userData?.shared) {
            std.emissiveMap.dispose();
          }
          m.dispose();
        });
      }
    });
  }
}

/** 決定論的疑似乱数（環境木・岩配置用） */
function seededRand(seed: number): () => number {
  let s = seed | 0 || 12345;
  return () => {
    s = (s * 1664525 + 1013904223) | 0;
    return ((s >>> 0) % 10000) / 10000;
  };
}

/** 3D トランプマーク造形（♥ ♦ ♠ ♣）を生成 */
function createSuitMark3D(mark: SuitMark): { root: THREE.Group; spinner: THREE.Group } {
  const root = new THREE.Group();

  // 大理石＆金縁の台座
  const marble = new THREE.Mesh(
    new THREE.CylinderGeometry(1.15, 1.32, 0.34, 16),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35, metalness: 0.1 }),
  );
  marble.position.y = 0.17;
  marble.castShadow = true;
  const goldRim = new THREE.Mesh(
    new THREE.TorusGeometry(1.18, 0.08, 8, 24),
    new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.25, metalness: 0.8 }),
  );
  goldRim.rotation.x = Math.PI / 2;
  goldRim.position.y = 0.33;
  root.add(marble, goldRim);

  const spinner = new THREE.Group();
  spinner.position.y = 1.48;

  const shape = new THREE.Shape();
  let mainColor = 0xf43f5e;
  let emissiveColor = 0x881337;

  if (mark === 'HEART') {
    mainColor = 0xf43f5e;
    emissiveColor = 0x9f1239;
    shape.moveTo(0, -0.75);
    shape.bezierCurveTo(0.95, -0.22, 1.02, 0.65, 0.45, 0.82);
    shape.bezierCurveTo(0.15, 0.9, 0.02, 0.68, 0, 0.5);
    shape.bezierCurveTo(-0.02, 0.68, -0.15, 0.9, -0.45, 0.82);
    shape.bezierCurveTo(-1.02, 0.65, -0.95, -0.22, 0, -0.75);
  } else if (mark === 'DIAMOND') {
    mainColor = 0x38bdf8;
    emissiveColor = 0x0369a1;
    shape.moveTo(0, 0.92);
    shape.lineTo(0.72, 0);
    shape.lineTo(0, -0.92);
    shape.lineTo(-0.72, 0);
    shape.closePath();
  } else if (mark === 'SPADE') {
    mainColor = 0x1e293b;
    emissiveColor = 0x0f172a;
    shape.moveTo(0, 0.92);
    shape.bezierCurveTo(0.9, 0.32, 0.98, -0.42, 0.38, -0.5);
    shape.bezierCurveTo(0.16, -0.52, 0.1, -0.35, 0.08, -0.25);
    shape.lineTo(0.32, -0.82);
    shape.lineTo(-0.32, -0.82);
    shape.lineTo(-0.08, -0.25);
    shape.bezierCurveTo(-0.1, -0.35, -0.16, -0.52, -0.38, -0.5);
    shape.bezierCurveTo(-0.98, -0.42, -0.9, 0.32, 0, 0.92);
  } else {
    // CLUB
    mainColor = 0x10b981;
    emissiveColor = 0x047857;
    // 3枚の葉を立体球＋茎で表現するグループ
    const clubMat = new THREE.MeshStandardMaterial({
      color: mainColor,
      emissive: emissiveColor,
      emissiveIntensity: 0.35,
      roughness: 0.28,
      metalness: 0.25,
    });
    const lobeGeo = new THREE.SphereGeometry(0.42, 14, 12);
    const topLobe = new THREE.Mesh(lobeGeo, clubMat);
    topLobe.position.set(0, 0.44, 0);
    topLobe.castShadow = true;
    const leftLobe = new THREE.Mesh(lobeGeo, clubMat);
    leftLobe.position.set(-0.42, -0.12, 0);
    leftLobe.castShadow = true;
    const rightLobe = new THREE.Mesh(lobeGeo, clubMat);
    rightLobe.position.set(0.42, -0.12, 0);
    rightLobe.castShadow = true;
    const stem = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.72, 8), clubMat);
    stem.position.set(0, -0.48, 0);
    spinner.add(topLobe, leftLobe, rightLobe, stem);
  }

  if (mark !== 'CLUB') {
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.34,
      bevelEnabled: true,
      bevelThickness: 0.1,
      bevelSize: 0.08,
      bevelSegments: 3,
    });
    geo.center();
    const mat = new THREE.MeshStandardMaterial({
      color: mainColor,
      emissive: emissiveColor,
      emissiveIntensity: 0.35,
      roughness: 0.25,
      metalness: mark === 'SPADE' ? 0.65 : 0.25,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = true;
    spinner.add(mesh);

    if (mark === 'SPADE') {
      // スペードは暗い盤面でも映えるよう金縁ハローを追加
      const halo = new THREE.Mesh(
        new THREE.TorusGeometry(0.95, 0.06, 8, 24),
        new THREE.MeshStandardMaterial({
          color: 0xfacc15,
          emissive: 0xca8a04,
          emissiveIntensity: 0.4,
          metalness: 0.85,
          roughness: 0.2,
        }),
      );
      spinner.add(halo);
    }
  }

  root.add(spinner);
  return { root, spinner };
}

/** エリアの地名・株価看板を地面直貼り用 CanvasTexture + 水平3Dプレートとして生成 */
function createAreaGroundPlate3D(params: {
  areaId: string;
  tag: string;
  name: string;
  stockPrice: number;
  areaColor: string;
  monopolyName: string | null;
  highlighted: boolean;
}): THREE.Mesh {
  const { areaId, tag, name, stockPrice, areaColor, monopolyName, highlighted } = params;
  const cw = monopolyName ? 620 : 512;
  const ch = 128;
  const canvas = document.createElement('canvas');
  canvas.width = cw;
  canvas.height = ch;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.clearRect(0, 0, cw, ch);

    const pad = 6;
    const rw = cw - pad * 2;
    const rh = ch - pad * 2;
    const r = 22;

    const drawRoundRect = (x: number, y: number, w: number, h: number, rad: number) => {
      ctx.beginPath();
      ctx.moveTo(x + rad, y);
      ctx.lineTo(x + w - rad, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
      ctx.lineTo(x + w, y + h - rad);
      ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
      ctx.lineTo(x + rad, y + h);
      ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
      ctx.lineTo(x, y + rad);
      ctx.quadraticCurveTo(x, y, x + rad, y);
      ctx.closePath();
    };

    // 背景と外枠
    drawRoundRect(pad, pad, rw, rh, r);
    ctx.fillStyle = 'rgba(11, 17, 32, 0.94)';
    ctx.fill();
    ctx.lineWidth = highlighted ? 8 : 5;
    ctx.strokeStyle = highlighted ? '#d4af37' : 'rgba(248, 250, 252, 0.85)';
    ctx.stroke();

    // 左端のエリアカラー帯
    ctx.save();
    drawRoundRect(pad + 3, pad + 3, rw - 6, rh - 6, r - 3);
    ctx.clip();
    ctx.fillStyle = areaColor;
    ctx.fillRect(pad + 3, pad + 3, 18, rh - 6);
    ctx.restore();

    // [A] エリアタグバッジ
    const tagX = 36;
    const tagY = 24;
    const tagW = 64;
    const tagH = 80;
    drawRoundRect(tagX, tagY, tagW, tagH, 14);
    ctx.fillStyle = '#1e293b';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#d4af37';
    ctx.stroke();

    ctx.fillStyle = '#fde68a';
    ctx.font = '900 46px "Noto Sans JP", "Hiragino Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(tag, tagX + tagW / 2, tagY + tagH / 2 + 2);

    // 株価テキストの右端基準位置を計算
    const priceText = `${stockPrice}G`;
    ctx.font = '900 44px "DotGothic16", "Noto Sans JP", sans-serif';
    const priceW = Math.min(165, Math.ceil(ctx.measureText(priceText).width));

    let monoBoxW = 0;
    if (monopolyName) {
      monoBoxW = 128;
      const mx = cw - 20 - monoBoxW;
      const my = 28;
      const mh = 72;
      drawRoundRect(mx, my, monoBoxW, mh, 14);
      ctx.fillStyle = '#fbbf24';
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.font = '900 32px "Noto Sans JP", "Hiragino Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`★${monopolyName}`, mx + monoBoxW / 2, my + mh / 2 + 1, monoBoxW - 12);
    }

    const priceRightX = cw - 24 - (monopolyName ? monoBoxW + 14 : 0);
    ctx.fillStyle = '#fde68a';
    ctx.font = '900 44px "DotGothic16", "Noto Sans JP", sans-serif';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText(priceText, priceRightX, ch / 2 + 2, 175);

    // エリア名（中央左寄せ、株価に被らないよう最大幅制限）
    const nameX = tagX + tagW + 18;
    const nameMaxW = Math.max(80, priceRightX - priceW - nameX - 18);
    ctx.fillStyle = '#f8fafc';
    ctx.font = '900 42px "Noto Sans JP", "Hiragino Sans", sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(name, nameX, ch / 2 + 2, nameMaxW);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;

  const plateW = monopolyName ? 8.8 : 7.3;
  const plateH = 1.85;
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(plateW, plateH),
    new THREE.MeshBasicMaterial({
      map: tex,
      transparent: true,
      opacity: 0.96,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    }),
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.renderOrder = 2;
  mesh.userData = { areaId };
  return mesh;
}

export const Board3DView: React.FC<Board3DViewProps> = ({
  state,
  viewerPlayerId,
  highlightedAreaId,
  pinnedAreaId,
  onTogglePinArea,
  isMyPreRoll,
  onRollDice,
  canChooseBranch,
  onSelectBranchDirection,
  selectingTargetTile,
  onSelectTargetTile,
  onInspectTile,
  floatingPopups,
  cameraMode,
  onChangeCameraMode,
  tiltPreset,
  cameraCommand,
  jumpTarget,
  viewportBoxRef,
  directionCandidateIds,
  branchSummaries,
  branchFocusBox = null,
  hoveredBranchTileId,
  onHoverBranchTile,
  onWebGLFallback,
}) => {
  const hostRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [hoppingPlayerId, setHoppingPlayerId] = useState<string | null>(null);
  const prevPositionsRef = useRef<Record<string, string>>({});

  const W = state.canvasWidth || 1200;
  const H = state.canvasHeight || 780;
  const worldW = W * WORLD_SCALE;
  const worldH = H * WORLD_SCALE;
  const isLargeMap = state.tileOrder.length >= 34;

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
        : { w: 96, h: 70 };

  const areaTagById = useMemo(() => {
    const map: Record<string, string> = {};
    state.areaOrder.forEach((aid, idx) => {
      map[aid] = String.fromCharCode(65 + idx);
    });
    return map;
  }, [state.areaOrder]);

  const playersByTile = useMemo(() => {
    const map: Record<string, typeof state.players> = {};
    for (const p of state.players) {
      if (p.isEliminated) continue;
      if (!map[p.positionTileId]) map[p.positionTileId] = [];
      map[p.positionTileId].push(p);
    }
    return map;
  }, [state.players]);

  const branchMeta = useMemo(() => {
    const landingMap = new Map<
      string,
      {
        badges: string;
        primaryNextTileId: string;
        primaryHex: string;
        labels: string[];
        highlightCategory: HighlightCategory;
        isHovered: boolean;
      }
    >();
    const dirColorMap = new Map<string, BranchDirectionSummary['color']>();
    const allTargets = new Set<string>();

    branchSummaries.forEach((bs) => {
      dirColorMap.set(bs.nextTileId, bs.color);
      const isDirHovered = hoveredBranchTileId === bs.nextTileId;
      bs.landings.forEach((l) => {
        allTargets.add(l.targetTileId);
        const existing = landingMap.get(l.targetTileId);
        if (!existing) {
          landingMap.set(l.targetTileId, {
            badges: bs.color.badge,
            primaryNextTileId: bs.nextTileId,
            primaryHex: bs.color.hex,
            labels: [l.shortLabel],
            highlightCategory: l.highlightCategory,
            isHovered: isDirHovered,
          });
        } else {
          if (!existing.badges.includes(bs.color.badge)) {
            existing.badges += bs.color.badge;
          }
          if (!existing.labels.includes(l.shortLabel)) {
            existing.labels.push(l.shortLabel);
          }
          if (isDirHovered) {
            existing.isHovered = true;
            existing.primaryHex = bs.color.hex;
            existing.primaryNextTileId = bs.nextTileId;
          }
        }
      });
    });

    const routeSig = canChooseBranch
      ? `${currentPlayer?.positionTileId ?? ''}|${state.stepMove?.remainingSteps ?? 0}|${branchSummaries
          .map((b) => `${b.nextTileId}:${b.targetTileIds.join(',')}`)
          .join(';')}`
      : '';

    return { landingMap, dirColorMap, allTargets, routeSig };
  }, [canChooseBranch, branchSummaries, hoveredBranchTileId, currentPlayer?.positionTileId, state.stepMove?.remainingSteps]);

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

  // Camera state stored in refs for zero-React-render 60fps animation & projection
  const camCurrentRef = useRef({ tx: 0, tz: 0, dist: 50, pitch: getPitchRad(tiltPreset) });
  const camTargetRef = useRef({ tx: 0, tz: 0, dist: 50, pitch: getPitchRad(tiltPreset) });

  const sceneCtxRef = useRef<{
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    renderer: THREE.WebGLRenderer;
    staticWorldGroup: THREE.Group;
    tileBuildingsGroup: THREE.Group;
    highlightRingGroup: THREE.Group;
    boss3DGroup: THREE.Group;
    branchRouteGroup: THREE.Group;
    areaPlatesGroup: THREE.Group;
    tileBuildingMap: Map<
      string,
      { group: THREE.Group; sig: string; spinners: THREE.Object3D[]; floaters: FloatingItem[] }
    >;
    areaPlateMap: Map<string, { mesh: THREE.Mesh; sig: string }>;
    highlightRingMap: Map<string, THREE.Mesh>;
    branchDirVisuals: Map<
      string,
      {
        tubeMats: THREE.MeshBasicMaterial[];
        ringMats: THREE.MeshBasicMaterial[];
        beaconMats: THREE.MeshBasicMaterial[];
        beacons: THREE.Object3D[];
        rings: THREE.Object3D[];
      }
    >;
    tileHitMeshes: THREE.Mesh[];
    markSpinners: THREE.Object3D[];
    bossSpinners: THREE.Object3D[];
    clouds: { mesh: THREE.Object3D; speed: number; minX: number; maxX: number }[];
    oceanGeo: THREE.PlaneGeometry | null;
    oceanBaseY: Float32Array | null;
    bossSig: string;
    branchRouteSig: string;
  } | null>(null);

  const tileElRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const playerElRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const dirElRefs = useRef<Record<string, HTMLElement | null>>({});
  const popupElRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const stateRef = useRef(state);
  stateRef.current = state;
  const worldDimRef = useRef({ W, H, worldW, worldH });
  worldDimRef.current = { W, H, worldW, worldH };
  const highlightedAreaIdRef = useRef<string | null>(highlightedAreaId ?? null);
  highlightedAreaIdRef.current = highlightedAreaId ?? null;

  const computeFitDistance = () => {
    const el = hostRef.current;
    const cw = el?.clientWidth || 1000;
    const ch = el?.clientHeight || 680;
    const aspect = cw / Math.max(1, ch);
    const neededSpan = Math.max(worldW / Math.max(0.7, aspect), worldH) * 0.94;
    return Math.max(28, Math.min(82, neededSpan));
  };

  useEffect(() => {
    camTargetRef.current.pitch = getPitchRad(tiltPreset);
  }, [tiltPreset]);

  // カメラモード反応：分岐時は候補全体を見渡す引きカメラへ自動調整、通常はOVERVIEW/FOLLOWを優先
  useEffect(() => {
    if (canChooseBranch && branchFocusBox && cameraMode !== 'OVERVIEW') {
      const cx = (branchFocusBox.minX + branchFocusBox.maxX) / 2;
      const cy = (branchFocusBox.minY + branchFocusBox.maxY) / 2;
      const [wx, wz] = boardToWorld(cx, cy, W, H);
      const el = hostRef.current;
      const cw = el?.clientWidth || 1000;
      const ch = el?.clientHeight || 680;
      const aspect = cw / Math.max(1, ch);
      const spanX = Math.max(12, (branchFocusBox.maxX - branchFocusBox.minX + 220) * WORLD_SCALE);
      const spanZ = Math.max(12, (branchFocusBox.maxY - branchFocusBox.minY + 220) * WORLD_SCALE);
      const neededDist = Math.max(spanX / Math.max(0.7, aspect), spanZ) * 1.15;
      camTargetRef.current.tx = wx;
      camTargetRef.current.tz = wz;
      camTargetRef.current.dist = Math.max(30, Math.min(78, neededDist));
      return;
    }
    if (cameraMode === 'OVERVIEW') {
      camTargetRef.current.tx = 0;
      camTargetRef.current.tz = 0;
      camTargetRef.current.dist = computeFitDistance();
      return;
    }
    if (cameraMode === 'FOLLOW' && currentPlayer) {
      const t = state.tiles[currentPlayer.positionTileId];
      if (!t) return;
      const [wx, wz] = boardToWorld(t.x, t.y, W, H);
      camTargetRef.current.tx = wx;
      camTargetRef.current.tz = wz;
      camTargetRef.current.dist = isLargeMap ? 32 : 28;
    }
  }, [
    canChooseBranch,
    branchFocusBox,
    cameraMode,
    currentPlayer?.id,
    currentPlayer?.positionTileId,
    W,
    H,
    isLargeMap,
  ]);

  // 株価ティッカーでエリアをピン留めした際、3Dカメラを該当エリアへフォーカス移動
  useEffect(() => {
    if (!pinnedAreaId) return;
    const area = state.areas[pinnedAreaId];
    if (!area || area.tileIds.length === 0) return;
    const areaTiles = area.tileIds.map((id) => state.tiles[id]).filter(Boolean);
    if (areaTiles.length === 0) return;
    const avgX = areaTiles.reduce((s, t) => s + t.x, 0) / areaTiles.length;
    const avgY = areaTiles.reduce((s, t) => s + t.y, 0) / areaTiles.length;
    const [wx, wz] = boardToWorld(avgX, avgY, W, H);
    camTargetRef.current.tx = wx;
    camTargetRef.current.tz = wz;
    if (camTargetRef.current.dist > 44) {
      camTargetRef.current.dist = isLargeMap ? 34 : 30;
    }
    onChangeCameraMode('FREE');
  }, [pinnedAreaId, W, H, isLargeMap]);

  // ミニマップクリックによる指定座標ジャンプ
  useEffect(() => {
    if (!jumpTarget) return;
    const [wx, wz] = boardToWorld(jumpTarget.x, jumpTarget.y, W, H);
    camTargetRef.current.tx = wx;
    camTargetRef.current.tz = wz;
    if (camTargetRef.current.dist > 46) {
      camTargetRef.current.dist = isLargeMap ? 34 : 30;
    }
  }, [jumpTarget, W, H, isLargeMap]);

  // ズーム+/-や全体ボタンなどの明示コマンド
  useEffect(() => {
    if (!cameraCommand) return;
    if (cameraCommand.kind === 'FIT') {
      camTargetRef.current.tx = 0;
      camTargetRef.current.tz = 0;
      camTargetRef.current.dist = computeFitDistance();
    } else if (cameraCommand.kind === 'FOCUS' && currentPlayer) {
      const t = state.tiles[currentPlayer.positionTileId];
      if (t) {
        const [wx, wz] = boardToWorld(t.x, t.y, W, H);
        camTargetRef.current.tx = wx;
        camTargetRef.current.tz = wz;
        camTargetRef.current.dist = isLargeMap ? 32 : 28;
      }
    } else if (cameraCommand.kind === 'ZOOM_IN') {
      camTargetRef.current.dist = Math.max(18, camTargetRef.current.dist * 0.82);
    } else if (cameraCommand.kind === 'ZOOM_OUT') {
      camTargetRef.current.dist = Math.min(88, camTargetRef.current.dist * 1.2);
    }
  }, [cameraCommand]);

  // Three.js WebGLRenderer ＆ 60fpsアニメーション・投影ループ（マウント時1回のみ初期化）
  useEffect(() => {
    const container = hostRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: true,
        powerPreference: 'high-performance',
      });
    } catch {
      onWebGLFallback?.();
      return;
    }

    const onContextLost = (e: Event) => {
      e.preventDefault();
      onWebGLFallback?.();
    };
    canvas.addEventListener('webglcontextlost', onContextLost);

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0b1630);
    scene.fog = new THREE.FogExp2(0x0b1630, 0.0042);

    const cw = Math.max(1, container.clientWidth);
    const ch = Math.max(1, container.clientHeight);
    const camera = new THREE.PerspectiveCamera(42, cw / ch, 2.0, 260);
    renderer.setSize(cw, ch, false);

    // HD-2D ジオラマ風ライティング
    const hemi = new THREE.HemisphereLight(0xe0f2fe, 0x1e293b, 1.25);
    scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xfff6dd, 1.75);
    sun.position.set(26, 52, 30);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.near = 6;
    sun.shadow.camera.far = 150;
    sun.shadow.camera.left = -48;
    sun.shadow.camera.right = 48;
    sun.shadow.camera.top = 48;
    sun.shadow.camera.bottom = -48;
    sun.shadow.bias = -0.0008;
    scene.add(sun);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.65);
    rimLight.position.set(-30, 22, -26);
    scene.add(rimLight);

    const staticWorldGroup = new THREE.Group();
    const tileBuildingsGroup = new THREE.Group();
    const highlightRingGroup = new THREE.Group();
    const boss3DGroup = new THREE.Group();
    const branchRouteGroup = new THREE.Group();
    const areaPlatesGroup = new THREE.Group();
    scene.add(
      staticWorldGroup,
      tileBuildingsGroup,
      highlightRingGroup,
      boss3DGroup,
      branchRouteGroup,
      areaPlatesGroup,
    );

    sceneCtxRef.current = {
      scene,
      camera,
      renderer,
      staticWorldGroup,
      tileBuildingsGroup,
      highlightRingGroup,
      boss3DGroup,
      branchRouteGroup,
      areaPlatesGroup,
      tileBuildingMap: new Map(),
      areaPlateMap: new Map(),
      highlightRingMap: new Map(),
      branchDirVisuals: new Map(),
      tileHitMeshes: [],
      markSpinners: [],
      bossSpinners: [],
      clouds: [],
      oceanGeo: null,
      oceanBaseY: null,
      bossSig: '',
      branchRouteSig: '',
    };

    const fitD = computeFitDistance();
    camCurrentRef.current.dist = fitD;
    camTargetRef.current.dist = fitD;

    let lastW = cw;
    let lastH = ch;
    let resizeRafId = 0;
    const applyResize = () => {
      resizeRafId = 0;
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      if (w === lastW && h === lastH) return;
      lastW = w;
      lastH = h;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
      // setSize 直後の1フレーム暗転（黒フラッシュ）を完全に防止
      renderer.render(scene, camera);
    };
    const scheduleResize = () => {
      if (resizeRafId === 0) {
        resizeRafId = window.requestAnimationFrame(applyResize);
      }
    };
    const ro = new ResizeObserver(scheduleResize);
    ro.observe(container);

    const projVec = new THREE.Vector3();
    const tmpVec = new THREE.Vector3();
    let rafId = 0;
    let timeSec = 0;

    const animate = () => {
      rafId = window.requestAnimationFrame(animate);
      timeSec += 0.016;
      const ctx = sceneCtxRef.current;
      if (!ctx) return;

      const cur = camCurrentRef.current;
      const tgt = camTargetRef.current;
      cur.tx += (tgt.tx - cur.tx) * 0.14;
      cur.tz += (tgt.tz - cur.tz) * 0.14;
      cur.dist += (tgt.dist - cur.dist) * 0.14;
      cur.pitch += (tgt.pitch - cur.pitch) * 0.14;

      const camY = cur.dist * Math.sin(cur.pitch);
      const camZ = cur.tz + cur.dist * Math.cos(cur.pitch);
      camera.position.set(cur.tx, camY, camZ);
      camera.lookAt(cur.tx, 0.4, cur.tz);
      camera.updateMatrixWorld();

      // 60fps環境アニメ（海波・雲・建物回転/浮遊・トランプマーク・ボス魔法陣）
      ctx.tileBuildingMap.forEach((entry) => {
        for (const s of entry.spinners) {
          s.rotation.y += 0.02;
        }
        for (const f of entry.floaters) {
          f.obj.position.y = f.baseY + Math.sin(timeSec * f.speed + (f.phase ?? 0)) * f.amp;
        }
      });
      ctx.markSpinners.forEach((m, idx) => {
        m.rotation.y += 0.018;
        m.position.y = 1.48 + Math.sin(timeSec * 2.4 + idx * 1.1) * 0.14;
      });
      ctx.bossSpinners.forEach((b, idx) => {
        b.rotation.z += idx % 2 === 0 ? 0.015 : -0.022;
      });
      for (const c of ctx.clouds) {
        c.mesh.position.x += c.speed;
        if (c.mesh.position.x > c.maxX) c.mesh.position.x = c.minX;
      }
      if (ctx.oceanGeo && ctx.oceanBaseY) {
        const posAttr = ctx.oceanGeo.attributes.position as THREE.BufferAttribute;
        for (let i = 0; i < posAttr.count; i++) {
          const ox = posAttr.getX(i);
          const oz = posAttr.getY(i);
          posAttr.setZ(i, ctx.oceanBaseY[i] + Math.sin(ox * 0.18 + timeSec * 1.6) * 0.16 + Math.cos(oz * 0.22 + timeSec * 1.3) * 0.14);
        }
        posAttr.needsUpdate = true;
      }

      renderer.render(scene, camera);

      // 2Dビルボードスプライト・ラベル投影（DOMスタイル直接更新でReact再レンダーゼロ）
      const vw = container.clientWidth;
      const vh = container.clientHeight;
      const st = stateRef.current;
      const dim = worldDimRef.current;

      // ミニマップ用カメラ視野枠を同期更新
      if (viewportBoxRef?.current) {
        const halfHWorld = cur.dist * Math.tan((42 * Math.PI) / 360) * 1.05;
        const halfWWorld = halfHWorld * (vw / Math.max(1, vh));
        const cxBoard = cur.tx / WORLD_SCALE + dim.W / 2;
        const cyBoard = cur.tz / WORLD_SCALE + dim.H / 2;
        const vwBoard = (halfWWorld * 2) / WORLD_SCALE;
        const vhBoard = (halfHWorld * 2) / WORLD_SCALE;
        const leftPct = Math.max(0, Math.min(100, ((cxBoard - vwBoard / 2) / dim.W) * 100));
        const topPct = Math.max(0, Math.min(100, ((cyBoard - vhBoard / 2) / dim.H) * 100));
        const wPct = Math.max(8, Math.min(100, (vwBoard / dim.W) * 100));
        const hPct = Math.max(8, Math.min(100, (vhBoard / dim.H) * 100));
        viewportBoxRef.current.style.left = `${leftPct.toFixed(1)}%`;
        viewportBoxRef.current.style.top = `${topPct.toFixed(1)}%`;
        viewportBoxRef.current.style.width = `${wPct.toFixed(1)}%`;
        viewportBoxRef.current.style.height = `${hPct.toFixed(1)}%`;
      }

      const projectPoint = (wx: number, wy: number, wz: number) => {
        tmpVec.set(wx, wy, wz);
        projVec.copy(tmpVec).project(camera);
        const sx = (projVec.x * 0.5 + 0.5) * vw;
        const sy = (-projVec.y * 0.5 + 0.5) * vh;
        const camDist = camera.position.distanceTo(tmpVec);
        const sc = Math.max(0.62, Math.min(1.22, 36 / Math.max(12, camDist)));
        const visible =
          projVec.z >= -1 &&
          projVec.z <= 1 &&
          sx > -140 &&
          sx < vw + 140 &&
          sy > -140 &&
          sy < vh + 140;
        return { sx, sy, sc, visible };
      };

      const hiAreaId = highlightedAreaIdRef.current;

      for (const tid of st.tileOrder) {
        const el = tileElRefs.current[tid];
        if (!el) continue;
        const t = st.tiles[tid];
        if (!t) continue;
        const [wx, wz] = boardToWorld(t.x, t.y, dim.W, dim.H);
        const yOffset = t.type === 'MARK' ? 0.85 : 0.6;
        const { sx, sy, sc, visible } = projectPoint(wx, yOffset, wz);
        if (!visible) {
          el.style.opacity = '0';
          el.style.visibility = 'hidden';
          el.style.pointerEvents = 'none';
        } else {
          el.style.visibility = 'visible';
          el.style.opacity = !hiAreaId || t.areaId === hiAreaId ? '1' : '0.45';
          el.style.pointerEvents = '';
          el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -50%) scale(${sc.toFixed(3)})`;
        }
      }

      const pBuckets: Record<string, string[]> = {};
      for (const p of st.players) {
        if (p.isEliminated) continue;
        (pBuckets[p.positionTileId] ??= []).push(p.id);
      }
      for (const p of st.players) {
        const el = playerElRefs.current[p.id];
        if (!el) continue;
        if (p.isEliminated) {
          el.style.opacity = '0';
          el.style.visibility = 'hidden';
          continue;
        }
        const t = st.tiles[p.positionTileId];
        if (!t) continue;
        const sibs = pBuckets[p.positionTileId] ?? [p.id];
        const sibIdx = sibs.indexOf(p.id);
        const offsetWorldX = sibs.length === 1 ? 0 : (sibIdx - (sibs.length - 1) / 2) * 1.45;
        const offsetWorldZ = sibs.length > 2 && sibIdx % 2 === 1 ? 0.65 : 0;
        const [wx, wz] = boardToWorld(t.x, t.y, dim.W, dim.H);
        const { sx, sy, sc, visible } = projectPoint(wx + offsetWorldX, 1.4, wz + offsetWorldZ);
        if (!visible) {
          el.style.opacity = '0';
          el.style.visibility = 'hidden';
        } else {
          el.style.visibility = 'visible';
          el.style.opacity = '1';
          el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -75%) scale(${Math.max(0.76, sc).toFixed(3)})`;
        }
      }

      const activeP = st.players[st.currentPlayerIndex];
      const curTile = activeP ? st.tiles[activeP.positionTileId] : null;
      if (curTile) {
        for (const [nid, el] of Object.entries(dirElRefs.current)) {
          if (!el) continue;
          const nt = st.tiles[nid];
          if (!nt) continue;
          const [cx, cz] = boardToWorld(curTile.x, curTile.y, dim.W, dim.H);
          const [nx, nz] = boardToWorld(nt.x, nt.y, dim.W, dim.H);
          const dx = nx - cx;
          const dz = nz - cz;
          const len = Math.max(0.1, Math.hypot(dx, dz));
          const { sx, sy, sc, visible } = projectPoint(cx + (dx / len) * 2.8, 1.2, cz + (dz / len) * 2.8);
          if (!visible) {
            el.style.opacity = '0';
            el.style.visibility = 'hidden';
          } else {
            el.style.visibility = 'visible';
            el.style.opacity = '1';
            el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -50%) scale(${sc.toFixed(3)})`;
          }
        }
      }

      for (const el of Object.values(popupElRefs.current)) {
        if (!el) continue;
        const tid = el.dataset.tileid;
        if (!tid) continue;
        const t = st.tiles[tid];
        if (!t) continue;
        const [wx, wz] = boardToWorld(t.x, t.y, dim.W, dim.H);
        const { sx, sy, visible } = projectPoint(wx, 2.85, wz);
        if (visible) {
          el.style.visibility = 'visible';
          el.style.opacity = '1';
          el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -100%)`;
        } else {
          el.style.visibility = 'hidden';
          el.style.opacity = '0';
        }
      }
    };
    rafId = window.requestAnimationFrame(animate);

    return () => {
      window.cancelAnimationFrame(rafId);
      if (resizeRafId !== 0) window.cancelAnimationFrame(resizeRafId);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      ro.disconnect();
      disposeGroupHierarchy(staticWorldGroup);
      disposeGroupHierarchy(tileBuildingsGroup);
      disposeGroupHierarchy(highlightRingGroup);
      disposeGroupHierarchy(boss3DGroup);
      disposeGroupHierarchy(branchRouteGroup);
      disposeGroupHierarchy(areaPlatesGroup);
      renderer.dispose();
      sceneCtxRef.current = null;
    };
  }, []);

  // 1. 静的ワールド構築（マップID・盤面サイズ変更時のみ実行 → ゼロちらつき）
  useEffect(() => {
    const ctx = sceneCtxRef.current;
    if (!ctx) return;

    disposeGroupHierarchy(ctx.staticWorldGroup);
    disposeGroupHierarchy(ctx.tileBuildingsGroup);
    disposeGroupHierarchy(ctx.highlightRingGroup);
    disposeGroupHierarchy(ctx.branchRouteGroup);
    disposeGroupHierarchy(ctx.areaPlatesGroup);
    ctx.tileBuildingMap.clear();
    ctx.areaPlateMap.clear();
    ctx.highlightRingMap.clear();
    ctx.branchDirVisuals.clear();
    ctx.branchRouteSig = '';
    ctx.tileHitMeshes = [];
    ctx.markSpinners = [];
    ctx.clouds = [];
    ctx.oceanGeo = null;
    ctx.oceanBaseY = null;

    const g = ctx.staticWorldGroup;

    // A) 周囲の揺らぐファンタジー大海
    const oceanGeo = new THREE.PlaneGeometry(worldW * 3.1, worldH * 3.1, 30, 22);
    const posAttr = oceanGeo.attributes.position as THREE.BufferAttribute;
    const baseY = new Float32Array(posAttr.count);
    for (let i = 0; i < posAttr.count; i++) baseY[i] = posAttr.getZ(i);
    ctx.oceanGeo = oceanGeo;
    ctx.oceanBaseY = baseY;

    const ocean = new THREE.Mesh(
      oceanGeo,
      new THREE.MeshStandardMaterial({
        color: 0x0e4f78,
        roughness: 0.25,
        metalness: 0.35,
        transparent: true,
        opacity: 0.88,
      }),
    );
    ocean.rotation.x = -Math.PI / 2;
    ocean.position.y = -1.65;
    g.add(ocean);

    // B) 多層クリフ島土台（深層岩盤 ＋ 苔縁 ＋ 金装飾リム）
    const rockBase = new THREE.Mesh(
      new THREE.BoxGeometry(worldW + 4.8, 2.4, worldH + 4.8),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85, metalness: 0.15 }),
    );
    rockBase.position.y = -1.24;
    rockBase.receiveShadow = true;

    const mossDeck = new THREE.Mesh(
      new THREE.BoxGeometry(worldW + 2.2, 0.32, worldH + 2.2),
      new THREE.MeshStandardMaterial({ color: 0x14532d, roughness: 0.85, metalness: 0.05 }),
    );
    mossDeck.position.y = -0.17;
    mossDeck.receiveShadow = true;

    const goldTrim = new THREE.Mesh(
      new THREE.BoxGeometry(worldW + 5.2, 0.36, worldH + 5.2),
      new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.32, metalness: 0.75 }),
    );
    goldTrim.position.y = -0.22;
    g.add(rockBase, mossDeck, goldTrim);

    // C) キャッシュ済みマップ背景プレーン
    const groundMat = new THREE.MeshStandardMaterial({
      color: 0x1e3a2f,
      roughness: 0.9,
      metalness: 0.04,
    });
    const mapUrl = `${import.meta.env.BASE_URL}assets/maps/${state.mapId}.jpg`;
    const cachedTex = mapTextureCache.get(state.mapId);
    if (cachedTex) {
      groundMat.map = cachedTex;
      groundMat.color.setHex(0xffffff);
      groundMat.needsUpdate = true;
    } else {
      sharedTexLoader.load(
        mapUrl,
        (tex) => {
          tex.colorSpace = THREE.SRGBColorSpace;
          tex.anisotropy = 4;
          mapTextureCache.set(state.mapId, tex);
          groundMat.map = tex;
          groundMat.color.setHex(0xffffff);
          groundMat.needsUpdate = true;
        },
        undefined,
        () => {},
      );
    }
    const groundPlane = new THREE.Mesh(new THREE.PlaneGeometry(worldW, worldH), groundMat);
    groundPlane.rotation.x = -Math.PI / 2;
    groundPlane.position.y = 0.02;
    groundPlane.receiveShadow = true;
    g.add(groundPlane);

    // D) 流れる雲（遠景）
    const cloudMat = new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      roughness: 0.95,
      transparent: true,
      opacity: 0.72,
    });
    const rngCloud = seededRand(901 + state.tileOrder.length * 13);
    for (let i = 0; i < 8; i++) {
      const cGroup = new THREE.Group();
      const puff1 = new THREE.Mesh(new THREE.SphereGeometry(1.6 + rngCloud() * 0.9, 8, 6), cloudMat);
      const puff2 = new THREE.Mesh(new THREE.SphereGeometry(1.2 + rngCloud() * 0.6, 8, 6), cloudMat);
      puff2.position.set(1.4, -0.2, 0.3);
      const puff3 = new THREE.Mesh(new THREE.SphereGeometry(1.1 + rngCloud() * 0.5, 8, 6), cloudMat);
      puff3.position.set(-1.3, -0.25, -0.2);
      cGroup.add(puff1, puff2, puff3);
      cGroup.scale.set(1.5, 0.55, 1.1);
      const minX = -worldW * 0.85;
      const maxX = worldW * 0.85;
      cGroup.position.set(
        minX + rngCloud() * (maxX - minX),
        9.5 + rngCloud() * 4.5,
        -worldH * 0.7 + rngCloud() * worldH * 1.4,
      );
      g.add(cGroup);
      ctx.clouds.push({ mesh: cGroup, speed: 0.015 + rngCloud() * 0.02, minX, maxX });
    }

    // E) 3D石畳街道（共有プロシージャル石畳テクスチャ付き） ＋ 縁石 ＋ 暖色街灯
    const roadTopMat = new THREE.MeshStandardMaterial({
      map: getCobbleRoadTexture(),
      color: 0xf1f5f9,
      roughness: 0.78,
    });
    const roadCurbMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.85 });
    const lampPostMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.6, roughness: 0.4 });
    const lampBulbMat = new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.95,
    });

    const roadSegments: { x1: number; z1: number; x2: number; z2: number }[] = [];
    for (const id of state.tileOrder) {
      const t = state.tiles[id];
      const [x1, z1] = boardToWorld(t.x, t.y, W, H);
      for (const nid of t.neighbors) {
        if (t.id >= nid) continue;
        const n = state.tiles[nid];
        if (!n) continue;
        const [x2, z2] = boardToWorld(n.x, n.y, W, H);
        roadSegments.push({ x1, z1, x2, z2 });

        const len = Math.hypot(x2 - x1, z2 - z1);
        const angle = Math.atan2(x2 - x1, z2 - z1);
        const curb = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.08, len), roadCurbMat);
        curb.position.set((x1 + x2) / 2, 0.06, (z1 + z2) / 2);
        curb.rotation.y = angle;
        const top = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.06, len), roadTopMat);
        top.position.set((x1 + x2) / 2, 0.115, (z1 + z2) / 2);
        top.rotation.y = angle;
        top.receiveShadow = true;
        g.add(curb, top);
      }
    }

    // F) 安全距離を保った3D木々・岩・街灯プロップ配置
    const rngProp = seededRand(state.mapId.split('').reduce((s, c) => s + c.charCodeAt(0) * 37, 7));
    const treeTrunkMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.9 });
    const leafDarkMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.78 });
    const leafLightMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.75 });
    const crystalMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.55,
      roughness: 0.2,
    });

    const tileWorlds = state.tileOrder.map((tid) => {
      const [wx, wz] = boardToWorld(state.tiles[tid].x, state.tiles[tid].y, W, H);
      return { wx, wz };
    });

    const isSafeSpot = (px: number, pz: number, minDist: number) => {
      for (const tw of tileWorlds) {
        if (Math.hypot(px - tw.wx, pz - tw.wz) < minDist) return false;
      }
      for (const seg of roadSegments) {
        const vx = seg.x2 - seg.x1;
        const vz = seg.z2 - seg.z1;
        const l2 = vx * vx + vz * vz || 1;
        const t = Math.max(0, Math.min(1, ((px - seg.x1) * vx + (pz - seg.z1) * vz) / l2));
        const projX = seg.x1 + t * vx;
        const projZ = seg.z1 + t * vz;
        if (Math.hypot(px - projX, pz - projZ) < 2.2) return false;
      }
      return true;
    };

    let placedTrees = 0;
    let placedLamps = 0;
    for (let attempt = 0; attempt < 260 && placedTrees < 42; attempt++) {
      const px = (rngProp() - 0.5) * (worldW - 2.4);
      const pz = (rngProp() - 0.5) * (worldH - 2.4);
      if (!isSafeSpot(px, pz, 3.6)) continue;

      if (placedLamps < 10 && attempt % 7 === 0) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 1.35, 6), lampPostMat);
        post.position.set(px, 0.68, pz);
        const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 6), lampBulbMat);
        bulb.position.set(px, 1.42, pz);
        g.add(post, bulb);
        placedLamps += 1;
      } else if (rngProp() < 0.14) {
        const cr = new THREE.Mesh(new THREE.OctahedronGeometry(0.42 + rngProp() * 0.25, 0), crystalMat);
        cr.scale.set(0.7, 1.45, 0.7);
        cr.position.set(px, 0.45, pz);
        g.add(cr);
      } else {
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, 0.7, 6), treeTrunkMat);
        trunk.position.set(px, 0.36, pz);
        const sc = 0.8 + rngProp() * 0.55;
        const cone1 = new THREE.Mesh(new THREE.ConeGeometry(0.72 * sc, 1.15 * sc, 7), leafDarkMat);
        cone1.position.set(px, 0.92 * sc, pz);
        cone1.castShadow = true;
        const cone2 = new THREE.Mesh(new THREE.ConeGeometry(0.52 * sc, 0.88 * sc, 7), leafLightMat);
        cone2.position.set(px, 1.48 * sc, pz);
        cone2.castShadow = true;
        g.add(trunk, cone1, cone2);
        placedTrees += 1;
      }
    }

    // G) ワープ光の弧
    const seenWarps = new Set<string>();
    for (const id of state.tileOrder) {
      const t = state.tiles[id];
      if (t.type !== 'WARP' || !t.warpTargetId || !state.tiles[t.warpTargetId]) continue;
      const target = state.tiles[t.warpTargetId];
      const pairKey = [t.id, target.id].sort().join('_');
      if (seenWarps.has(pairKey)) continue;
      seenWarps.add(pairKey);

      const [x1, z1] = boardToWorld(t.x, t.y, W, H);
      const [x2, z2] = boardToWorld(target.x, target.y, W, H);
      const midX = (x1 + x2) / 2;
      const midZ = (z1 + z2) / 2;
      const span = Math.hypot(x2 - x1, z2 - z1);
      const curve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(x1, 0.75, z1),
        new THREE.Vector3(midX, Math.min(9.5, 2.8 + span * 0.14), midZ),
        new THREE.Vector3(x2, 0.75, z2),
      );
      const warpCol = new THREE.Color(t.warpColor ?? '#38bdf8');
      const arc = new THREE.Mesh(
        new THREE.TubeGeometry(curve, 26, 0.11, 8, false),
        new THREE.MeshStandardMaterial({
          color: warpCol,
          emissive: warpCol,
          emissiveIntensity: 0.65,
          transparent: true,
          opacity: 0.78,
        }),
      );
      g.add(arc);
    }

    // H) 全マスの静的石台座 ＋ 事前確保ハイライトリングプール ＋ 当たり判定プレート
    const pw = tileSize.w * WORLD_SCALE * 0.92;
    const ph = tileSize.h * WORLD_SCALE * 0.92;
    const pedestalBaseMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.7,
      metalness: 0.22,
    });
    const hitInvisibleMat = new THREE.MeshBasicMaterial({ visible: false });

    for (const tid of state.tileOrder) {
      const tile = state.tiles[tid];
      const [wx, wz] = boardToWorld(tile.x, tile.y, W, H);

      const baseMesh = new THREE.Mesh(new THREE.BoxGeometry(pw, 0.34, ph), pedestalBaseMat);
      baseMesh.position.set(wx, 0.29, wz);
      baseMesh.castShadow = true;
      baseMesh.receiveShadow = true;
      g.add(baseMesh);

      const hitMesh = new THREE.Mesh(new THREE.BoxGeometry(pw, 0.5, ph), hitInvisibleMat);
      hitMesh.position.set(wx, 0.48, wz);
      hitMesh.userData = { tileId: tile.id };
      ctx.tileHitMeshes.push(hitMesh);
      g.add(hitMesh);

      const ring = new THREE.Mesh(
        new THREE.RingGeometry(Math.max(pw, ph) * 0.54, Math.max(pw, ph) * 0.68, 28),
        new THREE.MeshBasicMaterial({
          color: 0xfacc15,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.9,
          depthWrite: false,
        }),
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(wx, 0.63, wz);
      ring.visible = false;
      ctx.highlightRingGroup.add(ring);
      ctx.highlightRingMap.set(tid, ring);

      // MARK タイルは静的構築時に3Dトランプ造形を配置（所有者不変のため再構築不要！）
      if (tile.type === 'MARK' && tile.mark) {
        const { root: suitRoot, spinner: suitSpinner } = createSuitMark3D(tile.mark);
        suitRoot.position.set(wx, 0.52, wz);
        g.add(suitRoot);
        ctx.markSpinners.push(suitSpinner);
      }
    }
  }, [state.mapId, state.tileOrder.length, W, H, worldW, worldH, tileSize.w, tileSize.h]);

  // 2. マス建物・色キャップの差分更新（変化があったマスだけ再構築 → 歩行・他操作で無関係タイルは一切触らない）
  useEffect(() => {
    const ctx = sceneCtxRef.current;
    if (!ctx) return;

    const pw = tileSize.w * WORLD_SCALE * 0.92;
    const ph = tileSize.h * WORLD_SCALE * 0.92;

    for (const tid of state.tileOrder) {
      const tile = state.tiles[tid];
      const owner = tile.ownerId ? state.players.find((p) => p.id === tile.ownerId) : null;
      const area = tile.areaId ? state.areas[tile.areaId] : null;
      const topHex = getTileBaseHex(tile, owner?.color, area?.color);
      const shopPrice = tile.shopValue ?? tile.basePrice ?? 250;
      const tier =
        tile.type === 'SHOP' ? getShopBuildingTier(owner?.id, shopPrice, tile.basePrice ?? 250) : 0;
      const sig = `${owner?.id ?? ''}|${topHex}|${tier}|${tile.facilityType ?? ''}|${(tile.cursedTurns ?? 0) > 0}|${tile.raidedMonsterTier ?? 0}`;

      const prev = ctx.tileBuildingMap.get(tid);
      if (prev && prev.sig === sig) continue;

      if (prev) {
        ctx.tileBuildingsGroup.remove(prev.group);
        disposeGroupHierarchy(prev.group);
      }

      const [wx, wz] = boardToWorld(tile.x, tile.y, W, H);
      const tg = new THREE.Group();
      tg.position.set(wx, 0, wz);

      // 色付き天板キャップ
      const capMesh = new THREE.Mesh(
        new THREE.BoxGeometry(pw * 0.9, 0.12, ph * 0.9),
        new THREE.MeshStandardMaterial({
          color: new THREE.Color(topHex),
          roughness: 0.5,
          metalness: 0.12,
        }),
      );
      capMesh.position.y = 0.49;
      capMesh.receiveShadow = true;
      tg.add(capMesh);

      const tileSpinners: THREE.Object3D[] = [];
      const tileFloaters: FloatingItem[] = [];

      if (tile.type === 'SHOP') {
        const built = buildShopStructure3D(tier, owner?.color ?? '#92400e', Boolean(owner));
        built.group.position.set(0, 0.58, -ph * 0.08);
        built.group.scale.setScalar(0.86);
        tg.add(built.group);
        tileSpinners.push(...built.spinners);
        tileFloaters.push(...built.floaters);

        // 所有者がいる店舗には所有者カラーの3Dフラッグを添えて所有者を明示（土台はエリア色を維持）
        if (owner) {
          const ownerCol = new THREE.Color(owner.color);
          const pole = new THREE.Mesh(
            new THREE.CylinderGeometry(0.05, 0.06, 2.5 + tier * 0.25, 6),
            new THREE.MeshStandardMaterial({ color: 0xfef08a, metalness: 0.8, roughness: 0.2 }),
          );
          pole.position.set(pw * 0.35, 1.72 + tier * 0.12, -ph * 0.3);
          const flag = new THREE.Mesh(
            new THREE.BoxGeometry(1.15, 0.65, 0.08),
            new THREE.MeshStandardMaterial({
              color: ownerCol,
              emissive: ownerCol,
              emissiveIntensity: 0.35,
              roughness: 0.35,
            }),
          );
          flag.position.set(pw * 0.35 + 0.58, 2.6 + tier * 0.22, -ph * 0.3);
          tg.add(pole, flag);
        }
      } else if (tile.type === 'BANK') {
        const built = buildBankStructure3D();
        built.group.position.set(0, 0.58, 0);
        built.group.scale.setScalar(0.88);
        tg.add(built.group);
        tileSpinners.push(...built.spinners);
        tileFloaters.push(...built.floaters);
      } else if (tile.type === 'TREASURE') {
        const built = buildTreasureStructure3D();
        built.group.position.set(0, 0.58, 0);
        built.group.scale.setScalar(0.95);
        tg.add(built.group);
        tileSpinners.push(...built.spinners);
        tileFloaters.push(...built.floaters);
      } else if (tile.type === 'CASINO') {
        const built = buildCasinoStructure3D();
        built.group.position.set(0, 0.58, 0);
        built.group.scale.setScalar(0.9);
        tg.add(built.group);
        tileSpinners.push(...built.spinners);
        tileFloaters.push(...built.floaters);
      } else if (tile.type === 'ARMORY') {
        const built = buildArmoryStructure3D();
        built.group.position.set(0, 0.58, 0);
        built.group.scale.setScalar(0.9);
        tg.add(built.group);
        tileSpinners.push(...built.spinners);
        tileFloaters.push(...built.floaters);
      } else if (tile.type === 'ARCANE_SHOP') {
        const built = buildArcaneShopStructure3D();
        built.group.position.set(0, 0.58, 0);
        built.group.scale.setScalar(0.9);
        tg.add(built.group);
        tileSpinners.push(...built.spinners);
        tileFloaters.push(...built.floaters);
      } else if (tile.type === 'STOCK') {
        const built = buildStockStructure3D();
        built.group.position.set(0, 0.58, 0);
        built.group.scale.setScalar(0.9);
        tg.add(built.group);
        tileSpinners.push(...built.spinners);
        tileFloaters.push(...built.floaters);
      } else if (tile.type === 'CHANCE') {
        const built = buildChanceStructure3D();
        built.group.position.set(0, 0.58, 0);
        built.group.scale.setScalar(0.92);
        tg.add(built.group);
        tileSpinners.push(...built.spinners);
        tileFloaters.push(...built.floaters);
      } else if (tile.type === 'MONSTER') {
        const built = buildMonsterStructure3D();
        built.group.position.set(0, 0.58, 0);
        built.group.scale.setScalar(0.92);
        tg.add(built.group);
      } else if (tile.type === 'WARP') {
        const built = buildWarpStructure3D(tile.warpColor ?? '#38bdf8');
        built.group.position.set(0, 0.58, 0);
        tg.add(built.group);
        tileSpinners.push(...built.spinners);
      } else if (tile.type === 'HOLIDAY') {
        const built = buildHolidayStructure3D();
        built.group.position.set(0, 0.58, 0);
        tg.add(built.group);
      } else if (tile.type === 'VACANT') {
        const built = buildVacantStructure3D(tile.facilityType, owner?.color);
        built.group.position.set(0, 0.58, 0);
        built.group.scale.setScalar(0.9);
        tg.add(built.group);
        tileSpinners.push(...built.spinners);
        if (owner && tile.facilityType) {
          const ownerCol = new THREE.Color(owner.color);
          const ownerFrame = new THREE.Mesh(
            new THREE.BoxGeometry(pw * 0.98, 0.08, ph * 0.98),
            new THREE.MeshStandardMaterial({
              color: ownerCol,
              emissive: ownerCol,
              emissiveIntensity: 0.35,
              roughness: 0.3,
            }),
          );
          ownerFrame.position.y = 0.53;
          const pole = new THREE.Mesh(
            new THREE.CylinderGeometry(0.05, 0.06, 2.4, 6),
            new THREE.MeshStandardMaterial({ color: 0xfef08a, metalness: 0.8 }),
          );
          pole.position.set(pw * 0.32, 1.65, -ph * 0.28);
          const flag = new THREE.Mesh(
            new THREE.BoxGeometry(1.05, 0.58, 0.08),
            new THREE.MeshStandardMaterial({ color: ownerCol, emissive: ownerCol, emissiveIntensity: 0.35 }),
          );
          flag.position.set(pw * 0.32 + 0.52, 2.45, -ph * 0.28);
          tg.add(ownerFrame, pole, flag);
        }
      }

      if ((tile.cursedTurns ?? 0) > 0) {
        const curseRing = new THREE.Mesh(
          new THREE.TorusGeometry(1.45, 0.08, 8, 20),
          new THREE.MeshStandardMaterial({ color: 0xa855f7, emissive: 0x9333ea, emissiveIntensity: 0.8 }),
        );
        curseRing.rotation.x = Math.PI / 2;
        curseRing.position.y = 0.72;
        tg.add(curseRing);
      }

      ctx.tileBuildingsGroup.add(tg);
      ctx.tileBuildingMap.set(tid, {
        group: tg,
        sig,
        spinners: tileSpinners,
        floaters: tileFloaters,
      });
    }
  }, [state.tileOrder, state.tiles, state.players, state.areas, W, H, tileSize.w, tileSize.h]);

  // 3. ハイライトリングのO(1)高速切替（再生成ゼロ！）
  useEffect(() => {
    const ctx = sceneCtxRef.current;
    if (!ctx) return;

    for (const tid of state.tileOrder) {
      const ring = ctx.highlightRingMap.get(tid);
      if (!ring) continue;
      const tile = state.tiles[tid];
      const isAreaLit = Boolean(highlightedAreaId && tile.areaId === highlightedAreaId);
      const branchDirColor = canChooseBranch ? branchMeta.dirColorMap.get(tid) : undefined;
      const landingInfo = canChooseBranch ? branchMeta.landingMap.get(tid) : undefined;
      const isTargetCandidate = Boolean(selectingTargetTile);
      const isBoss = Boolean(state.fieldBoss && state.fieldBoss.tileId === tid);
      const isRaided = Boolean(tile.raidedMonsterTier);

      let hex: number | null = null;
      if (isBoss) hex = 0xf43f5e;
      else if (isRaided) hex = 0xef4444;
      else if (branchDirColor) hex = branchDirColor.threeHex;
      else if (landingInfo) hex = new THREE.Color(landingInfo.primaryHex).getHex();
      else if (isAreaLit) hex = 0xfacc15;
      else if (isTargetCandidate) hex = 0xc084fc;
      else if ((tile.cursedTurns ?? 0) > 0) hex = 0xa855f7;

      if (hex !== null) {
        ring.visible = true;
        const mat = ring.material as THREE.MeshBasicMaterial;
        mat.color.setHex(hex);
        mat.opacity = landingInfo && !landingInfo.isHovered && hoveredBranchTileId ? 0.55 : 0.95;
      } else {
        ring.visible = false;
      }
    }
  }, [
    state.tileOrder,
    state.tiles,
    state.fieldBoss,
    highlightedAreaId,
    canChooseBranch,
    branchMeta,
    hoveredBranchTileId,
    selectingTargetTile,
  ]);

  // 4. フィールドボス専用 3D回転魔法陣＆闇オーラ柱
  useEffect(() => {
    const ctx = sceneCtxRef.current;
    if (!ctx) return;
    const sig = state.fieldBoss ? `${state.fieldBoss.bossId}@${state.fieldBoss.tileId}` : '';
    if (ctx.bossSig === sig) return;
    ctx.bossSig = sig;
    ctx.bossSpinners = [];
    disposeGroupHierarchy(ctx.boss3DGroup);

    if (!state.fieldBoss) return;
    const bt = state.tiles[state.fieldBoss.tileId];
    if (!bt) return;
    const [wx, wz] = boardToWorld(bt.x, bt.y, W, H);

    const outerCircle = new THREE.Mesh(
      new THREE.RingGeometry(2.55, 2.85, 36),
      new THREE.MeshBasicMaterial({
        color: 0xf43f5e,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.9,
        depthWrite: false,
      }),
    );
    outerCircle.rotation.x = -Math.PI / 2;
    outerCircle.position.set(wx, 0.65, wz);

    const innerCircle = new THREE.Mesh(
      new THREE.RingGeometry(1.75, 2.02, 6),
      new THREE.MeshBasicMaterial({
        color: 0xfacc15,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.9,
        depthWrite: false,
      }),
    );
    innerCircle.rotation.x = -Math.PI / 2;
    innerCircle.position.set(wx, 0.67, wz);

    const pillar = new THREE.Mesh(
      new THREE.CylinderGeometry(1.4, 2.2, 5.2, 20, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0xe11d48,
        transparent: true,
        opacity: 0.16,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    pillar.position.set(wx, 3.2, wz);

    ctx.boss3DGroup.add(outerCircle, innerCircle, pillar);
    ctx.bossSpinners.push(outerCircle, innerCircle);
  }, [state.fieldBoss?.bossId, state.fieldBoss?.tileId, state.tiles, W, H]);

  // 4B. 3D地面直貼り エリア地名＆株価プレートの差分更新（カメラ移動・拡大に完全固定）
  useEffect(() => {
    const ctx = sceneCtxRef.current;
    if (!ctx) return;

    const activeIds = new Set(state.areaOrder);
    ctx.areaPlateMap.forEach((entry, aid) => {
      if (!activeIds.has(aid)) {
        ctx.areaPlatesGroup.remove(entry.mesh);
        entry.mesh.geometry.dispose();
        const mat = entry.mesh.material as THREE.MeshBasicMaterial;
        mat.map?.dispose();
        mat.dispose();
        ctx.areaPlateMap.delete(aid);
      }
    });

    state.areaOrder.forEach((aid, idx) => {
      const area = state.areas[aid];
      if (!area) return;
      const tag = String.fromCharCode(65 + idx);
      const owners = area.tileIds.map((tid) => state.tiles[tid]?.ownerId ?? null);
      const monopolyId =
        owners[0] && owners.every((o) => o === owners[0]) ? owners[0] : null;
      const monopolyPlayer = monopolyId
        ? state.players.find((p) => p.id === monopolyId)
        : null;
      const monopolyName = monopolyPlayer
        ? monopolyPlayer.name.replace('(CPU)', '').slice(0, 4)
        : null;
      const isHi = highlightedAreaId === aid || pinnedAreaId === aid;
      const sig = `${tag}|${area.name}|${area.stockPrice}|${monopolyName ?? ''}|${isHi ? 1 : 0}|${area.color}|${area.labelX},${area.labelY}|${W}x${H}`;

      const prev = ctx.areaPlateMap.get(aid);
      if (prev && prev.sig === sig) {
        const mat = prev.mesh.material as THREE.MeshBasicMaterial;
        mat.opacity = !highlightedAreaId || aid === highlightedAreaId ? 0.96 : 0.42;
        return;
      }

      if (prev) {
        ctx.areaPlatesGroup.remove(prev.mesh);
        prev.mesh.geometry.dispose();
        const mat = prev.mesh.material as THREE.MeshBasicMaterial;
        mat.map?.dispose();
        mat.dispose();
      }

      const mesh = createAreaGroundPlate3D({
        areaId: aid,
        tag,
        name: area.name,
        stockPrice: area.stockPrice,
        areaColor: area.color,
        monopolyName,
        highlighted: isHi,
      });
      const [wx, wz] = boardToWorld(area.labelX, area.labelY, W, H);
      mesh.position.set(wx, 0.16, wz);
      (mesh.material as THREE.MeshBasicMaterial).opacity =
        !highlightedAreaId || aid === highlightedAreaId ? 0.96 : 0.42;
      ctx.areaPlatesGroup.add(mesh);
      ctx.areaPlateMap.set(aid, { mesh, sig });
    });
  }, [state.areaOrder, state.areas, state.tiles, state.players, highlightedAreaId, pinnedAreaId, W, H]);

  // 5A. 分岐3Dルート線＆停止予定ビーコンの生成（分岐到達時に1回のみ生成 → ホバー時の再構築＆ちらつきゼロ）
  useEffect(() => {
    const ctx = sceneCtxRef.current;
    if (!ctx) return;
    const fullSig = `${branchMeta.routeSig}|${W}x${H}`;
    if (ctx.branchRouteSig === fullSig) return;
    ctx.branchRouteSig = fullSig;
    ctx.branchDirVisuals.clear();
    disposeGroupHierarchy(ctx.branchRouteGroup);

    if (!canChooseBranch || branchSummaries.length === 0) return;

    for (const dir of branchSummaries) {
      const col = new THREE.Color(dir.color.threeHex);
      const tubeMats: THREE.MeshBasicMaterial[] = [];
      const ringMats: THREE.MeshBasicMaterial[] = [];
      const beaconMats: THREE.MeshBasicMaterial[] = [];
      const beacons: THREE.Object3D[] = [];
      const rings: THREE.Object3D[] = [];
      const visitedSteps = new Set<string>();

      for (const opt of dir.options) {
        if (opt.path.length >= 2) {
          const pts: THREE.Vector3[] = [];
          for (let i = 0; i < opt.path.length; i++) {
            const tile = state.tiles[opt.path[i]];
            if (!tile) continue;
            const [wx, wz] = boardToWorld(tile.x, tile.y, W, H);
            const isTarget = i === opt.path.length - 1;
            pts.push(new THREE.Vector3(wx, isTarget ? 1.15 : 1.05, wz));

            if (i > 0 && !isTarget && !visitedSteps.has(tile.id)) {
              visitedSteps.add(tile.id);
              const orbMat = new THREE.MeshBasicMaterial({
                color: col,
                transparent: true,
                opacity: 0.82,
                depthWrite: false,
              });
              const orb = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), orbMat);
              orb.position.set(wx, 1.08, wz);
              ctx.branchRouteGroup.add(orb);
              tubeMats.push(orbMat);
            }
          }

          if (pts.length >= 2) {
            const curve = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.25);
            const tubeMat = new THREE.MeshBasicMaterial({
              color: col,
              transparent: true,
              opacity: 0.78,
              depthWrite: false,
            });
            const tube = new THREE.Mesh(
              new THREE.TubeGeometry(curve, Math.max(12, pts.length * 8), 0.16, 8, false),
              tubeMat,
            );
            ctx.branchRouteGroup.add(tube);
            tubeMats.push(tubeMat);
          }
        }

        const targetTile = state.tiles[opt.targetTileId];
        if (targetTile) {
          const [twx, twz] = boardToWorld(targetTile.x, targetTile.y, W, H);
          const ringMat = new THREE.MeshBasicMaterial({
            color: col,
            side: THREE.DoubleSide,
            transparent: true,
            opacity: 0.9,
            depthWrite: false,
          });
          const ring = new THREE.Mesh(new THREE.RingGeometry(1.7, 2.25, 28), ringMat);
          ring.rotation.x = -Math.PI / 2;
          ring.position.set(twx, 0.69, twz);

          const beaconMat = new THREE.MeshBasicMaterial({
            color: col,
            transparent: true,
            opacity: 0.24,
            side: THREE.DoubleSide,
            depthWrite: false,
          });
          const beacon = new THREE.Mesh(
            new THREE.CylinderGeometry(0.75, 1.45, 4.4, 16, 1, true),
            beaconMat,
          );
          beacon.position.set(twx, 2.85, twz);

          ctx.branchRouteGroup.add(ring, beacon);
          ringMats.push(ringMat);
          beaconMats.push(beaconMat);
          rings.push(ring);
          beacons.push(beacon);
        }
      }

      ctx.branchDirVisuals.set(dir.nextTileId, {
        tubeMats,
        ringMats,
        beaconMats,
        beacons,
        rings,
      });
    }
  }, [canChooseBranch, branchSummaries, branchMeta.routeSig, state.tiles, W, H]);

  // 5B. 分岐ホバー強調のインプレース更新（再生成ゼロでちらつき完全排除）
  useEffect(() => {
    const ctx = sceneCtxRef.current;
    if (!ctx || ctx.branchDirVisuals.size === 0) return;

    ctx.branchDirVisuals.forEach((vis, dirNextId) => {
      const hasHover = Boolean(hoveredBranchTileId);
      const isActive = hoveredBranchTileId === dirNextId;
      const tubeOp = !hasHover ? 0.78 : isActive ? 0.96 : 0.22;
      const ringOp = !hasHover ? 0.9 : isActive ? 1.0 : 0.25;
      const beaconOp = !hasHover ? 0.24 : isActive ? 0.42 : 0.08;
      const scaleVal = isActive ? 1.2 : 1.0;

      vis.tubeMats.forEach((m) => {
        m.opacity = tubeOp;
      });
      vis.ringMats.forEach((m) => {
        m.opacity = ringOp;
      });
      vis.beaconMats.forEach((m) => {
        m.opacity = beaconOp;
      });
      vis.beacons.forEach((b) => {
        b.scale.set(scaleVal, 1, scaleVal);
      });
      vis.rings.forEach((r) => {
        r.scale.set(scaleVal, scaleVal, 1);
      });
    });
  }, [hoveredBranchTileId, branchMeta.routeSig]);

  // Drag / Pinch / Wheel pan-zoom + Raycast click handlers
  const pointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const dragRef = useRef<{
    startX: number;
    startY: number;
    tx: number;
    tz: number;
    moved: boolean;
  } | null>(null);
  const pinchRef = useRef<{ dist: number; camDist: number } | null>(null);

  const handlePointerDown = (e: React.PointerEvent) => {
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointersRef.current.size === 2) {
      const pts = Array.from(pointersRef.current.values());
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      pinchRef.current = { dist: Math.max(10, dist), camDist: camTargetRef.current.dist };
      dragRef.current = null;
      onChangeCameraMode('FREE');
      return;
    }
    if ((e.target as HTMLElement).closest('button[data-tile], button[data-dir], button[data-token]')) {
      return;
    }
    dragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      tx: camTargetRef.current.tx,
      tz: camTargetRef.current.tz,
      moved: false,
    };
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (pointersRef.current.has(e.pointerId)) {
      pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }
    if (pointersRef.current.size === 2 && pinchRef.current) {
      const pts = Array.from(pointersRef.current.values());
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      const nextDist = pinchRef.current.camDist * (pinchRef.current.dist / Math.max(10, dist));
      camTargetRef.current.dist = Math.max(18, Math.min(88, nextDist));
      return;
    }
    if (!dragRef.current) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    if (Math.hypot(dx, dy) > 6) {
      dragRef.current.moved = true;
      if (cameraMode !== 'FREE') onChangeCameraMode('FREE');
    }
    const sensitivity = camTargetRef.current.dist * 0.00145;
    camTargetRef.current.tx = Math.max(
      -worldW * 0.6,
      Math.min(worldW * 0.6, dragRef.current.tx - dx * sensitivity),
    );
    camTargetRef.current.tz = Math.max(
      -worldH * 0.65,
      Math.min(worldH * 0.65, dragRef.current.tz - dy * sensitivity * 1.2),
    );
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    pointersRef.current.delete(e.pointerId);
    if (pointersRef.current.size < 2) pinchRef.current = null;
    const drag = dragRef.current;
    dragRef.current = null;

    if (drag && !drag.moved && sceneCtxRef.current && hostRef.current) {
      const rect = hostRef.current.getBoundingClientRect();
      const ndc = new THREE.Vector2(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        -((e.clientY - rect.top) / rect.height) * 2 + 1,
      );
      const ray = new THREE.Raycaster();
      ray.setFromCamera(ndc, sceneCtxRef.current.camera);
      const hits = ray.intersectObjects(sceneCtxRef.current.tileHitMeshes, false);
      const hitTid = hits[0]?.object?.userData?.tileId as string | undefined;
      if (hitTid && state.tiles[hitTid]) {
        const tile = state.tiles[hitTid];
        const hitLanding = canChooseBranch ? branchMeta.landingMap.get(hitTid) : undefined;
        if (canChooseBranch && state.stepMove?.validNextTileIds.includes(hitTid)) {
          onSelectBranchDirection(hitTid);
        } else if (hitLanding) {
          onSelectBranchDirection(hitLanding.primaryNextTileId);
        } else if (selectingTargetTile && onSelectTargetTile) {
          onSelectTargetTile(hitTid);
        } else {
          onInspectTile(tile);
        }
      } else {
        const areaHits = ray.intersectObjects(sceneCtxRef.current.areaPlatesGroup.children, false);
        const hitAreaId = areaHits[0]?.object?.userData?.areaId as string | undefined;
        if (hitAreaId) {
          onTogglePinArea?.(hitAreaId);
        }
      }
    }
  };

  const handleWheel = (e: React.WheelEvent) => {
    if (cameraMode !== 'FREE') onChangeCameraMode('FREE');
    const nextDist = camTargetRef.current.dist * (e.deltaY < 0 ? 0.91 : 1.09);
    camTargetRef.current.dist = Math.max(18, Math.min(88, nextDist));
  };

  return (
    <div
      ref={hostRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onWheel={handleWheel}
      className="relative w-full h-full overflow-hidden bg-[#0b1630] select-none touch-none"
    >
      <canvas ref={canvasRef} className="block w-full h-full" />

      {/* 3D空間上のタイルに同期追従する高コントラスト2D情報タグ＆キャラクター・ボスイラスト */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden z-10">
        {state.tileOrder.map((tid) => {
          const tile = state.tiles[tid];
          const area = tile.areaId ? state.areas[tile.areaId] : null;
          const areaTag = tile.areaId ? areaTagById[tile.areaId] : null;
          const owner = tile.ownerId ? state.players.find((p) => p.id === tile.ownerId) : null;
          const shopPrice = tile.shopValue ?? tile.basePrice ?? 250;
          const isRivalShop = Boolean(owner && (!viewer || owner.id !== viewer.id));
          const canAffordEmpty = tile.type === 'SHOP' && !owner && (viewer?.cash ?? 0) >= shopPrice;
          const fee =
            owner && (tile.type === 'SHOP' || tile.type === 'VACANT')
              ? getShopFee(state, tile, viewer?.cash ?? 1000, viewer ?? undefined)
              : 0;
          const bossOnTile =
            state.fieldBoss && state.fieldBoss.tileId === tile.id ? state.fieldBoss : null;
          const monsterTierSpriteId = tile.raidedMonsterTier
            ? 'm_shadow_assassin'
            : (tile.monsterTier ?? 1) >= 3
              ? 'm_ancient_dragon'
              : (tile.monsterTier ?? 1) === 2
                ? 'm_crimson_gargoyle'
                : 'm_slime_knight';

          const isBranchNext = Boolean(
            canChooseBranch && state.stepMove?.validNextTileIds.includes(tile.id),
          );
          const dirColor = isBranchNext ? branchMeta.dirColorMap.get(tile.id) : undefined;
          const landingInfo = canChooseBranch ? branchMeta.landingMap.get(tile.id) : undefined;
          const isTargetCandidate = Boolean(selectingTargetTile);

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

          return (
            <button
              key={`t3d_${tile.id}`}
              ref={(el) => {
                tileElRefs.current[tile.id] = el;
              }}
              type="button"
              data-tile={tile.id}
              style={{ opacity: 0, visibility: 'hidden' }}
              onMouseEnter={() => {
                if (isBranchNext) onHoverBranchTile(tile.id);
                else if (landingInfo) onHoverBranchTile(landingInfo.primaryNextTileId);
              }}
              onMouseLeave={() => {
                if (isBranchNext || landingInfo) onHoverBranchTile(null);
              }}
              onClick={() => {
                if (isBranchNext) onSelectBranchDirection(tile.id);
                else if (landingInfo) onSelectBranchDirection(landingInfo.primaryNextTileId);
                else if (isTargetCandidate && onSelectTargetTile) onSelectTargetTile(tile.id);
                else onInspectTile(tile);
              }}
              className="pointer-events-auto absolute top-0 left-0 flex flex-col items-center gap-0.5 will-change-transform group"
            >
              {/* フィールドボス */}
              {bossOnTile && (
                <div className="flex flex-col items-center -mb-1 z-30">
                  <div className="w-24 rounded-lg bg-[#0b1120]/95 border-2 border-[#d4af37] px-1.5 py-0.5 shadow-2xl mb-1">
                    <div className="text-[11px] font-bold text-[#fde68a] truncate text-center leading-none">
                      {bossOnTile.name}
                    </div>
                    <div className="mt-0.5 h-1.5 w-full rounded-full bg-slate-800 overflow-hidden border border-white/25">
                      <div
                        className="h-full bg-gradient-to-r from-rose-500 to-amber-400"
                        style={{
                          width: `${(bossOnTile.stats.hp / Math.max(1, bossOnTile.stats.maxHp)) * 100}%`,
                        }}
                      />
                    </div>
                    <div className="flex items-center justify-center gap-0.5 text-[11px] font-bold text-white tabular-nums leading-tight">
                      <Heart className="w-2.5 h-2.5 text-rose-400 fill-rose-400" />
                      {bossOnTile.stats.hp}/{bossOnTile.stats.maxHp}
                    </div>
                  </div>
                  <BossArtwork
                    bossId={bossOnTile.bossId}
                    spriteDefId={bossOnTile.spriteDefId}
                    name={bossOnTile.name}
                    size="board"
                  />
                </div>
              )}

              {/* 通常モンスター / 占拠魔物 2D立ち絵 */}
              {!bossOnTile && (tile.type === 'MONSTER' || Boolean(tile.raidedMonsterTier)) && (
                <MonsterPixelSprite
                  monsterId={monsterTierSpriteId}
                  size={32}
                  className="-mb-1 drop-shadow-[0_4px_6px_rgba(0,0,0,0.9)]"
                />
              )}

              {/* PvP 予告ラベル（分岐選択中の到達候補のみ） */}
              {primaryRival && Boolean(landingInfo) && (
                <div className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-[#0b1120]/95 border border-rose-400 text-rose-200 text-[11px] font-bold whitespace-nowrap shadow-md">
                  <Swords className="w-3 h-3" />
                  VS {primaryRival.name.replace('(CPU)', '').slice(0, 4)}({pvpMatchLabel})
                </div>
              )}

              {/* 1行・1数値スリムラベル */}
              {area && areaTag ? (
                <div
                  className={`rounded-md bg-[#0b1120]/95 overflow-hidden border shadow-lg flex items-center transition group-hover:scale-105 ${
                    tile.raidedMonsterTier
                      ? 'border-rose-500 ring-1 ring-rose-400'
                      : isBranchNext
                        ? 'border-amber-400 ring-2 ring-amber-400'
                        : !owner
                          ? canAffordEmpty
                            ? 'border-emerald-400'
                            : 'border-white/45'
                          : 'border-white/65'
                  }`}
                >
                  {owner && (
                    <span
                      style={{ backgroundColor: owner.color }}
                      className="w-1 self-stretch shrink-0"
                    />
                  )}
                  <div className="px-1.5 py-0.5 flex items-center gap-1 text-xs font-bold leading-none tabular-nums whitespace-nowrap">
                    <span className="text-[11px] font-black text-[#fde68a]">{areaTag}</span>
                    {owner ? (
                      <span className={isRivalShop ? 'text-rose-300' : 'text-[#fde68a]'}>
                        {fee}G
                      </span>
                    ) : (
                      <span className={canAffordEmpty ? 'text-emerald-300' : 'text-white'}>
                        {shopPrice}G
                      </span>
                    )}
                    {tile.raidedMonsterTier ? (
                      <Skull className="w-3 h-3 text-rose-400 shrink-0" />
                    ) : (tile.cursedTurns ?? 0) > 0 ? (
                      <Flame className="w-3 h-3 text-purple-300 shrink-0" />
                    ) : null}
                  </div>
                </div>
              ) : (
                <div
                  className={`rounded-md bg-[#0b1120]/95 overflow-hidden border text-[11px] font-bold whitespace-nowrap shadow-md flex items-center leading-none ${
                    isBranchNext
                      ? 'border-[#d4af37] text-[#fde68a]'
                      : 'border-white/45 text-white'
                  }`}
                >
                  {tile.type === 'VACANT' && owner && (
                    <span
                      style={{ backgroundColor: owner.color }}
                      className="w-1 self-stretch shrink-0"
                    />
                  )}
                  <div className="px-1.5 py-0.5 flex items-center gap-1">
                    {tile.type === 'MARK' && tile.mark ? (
                      <span className={`text-xs leading-none font-black ${MARK_SYMBOL[tile.mark].colorCls}`}>
                        {MARK_SYMBOL[tile.mark].sym}
                      </span>
                    ) : tile.type === 'BANK' ? (
                      <span className="inline-flex items-center gap-0.5 text-[#fde68a]">
                        <Landmark className="w-3 h-3" /> BANK
                      </span>
                    ) : tile.type === 'STOCK' ? (
                      <span className="inline-flex items-center gap-0.5 text-emerald-300">
                        <TrendingUp className="w-3 h-3" /> 株
                      </span>
                    ) : tile.type === 'CHANCE' ? (
                      <span className="inline-flex items-center gap-0.5 text-amber-300">
                        <HelpCircle className="w-3 h-3" /> チャンス
                      </span>
                    ) : tile.type === 'CASINO' ? (
                      <span className="inline-flex items-center gap-0.5 text-fuchsia-300">
                        <Dices className="w-3 h-3" /> カジノ
                      </span>
                    ) : tile.type === 'TREASURE' ? (
                      <span className="inline-flex items-center gap-0.5 text-amber-300">
                        <Gift className="w-3 h-3" /> 宝箱
                      </span>
                    ) : tile.type === 'MONSTER' ? (
                      <span className="inline-flex items-center gap-0.5 text-rose-300 tabular-nums">
                        <Swords className="w-3 h-3" /> Lv{getScaledMonsterLevelDisplay(tile.monsterTier ?? 1, state)}
                      </span>
                    ) : tile.type === 'WARP' ? (
                      <span className="inline-flex items-center gap-0.5 text-sky-300">
                        <Sparkles className="w-3 h-3" /> {tile.warpLabel ?? '扉'}
                      </span>
                    ) : tile.type === 'HOLIDAY' ? (
                      <span className="inline-flex items-center gap-0.5 text-indigo-200">
                        <Palmtree className="w-3 h-3" /> 宿
                      </span>
                    ) : tile.type === 'ARMORY' ? (
                      <span className="inline-flex items-center gap-0.5 text-slate-200">
                        <Swords className="w-3 h-3" /> 武器
                      </span>
                    ) : tile.type === 'ARCANE_SHOP' ? (
                      <span className="inline-flex items-center gap-0.5 text-purple-200">
                        <Sparkles className="w-3 h-3" /> 魔法
                      </span>
                    ) : tile.type === 'VACANT' ? (
                      <span className="inline-flex items-center gap-1 text-[#fde68a] tabular-nums">
                        <Building2 className="w-3 h-3" />
                        <span>{tile.facilityType ? (FACILITY_SHORT[tile.facilityType] ?? '施設') : '空地'}</span>
                        {owner && (
                          <span className={isRivalShop ? 'text-rose-300' : 'text-[#fde68a]'}>
                            {fee}G
                          </span>
                        )}
                      </span>
                    ) : (
                      <span>{tile.name}</span>
                    )}
                  </div>
                </div>
              )}

              {landingInfo && (
                <div
                  style={{ borderColor: landingInfo.primaryHex }}
                  className={`px-2.5 py-1 rounded-full bg-[#0b1120] border-2 text-xs font-black whitespace-nowrap shadow-xl flex items-center gap-1.5 transition-transform ${
                    landingInfo.isHovered ? 'scale-110 ring-2 ring-white' : ''
                  }`}
                >
                  <span
                    style={{ backgroundColor: landingInfo.primaryHex }}
                    className="inline-flex items-center justify-center w-5 h-5 rounded-full text-slate-950 font-black leading-none shrink-0"
                  >
                    {landingInfo.badges}
                  </span>
                  <span className={`px-1 rounded border ${HIGHLIGHT_CATEGORY_CLS[landingInfo.highlightCategory]}`}>
                    {landingInfo.labels[0]}
                  </span>
                </div>
              )}
              {dirColor && !landingInfo && (
                <div
                  style={{ backgroundColor: dirColor.hex }}
                  className="px-2 py-0.5 rounded-full border border-white text-slate-950 text-xs font-black whitespace-nowrap shadow"
                >
                  {dirColor.badge} 進行候補
                </div>
              )}
            </button>
          );
        })}

        {/* 2Dドット絵キャラクター群（外枠transformは投影専用、内側ラッパーで跳ねアニメしチラつきゼロ） */}
        {state.players.map((p) => {
          if (p.isEliminated) return null;
          const isCurrent = p.id === currentPlayer?.id;
          const isMe = Boolean(viewer && p.id === viewer.id);
          const isHopping = hoppingPlayerId === p.id;
          const clickableToRoll = isCurrent && isMyPreRoll;
          const shortName = isMe ? 'あなた' : p.name.replace('(CPU)', '').slice(0, 5);

          return (
            <button
              key={`p3d_${p.id}`}
              ref={(el) => {
                playerElRefs.current[p.id] = el;
              }}
              type="button"
              data-token={p.id}
              style={{ opacity: 0, visibility: 'hidden' }}
              onClick={() => {
                if (clickableToRoll) onRollDice();
              }}
              className={`absolute top-0 left-0 will-change-transform ${
                clickableToRoll ? 'pointer-events-auto cursor-pointer z-30' : 'pointer-events-none z-20'
              }`}
              title={clickableToRoll ? 'クリックしてサイコロを振る' : `${p.name} Lv.${p.level}`}
            >
              <div className={`flex flex-col items-center ${isHopping ? 'animate-token-hop-inner' : ''}`}>
                {clickableToRoll && (
                  <div className="animate-overhead-dice -mb-1 w-9 h-9 rounded-xl bg-gradient-to-br from-white via-slate-100 to-slate-300 border-2 border-slate-900 shadow-[0_6px_14px_rgba(0,0,0,0.85)] flex items-center justify-center">
                    <span className="w-3 h-3 rounded-full bg-rose-600 border border-rose-800" />
                  </div>
                )}
                {isCurrent && state.phase === 'MOVING' && state.stepMove && (
                  <div className="font-dq px-2 py-0.5 rounded-full bg-amber-400 border-2 border-white text-slate-950 font-black text-[11px] shadow-md whitespace-nowrap mb-0.5">
                    あと{state.stepMove.remainingSteps}歩
                  </div>
                )}
                <div
                  className={`relative flex flex-col items-center ${
                    isCurrent
                      ? 'scale-115 drop-shadow-[0_0_12px_rgba(251,191,36,0.95)]'
                      : 'drop-shadow-[0_4px_6px_rgba(0,0,0,0.9)]'
                  }`}
                >
                  {!p.isEliminated && (p.downTurns > 0 || p.stats.hp <= 0) ? (
                    <CoffinPixelSprite size={isCurrent ? 42 : 36} ribbonColor={p.color} floatingSoul />
                  ) : (
                    <CharacterPixelSprite
                      characterId={p.characterId}
                      jobId={p.jobId}
                      playerColor={p.color}
                      isDarkLord={p.darkLordTurns > 0}
                      animated
                      size={isCurrent ? 46 : 40}
                    />
                  )}
                  <div
                    className="w-7 h-2 rounded-full border border-white/95 -mt-1"
                    style={{ backgroundColor: p.color }}
                  />
                </div>
                {isCurrent && (
                  <div
                    style={{ backgroundColor: p.color }}
                    className="-mt-0.5 px-2 py-0.5 rounded-full border border-white text-white font-bold text-[11px] leading-tight whitespace-nowrap shadow-lg flex items-center gap-1"
                  >
                    <span>{shortName}</span>
                    <span className="text-amber-200 tabular-nums">Lv{p.level}</span>
                  </div>
                )}
              </div>
            </button>
          );
        })}

        {/* 進行方向・分岐矢印（外側投影transformと内側パルスアニメを完全分離しチラつきゼロ） */}
        {directionCandidateIds.map((nid) => {
          const nt = state.tiles[nid];
          const curTile = currentPlayer ? state.tiles[currentPlayer.positionTileId] : null;
          if (!nt || !curTile) return null;
          const angleDeg = (Math.atan2(nt.y - curTile.y, nt.x - curTile.x) * 180) / Math.PI + 90;
          const branchCol = branchMeta.dirColorMap.get(nid);

          if (canChooseBranch) {
            return (
              <button
                key={`d3d_${nid}`}
                ref={(el) => {
                  dirElRefs.current[nid] = el;
                }}
                type="button"
                data-dir={nid}
                style={{ opacity: 0, visibility: 'hidden' }}
                onMouseEnter={() => onHoverBranchTile(nid)}
                onMouseLeave={() => onHoverBranchTile(null)}
                onClick={() => onSelectBranchDirection(nid)}
                className="pointer-events-auto absolute top-0 left-0 z-40 cursor-pointer will-change-transform"
                title={`${nt.name} 方面へ進む`}
              >
                <div
                  style={
                    branchCol
                      ? { backgroundColor: branchCol.hex, boxShadow: `0 0 24px ${branchCol.hex}` }
                      : undefined
                  }
                  className="animate-arrow-pulse w-14 h-14 rounded-full hover:brightness-110 border-2 border-white flex flex-col items-center justify-center relative"
                >
                  {branchCol && (
                    <span className="-top-2.5 px-2 py-0.5 rounded-full bg-slate-950 text-white border border-white text-xs font-black leading-tight absolute shadow">
                      {branchCol.badge}
                    </span>
                  )}
                  <Navigation
                    className="w-7 h-7 text-slate-950 fill-slate-950"
                    style={{ transform: `rotate(${angleDeg}deg)` }}
                  />
                </div>
              </button>
            );
          }

          if (state.phase === 'PRE_ROLL') {
            return (
              <div
                key={`g3d_${nid}`}
                ref={(el) => {
                  dirElRefs.current[nid] = el;
                }}
                style={{ opacity: 0, visibility: 'hidden' }}
                className="pointer-events-none absolute top-0 left-0 z-20 w-7 h-7 rounded-full bg-amber-400/95 border-2 border-white shadow flex items-center justify-center"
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

        {/* フローティング数値ポップ（外側投影専用＋内側アニメで飛びチラつきゼロ） */}
        {floatingPopups.map((pop) => (
          <div
            key={pop.id}
            data-tileid={pop.tileId}
            ref={(el) => {
              popupElRefs.current[pop.id] = el;
            }}
            style={{ opacity: 0, visibility: 'hidden' }}
            className="absolute top-0 left-0 z-40 pointer-events-none will-change-transform"
          >
            <div
              style={{ color: pop.color }}
              className="animate-float-up-inner font-dq font-black text-sm sm:text-base whitespace-nowrap bg-[#0b1120]/95 px-2.5 py-0.5 rounded-full border-2 border-[#d4af37] shadow-lg"
            >
              {pop.text}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
