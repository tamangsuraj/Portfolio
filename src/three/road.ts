import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { PAINT, bake, excavator, hatch, mat, motorbike, roll, suv, tipper, tractor, tyre } from "./machines";
import { board, dugarSign, logo } from "./logos";
import { light, makeRenderer } from "./stage";

/**
 * The career road: terraced hills from the Tarai to the Himalaya, with the road
 * drawn across them as a rising line chart. `scroll` runs 0 (hero) to 5 (the
 * current job); each whole number is a stop.
 */

export const STOPS_X = [-29, -13, 3, 20, 40];
const START_X = -44.5;
const STEP = 0.85;
const LANE = 0.68;

const PROFILE: [number, number][] = [
  [-70, 0.8], [-46, 1.0], [-32, 2.6], [-26, 2.6], [-23.2, 2.0], [-15.6, 5.0], [-10, 5.0], [-7.2, 4.4],
  [0.4, 7.4], [6, 7.4], [8.8, 6.8], [17.2, 10.2], [23, 10.2], [25.8, 9.6], [33, 13], [70, 13.4],
];
const smooth = (t: number) => t * t * (3 - 2 * t);
const clamp = THREE.MathUtils.clamp;
const mix = THREE.MathUtils.lerp;

function roadY(x: number) {
  for (let i = 1; i < PROFILE.length; i++) {
    const [x1, y1] = PROFILE[i];
    if (x <= x1) {
      const [x0, y0] = PROFILE[i - 1];
      const t = clamp((x - x0) / (x1 - x0), 0, 1);
      return mix(y0, y1, mix(t, smooth(t), 0.75));
    }
  }
  return PROFILE[PROFILE.length - 1][1];
}
const roadZ = (x: number) => 2.6 * Math.sin(x * 0.13 + 0.6) + 1.1 * Math.sin(x * 0.31);
const slopeZ = (x: number) => (roadZ(x + 0.05) - roadZ(x - 0.05)) / 0.1;

/* small deterministic value noise */
const hash = (x: number, y: number) => {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return n - Math.floor(n);
};
function noise(x: number, y: number) {
  const ix = Math.floor(x), iy = Math.floor(y);
  const fx = smooth(x - ix), fy = smooth(y - iy);
  return mix(mix(hash(ix, iy), hash(ix + 1, iy), fx), mix(hash(ix, iy + 1), hash(ix + 1, iy + 1), fx), fy);
}
const fbm = (x: number, y: number) => noise(x, y) * 0.6 + noise(x * 2.1, y * 2.1) * 0.28 + noise(x * 4.3, y * 4.3) * 0.12;

const PADS = STOPS_X.map((x, i) => (i === 4 ? { x: x + 1.4, half: 9.4, deep: 9.8 } : { x: x + 0.7, half: 5, deep: 6.4 }));

/** Inside (or within `grow` of) a building plate behind the road. */
function onPad(x: number, d: number, grow = 0) {
  return PADS.some((p) => Math.abs(x - p.x) < p.half + grow && d < 0 && -d < p.deep + grow);
}

/** Terrace level as a continuous field; the mesh takes its floor. */
function field(x: number, z: number) {
  const d = z - roadZ(x);
  const base = roadY(x) / STEP;
  const off = Math.max(0, Math.abs(d) - 2.3);
  if (off === 0) return base - 0.35;
  const n = fbm(x * 0.085 + 7, z * 0.085 + 3);
  const n2 = fbm(x * 0.05 + 31, z * 0.05 + 17);
  let k: number;
  if (d < 0) {
    // a ridge behind the road, then the land drops away so the range shows
    const up = 0.4 + (0.8 + n2 * 7.5) * smooth(clamp((x + 38) / 16, 0, 1));
    k = base + up * smooth(clamp(off / 9, 0, 1)) - Math.max(0, off - 11) * 0.55 + (n - 0.5) * 3 * clamp(off / 4, 0, 1) * clamp((x + 44) / 14, 0.15, 1);
  } else {
    k = base - off * (0.28 + n * 0.55) + (n - 0.5) * 3 * clamp(off / 4, 0, 1);
  }
  if (onPad(x, d, 0.7)) k = Math.min(k, base - 0.6);
  return k;
}
const groundY = (x: number, z: number) => Math.floor(field(x, z)) * STEP;

const GREENS = ["#1f7a5c", "#2b8c60", "#3f9f66", "#5bb06c", "#82c172", "#acd07c", "#d2dc8c"].map((c) => new THREE.Color(c));
const RISER = new THREE.Color("#155a4c");

