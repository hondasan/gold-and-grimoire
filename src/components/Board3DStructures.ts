import * as THREE from 'three';
import { VacantFacilityType } from '../types/game';

export interface FloatingItem {
  obj: THREE.Object3D;
  baseY: number;
  amp: number;
  speed: number;
  phase?: number;
}

export interface StructureBuildResult {
  group: THREE.Group;
  spinners: THREE.Object3D[];
  floaters: FloatingItem[];
}

interface SharedProceduralTextures {
  halfTimber: THREE.CanvasTexture;
  brickWall: THREE.CanvasTexture;
  royalMarble: THREE.CanvasTexture;
  shingleRoof: THREE.CanvasTexture;
  stripedAwning: THREE.CanvasTexture;
  mullionWindow: THREE.CanvasTexture;
  chestWood: THREE.CanvasTexture;
  cobbleRoad: THREE.CanvasTexture;
}

let cachedTextures: SharedProceduralTextures | null = null;

function makeCanvasTex(
  size: number,
  draw: (ctx: CanvasRenderingContext2D, size: number) => void,
  repeatX = 1,
  repeatY = 1,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    draw(ctx, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.userData = { shared: true };
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

function getSharedTextures(): SharedProceduralTextures {
  if (cachedTextures) return cachedTextures;

  // 1. 木組み漆喰壁（チューダー風ハーフティンバー）
  const halfTimber = makeCanvasTex(128, (ctx, s) => {
    ctx.fillStyle = '#f8f0dc';
    ctx.fillRect(0, 0, s, s);
    // 微細なしっくい陰影
    ctx.fillStyle = 'rgba(180, 155, 115, 0.14)';
    for (let y = 0; y < s; y += 8) {
      ctx.fillRect((y * 5) % s, y, 6, 3);
    }
    // 下部石積み基礎
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(0, s * 0.78, s, s * 0.22);
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 2;
    for (let x = 0; x < s; x += 24) {
      ctx.strokeRect(x, s * 0.78, 24, 14);
      ctx.strokeRect(x - 12, s * 0.89, 24, 14);
    }
    // ダークオーク梁
    ctx.fillStyle = '#5c3415';
    ctx.fillRect(0, 0, s, 10);
    ctx.fillRect(0, s * 0.74, s, 8);
    ctx.fillRect(0, 0, 10, s * 0.78);
    ctx.fillRect(s - 10, 0, 10, s * 0.78);
    ctx.fillRect(s * 0.46, 0, 8, s * 0.78);
    // 斜め筋交い
    ctx.strokeStyle = '#5c3415';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(10, s * 0.74);
    ctx.lineTo(s * 0.46, 10);
    ctx.moveTo(s - 10, s * 0.74);
    ctx.lineTo(s * 0.54, 10);
    ctx.stroke();
  });

  // 2. 温かみある赤茶レンガ壁
  const brickWall = makeCanvasTex(128, (ctx, s) => {
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(0, 0, s, s);
    const rows = 8;
    const cols = 4;
    const rh = s / rows;
    const rw = s / cols;
    const shades = ['#b45309', '#9a3412', '#c2410c', '#92400e'];
    for (let r = 0; r < rows; r++) {
      const offset = r % 2 === 0 ? 0 : rw * 0.5;
      for (let c = -1; c <= cols; c++) {
        ctx.fillStyle = shades[(r * 3 + Math.abs(c)) % shades.length];
        ctx.fillRect(c * rw + offset + 1.5, r * rh + 1.5, rw - 3, rh - 3);
      }
    }
  });

  // 3. 大理石＆ゴールドトリム（王宮・銀行用）
  const royalMarble = makeCanvasTex(128, (ctx, s) => {
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, s, s);
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.moveTo(0, i * 22 + 8);
      ctx.bezierCurveTo(s * 0.35, i * 22 + 18, s * 0.65, i * 22 - 4, s, i * 22 + 12);
      ctx.stroke();
    }
    ctx.fillStyle = '#eab308';
    ctx.fillRect(0, 0, s, 6);
    ctx.fillRect(0, s - 8, s, 8);
  });

  // 4. グレースケール重なり瓦（color乗算で所有者色に対応）
  const shingleRoof = makeCanvasTex(128, (ctx, s) => {
    ctx.fillStyle = '#d4d4d8';
    ctx.fillRect(0, 0, s, s);
    const rows = 8;
    const rh = s / rows;
    const rw = 24;
    for (let r = 0; r < rows; r++) {
      const offset = (r % 2) * (rw / 2);
      ctx.fillStyle = r % 2 === 0 ? '#e4e4e7' : '#cbd5e1';
      ctx.fillRect(0, r * rh, s, rh);
      ctx.strokeStyle = '#71717a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, (r + 1) * rh);
      ctx.lineTo(s, (r + 1) * rh);
      ctx.stroke();
      for (let x = -rw; x <= s + rw; x += rw) {
        ctx.beginPath();
        ctx.moveTo(x + offset, r * rh);
        ctx.lineTo(x + offset, (r + 1) * rh);
        ctx.stroke();
      }
    }
  });

  // 5. 縞々オーニング（color乗算で所有者カラー×白縞に）
  const stripedAwning = makeCanvasTex(128, (ctx, s) => {
    const stripes = 8;
    const w = s / stripes;
    for (let i = 0; i < stripes; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#ffffff' : '#64748b';
      ctx.fillRect(i * w, 0, w, s);
    }
  });

  // 6. 暖色格子窓
  const mullionWindow = makeCanvasTex(64, (ctx, s) => {
    const grad = ctx.createRadialGradient(s * 0.5, s * 0.45, 4, s * 0.5, s * 0.5, s * 0.65);
    grad.addColorStop(0, '#fef9c3');
    grad.addColorStop(0.6, '#fde047');
    grad.addColorStop(1, '#d97706');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, s, s);
    ctx.strokeStyle = '#451a03';
    ctx.lineWidth = 6;
    ctx.strokeRect(2, 2, s - 4, s - 4);
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(s / 2, 0);
    ctx.lineTo(s / 2, s);
    ctx.moveTo(0, s / 2);
    ctx.lineTo(s, s / 2);
    ctx.stroke();
  });

  // 7. 宝箱の鋲打ちオーク板目
  const chestWood = makeCanvasTex(128, (ctx, s) => {
    ctx.fillStyle = '#7c2d12';
    ctx.fillRect(0, 0, s, s);
    const planks = 4;
    const ph = s / planks;
    for (let i = 0; i < planks; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#9a3412' : '#78350f';
      ctx.fillRect(0, i * ph + 2, s, ph - 4);
      ctx.fillStyle = '#451a03';
      ctx.fillRect(0, (i + 1) * ph - 2, s, 2);
    }
    // 金具ライン
    ctx.fillStyle = '#eab308';
    ctx.fillRect(10, 0, 14, s);
    ctx.fillRect(s - 24, 0, 14, s);
  });

  // 8. 石畳街道テクスチャ
  const cobbleRoad = makeCanvasTex(
    128,
    (ctx, s) => {
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(0, 0, s, s);
      const rows = 6;
      const cols = 4;
      const rh = s / rows;
      const rw = s / cols;
      const tones = ['#e2e8f0', '#cbd5e1', '#f1f5f9', '#cbd5e1'];
      for (let r = 0; r < rows; r++) {
        const off = r % 2 === 0 ? 0 : rw * 0.5;
        for (let c = -1; c <= cols; c++) {
          ctx.fillStyle = tones[(r * 5 + Math.abs(c)) % tones.length];
          ctx.beginPath();
          ctx.roundRect(c * rw + off + 2, r * rh + 2, rw - 4, rh - 4, 4);
          ctx.fill();
        }
      }
    },
    1,
    4,
  );

  cachedTextures = {
    halfTimber,
    brickWall,
    royalMarble,
    shingleRoof,
    stripedAwning,
    mullionWindow,
    chestWood,
    cobbleRoad,
  };
  return cachedTextures;
}

