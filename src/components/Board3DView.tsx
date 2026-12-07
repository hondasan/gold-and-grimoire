import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { Flame, Navigation } from 'lucide-react';
import { getBranchPreviewTargets } from '../engine/board';
import { getShopFee } from '../engine/economy';
import { calculateCombatPower, getScaledMonsterLevelDisplay } from '../engine/rpg';
import { GameState, SuitMark, TileState } from '../types/game';
import type { FloatingPopup } from './BoardView';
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
  isMyPreRoll: boolean;
  onRollDice: () => void;
  canChooseBranch: boolean;
  onSelectBranchDirection: (nextTileId: string) => void;
  selectingTargetTile?: boolean;
  onSelectTargetTile?: (tileId: string) => void;
  onInspectTile: (tile: TileState) => void;
  floatingPopups: FloatingPopup[];
  autoFollow: boolean;
  onChangeAutoFollow: (follow: boolean) => void;
  tiltPreset: Board3DTiltPreset;
  cameraCommand: { seq: number; kind: 'FIT' | 'FOCUS' | 'ZOOM_IN' | 'ZOOM_OUT' } | null;
  directionCandidateIds: string[];
  onWebGLFallback?: () => void;
}

const WORLD_SCALE = 0.05;

const MARK_SYMBOL: Record<SuitMark, { sym: string; colorCls: string }> = {
  SPADE: { sym: '♠', colorCls: 'text-slate-100' },
  HEART: { sym: '♥', colorCls: 'text-rose-400' },
  DIAMOND: { sym: '♦', colorCls: 'text-sky-400' },
  CLUB: { sym: '♣', colorCls: 'text-emerald-400' },
};

const FACILITY_SHORT: Record<string, string> = {
  CHECKPOINT: '🚧関所',
  TAX_OFFICE: '🏛税務',
  ARCANE_TOWER: '🔮魔塔',
  GUILD_BRANCH: '🛡ギルド',
};

function boardToWorld(x: number, y: number, w: number, h: number): [number, number] {
  return [(x - w / 2) * WORLD_SCALE, (y - h / 2) * WORLD_SCALE];
}

function getTileBaseHex(tile: TileState, ownerColor?: string, areaColor?: string): string {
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

function buildShopStructure(
  tier: number,
  roofColorHex: string,
): THREE.Group {
  const g = new THREE.Group();
  const wallMat = new THREE.MeshStandardMaterial({
    color: tier >= 4 ? 0xfef3c7 : 0xf1f5f9,
    roughness: 0.6,
    metalness: 0.08,
  });
  const roofMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(roofColorHex),
    roughness: 0.45,
    metalness: 0.15,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    roughness: 0.25,
    metalness: 0.75,
  });

  if (tier <= 0) {
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.75, 1.3), wallMat);
    body.position.y = 0.375;
    body.castShadow = true;
    const roof = new THREE.Mesh(new THREE.ConeGeometry(1.22, 0.7, 4), roofMat);
    roof.rotation.y = Math.PI / 4;
    roof.position.y = 1.05;
    roof.castShadow = true;
    g.add(body, roof);
  } else if (tier === 1) {
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.05, 1.45), wallMat);
    body.position.y = 0.525;
    body.castShadow = true;
    const roof = new THREE.Mesh(new THREE.ConeGeometry(1.42, 0.85, 4), roofMat);
    roof.rotation.y = Math.PI / 4;
    roof.position.y = 1.42;
    roof.castShadow = true;
    g.add(body, roof);
  } else if (tier === 2) {
    const body = new THREE.Mesh(new THREE.BoxGeometry(2.05, 1.45, 1.65), wallMat);
    body.position.y = 0.725;
    body.castShadow = true;
    const roof = new THREE.Mesh(new THREE.ConeGeometry(1.62, 0.95, 4), roofMat);
    roof.rotation.y = Math.PI / 4;
    roof.position.y = 1.9;
    roof.castShadow = true;
    g.add(body, roof);
  } else if (tier === 3) {
    const body = new THREE.Mesh(new THREE.BoxGeometry(2.3, 1.75, 1.85), wallMat);
    body.position.y = 0.875;
    body.castShadow = true;
    const roof = new THREE.Mesh(new THREE.ConeGeometry(1.75, 1.15, 4), roofMat);
    roof.rotation.y = Math.PI / 4;
    roof.position.y = 2.28;
    roof.castShadow = true;
    const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.35, 1.4, 8), goldMat);
    spire.position.set(0.85, 1.25, -0.55);
    spire.castShadow = true;
    g.add(body, roof, spire);
  } else {
    // Tier 4 Royal Castle
    const keep = new THREE.Mesh(new THREE.BoxGeometry(2.45, 2.05, 2.0), wallMat);
    keep.position.y = 1.025;
    keep.castShadow = true;
    const mainRoof = new THREE.Mesh(new THREE.ConeGeometry(1.7, 1.35, 4), roofMat);
    mainRoof.rotation.y = Math.PI / 4;
    mainRoof.position.y = 2.68;
    mainRoof.castShadow = true;
    const crown = new THREE.Mesh(new THREE.OctahedronGeometry(0.38, 0), goldMat);
    crown.position.y = 3.55;
    const towerOffsets: [number, number][] = [
      [-1.1, -0.8],
      [1.1, -0.8],
    ];
    for (const [tx, tz] of towerOffsets) {
      const tw = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 1.75, 8), wallMat);
      tw.position.set(tx, 0.9, tz);
      tw.castShadow = true;
      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.45, 0.65, 8), roofMat);
      cap.position.set(tx, 2.08, tz);
      g.add(tw, cap);
    }
    g.add(keep, mainRoof, crown);
  }
  return g;
}