/**
 * Stepped terrain. Each triangle of the height field is cut at every terrace
 * level it crosses: flat treads, vertical risers, clean contour edges.
 */
function terrain(cell: number) {
  const x0 = -66, x1 = 66, z0 = -30, z1 = 24;
  const nx = Math.round((x1 - x0) / cell), nz = Math.round((z1 - z0) / cell);
  const f = new Float32Array((nx + 1) * (nz + 1));
  for (let a = 0; a <= nz; a++) for (let b = 0; b <= nx; b++) f[a * (nx + 1) + b] = field(x0 + b * cell, z0 + a * cell);

  const pos: number[] = [], nor: number[] = [], col: number[] = [];
  const tint = (level: number) => {
    const t = clamp(level / 21, 0, 0.999) * (GREENS.length - 1);
    const c = GREENS[Math.floor(t)].clone().lerp(GREENS[Math.floor(t) + 1], t % 1);
    return level % 2 ? c.offsetHSL(0.01, 0, 0.022) : c;
  };
  const tints = new Map<number, THREE.Color>();
  const colour = (l: number) => {
    if (!tints.has(l)) tints.set(l, tint(l));
    return tints.get(l)!;
  };
  type P = [number, number, number]; // x, z, field
  const clip = (poly: P[], level: number, above: boolean) => {
    const out: P[] = [], cut: P[] = [];
    poly.forEach((p, i) => {
      const q = poly[(i + 1) % poly.length];
      const pi = above ? p[2] >= level : p[2] < level, qi = above ? q[2] >= level : q[2] < level;
      if (pi) out.push(p);
      if (pi !== qi) {
        const t = (level - p[2]) / (q[2] - p[2]);
        const m: P = [mix(p[0], q[0], t), mix(p[1], q[1], t), level];
        out.push(m);
        cut.push(m);
      }
    });
    return { out, cut };
  };
  const tri = (tr: P[]) => {
    const lo = Math.floor(Math.min(tr[0][2], tr[1][2], tr[2][2])), hi = Math.floor(Math.max(tr[0][2], tr[1][2], tr[2][2]));
    // uphill direction of the plane, for riser normals
    const [A, Bq, C] = tr;
    const ux = Bq[0] - A[0], uz = Bq[1] - A[1], uf = Bq[2] - A[2], vx = C[0] - A[0], vz = C[1] - A[1], vf = C[2] - A[2];
    const det = ux * vz - uz * vx || 1;
    let gx = -(uf * vz - vf * uz) / det, gz = -(vf * ux - uf * vx) / det;
    const gl = Math.hypot(gx, gz) || 1;
    gx /= gl;
    gz /= gl;
    let rest = tr;
    for (let l = lo; l <= hi; l++) {
      const y = l * STEP;
      const low = l < hi ? clip(rest, l + 1, false) : { out: rest, cut: [] };
      const c = colour(l);
      for (let i = 1; i + 1 < low.out.length; i++)
        for (const q of [low.out[0], low.out[i], low.out[i + 1]]) {
          pos.push(q[0], y, q[1]);
          nor.push(0, 1, 0);
          col.push(c.r, c.g, c.b);
        }
      if (low.cut.length === 2) {
        const y2 = y + STEP;
        let [p, q] = low.cut;
        // wind each riser so its front face points downhill
        if (-(q[1] - p[1]) * gx + (q[0] - p[0]) * gz < 0) [p, q] = [q, p];
        const r = colour(l + 1).clone().lerp(RISER, 0.62);
        const quad = [[p, y], [q, y], [q, y2], [p, y], [q, y2], [p, y2]] as [P, number][];
        for (const [m, h] of quad) {
          pos.push(m[0], h, m[1]);
          nor.push(gx, 0, gz);
          col.push(r.r, r.g, r.b);
        }
      }
      if (l < hi) rest = clip(rest, l + 1, true).out;
    }
  };
  for (let a = 0; a < nz; a++)
    for (let b = 0; b < nx; b++) {
      const at = (i: number, j: number): P => [x0 + j * cell, z0 + i * cell, f[i * (nx + 1) + j]];
      tri([at(a, b), at(a + 1, b), at(a, b + 1)]);
      tri([at(a, b + 1), at(a + 1, b), at(a + 1, b + 1)]);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }));
  m.receiveShadow = m.castShadow = true;
  return m;
}