export function getCobbleRoadTexture(): THREE.CanvasTexture {
  return getSharedTextures().cobbleRoad;
}

/** 切妻（三角破風）瓦屋根ヘルパー */
function createGableRoof(
  width: number,
  height: number,
  depth: number,
  roofMat: THREE.Material,
): THREE.Mesh {
  const hw = width / 2;
  const shape = new THREE.Shape();
  shape.moveTo(-hw, 0);
  shape.lineTo(0, height);
  shape.lineTo(hw, 0);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: false,
  });
  geo.translate(0, 0, -depth / 2);
  const mesh = new THREE.Mesh(geo, roofMat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/** Zファイティングを避けて壁面から十分に手前へ配置する格子窓 */
function createLitWindow(w: number, h: number, tex: THREE.CanvasTexture): THREE.Mesh {
  const mat = new THREE.MeshStandardMaterial({
    map: tex,
    emissive: 0xf59e0b,
    emissiveMap: tex,
    emissiveIntensity: 0.72,
    roughness: 0.25,
  });
  return new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.09), mat);
}

/**
 * 店舗（Tier 0〜4）の複合3Dモデル
 * すべての装飾面は壁から 0.05 以上離し Zファイティングを防止
 */
export function buildShopStructure3D(
  tier: number,
  roofColorHex: string,
  isOwned: boolean,
): StructureBuildResult {
  const tex = getSharedTextures();
  const g = new THREE.Group();
  const spinners: THREE.Object3D[] = [];
  const floaters: FloatingItem[] = [];

  const roofCol = new THREE.Color(roofColorHex);
  const timberMat = new THREE.MeshStandardMaterial({
    map: tex.halfTimber,
    roughness: 0.65,
    metalness: 0.05,
  });
  const brickMat = new THREE.MeshStandardMaterial({
    map: tex.brickWall,
    roughness: 0.72,
    metalness: 0.05,
  });
  const marbleMat = new THREE.MeshStandardMaterial({
    map: tex.royalMarble,
    roughness: 0.35,
    metalness: 0.14,
  });
  const roofMat = new THREE.MeshStandardMaterial({
    map: tex.shingleRoof,
    color: roofCol,
    roughness: 0.45,
    metalness: 0.15,
  });
  const awningMat = new THREE.MeshStandardMaterial({
    map: tex.stripedAwning,
    color: isOwned ? roofCol : new THREE.Color(0xe11d48),
    roughness: 0.5,
  });
  const woodDarkMat = new THREE.MeshStandardMaterial({ color: 0x5c3415, roughness: 0.8 });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    emissive: 0x713f12,
    emissiveIntensity: 0.28,
    roughness: 0.22,
    metalness: 0.82,
  });
  const doorMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.75 });
  const lanternMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.0,
  });

  if (tier <= 0) {
    // Tier 0: 空き店舗／木造屋台（4本柱＋縞オーニング＋木製カウンター＋売出看板）
    for (const [px, pz] of [
      [-0.74, -0.52],
      [0.74, -0.52],
      [-0.74, 0.52],
      [0.74, 0.52],
    ]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.92, 0.12), woodDarkMat);
      post.position.set(px, 0.46, pz);
      post.castShadow = true;
      g.add(post);
    }
    const counter = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.44, 0.46), woodDarkMat);
    counter.position.set(0, 0.22, 0.34);
    counter.castShadow = true;
    const crate = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.34, 0.36),
      new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.7 }),
    );
    crate.position.set(-0.35, 0.56, 0.34);
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.14, 1.36), awningMat);
    canopy.position.set(0, 0.98, 0);
    canopy.rotation.x = 0.22;
    canopy.castShadow = true;
    const signBoard = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.3, 0.08), goldMat);
    signBoard.position.set(0.52, 0.62, 0.58);
    g.add(counter, crate, canopy, signBoard);
  } else if (tier === 1) {
    // Tier 1: 木組みコテージ商店（しっくい壁＋切妻瓦屋根＋正面オーニング＋格子窓＋ランタン）
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.86, 1.08, 1.46), timberMat);
    body.position.y = 0.54;
    body.castShadow = true;
    body.receiveShadow = true;

    const roof = createGableRoof(2.14, 0.84, 1.72, roofMat);
    roof.position.y = 1.08;

    const awning = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.12, 0.52), awningMat);
    awning.position.set(0, 0.62, 0.94);
    awning.rotation.x = 0.32;
    awning.castShadow = true;

    const door = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.56, 0.08), doorMat);
    door.position.set(-0.32, 0.28, 0.77);

    const win = createLitWindow(0.5, 0.36, tex.mullionWindow);
    win.position.set(0.36, 0.52, 0.77);

    const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), lanternMat);
    lantern.position.set(-0.62, 0.56, 0.82);

    g.add(body, roof, awning, door, win, lantern);
  } else if (tier === 2) {
    // Tier 2: 2階建レンガ＆木組み商店（煙突＋煙＋2階バルコニー＋暖色格子窓）
    const floor1 = new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.84, 1.66), brickMat);
    floor1.position.y = 0.42;
    floor1.castShadow = true;
    const floor2 = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.84, 1.72), timberMat);
    floor2.position.y = 1.24;
    floor2.castShadow = true;

    const belt = new THREE.Mesh(new THREE.BoxGeometry(2.24, 0.1, 1.82), woodDarkMat);
    belt.position.y = 0.84;

    const roof = createGableRoof(2.38, 0.94, 1.94, roofMat);
    roof.position.y = 1.66;

    const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.85, 0.34), brickMat);
    chimney.position.set(-0.66, 2.02, -0.35);
    chimney.castShadow = true;

    const smokeMat = new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      transparent: true,
      opacity: 0.75,
      roughness: 0.9,
    });
    const puff1 = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), smokeMat);
    puff1.position.set(-0.66, 2.58, -0.35);
    const puff2 = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), smokeMat);
    puff2.position.set(-0.56, 2.86, -0.35);
    floaters.push({ obj: puff1, baseY: 2.58, amp: 0.08, speed: 2.0, phase: 0 });
    floaters.push({ obj: puff2, baseY: 2.86, amp: 0.11, speed: 1.7, phase: 1.2 });

    const awning = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.12, 0.56), awningMat);
    awning.position.set(0, 0.62, 1.04);
    awning.rotation.x = 0.32;

    const balcony = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.16, 0.38), woodDarkMat);
    balcony.position.set(0, 1.02, 1.02);

    const w1 = createLitWindow(0.46, 0.36, tex.mullionWindow);
    w1.position.set(-0.46, 1.32, 0.9);
    const w2 = createLitWindow(0.46, 0.36, tex.mullionWindow);
    w2.position.set(0.46, 1.32, 0.9);

    g.add(floor1, floor2, belt, roof, chimney, puff1, puff2, awning, balcony, w1, w2);
  } else if (tier === 3) {
    // Tier 3: 大型グランド百貨店（大理石＆レンガ複合建築＋ツイン金ドーム小塔＋大看板）
    const floor1 = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.92, 1.88), marbleMat);
    floor1.position.y = 0.46;
    floor1.castShadow = true;
    const floor2 = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.98, 1.78), brickMat);
    floor2.position.y = 1.4;
    floor2.castShadow = true;

    const roof = new THREE.Mesh(new THREE.ConeGeometry(1.75, 1.05, 4), roofMat);
    roof.rotation.y = Math.PI / 4;
    roof.position.y = 2.41;
    roof.castShadow = true;

    for (const tx of [-0.98, 0.98]) {
      const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 1.85, 10), marbleMat);
      spire.position.set(tx, 0.94, -0.58);
      spire.castShadow = true;
      const cap = new THREE.Mesh(
        new THREE.SphereGeometry(0.32, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2),
        goldMat,
      );
      cap.position.set(tx, 1.86, -0.58);
      g.add(spire, cap);
    }

    const portal = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.68, 0.24), goldMat);
    portal.position.set(0, 0.34, 0.98);
    const grandWin = createLitWindow(1.36, 0.46, tex.mullionWindow);
    grandWin.position.set(0, 1.38, 0.93);
    const roofSign = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), goldMat);
    roofSign.position.set(0, 3.12, 0);
    spinners.push(roofSign);

    g.add(floor1, floor2, roof, portal, grandWin, roofSign);
  } else {
    // Tier 4: 王宮パレスショップ（2段大理石基壇＋四隅円柱塔＋中央黄金ドーム＋回転王冠）
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(2.74, 0.32, 2.26), marbleMat);
    plinth.position.y = 0.16;
    plinth.receiveShadow = true;
    const stair = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.24, 0.42), marbleMat);
    stair.position.set(0, 0.12, 1.24);

    const keep = new THREE.Mesh(new THREE.BoxGeometry(2.44, 1.92, 1.98), marbleMat);
    keep.position.y = 1.24;
    keep.castShadow = true;

    const mainRoof = new THREE.Mesh(new THREE.ConeGeometry(1.74, 1.05, 4), roofMat);
    mainRoof.rotation.y = Math.PI / 4;
    mainRoof.position.y = 2.72;
    mainRoof.castShadow = true;

    const centralDome = new THREE.Mesh(
      new THREE.SphereGeometry(0.76, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2),
      goldMat,
    );
    centralDome.position.y = 3.05;

    const crown = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), goldMat);
    crown.position.y = 4.18;
    spinners.push(crown);
    floaters.push({ obj: crown, baseY: 4.18, amp: 0.12, speed: 2.4 });

    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.055, 8, 24), goldMat);
    halo.rotation.x = Math.PI / 2;
    halo.position.y = 3.92;
    spinners.push(halo);

    const royalWin = createLitWindow(1.42, 0.54, tex.mullionWindow);
    royalWin.position.set(0, 1.44, 1.04);
    const gate = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.72, 0.18), goldMat);
    gate.position.set(0, 0.66, 1.04);

    for (const [tx, tz] of [
      [-1.12, -0.86],
      [1.12, -0.86],
      [-1.12, 0.86],
      [1.12, 0.86],
    ]) {
      const tw = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 2.05, 10), marbleMat);
      tw.position.set(tx, 1.18, tz);
      tw.castShadow = true;
      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.72, 10), roofMat);
      cap.position.set(tx, 2.54, tz);
      const finial = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), goldMat);
      finial.position.set(tx, 2.94, tz);
      g.add(tw, cap, finial);
    }

    g.add(plinth, stair, keep, mainRoof, centralDome, crown, halo, royalWin, gate);
  }

  return { group: g, spinners, floaters };
}