export const Board3DView: React.FC<Board3DViewProps> = ({
  state,
  viewerPlayerId,
  highlightedAreaId,
  isMyPreRoll,
  onRollDice,
  canChooseBranch,
  onSelectBranchDirection,
  selectingTargetTile,
  onSelectTargetTile,
  onInspectTile,
  floatingPopups,
  autoFollow,
  onChangeAutoFollow,
  tiltPreset,
  cameraCommand,
  directionCandidateIds,
  onWebGLFallback,
}) => {
  const hostRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [hoveredBranchTileId, setHoveredBranchTileId] = useState<string | null>(null);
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

  const previewTargetSet = useMemo(() => {
    if (!canChooseBranch || !hoveredBranchTileId || !currentPlayer || !state.stepMove) {
      return new Set<string>();
    }
    const holidayMap: Record<string, boolean> = {};
    for (const p of state.players) holidayMap[p.id] = p.holidayTurns > 0;
    const targets = getBranchPreviewTargets(
      state.tiles,
      currentPlayer.positionTileId,
      hoveredBranchTileId,
      Math.max(0, state.stepMove.remainingSteps - 1),
      currentPlayer.id,
      holidayMap,
    );
    return new Set(targets);
  }, [canChooseBranch, hoveredBranchTileId, currentPlayer, state.stepMove, state.players, state.tiles]);

  useEffect(() => {
    if (!canChooseBranch) setHoveredBranchTileId(null);
  }, [canChooseBranch]);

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
  const camCurrentRef = useRef({ tx: 0, tz: 0, dist: 52, pitch: getPitchRad(tiltPreset) });
  const camTargetRef = useRef({ tx: 0, tz: 0, dist: 52, pitch: getPitchRad(tiltPreset) });
  const threeObjectsRef = useRef<{
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    renderer: THREE.WebGLRenderer;
    boardGroup: THREE.Group;
    tileHitMeshes: THREE.Mesh[];
  } | null>(null);

  // Projected overlay DOM refs (updated directly in rAF)
  const tileElRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const areaElRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const playerElRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const dirElRefs = useRef<Record<string, HTMLElement | null>>({});
  const popupElRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const stateRef = useRef(state);
  stateRef.current = state;
  const worldDimRef = useRef({ W, H });
  worldDimRef.current = { W, H };

  const computeFitDistance = () => {
    const el = hostRef.current;
    const cw = el?.clientWidth || 1000;
    const ch = el?.clientHeight || 680;
    const aspect = cw / Math.max(1, ch);
    const neededSpan = Math.max(worldW / Math.max(0.7, aspect), worldH) * 0.92;
    return Math.max(26, Math.min(82, neededSpan));
  };

  // Sync tilt preset
  useEffect(() => {
    camTargetRef.current.pitch = getPitchRad(tiltPreset);
  }, [tiltPreset]);

  // Auto-follow human turn movement or fit board
  useEffect(() => {
    if (!autoFollow) {
      camTargetRef.current.tx = 0;
      camTargetRef.current.tz = 0;
      camTargetRef.current.dist = computeFitDistance();
      return;
    }
    if (!currentPlayer || currentPlayer.isCpu) return;
    const t = state.tiles[currentPlayer.positionTileId];
    if (!t) return;
    const [wx, wz] = boardToWorld(t.x, t.y, W, H);
    camTargetRef.current.tx = wx;
    camTargetRef.current.tz = wz;
    camTargetRef.current.dist = isLargeMap ? 33 : 29;
  }, [autoFollow, currentPlayer?.id, currentPlayer?.isCpu, currentPlayer?.positionTileId, W, H, isLargeMap]);

  // External camera button commands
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
        camTargetRef.current.dist = isLargeMap ? 33 : 29;
      }
    } else if (cameraCommand.kind === 'ZOOM_IN') {
      camTargetRef.current.dist = Math.max(18, camTargetRef.current.dist * 0.82);
    } else if (cameraCommand.kind === 'ZOOM_OUT') {
      camTargetRef.current.dist = Math.min(88, camTargetRef.current.dist * 1.2);
    }
  }, [cameraCommand]);

  // Initialize Three.js WebGLRenderer & animation/projection loop once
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
    renderer.toneMappingExposure = 1.08;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x091122);
    scene.fog = new THREE.FogExp2(0x091122, 0.0055);

    const cw = Math.max(1, container.clientWidth);
    const ch = Math.max(1, container.clientHeight);
    const camera = new THREE.PerspectiveCamera(42, cw / ch, 0.5, 260);
    renderer.setSize(cw, ch, false);

    // Studio Lighting (DQ diorama warm key + cool fill)
    const hemi = new THREE.HemisphereLight(0xdbeafe, 0x1e293b, 1.15);
    scene.add(hemi);

    const dir = new THREE.DirectionalLight(0xfff4d6, 1.65);
    dir.position.set(24, 48, 28);
    dir.castShadow = true;
    dir.shadow.mapSize.set(1024, 1024);
    dir.shadow.camera.near = 5;
    dir.shadow.camera.far = 140;
    dir.shadow.camera.left = -45;
    dir.shadow.camera.right = 45;
    dir.shadow.camera.top = 45;
    dir.shadow.camera.bottom = -45;
    dir.shadow.bias = -0.0005;
    scene.add(dir);

    const rim = new THREE.DirectionalLight(0x60a5fa, 0.55);
    rim.position.set(-28, 20, -24);
    scene.add(rim);

    const boardGroup = new THREE.Group();
    scene.add(boardGroup);

    threeObjectsRef.current = {
      scene,
      camera,
      renderer,
      boardGroup,
      tileHitMeshes: [],
    };

    // Init fit distance on mount
    const fitD = computeFitDistance();
    camCurrentRef.current.dist = fitD;
    camTargetRef.current.dist = fitD;

    const resize = () => {
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    };
    const ro = new ResizeObserver(resize);
    ro.observe(container);

    const projVec = new THREE.Vector3();
    const tmpVec = new THREE.Vector3();
    let rafId = 0;

    const animate = () => {
      rafId = window.requestAnimationFrame(animate);
      const cur = camCurrentRef.current;
      const tgt = camTargetRef.current;
      cur.tx += (tgt.tx - cur.tx) * 0.16;
      cur.tz += (tgt.tz - cur.tz) * 0.16;
      cur.dist += (tgt.dist - cur.dist) * 0.16;
      cur.pitch += (tgt.pitch - cur.pitch) * 0.14;

      const camY = cur.dist * Math.sin(cur.pitch);
      const camZ = cur.tz + cur.dist * Math.cos(cur.pitch);
      camera.position.set(cur.tx, camY, camZ);
      camera.lookAt(cur.tx, 0.4, cur.tz);
      camera.updateMatrixWorld();

      renderer.render(scene, camera);

      // Project 2D billboard sprites & readable high-contrast badges onto viewport
      const vw = container.clientWidth;
      const vh = container.clientHeight;
      const st = stateRef.current;
      const dim = worldDimRef.current;

      const projectPoint = (wx: number, wy: number, wz: number) => {
        tmpVec.set(wx, wy, wz);
        projVec.copy(tmpVec).project(camera);
        const sx = (projVec.x * 0.5 + 0.5) * vw;
        const sy = (-projVec.y * 0.5 + 0.5) * vh;
        const camDist = camera.position.distanceTo(tmpVec);
        const sc = Math.max(0.6, Math.min(1.25, 36 / Math.max(12, camDist)));
        const visible = projVec.z >= -1 && projVec.z <= 1 && sx > -140 && sx < vw + 140 && sy > -140 && sy < vh + 140;
        return { sx, sy, sc, visible };
      };

      for (const aid of st.areaOrder) {
        const el = areaElRefs.current[aid];
        if (!el) continue;
        const area = st.areas[aid];
        if (!area) continue;
        const [wx, wz] = boardToWorld(area.labelX, area.labelY, dim.W, dim.H);
        const { sx, sy, sc, visible } = projectPoint(wx, 0.28, wz);
        if (!visible) {
          el.style.opacity = '0';
        } else {
          el.style.opacity = '1';
          el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -50%) scale(${Math.max(0.7, sc).toFixed(3)})`;
        }
      }

      for (const tid of st.tileOrder) {
        const el = tileElRefs.current[tid];
        if (!el) continue;
        const t = st.tiles[tid];
        if (!t) continue;
        const [wx, wz] = boardToWorld(t.x, t.y, dim.W, dim.H);
        const { sx, sy, sc, visible } = projectPoint(wx, 0.55, wz);
        if (!visible) {
          el.style.opacity = '0';
          el.style.pointerEvents = 'none';
        } else {
          el.style.opacity = '1';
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
          continue;
        }
        const t = st.tiles[p.positionTileId];
        if (!t) continue;
        const sibs = pBuckets[p.positionTileId] ?? [p.id];
        const sibIdx = sibs.indexOf(p.id);
        const offsetWorldX = sibs.length === 1 ? 0 : (sibIdx - (sibs.length - 1) / 2) * 1.45;
        const offsetWorldZ = sibs.length > 2 && sibIdx % 2 === 1 ? 0.65 : 0;
        const [wx, wz] = boardToWorld(t.x, t.y, dim.W, dim.H);
        const { sx, sy, sc, visible } = projectPoint(wx + offsetWorldX, 1.35, wz + offsetWorldZ);
        if (!visible) {
          el.style.opacity = '0';
        } else {
          el.style.opacity = '1';
          el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -75%) scale(${Math.max(0.75, sc).toFixed(3)})`;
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
          const { sx, sy, sc, visible } = projectPoint(cx + (dx / len) * 2.8, 1.15, cz + (dz / len) * 2.8);
          if (!visible) {
            el.style.opacity = '0';
          } else {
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
        const { sx, sy, visible } = projectPoint(wx, 2.75, wz);
        if (visible) {
          el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -100%)`;
        }
      }
    };
    rafId = window.requestAnimationFrame(animate);

    return () => {
      window.cancelAnimationFrame(rafId);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      ro.disconnect();
      renderer.dispose();
      threeObjectsRef.current = null;
    };
  }, []);

  // Rebuild 3D board diorama geometry whenever tiles/owners/boss/highlights change
  useEffect(() => {
    const ctx = threeObjectsRef.current;
    if (!ctx) return;
    const { boardGroup } = ctx;

    // Clean up old meshes cleanly
    while (boardGroup.children.length > 0) {
      const child = boardGroup.children[0];
      boardGroup.remove(child);
      child.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.geometry) mesh.geometry.dispose();
        if (mesh.material) {
          const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
          mats.forEach((m) => m.dispose());
        }
      });
    }
    ctx.tileHitMeshes = [];

    // 1. Thick tabletop diorama base + map background plane
    const baseBox = new THREE.Mesh(
      new THREE.BoxGeometry(worldW + 4.5, 2.2, worldH + 4.5),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.75, metalness: 0.25 }),
    );
    baseBox.position.y = -1.14;
    baseBox.receiveShadow = true;
    boardGroup.add(baseBox);

    const trimBox = new THREE.Mesh(
      new THREE.BoxGeometry(worldW + 5.1, 0.32, worldH + 5.1),
      new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.35, metalness: 0.72 }),
    );
    trimBox.position.y = -0.18;
    boardGroup.add(trimBox);

    const groundMat = new THREE.MeshStandardMaterial({
      color: 0x1e3a2f,
      roughness: 0.9,
      metalness: 0.05,
    });
    const texLoader = new THREE.TextureLoader();
    const mapUrl = `${import.meta.env.BASE_URL}assets/maps/${state.mapId}.jpg`;
    texLoader.load(
      mapUrl,
      (tex) => {
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = 4;
        groundMat.map = tex;
        groundMat.color.setHex(0xffffff);
        groundMat.needsUpdate = true;
      },
      undefined,
      () => {
        // fallback green slate tint already active
      },
    );
    const groundPlane = new THREE.Mesh(new THREE.PlaneGeometry(worldW, worldH), groundMat);
    groundPlane.rotation.x = -Math.PI / 2;
    groundPlane.position.y = 0.01;
    groundPlane.receiveShadow = true;
    boardGroup.add(groundPlane);

    // 2. 3D stone roads between adjacent tiles
    const roadMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.8 });
    const roadBorderMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.85 });
    for (const id of state.tileOrder) {
      const t = state.tiles[id];
      const [x1, z1] = boardToWorld(t.x, t.y, W, H);
      for (const nid of t.neighbors) {
        if (t.id >= nid) continue;
        const n = state.tiles[nid];
        if (!n) continue;
        const [x2, z2] = boardToWorld(n.x, n.y, W, H);
        const len = Math.hypot(x2 - x1, z2 - z1);
        const angle = Math.atan2(x2 - x1, z2 - z1);

        const roadRim = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.1, len), roadBorderMat);
        roadRim.position.set((x1 + x2) / 2, 0.06, (z1 + z2) / 2);
        roadRim.rotation.y = angle;
        const roadTop = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.12, len), roadMat);
        roadTop.position.set((x1 + x2) / 2, 0.08, (z1 + z2) / 2);
        roadTop.rotation.y = angle;
        roadTop.receiveShadow = true;
        boardGroup.add(roadRim, roadTop);
      }
    }

    // 3. Warp Portal glowing energy arcs
    const seenWarps = new Set<string>();
    for (const id of state.tileOrder) {
      const t = state.tiles[id];
      if (t.type !== 'WARP' || !t.warpTargetId) continue;
      const target = state.tiles[t.warpTargetId];
      if (!target) continue;
      const pairKey = [t.id, target.id].sort().join('_');
      if (seenWarps.has(pairKey)) continue;
      seenWarps.add(pairKey);

      const [x1, z1] = boardToWorld(t.x, t.y, W, H);
      const [x2, z2] = boardToWorld(target.x, target.y, W, H);
      const midX = (x1 + x2) / 2;
      const midZ = (z1 + z2) / 2;
      const span = Math.hypot(x2 - x1, z2 - z1);
      const curve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(x1, 0.6, z1),
        new THREE.Vector3(midX, Math.min(9, 2.5 + span * 0.14), midZ),
        new THREE.Vector3(x2, 0.6, z2),
      );
      const tubeGeo = new THREE.TubeGeometry(curve, 24, 0.12, 8, false);
      const warpCol = new THREE.Color(t.warpColor ?? '#38bdf8');
      const tubeMat = new THREE.MeshStandardMaterial({
        color: warpCol,
        emissive: warpCol,
        emissiveIntensity: 0.55,
        transparent: true,
        opacity: 0.72,
      });
      boardGroup.add(new THREE.Mesh(tubeGeo, tubeMat));
    }

    // 4. 3D Tile Pedestals + Shops + Landmark Structures
    const pw = tileSize.w * WORLD_SCALE * 0.92;
    const ph = tileSize.h * WORLD_SCALE * 0.92;
    const pedestalBaseMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.7,
      metalness: 0.2,
    });

    for (const tid of state.tileOrder) {
      const tile = state.tiles[tid];
      const [wx, wz] = boardToWorld(tile.x, tile.y, W, H);
      const owner = tile.ownerId ? state.players.find((p) => p.id === tile.ownerId) : null;
      const area = tile.areaId ? state.areas[tile.areaId] : null;
      const topHex = getTileBaseHex(tile, owner?.color, area?.color);

      const isAreaLit = Boolean(highlightedAreaId && tile.areaId === highlightedAreaId);
      const isBranchNext = Boolean(
        canChooseBranch && state.stepMove?.validNextTileIds.includes(tile.id),
      );
      const isPreviewTarget = previewTargetSet.has(tile.id);
      const isTargetCandidate = Boolean(selectingTargetTile);
      const isBoss = Boolean(state.fieldBoss && state.fieldBoss.tileId === tile.id);
      const isRaided = Boolean(tile.raidedMonsterTier);

      const topColor = new THREE.Color(topHex);
      const topMat = new THREE.MeshStandardMaterial({
        color: topColor,
        roughness: 0.55,
        metalness: 0.12,
        emissive: isAreaLit || isBranchNext ? topColor : new THREE.Color(0x000000),
        emissiveIntensity: isAreaLit ? 0.35 : isBranchNext ? 0.3 : 0,
      });

      const baseMesh = new THREE.Mesh(new THREE.BoxGeometry(pw, 0.36, ph), pedestalBaseMat);
      baseMesh.position.set(wx, 0.2, wz);
      baseMesh.castShadow = true;
      baseMesh.receiveShadow = true;

      const capMesh = new THREE.Mesh(new THREE.BoxGeometry(pw * 0.92, 0.14, ph * 0.92), topMat);
      capMesh.position.set(wx, 0.42, wz);
      capMesh.receiveShadow = true;
      capMesh.userData = { tileId: tile.id };
      ctx.tileHitMeshes.push(capMesh);
      boardGroup.add(baseMesh, capMesh);

      // Highlight aura ring for special states
      const ringColorHex = isBoss
        ? 0xf43f5e
        : isRaided
          ? 0xef4444
          : isBranchNext || isAreaLit
            ? 0xfacc15
            : isPreviewTarget
              ? 0x38bdf8
              : isTargetCandidate
                ? 0xc084fc
                : (tile.cursedTurns ?? 0) > 0
                  ? 0xa855f7
                  : null;
      if (ringColorHex !== null) {
        const ring = new THREE.Mesh(
          new THREE.RingGeometry(Math.max(pw, ph) * 0.52, Math.max(pw, ph) * 0.64, 24),
          new THREE.MeshBasicMaterial({
            color: ringColorHex,
            side: THREE.DoubleSide,
          }),
        );
        ring.rotation.x = -Math.PI / 2;
        ring.position.set(wx, 0.52, wz);
        boardGroup.add(ring);
      }

      // 3D Miniature Buildings on SHOP / BANK / CASINO / ARMORY / ARCANE_SHOP / VACANT
      if (tile.type === 'SHOP') {
        const shopPrice = tile.shopValue ?? tile.basePrice ?? 250;
        const tier = getShopBuildingTier(owner?.id, shopPrice, tile.basePrice ?? 250);
        const house = buildShopStructure(tier, owner?.color ?? '#92400e');
        house.position.set(wx, 0.49, wz - ph * 0.12);
        house.scale.setScalar(0.86);
        boardGroup.add(house);
      } else if (tile.type === 'BANK') {
        const marbleMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 });
        const goldDomeMat = new THREE.MeshStandardMaterial({
          color: 0xfacc15,
          roughness: 0.25,
          metalness: 0.8,
        });
        const temple = new THREE.Mesh(new THREE.BoxGeometry(2.5, 1.35, 1.9), marbleMat);
        temple.position.set(wx, 1.15, wz);
        temple.castShadow = true;
        const dome = new THREE.Mesh(
          new THREE.SphereGeometry(1.0, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2),
          goldDomeMat,
        );
        dome.position.set(wx, 1.82, wz);
        dome.castShadow = true;
        boardGroup.add(temple, dome);
      } else if (tile.type === 'CASINO') {
        const casinoTower = new THREE.Mesh(
          new THREE.CylinderGeometry(0.8, 1.15, 1.8, 6),
          new THREE.MeshStandardMaterial({
            color: 0xc026d3,
            emissive: 0x701a75,
            emissiveIntensity: 0.35,
            roughness: 0.35,
          }),
        );
        casinoTower.position.set(wx, 1.38, wz);
        casinoTower.castShadow = true;
        const star = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.55, 0),
          new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.7, roughness: 0.2 }),
        );
        star.position.set(wx, 2.55, wz);
        boardGroup.add(casinoTower, star);
      } else if (tile.type === 'WARP') {
        const gateCol = new THREE.Color(tile.warpColor ?? '#38bdf8');
        const torus = new THREE.Mesh(
          new THREE.TorusGeometry(0.95, 0.16, 8, 20),
          new THREE.MeshStandardMaterial({
            color: gateCol,
            emissive: gateCol,
            emissiveIntensity: 0.45,
          }),
        );
        torus.position.set(wx, 1.32, wz - 0.3);
        boardGroup.add(torus);
      } else if (tile.type === 'VACANT' && tile.ownerId && tile.facilityType) {
        const facColor =
          tile.facilityType === 'ARCANE_TOWER'
            ? 0x7c3aed
            : tile.facilityType === 'GUILD_BRANCH'
              ? 0xd97706
              : 0x475569;
        const tower = new THREE.Mesh(
          new THREE.CylinderGeometry(0.6, 0.9, 1.9, 8),
          new THREE.MeshStandardMaterial({ color: facColor, roughness: 0.45 }),
        );
        tower.position.set(wx, 1.4, wz);
        tower.castShadow = true;
        boardGroup.add(tower);
      }
    }
  }, [
    state.mapId,
    state.tileOrder,
    state.tiles,
    state.players,
    state.areas,
    state.fieldBoss,
    highlightedAreaId,
    canChooseBranch,
    state.stepMove,
    previewTargetSet,
    selectingTargetTile,
    W,
    H,
    worldW,
    worldH,
    tileSize.w,
    tileSize.h,
  ]);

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
      onChangeAutoFollow(false);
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
      if (autoFollow) onChangeAutoFollow(false);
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

    if (drag && !drag.moved && threeObjectsRef.current && hostRef.current) {
      const rect = hostRef.current.getBoundingClientRect();
      const ndc = new THREE.Vector2(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        -((e.clientY - rect.top) / rect.height) * 2 + 1,
      );
      const ray = new THREE.Raycaster();
      ray.setFromCamera(ndc, threeObjectsRef.current.camera);
      const hits = ray.intersectObjects(threeObjectsRef.current.tileHitMeshes, false);
      const hitTid = hits[0]?.object?.userData?.tileId as string | undefined;
      if (hitTid && state.tiles[hitTid]) {
        const tile = state.tiles[hitTid];
        if (canChooseBranch && state.stepMove?.validNextTileIds.includes(hitTid)) {
          onSelectBranchDirection(hitTid);
        } else if (selectingTargetTile && onSelectTargetTile) {
          onSelectTargetTile(hitTid);
        } else {
          onInspectTile(tile);
        }
      }
    }
  };

  const handleWheel = (e: React.WheelEvent) => {
    if (autoFollow) onChangeAutoFollow(false);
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
      className="relative w-full h-full overflow-hidden bg-[#091122] select-none touch-none"
    >
      <canvas ref={canvasRef} className="block w-full h-full" />

      {/* 3D空間上のタイルに同期追従する高コントラスト2D情報タグ＆敵スプライト */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden z-10">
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
              key={`a3d_${aid}`}
              ref={(el) => {
                areaElRefs.current[aid] = el;
              }}
              className={`dq-window absolute top-0 left-0 px-2.5 py-0.5 rounded-lg flex items-center gap-1.5 whitespace-nowrap will-change-transform ${
                isHi ? 'border-amber-400 ring-2 ring-amber-400/70' : 'border-white/40'
              }`}
            >
              <span className="font-dq px-1 rounded bg-slate-800 border border-amber-400/60 text-amber-300 font-black text-[10px]">
                {tag}
              </span>
              <span className="font-dq text-[11px] font-black text-white">{area.name}</span>
              <span className="font-dq text-[11px] text-amber-300 font-black tabular-nums">
                {area.stockPrice}G
              </span>
              {monopolyPlayer && (
                <span className="text-[10px] font-black px-1.5 rounded bg-amber-400 text-slate-950">
                  👑{monopolyPlayer.name.replace('(CPU)', '').slice(0, 4)}
                </span>
              )}
            </div>
          );
        })}

        {state.tileOrder.map((tid) => {
          const tile = state.tiles[tid];
          const area = tile.areaId ? state.areas[tile.areaId] : null;
          const areaTag = tile.areaId ? areaTagById[tile.areaId] : null;
          const owner = tile.ownerId ? state.players.find((p) => p.id === tile.ownerId) : null;
          const shopPrice = tile.shopValue ?? tile.basePrice ?? 250;
          const isOwnShop = Boolean(owner && viewer && owner.id === viewer.id);
          const isRivalShop = Boolean(owner && viewer && owner.id !== viewer.id);
          const canAffordEmpty = tile.type === 'SHOP' && !owner && (viewer?.cash ?? 0) >= shopPrice;
          const fee =
            owner && (tile.type === 'SHOP' || tile.type === 'VACANT')
              ? getShopFee(state, tile, viewer?.cash ?? 1000, viewer ?? undefined)
              : 0;
          const buildingTier =
            tile.type === 'SHOP'
              ? getShopBuildingTier(owner?.id, shopPrice, tile.basePrice ?? 250)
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
          const isPreviewTarget = previewTargetSet.has(tile.id);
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

          let previewCallout: string | null = null;
          if (isPreviewTarget) {
            if (bossOnTile) previewCallout = `👑BOSS ${bossOnTile.name}`;
            else if (tile.raidedMonsterTier) previewCallout = `👹占拠魔物とバトル!`;
            else if (primaryRival) previewCallout = `⚔VS Lv${primaryRival.level}(${pvpMatchLabel})`;
            else if (isRivalShop && fee > 0) previewCallout = `💸払 ${fee}G`;
            else if (tile.type === 'SHOP' && !owner) previewCallout = canAffordEmpty ? `🏪買 ${shopPrice}G` : `🔒資金不足`;
            else if (tile.type === 'TREASURE') previewCallout = `🎁宝箱!`;
          }

          return (
            <button
              key={`t3d_${tile.id}`}
              ref={(el) => {
                tileElRefs.current[tile.id] = el;
              }}
              type="button"
              data-tile={tile.id}
              onMouseEnter={() => {
                if (isBranchNext) setHoveredBranchTileId(tile.id);
              }}
              onMouseLeave={() => {
                if (isBranchNext) setHoveredBranchTileId(null);
              }}
              onClick={() => {
                if (isBranchNext) onSelectBranchDirection(tile.id);
                else if (isTargetCandidate && onSelectTargetTile) onSelectTargetTile(tile.id);
                else onInspectTile(tile);
              }}
              className="pointer-events-auto absolute top-0 left-0 flex flex-col items-center gap-0.5 will-change-transform group"
            >
              {/* フィールドボス立ち絵＆HPバッジ */}
              {bossOnTile && (
                <div className="flex flex-col items-center -mb-1">
                  <span className="font-dq px-2 py-0.5 rounded-full bg-gradient-to-r from-rose-700 to-amber-600 border border-white text-[10px] font-black text-white whitespace-nowrap shadow-xl animate-pulse">
                    👑BOSS {bossOnTile.name.slice(0, 6)} ♥{bossOnTile.stats.hp}
                  </span>
                  <MonsterPixelSprite
                    monsterId={bossOnTile.spriteDefId}
                    size={42}
                    className="drop-shadow-[0_6px_10px_rgba(0,0,0,0.95)]"
                  />
                </div>
              )}

              {/* 通常モンスター / 占拠魔物 2D立ち絵 */}
              {!bossOnTile && (tile.type === 'MONSTER' || Boolean(tile.raidedMonsterTier)) && (
                <MonsterPixelSprite
                  monsterId={monsterTierSpriteId}
                  size={30}
                  className="-mb-1 drop-shadow-[0_4px_6px_rgba(0,0,0,0.9)]"
                />
              )}

              {/* PvP 予告ラベル */}
              {primaryRival && (
                <div className="font-dq px-1.5 py-0.5 rounded-full bg-slate-950/95 border border-rose-400 text-rose-200 text-[10px] font-black whitespace-nowrap shadow-md">
                  ⚔VS {primaryRival.name.replace('(CPU)', '').slice(0, 4)}({pvpMatchLabel})
                </div>
              )}

              {/* くっきり高コントラスト数値プレート */}
              {area && areaTag ? (
                <div
                  className={`rounded-lg bg-[#050812]/92 px-1.5 py-0.5 border-2 shadow-lg flex flex-col items-center min-w-[66px] transition group-hover:scale-105 ${
                    tile.raidedMonsterTier
                      ? 'border-rose-500 ring-2 ring-rose-400'
                      : isBranchNext
                        ? 'border-amber-300 ring-2 ring-amber-400'
                        : isRivalShop
                          ? 'border-rose-400'
                          : isOwnShop
                            ? 'border-amber-300'
                            : canAffordEmpty
                              ? 'border-emerald-400'
                              : 'border-slate-500/80'
                  }`}
                >
                  <div className="w-full flex items-center justify-between gap-1 text-[10px] font-dq font-black leading-none mb-0.5">
                    <span className="px-1 rounded bg-slate-800 text-amber-300">{areaTag}</span>
                    {tile.raidedMonsterTier ? (
                      <span className="text-rose-300">👹占拠</span>
                    ) : owner ? (
                      <span className="flex items-center gap-0.5">
                        <span
                          className="inline-block w-2 h-2 rounded-full border border-white"
                          style={{ backgroundColor: owner.color }}
                        />
                        <span className="text-amber-200">
                          {buildingTier === 4 ? '👑' : '★'.repeat(buildingTier)}
                        </span>
                      </span>
                    ) : (
                      <span className={canAffordEmpty ? 'text-emerald-300' : 'text-slate-400'}>
                        {canAffordEmpty ? '買可' : '空店'}
                      </span>
                    )}
                    {(tile.cursedTurns ?? 0) > 0 && <Flame className="w-3 h-3 text-purple-300" />}
                  </div>
                  <div className="font-dq font-black text-[12px] leading-none tabular-nums whitespace-nowrap flex items-center gap-1">
                    {owner ? (
                      <>
                        <span className="text-slate-200">{shopPrice}</span>
                        <span className="text-slate-500">/</span>
                        <span className={isRivalShop ? 'text-rose-300' : 'text-amber-300'}>
                          {isRivalShop ? `払${fee}` : `料${fee}`}
                        </span>
                      </>
                    ) : (
                      <span className={canAffordEmpty ? 'text-emerald-300' : 'text-white'}>
                        {shopPrice}G
                      </span>
                    )}
                  </div>
                </div>
              ) : (
                <div
                  className={`font-dq px-2 py-0.5 rounded-lg bg-[#050812]/92 border-2 text-[11px] font-black whitespace-nowrap shadow-lg flex items-center gap-1 ${
                    isBranchNext
                      ? 'border-amber-300 text-amber-200'
                      : 'border-slate-500/80 text-white'
                  }`}
                >
                  {tile.type === 'MARK' && tile.mark ? (
                    <>
                      <span className={`text-sm leading-none ${MARK_SYMBOL[tile.mark].colorCls}`}>
                        {MARK_SYMBOL[tile.mark].sym}
                      </span>
                      <span>マーク</span>
                    </>
                  ) : tile.type === 'BANK' ? (
                    <span className="text-amber-300">🏦 BANK</span>
                  ) : tile.type === 'STOCK' ? (
                    <span className="text-emerald-300">📈 株</span>
                  ) : tile.type === 'CHANCE' ? (
                    <span className="text-amber-300">❓ CHANCE</span>
                  ) : tile.type === 'CASINO' ? (
                    <span className="text-fuchsia-300">🎰 カジノ</span>
                  ) : tile.type === 'TREASURE' ? (
                    <span className="text-amber-300">🎁 宝箱</span>
                  ) : tile.type === 'MONSTER' ? (
                    <span className="text-rose-300">
                      ⚔ 敵Lv{getScaledMonsterLevelDisplay(tile.monsterTier ?? 1, state.turn)}
                    </span>
                  ) : tile.type === 'WARP' ? (
                    <span className="text-sky-300">{tile.warpLabel ?? '🌀 ワープ'}</span>
                  ) : tile.type === 'HOLIDAY' ? (
                    <span className="text-indigo-200">🌴 休日</span>
                  ) : tile.type === 'ARMORY' ? (
                    <span className="text-slate-200">🗡 武器屋</span>
                  ) : tile.type === 'ARCANE_SHOP' ? (
                    <span className="text-purple-200">🔮 魔法屋</span>
                  ) : tile.type === 'VACANT' && tile.facilityType ? (
                    <span className="text-amber-200">
                      {FACILITY_SHORT[tile.facilityType] ?? '施設'}
                      {owner ? ` ${isRivalShop ? `払${fee}` : `料${fee}`}` : ''}
                    </span>
                  ) : (
                    <span>{tile.name}</span>
                  )}
                </div>
              )}

              {previewCallout && (
                <div className="font-dq px-2 py-0.5 rounded-full bg-slate-950 border border-amber-400 text-amber-300 text-[10px] font-black whitespace-nowrap shadow-lg">
                  {previewCallout}
                </div>
              )}
            </button>
          );
        })}

        {/* 2Dドット絵キャラクター群（3D盤面上に常に正面でクッキリ描画） */}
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
              onClick={() => {
                if (clickableToRoll) onRollDice();
              }}
              className={`absolute top-0 left-0 flex flex-col items-center will-change-transform ${
                clickableToRoll ? 'pointer-events-auto cursor-pointer z-30' : 'pointer-events-none z-20'
              } ${isHopping ? 'animate-token-hop' : ''}`}
              title={clickableToRoll ? 'クリックしてサイコロを振る' : `${p.name} Lv.${p.level}`}
            >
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
              <div
                style={{ backgroundColor: p.color }}
                className="font-dq -mt-0.5 px-2 py-0.5 rounded-full border border-white text-white font-black text-[10px] leading-tight whitespace-nowrap shadow-lg flex items-center gap-1"
              >
                <span>{shortName}</span>
                <span className="text-amber-200 tabular-nums">Lv{p.level}</span>
              </div>
            </button>
          );
        })}

        {/* 進行方向・分岐矢印 */}
        {directionCandidateIds.map((nid) => {
          const nt = state.tiles[nid];
          const curTile = currentPlayer ? state.tiles[currentPlayer.positionTileId] : null;
          if (!nt || !curTile) return null;
          const angleDeg = (Math.atan2(nt.y - curTile.y, nt.x - curTile.x) * 180) / Math.PI + 90;

          if (canChooseBranch) {
            return (
              <button
                key={`d3d_${nid}`}
                ref={(el) => {
                  dirElRefs.current[nid] = el;
                }}
                type="button"
                data-dir={nid}
                onMouseEnter={() => setHoveredBranchTileId(nid)}
                onMouseLeave={() => setHoveredBranchTileId(null)}
                onClick={() => onSelectBranchDirection(nid)}
                className="pointer-events-auto absolute top-0 left-0 z-40 w-12 h-12 rounded-full bg-gradient-to-b from-amber-300 to-amber-500 hover:brightness-110 border-2 border-white shadow-[0_0_20px_rgba(251,191,36,0.9)] flex items-center justify-center animate-arrow-pulse cursor-pointer"
                title={`${nt.name} 方面へ進む`}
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
                key={`g3d_${nid}`}
                ref={(el) => {
                  dirElRefs.current[nid] = el;
                }}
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

        {/* フローティング数値ポップ */}
        {floatingPopups.map((pop) => (
          <div
            key={pop.id}
            data-tileid={pop.tileId}
            ref={(el) => {
              popupElRefs.current[pop.id] = el;
            }}
            style={{ color: pop.color }}
            className="absolute top-0 left-0 z-40 pointer-events-none animate-float-up font-dq font-black text-sm sm:text-base whitespace-nowrap bg-slate-950/95 px-2.5 py-0.5 rounded-full border-2 border-amber-400 shadow-lg"
          >
            {pop.text}
          </div>
        ))}
      </div>
    </div>
  );
};