/** Retaining wall under the road: two skirts dropping to the terraces. */
function skirt() {
  const pos: number[] = [], idx: number[] = [];
  const n = 528;
  for (const e of [-1.62, 1.62]) {
    const o0 = pos.length / 3;
    for (let i = 0; i <= n; i++) {
      const x = mix(-66, 66, i / n), s = slopeZ(x), l = Math.hypot(1, s);
      for (const dy of [0.02, -1.9]) pos.push(x - (s / l) * e, roadY(x) + dy, roadZ(x) + e / l);
      if (i < n) idx.push(o0 + i * 2, o0 + i * 2 + 1, o0 + i * 2 + 2, o0 + i * 2 + 2, o0 + i * 2 + 1, o0 + i * 2 + 3);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: "#f3e6c4", roughness: 0.9, side: THREE.DoubleSide }));
  m.receiveShadow = true;
  return m;
}

function plates(scene: THREE.Scene) {
  PADS.forEach((p, i) => {
    // front edge tucks under the road, back edge is straight
    const y = roadY(STOPS_X[i]);
    const s = new THREE.Shape();
    const n = 24;
    const back = Math.min(...Array.from({ length: n + 1 }, (_, k) => roadZ(p.x - p.half + (k / n) * p.half * 2))) - p.deep;
    s.moveTo(p.x - p.half + 0.8, -back);
    s.quadraticCurveTo(p.x - p.half, -back, p.x - p.half, -back - 0.8);
    for (let k = 0; k <= n; k++) {
      const x = p.x - p.half + (k / n) * p.half * 2;
      s.lineTo(x, -(roadZ(x) - 1.66 * Math.hypot(1, slopeZ(x))));
    }
    s.lineTo(p.x + p.half, -back - 0.8);
    s.quadraticCurveTo(p.x + p.half, -back, p.x + p.half - 0.8, -back);
    const g = new THREE.ExtrudeGeometry(s, { depth: 2.4, bevelEnabled: false });
    g.rotateX(-Math.PI / 2);
    const m = new THREE.Mesh(g, mat("#f3e6c4", 0.9));
    m.position.y = y - 2.4 + 0.01;
    m.receiveShadow = m.castShadow = true;
    scene.add(m);
  });
}

/** A ribbon along the road at a lateral offset. */
function ribbon(from: number, to: number, center: number, width: number, lift: number, step = 0.25) {
  const pos: number[] = [], idx: number[] = [];
  const n = Math.max(1, Math.round((to - from) / step));
  for (let i = 0; i <= n; i++) {
    const x = mix(from, to, i / n);
    const s = slopeZ(x);
    const l = Math.hypot(1, s);
    for (const e of [-width / 2, width / 2]) {
      const o = center + e;
      pos.push(x - (s / l) * o, roadY(x) + lift, roadZ(x) + (1 / l) * o);
    }
    if (i < n) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

function himalaya() {
  const w = 230, dp = 44, nx = 92, nz = 20;
  const g = new THREE.PlaneGeometry(w, dp, nx, nz);
  g.rotateX(-Math.PI / 2);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) + (hash(i, 1) - 0.5) * 1.6, z = p.getZ(i) + (hash(i, 2) - 0.5) * 1.6;
    const r1 = 1 - Math.abs(noise(x * 0.045 + 11, z * 0.05 + 4) * 2 - 1);
    const r2 = 1 - Math.abs(noise(x * 0.12 + 3, z * 0.12 + 9) * 2 - 1);
    const fall = Math.pow(1 - Math.abs(z) / (dp / 2), 0.7) || 0;
    p.setXYZ(i, x, (r1 * r1 * 25 + r2 * 9) * fall, z);
  }
  const f = g.toNonIndexed();
  f.computeVertexNormals();
  const q = f.attributes.position, nrm = f.attributes.normal;
  const col = new Float32Array(q.count * 3);
  const rock = new THREE.Color("#6f8fd0"), snow = new THREE.Color("#ffffff"), foot = new THREE.Color("#86b3cf");
  const c = new THREE.Color();
  for (let i = 0; i < q.count; i += 3) {
    const y = (q.getY(i) + q.getY(i + 1) + q.getY(i + 2)) / 3;
    c.copy(foot).lerp(rock, clamp(y / 9, 0, 1));
    if (y + nrm.getY(i) * 5 + (hash(i, 5) - 0.5) * 4 > 14) c.copy(snow);
    for (let k = 0; k < 3; k++) col.set([c.r, c.g, c.b], (i + k) * 3);
  }
  f.setAttribute("color", new THREE.BufferAttribute(col, 3));
  return new THREE.Mesh(f, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: true }));
}