/** 銀行（BANK）：3段大理石階段＋4本ドリス石柱＋切妻ペディメント＋黄金ドーム＋回転巨大金貨 */
export function buildBankStructure3D(): StructureBuildResult {
  const tex = getSharedTextures();
  const g = new THREE.Group();
  const spinners: THREE.Object3D[] = [];
  const floaters: FloatingItem[] = [];

  const marbleMat = new THREE.MeshStandardMaterial({
    map: tex.royalMarble,
    roughness: 0.32,
    metalness: 0.15,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    emissive: 0x854d0e,
    emissiveIntensity: 0.32,
    roughness: 0.2,
    metalness: 0.86,
  });

  const step1 = new THREE.Mesh(new THREE.BoxGeometry(3.05, 0.18, 2.48), marbleMat);
  step1.position.y = 0.09;
  const step2 = new THREE.Mesh(new THREE.BoxGeometry(2.76, 0.18, 2.2), marbleMat);
  step2.position.y = 0.27;
  const vault = new THREE.Mesh(new THREE.BoxGeometry(2.26, 1.24, 1.56), marbleMat);
  vault.position.set(0, 0.98, -0.14);
  vault.castShadow = true;

  // 正面4本のドリス柱
  for (const cx of [-0.95, -0.32, 0.32, 0.95]) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 1.24, 10), marbleMat);
    col.position.set(cx, 0.98, 0.86);
    col.castShadow = true;
    g.add(col);
  }

  // エンタブラチュア＆切妻ペディメント
  const beam = new THREE.Mesh(new THREE.BoxGeometry(2.48, 0.16, 1.98), marbleMat);
  beam.position.set(0, 1.66, 0.04);
  const pediment = createGableRoof(2.56, 0.62, 1.96, marbleMat);
  pediment.position.set(0, 1.74, 0.04);

  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(0.78, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2),
    goldMat,
  );
  dome.position.set(0, 2.15, -0.1);
  dome.castShadow = true;

  // 回転する浮き彫り調 巨大ゴールドコイン
  const coinGroup = new THREE.Group();
  coinGroup.position.set(0, 3.45, -0.05);
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.52, 0.14, 20), goldMat);
  rim.rotation.x = Math.PI / 2;
  const bar = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.72, 0.2), goldMat);
  const sTop = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.11, 0.2), goldMat);
  sTop.position.y = 0.18;
  const sBot = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.11, 0.2), goldMat);
  sBot.position.y = -0.18;
  coinGroup.add(rim, bar, sTop, sBot);

  spinners.push(coinGroup);
  floaters.push({ obj: coinGroup, baseY: 3.45, amp: 0.14, speed: 2.2 });

  g.add(step1, step2, vault, beam, pediment, dome, coinGroup);
  return { group: g, spinners, floaters };
}

/** 宝箱（TREASURE）：鋲打ち木目チェスト＋半開き蓋＋溢れる金貨と宝石＋黄金光柱 */
export function buildTreasureStructure3D(): StructureBuildResult {
  const tex = getSharedTextures();
  const g = new THREE.Group();
  const spinners: THREE.Object3D[] = [];
  const floaters: FloatingItem[] = [];

  const woodMat = new THREE.MeshStandardMaterial({
    map: tex.chestWood,
    roughness: 0.52,
    metalness: 0.12,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    emissive: 0xa16207,
    emissiveIntensity: 0.35,
    roughness: 0.2,
    metalness: 0.88,
  });

  // 本体下部
  const baseBox = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.74, 1.04), woodMat);
  baseBox.position.y = 0.37;
  baseBox.castShadow = true;

  // 正面錠前プレート
  const lockPlate = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.32, 0.12), goldMat);
  lockPlate.position.set(0, 0.54, 0.55);

  // 溢れ出す金貨の山＋宝石
  const coinPile = new THREE.Mesh(new THREE.SphereGeometry(0.56, 12, 8), goldMat);
  coinPile.scale.set(1.15, 0.42, 0.75);
  coinPile.position.set(0, 0.76, 0.04);

  const gemSpecs: { x: number; y: number; z: number; col: number }[] = [
    { x: -0.28, y: 0.94, z: 0.15, col: 0xf43f5e },
    { x: 0.24, y: 0.95, z: 0.12, col: 0x38bdf8 },
    { x: 0.02, y: 1.02, z: -0.02, col: 0x10b981 },
  ];
  for (const gs of gemSpecs) {
    const gem = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.16, 0),
      new THREE.MeshStandardMaterial({
        color: gs.col,
        emissive: gs.col,
        emissiveIntensity: 0.65,
        roughness: 0.15,
        metalness: 0.4,
      }),
    );
    gem.position.set(gs.x, gs.y, gs.z);
    g.add(gem);
  }

  // 後ろヒンジ軸で約42度開いた丸蓋
  const lidPivot = new THREE.Group();
  lidPivot.position.set(0, 0.74, -0.5);
  lidPivot.rotation.x = -0.78;
  const lidCyl = new THREE.Mesh(
    new THREE.CylinderGeometry(0.52, 0.52, 1.52, 12, 1, false, 0, Math.PI),
    woodMat,
  );
  lidCyl.rotation.z = Math.PI / 2;
  lidCyl.position.set(0, 0, 0.5);
  lidCyl.castShadow = true;
  const lidBand = new THREE.Mesh(
    new THREE.CylinderGeometry(0.545, 0.545, 0.18, 12, 1, false, 0, Math.PI),
    goldMat,
  );
  lidBand.rotation.z = Math.PI / 2;
  lidBand.position.set(0, 0, 0.5);
  lidPivot.add(lidCyl, lidBand);

  // 立ち昇る半透明光柱（depthWrite: false でちらつきゼロ）
  const beam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.72, 0.48, 2.75, 16, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0xfde047,
      transparent: true,
      opacity: 0.18,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  beam.position.y = 2.0;

  const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.3, 0), goldMat);
  star.position.y = 2.25;
  spinners.push(star);
  floaters.push({ obj: star, baseY: 2.25, amp: 0.16, speed: 2.8 });

  g.add(baseBox, lockPlate, coinPile, lidPivot, beam, star);
  return { group: g, spinners, floaters };
}