function scatter(scene: THREE.Scene, count: number) {
  const cone = new THREE.ConeGeometry(0.42, 1.25, 7);
  cone.translate(0, 0.85, 0);
  const ball = new THREE.IcosahedronGeometry(0.5, 1);
  ball.translate(0, 0.62, 0);
  const trunk = new THREE.CylinderGeometry(0.07, 0.09, 0.4, 6);
  trunk.translate(0, 0.15, 0);
  const wall = new THREE.BoxGeometry(1, 0.9, 0.8);
  wall.translate(0, 0.35, 0);
  const roof = new THREE.ConeGeometry(0.86, 0.5, 4, 1);
  roof.rotateY(Math.PI / 4);
  roof.scale(1, 1, 0.82);
  roof.translate(0, 1.04, 0);
  const sets = {
    pine: [cone, "#1d7049"], bush: [ball, "#d9345b"], round: [ball, "#4aa866"], trunk: [trunk, "#7a5638"],
    wall: [wall, "#f7efe0"], roof: [roof, "#c8502f"],
  } as const;
  const lists: Record<string, THREE.Matrix4[]> = { pine: [], bush: [], round: [], trunk: [], wall: [], roof: [] };
  const o = new THREE.Object3D();
  for (let i = 0; i < count; i++) {
    const x = -64 + hash(i, 21) * 128;
    const z = -28 + hash(i, 22) * 50;
    const d = z - roadZ(x);
    if (Math.abs(d) < 3 || onPad(x, d, 1.4)) continue;
    // keep the camera corridor open
    if (d > 6 && hash(i, 25) > 0.35) continue;
    if (x < -34 && d > 0) continue;
    const kind = hash(Math.floor(x / 6), Math.floor(z / 6));
    o.position.set(x, groundY(x, z) - 0.05, z);
    o.rotation.y = hash(i, 23) * 6;
    const s = 0.55 + hash(i, 24) * 0.75;
    o.scale.setScalar(s);
    if (hash(i, 26) > 0.93) {
      o.scale.setScalar(0.9);
      o.rotation.y = Math.round(hash(i, 23) * 4) * 0.4;
      o.updateMatrix();
      lists.wall.push(o.matrix.clone());
      lists.roof.push(o.matrix.clone());
      continue;
    }
    o.updateMatrix();
    lists.trunk.push(o.matrix.clone());
    lists[kind > 0.72 ? "bush" : kind > 0.4 ? "pine" : "round"].push(o.matrix.clone());
  }
  for (const k of Object.keys(sets) as (keyof typeof sets)[]) {
    const [geo, color] = sets[k];
    const m = new THREE.InstancedMesh(geo, mat(color, 0.9), lists[k].length);
    lists[k].forEach((x, i) => m.setMatrixAt(i, x));
    m.castShadow = m.receiveShadow = true;
    m.frustumCulled = false;
    scene.add(m);
  }
}

/** Yellow-capped roadside kilometre stone carrying the year. */
function kmStone(label: string) {
  const g = new THREE.Group();
  const s = new THREE.Shape();
  s.moveTo(-0.42, 0);
  s.lineTo(-0.42, 0.72);
  s.absarc(0, 0.72, 0.42, Math.PI, 0, true);
  s.lineTo(0.42, 0);
  const body = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.22, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 3 }), mat(PAINT.white, 0.7));
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 352;
  const x = c.getContext("2d")!;
  x.fillStyle = PAINT.white;
  x.fillRect(0, 0, 256, 352);
  x.fillStyle = PAINT.marigold;
  x.fillRect(0, 0, 256, 150);
  x.fillStyle = PAINT.ink;
  x.font = "800 104px 'Anek Latin', sans-serif";
  x.textAlign = "center";
  x.fillText(label, 128, 262);
  const tx = new THREE.CanvasTexture(c);
  tx.colorSpace = THREE.SRGBColorSpace;
  tx.anisotropy = 8;
  const fs = new THREE.Shape(s.getPoints(24).map((p) => p.clone().multiplyScalar(0.93)));
  const fg = new THREE.ShapeGeometry(fs);
  const uv = fg.attributes.uv, ps = fg.attributes.position;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, ps.getX(i) / 0.78 + 0.5, ps.getY(i) / 1.06);
  const face = new THREE.Mesh(fg, new THREE.MeshStandardMaterial({ map: tx, roughness: 0.7 }));
  face.position.z = 0.262;
  g.add(body, face);
  body.castShadow = true;
  return g;
}