/** カジノ（CASINO）：紫×金八角パビリオン＋ネオンアーチ＋ライト玉＋回転スター＆リング */
export function buildCasinoStructure3D(): StructureBuildResult {
  const g = new THREE.Group();
  const spinners: THREE.Object3D[] = [];
  const floaters: FloatingItem[] = [];

  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0x9333ea,
    emissive: 0x581c87,
    emissiveIntensity: 0.35,
    roughness: 0.28,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    emissive: 0xb45309,
    emissiveIntensity: 0.3,
    metalness: 0.85,
    roughness: 0.2,
  });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.38, 0.28, 8), goldMat);
  base.position.y = 0.14;
  const pavilion = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.15, 1.48, 8), bodyMat);
  pavilion.position.y = 1.0;
  pavilion.castShadow = true;

  const crownRoof = new THREE.Mesh(new THREE.ConeGeometry(1.18, 0.65, 8), goldMat);
  crownRoof.position.y = 2.06;

  // ネオン装飾球リング
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2;
    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 8, 6),
      new THREE.MeshStandardMaterial({
        color: i % 2 === 0 ? 0xf43f5e : 0x38bdf8,
        emissive: i % 2 === 0 ? 0xf43f5e : 0x38bdf8,
        emissiveIntensity: 0.9,
      }),
    );
    bulb.position.set(Math.cos(ang) * 1.12, 1.72, Math.sin(ang) * 1.12);
    g.add(bulb);
  }

  const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.08, 8, 16), goldMat);
  wheel.position.y = 2.75;
  const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.36, 0), goldMat);
  star.position.y = 2.75;
  spinners.push(wheel, star);
  floaters.push({ obj: star, baseY: 2.75, amp: 0.1, speed: 2.5 });

  g.add(base, pavilion, crownRoof, wheel, star);
  return { group: g, spinners, floaters };
}

/** 武器屋（ARMORY）：石造り鍛冶小屋＋燃える溶鉱炉＆金床＋3Dクロスソード */
export function buildArmoryStructure3D(): StructureBuildResult {
  const tex = getSharedTextures();
  const g = new THREE.Group();
  const spinners: THREE.Object3D[] = [];

  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    roughness: 0.8,
    metalness: 0.12,
  });
  const roofMat = new THREE.MeshStandardMaterial({
    map: tex.shingleRoof,
    color: 0x334155,
    roughness: 0.55,
  });
  const ironMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    metalness: 0.88,
    roughness: 0.22,
  });
  const glowMat = new THREE.MeshStandardMaterial({
    color: 0xfb923c,
    emissive: 0xea580c,
    emissiveIntensity: 0.95,
  });

  const hall = new THREE.Mesh(new THREE.BoxGeometry(1.78, 1.12, 1.44), stoneMat);
  hall.position.y = 0.56;
  hall.castShadow = true;
  const roof = createGableRoof(2.05, 0.72, 1.65, roofMat);
  roof.position.y = 1.12;

  const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.15, 0.42), stoneMat);
  chimney.position.set(-0.62, 1.55, -0.36);

  // 赤く光る炉口
  const hearth = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.44, 0.14), glowMat);
  hearth.position.set(-0.36, 0.34, 0.76);

  // 手前の金床
  const anvil = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.28, 0.26), ironMat);
  anvil.position.set(0.48, 0.2, 0.88);

  // 屋根上に飾った3Dクロスソード＆盾紋章
  const emblem = new THREE.Group();
  emblem.position.set(0, 2.28, 0.15);
  const blade1 = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.18, 0.08), ironMat);
  blade1.rotation.z = Math.PI / 4;
  const blade2 = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.18, 0.08), ironMat);
  blade2.rotation.z = -Math.PI / 4;
  const shield = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.22, 0.12, 6),
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.8, roughness: 0.25 }),
  );
  shield.rotation.x = Math.PI / 2;
  emblem.add(blade1, blade2, shield);
  spinners.push(emblem);

  g.add(hall, roof, chimney, hearth, anvil, emblem);
  return { group: g, spinners, floaters: [] };
}

/** 魔法屋（ARCANE_SHOP）：紫石魔導塔＋尖がり帽屋根＋公転発光クリスタル＆魔法陣 */
export function buildArcaneShopStructure3D(): StructureBuildResult {
  const g = new THREE.Group();
  const spinners: THREE.Object3D[] = [];
  const floaters: FloatingItem[] = [];

  const towerMat = new THREE.MeshStandardMaterial({
    color: 0x4c1d95,
    roughness: 0.55,
    metalness: 0.15,
  });
  const hatMat = new THREE.MeshStandardMaterial({
    color: 0x6d28d9,
    emissive: 0x3b0764,
    emissiveIntensity: 0.3,
    roughness: 0.4,
  });
  const manaMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0ea5e9,
    emissiveIntensity: 0.95,
    roughness: 0.15,
  });

  const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.92, 1.75, 10), towerMat);
  tower.position.y = 0.88;
  tower.castShadow = true;

  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.84, 0.08, 8, 20), hatMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 1.76;

  const spire = new THREE.Mesh(new THREE.ConeGeometry(0.82, 1.18, 10), hatMat);
  spire.position.y = 2.34;
  spire.castShadow = true;

  const magicWin = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.44, 0.12), manaMat);
  magicWin.position.set(0, 1.12, 0.8);

  const orbitRing = new THREE.Group();
  orbitRing.position.y = 2.95;
  const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.3, 0), manaMat);
  crystal.position.set(0.62, 0, 0);
  const halo = new THREE.Mesh(
    new THREE.TorusGeometry(0.65, 0.045, 8, 24),
    new THREE.MeshBasicMaterial({ color: 0xc084fc, transparent: true, opacity: 0.72, depthWrite: false }),
  );
  halo.rotation.x = Math.PI / 2;
  orbitRing.add(crystal, halo);
  spinners.push(orbitRing);
  floaters.push({ obj: orbitRing, baseY: 2.95, amp: 0.12, speed: 2.4 });

  g.add(tower, rim, spire, magicWin, orbitRing);
  return { group: g, spinners, floaters };
}

/** 証券所（STOCK）：銅グリーンドーム＆大理石柱廊＋回転上昇ゴールドチャート */
export function buildStockStructure3D(): StructureBuildResult {
  const tex = getSharedTextures();
  const g = new THREE.Group();
  const spinners: THREE.Object3D[] = [];
  const floaters: FloatingItem[] = [];

  const marbleMat = new THREE.MeshStandardMaterial({
    map: tex.royalMarble,
    roughness: 0.35,
  });
  const copperMat = new THREE.MeshStandardMaterial({
    color: 0x10b981,
    emissive: 0x065f46,
    emissiveIntensity: 0.25,
    roughness: 0.32,
    metalness: 0.55,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    emissive: 0xa16207,
    emissiveIntensity: 0.3,
    metalness: 0.85,
    roughness: 0.2,
  });

  const hall = new THREE.Mesh(new THREE.BoxGeometry(2.05, 1.12, 1.65), marbleMat);
  hall.position.y = 0.56;
  hall.castShadow = true;

  for (const cx of [-0.72, 0, 0.72]) {
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 1.12, 8), marbleMat);
    pillar.position.set(cx, 0.56, 0.9);
    g.add(pillar);
  }

  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(0.84, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2),
    copperMat,
  );
  dome.position.y = 1.12;
  dome.castShadow = true;

  // 右肩上がりグラフ形状の黄金3Dオブジェ
  const chartGroup = new THREE.Group();
  chartGroup.position.y = 2.42;
  const b1 = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.32, 0.14), goldMat);
  b1.position.set(-0.28, -0.1, 0);
  const b2 = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.52, 0.14), goldMat);
  b2.position.set(0, 0, 0);
  const b3 = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.78, 0.14), goldMat);
  b3.position.set(0.28, 0.12, 0);
  chartGroup.add(b1, b2, b3);
  spinners.push(chartGroup);
  floaters.push({ obj: chartGroup, baseY: 2.42, amp: 0.12, speed: 2.1 });

  g.add(hall, dome, chartGroup);
  return { group: g, spinners, floaters };
}