const mesh = (g: THREE.BufferGeometry, color: string, p: [number, number, number], r: [number, number, number] = [0, 0, 0], rough = 0.6) => {
  const m = new THREE.Mesh(g, mat(color, rough));
  m.position.set(...p);
  m.rotation.set(...r);
  return m;
};
const B = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d);

function propCalls() {
  const g = new THREE.Group();
  g.add(mesh(B(1.7, 0.4, 1.3), PAINT.white, [0, 0.2, 0]));
  g.add(mesh(new THREE.TorusGeometry(1.25, 0.13, 14, 48, Math.PI), PAINT.blue, [0, 1.75, 0]));
  for (const s of [-1, 1]) {
    g.add(mesh(new THREE.CylinderGeometry(0.52, 0.52, 0.34, 32), PAINT.blue, [s * 1.2, 1.6, 0], [0, 0, Math.PI / 2]));
    g.add(mesh(new THREE.CylinderGeometry(0.44, 0.44, 0.2, 32), PAINT.dark, [s * 0.98, 1.6, 0], [0, 0, Math.PI / 2]));
  }
  g.add(mesh(new THREE.TorusGeometry(0.85, 0.05, 10, 32, Math.PI / 2), PAINT.dark, [-0.4, 1.35, 0.2], [0, 0, Math.PI]));
  g.add(mesh(new THREE.SphereGeometry(0.17, 20, 16), PAINT.red, [-0.35, 0.52, 0.25]));
  return g;
}
function propFood() {
  const g = new THREE.Group();
  g.add(mesh(B(4, 2.2, 2.2), "#fbe9d2", [0, 1.1, -0.6]));
  g.add(mesh(B(4.3, 0.2, 2.5), PAINT.ink, [0, 2.3, -0.6]));
  g.add(mesh(B(1.5, 1, 0.1), PAINT.glass, [-0.9, 1.05, 0.5]));
  g.add(mesh(B(0.8, 1.6, 0.1), PAINT.green, [1.1, 0.8, 0.5]));
  for (let i = 0; i < 8; i++) g.add(mesh(B(0.5, 0.06, 0.95), i % 2 ? PAINT.white : "#ffd90f", [-1.75 + i * 0.5, 1.8, 0.85], [0.38, 0, 0]));
  return g;
}
function propSearch() {
  const g = new THREE.Group();
  for (const x of [-1.6, 1.6]) g.add(mesh(B(0.14, 2.2, 0.14), PAINT.dark, [x, 1.1, -0.6]));
  g.add(mesh(B(4.6, 2.3, 0.16), PAINT.white, [0, 2.7, -0.6]));
  g.add(mesh(new THREE.CapsuleGeometry(0.24, 3.1, 8, 20).scale(1, 1, 0.4), "#d5e3f3", [0, 3.35, -0.5], [0, 0, Math.PI / 2]));
  g.add(mesh(new THREE.TorusGeometry(0.13, 0.04, 10, 28), PAINT.ink, [1.5, 3.38, -0.36]));
  g.add(mesh(B(0.05, 0.2, 0.05), PAINT.ink, [1.63, 3.22, -0.36], [0, 0, 0.8]));
  [[0.95, 3.4, PAINT.red], [0.62, 2.7, "#b9c9dd"], [0.62, 2.2, "#b9c9dd"]].forEach(([, w, c], i) =>
    g.add(mesh(B(w as number, i ? 0.16 : 0.24, 0.08), c as string, [-1.75 + (w as number) / 2 - 0.05, 2.75 - i * 0.38, -0.48])),
  );
  return g;
}
function propShowroom() {
  const g = new THREE.Group();
  g.add(mesh(B(7.4, 2.5, 2.4), PAINT.glass, [0, 1.25, -2.4], [0, 0, 0], 0.15));
  g.add(mesh(B(7.9, 0.45, 3.1), PAINT.white, [0, 2.7, -2.3]));
  g.add(mesh(B(7.9, 0.14, 0.05), PAINT.red, [0, 2.7, -0.73]));
  for (let i = 0; i < 6; i++) g.add(mesh(B(0.1, 2.5, 0.1), PAINT.white, [-3.7 + i * 1.48, 1.25, -1.15]));
  g.add(mesh(B(8, 0.12, 4.6), "#ffffff", [0, 0.05, -1.2]));
  return g;
}