/** チャンス（CHANCE）：2段金台座＋立体3Dゴールド「?」 */
export function buildChanceStructure3D(): StructureBuildResult {
  const g = new THREE.Group();
  const spinners: THREE.Object3D[] = [];
  const floaters: FloatingItem[] = [];

  const stoneMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xb45309,
    emissiveIntensity: 0.38,
    metalness: 0.82,
    roughness: 0.22,
  });

  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.15, 0.34, 16), stoneMat);
  plinth.position.y = 0.17;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.98, 0.07, 8, 24), goldMat);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.34;

  // 立体「?」曲線＋ドット
  const qShape = new THREE.Shape();
  qShape.moveTo(-0.36, 0.48);
  qShape.bezierCurveTo(-0.36, 0.92, 0.46, 0.94, 0.46, 0.46);
  qShape.bezierCurveTo(0.46, 0.16, 0.12, 0.08, 0.12, -0.22);
  qShape.lineTo(-0.12, -0.22);
  qShape.bezierCurveTo(-0.12, 0.2, 0.22, 0.24, 0.22, 0.46);
  qShape.bezierCurveTo(0.22, 0.68, -0.14, 0.68, -0.14, 0.48);
  qShape.closePath();

  const qGeo = new THREE.ExtrudeGeometry(qShape, {
    depth: 0.24,
    bevelEnabled: true,
    bevelSize: 0.05,
    bevelThickness: 0.05,
    bevelSegments: 2,
  });
  qGeo.translate(0, 0, -0.12);

  const qGroup = new THREE.Group();
  qGroup.position.y = 1.48;
  const qTop = new THREE.Mesh(qGeo, goldMat);
  qTop.castShadow = true;
  const qDot = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), goldMat);
  qDot.position.y = -0.48;
  qGroup.add(qTop, qDot);

  spinners.push(qGroup);
  floaters.push({ obj: qGroup, baseY: 1.48, amp: 0.15, speed: 2.5 });

  g.add(plinth, ring, qGroup);
  return { group: g, spinners, floaters };
}

/** モンスター（MONSTER）：火山岩礁＋赤溶岩亀裂（2D立ち絵を引き立てる低台座） */
export function buildMonsterStructure3D(): StructureBuildResult {
  const g = new THREE.Group();
  const rockMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.9, metalness: 0.1 });
  const lavaMat = new THREE.MeshStandardMaterial({
    color: 0xf43f5e,
    emissive: 0xdc2626,
    emissiveIntensity: 0.9,
  });

  const pool = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.25, 0.14, 12), lavaMat);
  pool.position.y = 0.07;
  g.add(pool);

  const spikes: [number, number, number, number][] = [
    [-0.78, 0.36, -0.52, 0.85],
    [0.82, 0.42, -0.44, 0.95],
    [-0.68, 0.3, 0.58, 0.72],
    [0.72, 0.32, 0.56, 0.78],
  ];
  for (const [sx, sy, sz, h] of spikes) {
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.32, h, 5), rockMat);
    spike.position.set(sx, sy, sz);
    spike.rotation.z = sx > 0 ? -0.25 : 0.25;
    spike.castShadow = true;
    g.add(spike);
  }
  return { group: g, spinners: [], floaters: [] };
}

/** 休日（HOLIDAY）：砂浜＋ヤシの木＋縞ビーチパラソル */
export function buildHolidayStructure3D(): StructureBuildResult {
  const tex = getSharedTextures();
  const g = new THREE.Group();

  const sand = new THREE.Mesh(
    new THREE.CylinderGeometry(1.22, 1.32, 0.16, 16),
    new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.9 }),
  );
  sand.position.y = 0.08;
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.85 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.68 });
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.18, 1.48, 7), trunkMat);
  trunk.position.set(0.56, 0.82, -0.26);
  trunk.rotation.z = -0.14;
  trunk.castShadow = true;

  for (let i = 0; i < 6; i++) {
    const ang = (i / 6) * Math.PI * 2;
    const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.85, 5), leafMat);
    leaf.position.set(0.68 + Math.cos(ang) * 0.42, 1.54, -0.26 + Math.sin(ang) * 0.42);
    leaf.rotation.order = 'YXZ';
    leaf.rotation.y = -ang + Math.PI / 2;
    leaf.rotation.x = Math.PI * 0.38;
    g.add(leaf);
  }

  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.05, 0.05, 1.1, 6),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc }),
  );
  pole.position.set(-0.46, 0.58, 0.2);
  const parasol = new THREE.Mesh(
    new THREE.ConeGeometry(0.88, 0.36, 10),
    new THREE.MeshStandardMaterial({ map: tex.stripedAwning, color: 0x38bdf8, roughness: 0.45 }),
  );
  parasol.position.set(-0.46, 1.12, 0.2);
  parasol.castShadow = true;

  g.add(sand, trunk, pole, parasol);
  return { group: g, spinners: [], floaters: [] };
}