function prayerFlags(a: THREE.Vector3, b: THREE.Vector3, n: number) {
  const colors = ["#2c5fd0", "#ffffff", "#d21f45", "#23804f", "#ffb416"];
  const geos: THREE.BufferGeometry[][] = colors.map(() => []);
  const curve = new THREE.QuadraticBezierCurve3(a, a.clone().add(b).multiplyScalar(0.5).add(new THREE.Vector3(0, -1.5, 0)), b);
  const o = new THREE.Object3D();
  for (let i = 0; i < n; i++) {
    const p = curve.getPoint((i + 0.5) / n), t = curve.getTangent((i + 0.5) / n);
    const f = new THREE.PlaneGeometry(0.44, 0.42);
    f.translate(0, -0.22, 0);
    o.position.copy(p);
    o.rotation.set((hash(i, 3) - 0.5) * 0.7, Math.atan2(-t.z, t.x), 0);
    o.updateMatrix();
    f.applyMatrix4(o.matrix);
    geos[i % 5].push(f);
  }
  const g = new THREE.Group();
  geos.forEach((l, i) => {
    const m = new THREE.Mesh(mergeGeometries(l)!, new THREE.MeshStandardMaterial({ color: colors[i], side: THREE.DoubleSide, roughness: 0.9 }));
    m.castShadow = true;
    g.add(m);
  });
  g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.015, 5), mat(PAINT.ink)));
  return g;
}

interface Mover { o: THREE.Object3D; x: number; dir: 1 | -1 }

export class RoadWorld {
  scroll = 0;
  private shown = 0;
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private cam = new THREE.PerspectiveCamera(30, 1, 0.5, 260);
  private car = suv(PAINT.white);
  private traffic: Mover[] = [];
  private sun!: THREE.DirectionalLight;
  private digger?: THREE.Object3D;
  private bed: THREE.Object3D | undefined;
  private pointer = new THREE.Vector2();
  private eased = new THREE.Vector2();
  private last = 0;
  private time = 0;
  private lastX = START_X;
  private w = 1;
  private h = 1;
  running = false;
  onFirstFrame?: () => void;

  constructor(canvas: HTMLCanvasElement, private small: boolean, preserve = false) {
    this.renderer = makeRenderer(canvas, { preserve });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, small ? 1.5 : 1.75));
    const sky = new THREE.Color("#a9cdeb");
    this.scene.background = sky;
    this.scene.fog = new THREE.Fog(sky, 34, 150);

  }

  /** Builds the world in slices, handing the main thread back between them. */
  async build(alive: () => boolean = () => true) {
    const { small } = this;
    const breathe = () => new Promise<void>((r) => setTimeout(r));
    await breathe();
    this.sun = light(this.scene, this.renderer, 17, small ? 1024 : 2048);
    await breathe();
    this.scene.add(terrain(small ? 0.5 : 0.42));
    await breathe();
    this.scene.add(skirt());
    plates(this.scene);
    const asphalt = new THREE.Mesh(ribbon(-66, 66, 0, 3.26, 0.03), mat(PAINT.red, 0.75));
    const dashes: THREE.BufferGeometry[] = [];
    for (let x = -64; x < 64; x += 2) dashes.push(ribbon(x, x + 0.95, 0, 0.11, 0.055));
    const paint = [ribbon(-66, 66, -1.36, 0.09, 0.05), ribbon(-66, 66, 1.36, 0.09, 0.05), ...dashes];
    const lines = new THREE.Mesh(mergeGeometries(paint)!, mat(PAINT.white, 0.7));
    asphalt.receiveShadow = lines.receiveShadow = true;
    this.scene.add(asphalt, lines);

    await breathe();
    const range = himalaya();
    range.position.set(12, 2, -66);
    range.scale.y = 1.15;
    this.scene.add(range);
    scatter(this.scene, small ? 520 : 900);

    await breathe();
    if (!alive()) return;

    /* stops */
    const at = (i: number, o: THREE.Object3D, dx: number, d: number, yaw = 0, s = 1) => {
      const x = STOPS_X[i] + dx;
      o.position.set(x, roadY(STOPS_X[i]), roadZ(STOPS_X[i]) + d);
      o.rotation.y = yaw;
      o.scale.setScalar(s);
      o.traverse((n) => { if (n instanceof THREE.Mesh) n.castShadow = n.receiveShadow = true; });
      this.scene.add(o);
      return o;
    };
    ["2021", "2023", "2024", "2026", "Now"].forEach((y, i) => at(i, kmStone(y), i === 4 ? -4.6 : -2.9, -2.35, 0.2, 1.05));
    at(0, bake(propCalls()), 1.5, -4.0, -0.15);
    const sign = (i: number, o: THREE.Object3D, dx: number, d: number, up: number, yaw = 0) => {
      at(i, o, dx, d, yaw).position.y += up;
    };
    // phones see a narrower slice of the road, so wide signs shrink to fit
    if (small) sign(0, board(logo("bhoj", 3.3), 4.1, 2.15, PAINT.white, 3.1), 0.9, -5.9, 3.1);
    else sign(0, board(logo("bhoj", 4.3), 5.3, 2.75, PAINT.white, 3.1), 1.7, -5.9, 3.1);
    at(1, bake(propFood()), 1.4, -5.2);
    sign(1, board(logo("foodmandu", 3.9), 4.7, 1.35, "#ffd90f", 0.3), 1.4, -5.4, 2.6);
    at(1, motorbike({ crate: PAINT.marigold }), -0.3, -2.6, 0.5);
    at(1, motorbike({ crate: PAINT.marigold, color: PAINT.blue }), 1.6, -2.6, 0.5);
    await breathe();
    at(2, bake(propSearch()), 1.0, -4.0);
    sign(2, board(logo("mindrisers", 4.0), 4.6, 1.7, PAINT.white, 0.4), 1.0, -4.6, 4.05);
    await breathe();
    at(3, bake(propShowroom()), 1.0, -4.1);
    if (small) sign(3, board(logo("maw", 4.4), 4.9, 0.85, PAINT.white, 0.3), 0.9, -5.2, 3.15);
    else sign(3, board(logo("maw", 6.7), 7.5, 1.05, PAINT.white, 0.3), 1.0, -5.2, 3.15);
    await breathe();
    at(3, hatch(PAINT.mint), -1.2, -3.4, -0.7);
    at(3, hatch(PAINT.marigold, PAINT.ink), 1.1, -3.4, -0.7);
    at(3, hatch(PAINT.sky, PAINT.white), 3.4, -3.4, -0.7);
    await breathe();
    sign(4, dugarSign(1.75), 1.9, -7.6, 5.15);
    this.digger = at(4, excavator(), 1.0, -6.6, -0.5, 1.15);
    await breathe();
    at(4, tractor(), -2.4, -4.3, -0.45);
    await breathe();
    const tip = at(4, tipper(), 5.6, -4.6, -0.35);
    this.bed = tip.getObjectByName("bed");
    at(4, motorbike(), 1.7, -2.9, -0.4);
    at(4, tyre(), 3.4, -2.9, 0.35, 0.72);
    await breathe();
    if (!alive()) return;
    const y4 = roadY(40), z4 = roadZ(40);
    const poles = [new THREE.Vector3(32.5, y4 + 4.6, z4 - 8.5), new THREE.Vector3(40, y4 + 5.6, z4 - 9.6), new THREE.Vector3(48, y4 + 4.6, z4 - 8.5)];
    for (const p of poles) {
      const pole = mesh(new THREE.CylinderGeometry(0.06, 0.08, 6.4, 10), PAINT.white, [p.x, p.y - 3, p.z]);
      this.scene.add(pole);
    }
    this.scene.add(prayerFlags(poles[0], poles[1], 16), prayerFlags(poles[1], poles[2], 16));

    this.scene.add(this.car);
    const kinds = small
      ? [tractor, () => motorbike({ rider: true, crate: PAINT.marigold }), () => hatch()]
      : [tractor, () => motorbike({ rider: true, crate: PAINT.marigold }), () => hatch(), () => motorbike({ rider: true, color: PAINT.green })];
    for (let i = 0; i < kinds.length; i++) {
      await breathe();
      const o = kinds[i]();
      this.scene.add(o);
      this.traffic.push({ o, x: -35.5 + (i / kinds.length) * 112, dir: -1 });
    }
    // compile shaders off the main thread before the first real frame
    if (alive()) await this.renderer.compileAsync(this.scene, this.cam);
  }

  private place(o: THREE.Object3D, x: number, dir: 1 | -1) {
    // Nepal drives on the left.
    const s = slopeZ(x), l = Math.hypot(1, s), off = -LANE * dir;
    o.position.set(x - (s / l) * off, roadY(x) + 0.05, roadZ(x) + off / l);
    const pitch = Math.atan2(roadY(x + 0.6) - roadY(x - 0.6), 1.2);
    o.rotation.set(0, Math.atan2(-s, 1) + (dir < 0 ? Math.PI : 0), pitch * dir, "YXZ");
  }

  resize(w: number, h: number) {
    this.w = w;
    this.h = h;
    this.renderer.setSize(w, h, false);
    this.cam.aspect = w / h;
    this.cam.updateProjectionMatrix();
  }
  point(x: number, y: number) {
    this.pointer.set(x, y);
  }
  jump(s: number) {
    this.scroll = this.shown = s;
  }

  private carX(s: number) {
    const xs = [START_X, ...STOPS_X];
    const i = clamp(Math.floor(s), 0, 4);
    const f = clamp(s - i, 0, 1);
    // dwell at each stop so the panel can be read
    return mix(xs[i], xs[i + 1], smooth(clamp((f - 0.12) / 0.76, 0, 1)));
  }

  render(dt: number) {
    this.time += dt;
    this.shown += (this.scroll - this.shown) * (1 - Math.exp(-dt * 7));
    this.eased.lerp(this.pointer, 1 - Math.exp(-dt * 4));
    const s = this.shown, t = this.time;

    const x = this.carX(s);
    this.place(this.car, x, 1);
    roll(this.car, x - this.lastX);
    this.lastX = x;
    for (const m of this.traffic) {
      m.x += m.dir * dt * 2.3;
      if (m.x < -60) m.x += 112;
      this.place(m.o, m.x, m.dir);
      roll(m.o, dt * 2.3);
    }
    const part = (n: string) => this.digger!.getObjectByName(n)!;
    const boom = part("boom"), stick = part("stick"), house = part("house");
    boom.rotation.z = 0.16 + Math.sin(t * 0.7) * 0.14;
    stick.rotation.z = -0.25 + Math.sin(t * 0.7 + 1.2) * 0.3;
    house.rotation.y = 0.25 + Math.sin(t * 0.35) * 0.35;
    if (this.bed) this.bed.rotation.z = Math.max(0, Math.sin(t * 0.4)) * 0.5;

    /* camera: hero framing blends into a side-on follow */
    const narrow = this.w / this.h < 0.9;
    const k = smooth(clamp(s / 0.8, 0, 1));
    const c = this.car.position;
    const between = Math.sin(clamp(s % 1, 0, 1) * Math.PI) * (s > 0.9 ? 1 : 0);
    const last = smooth(clamp(s - 4, 0, 1));
    const dist = (narrow ? 21 : 15) + between * 5 + last * (narrow ? 6 : 3.5);
    const heroPos = narrow ? new THREE.Vector3(-55.5, 5.6, 19) : new THREE.Vector3(-54.4, 3.9, 11.4);
    const heroAim = narrow ? new THREE.Vector3(-41.5, 6.4, -3) : new THREE.Vector3(-38.6, 5.75, -4.2);
    const follow = new THREE.Vector3(c.x + 0.6, c.y + 3.7 + between * 1.8 + last * 0.6, c.z + dist);
    const aim = new THREE.Vector3(c.x + 0.9, c.y + 2.0 + last * 0.7, c.z - 2.4);
    const pos = heroPos.lerp(follow, k);
    const look = heroAim.lerp(aim, k);
    pos.x += this.eased.x * 0.7;
    pos.y += this.eased.y * 0.35;
    this.cam.position.copy(pos);
    this.cam.lookAt(look);
    // slide the frame so the car clears the text panel
    const ox = narrow ? 0 : mix(0, -0.17, k), oy = narrow ? mix(0, 0.2, k) : mix(0, 0.02, k);
    this.cam.setViewOffset(this.w, this.h, ox * this.w, oy * this.h, this.w, this.h);

    this.sun.target.position.set(mix(-41, c.x + 1, k), c.y, c.z - 3);
    this.sun.position.copy(this.sun.target.position).add(new THREE.Vector3(-13, 22, 15));
    this.renderer.render(this.scene, this.cam);
  }

  private loop = (now: number) => {
    const dt = Math.min(0.05, (now - this.last) / 1000 || 0.016);
    this.last = now;
    this.render(dt);
    this.onFirstFrame?.();
    this.onFirstFrame = undefined;
  };
  start() {
    if (this.running) return;
    this.running = true;
    this.last = performance.now();
    this.renderer.setAnimationLoop(this.loop);
  }
  stop() {
    this.running = false;
    this.renderer.setAnimationLoop(null);
  }
  dispose() {
    this.stop();
    this.scene.traverse((o) => {
      if (o instanceof THREE.Mesh) o.geometry.dispose();
    });
    this.renderer.dispose();
  }
}