/** ワープ（WARP）：古代ルーン台座＋二重逆回転ゲート＋光コア */
export function buildWarpStructure3D(warpColorHex: string): StructureBuildResult {
  const g = new THREE.Group();
  const spinners: THREE.Object3D[] = [];
  const gateCol = new THREE.Color(warpColorHex);

  const stoneBase = new THREE.Mesh(
    new THREE.CylinderGeometry(1.12, 1.26, 0.26, 8),
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.75 }),
  );
  stoneBase.position.y = 0.13;

  const ringMat = new THREE.MeshStandardMaterial({
    color: gateCol,
    emissive: gateCol,
    emissiveIntensity: 0.72,
    roughness: 0.25,
  });
  const outer = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.13, 10, 24), ringMat);
  outer.position.set(0, 1.24, -0.15);
  const inner = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.08, 8, 20), ringMat);
  inner.position.set(0, 1.24, -0.15);
  inner.rotation.y = Math.PI / 3;

  const core = new THREE.Mesh(
    new THREE.SphereGeometry(0.28, 12, 10),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85, depthWrite: false }),
  );
  core.position.set(0, 1.24, -0.15);

  spinners.push(outer, inner);
  g.add(stoneBase, outer, inner, core);
  return { group: g, spinners, floaters: [] };
}

/** 空き地＆建築済み施設（VACANT） */
export function buildVacantStructure3D(
  facilityType?: VacantFacilityType | null,
  ownerColorHex?: string | null,
): StructureBuildResult {
  const tex = getSharedTextures();
  const g = new THREE.Group();
  const spinners: THREE.Object3D[] = [];

  if (!facilityType || !ownerColorHex) {
    // 未建築空き地：測量木杭4本
    const stakeMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.85 });
    for (const [sx, sz] of [
      [-0.86, -0.64],
      [0.86, -0.64],
      [-0.86, 0.64],
      [0.86, 0.64],
    ]) {
      const stake = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.56, 6), stakeMat);
      stake.position.set(sx, 0.28, sz);
      g.add(stake);
    }
    return { group: g, spinners, floaters: [] };
  }

  const ownerCol = new THREE.Color(ownerColorHex);
  const stoneMat = new THREE.MeshStandardMaterial({ map: tex.royalMarble, roughness: 0.45 });
  const roofMat = new THREE.MeshStandardMaterial({
    map: tex.shingleRoof,
    color: ownerCol,
    roughness: 0.42,
  });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.82, roughness: 0.25 });

  if (facilityType === 'CHECKPOINT') {
    const pL = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.35, 0.55), stoneMat);
    pL.position.set(-0.78, 0.68, 0);
    const pR = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.35, 0.55), stoneMat);
    pR.position.set(0.78, 0.68, 0);
    const beam = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.28, 0.64), roofMat);
    beam.position.y = 1.46;
    const bar = new THREE.Mesh(
      new THREE.BoxGeometry(1.4, 0.1, 0.1),
      new THREE.MeshStandardMaterial({ map: tex.stripedAwning, color: 0xef4444 }),
    );
    bar.position.set(0, 0.58, 0.32);
    g.add(pL, pR, beam, bar);
  } else if (facilityType === 'ARCANE_TOWER') {
    const tower = new THREE.Mesh(
      new THREE.CylinderGeometry(0.58, 0.84, 1.75, 8),
      new THREE.MeshStandardMaterial({ color: 0x6d28d9, roughness: 0.4 }),
    );
    tower.position.y = 0.88;
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.76, 0.85, 8), roofMat);
    cap.position.y = 2.15;
    const orb = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.28, 0),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.9 }),
    );
    orb.position.y = 2.84;
    spinners.push(orb);
    g.add(tower, cap, orb);
  } else if (facilityType === 'TAX_OFFICE') {
    const hall = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.25, 1.48), stoneMat);
    hall.position.y = 0.62;
    const ped = createGableRoof(2.05, 0.58, 1.6, roofMat);
    ped.position.y = 1.25;
    const crest = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.07, 8, 16), goldMat);
    crest.position.set(0, 2.08, 0);
    spinners.push(crest);
    g.add(hall, ped, crest);
  } else {
    // GUILD_BRANCH
    const hall = new THREE.Mesh(
      new THREE.BoxGeometry(1.95, 1.18, 1.5),
      new THREE.MeshStandardMaterial({ map: tex.halfTimber, roughness: 0.6 }),
    );
    hall.position.y = 0.59;
    const roof = createGableRoof(2.18, 0.8, 1.72, roofMat);
    roof.position.y = 1.18;
    const crest = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.22, 0.12, 6), goldMat);
    crest.rotation.x = Math.PI / 2;
    crest.position.set(0, 0.85, 0.82);
    g.add(hall, roof, crest);
  }

  return { group: g, spinners, floaters: [] };
}
