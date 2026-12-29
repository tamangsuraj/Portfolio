import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

/**
 * Every 3D object on the site, modelled in code. No downloaded assets, so the
 * whole fleet costs a few kB and shares one paint box.
 *
 * Conventions: machines face +x, sit on y = 0, and are roughly 1 unit = 1.6 m.
 * Moving parts are Groups tagged with userData.live, everything else is merged
 * per material by bake() to keep draw calls low.
 */

export const PAINT = {
  ink: "#14204b",
  red: "#d21f45",
  marigold: "#ffb416",
  green: "#23804f",
  blue: "#2c5fd0",
  sky: "#a9cdeb",
  orange: "#f26a21",
  mint: "#8fd8c2",
  white: "#f7f9fc",
  dark: "#232a3d",
  rubber: "#1d2130",
  steel: "#aab4c6",
  glass: "#23376b",
  tan: "#d99a5b",
};

const cache = new Map<string, THREE.MeshStandardMaterial>();
export function mat(color: string, rough = 0.42, metal = 0, emissive = 0): THREE.MeshStandardMaterial {
  const key = `${color}${rough}${metal}${emissive}`;
  let m = cache.get(key);
  if (!m) {
    m = new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal });
    if (emissive) {
      m.emissive.set(color);
      m.emissiveIntensity = emissive;
    }
    cache.set(key, m);
  }
  return m;
}
const rubber = () => mat(PAINT.rubber, 0.85);
const glass = () => mat(PAINT.glass, 0.12, 0.25);
const steel = () => mat(PAINT.steel, 0.35, 0.55);
const dark = () => mat(PAINT.dark, 0.6);
const lamp = () => mat("#fff3c4", 0.3, 0, 0.7);

type V3 = [number, number, number];
type Pt = [number, number];

export function add(parent: THREE.Object3D, geo: THREE.BufferGeometry, m: THREE.Material, p: V3 = [0, 0, 0], r: V3 = [0, 0, 0]) {
  const mesh = new THREE.Mesh(geo, m);
  mesh.position.set(...p);
  mesh.rotation.set(...r);
  parent.add(mesh);
  return mesh;
}
const boxes = new Map<string, THREE.BufferGeometry>();
/** Rounded box. Cached: treads, lugs and slats repeat the same few sizes. */
export function box(w: number, h: number, d: number, r = 0.04) {
  const key = `${w},${h},${d},${r}`;
  let g = boxes.get(key);
  if (!g) boxes.set(key, (g = new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.01, h / 2.01, d / 2.01))));
  return g;
}
export const cyl = (r: number, h: number, seg = 24, r2 = r) => new THREE.CylinderGeometry(r2, r, h, seg);

/** Side profile (x,y) extruded across z, centred, with a soft bevel. */
export function slab(shape: THREE.Shape | Pt[], depth: number, bevel = 0.05) {
  const s = Array.isArray(shape) ? new THREE.Shape(shape.map(([x, y]) => new THREE.Vector2(x, y))) : shape;
  const g = new THREE.ExtrudeGeometry(s, {
    depth: depth - bevel * 2,
    bevelEnabled: bevel > 0,
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelOffset: -bevel,
    bevelSegments: 4,
    curveSegments: 20,
  });
  g.translate(0, 0, -(depth - bevel * 2) / 2);
  return g;
}

/** Body side with wheel arches cut out of the sill. Top points run front to rear. */
function archedBody(sill: number, rear: number, front: number, arches: { x: number; r: number; y: number }[], top: Pt[]) {
  const s = new THREE.Shape();
  s.moveTo(rear, sill);
  for (const a of [...arches].sort((p, q) => p.x - q.x)) {
    const dy = sill - a.y;
    const half = Math.sqrt(Math.max(0, a.r * a.r - dy * dy));
    s.lineTo(a.x - half, sill);
    s.absarc(a.x, a.y, a.r, Math.PI - Math.asin(dy / a.r), Math.asin(dy / a.r), true);
  }
  s.lineTo(front, sill);
  for (const [x, y] of top) s.lineTo(x, y);
  s.closePath();
  return s;
}

/** Straight bar between two points in the xy plane (hydraulics, forks, struts). */
export function strut(parent: THREE.Object3D, a: V3, b: V3, r: number, m: THREE.Material) {
  const A = new THREE.Vector3(...a);
  const B = new THREE.Vector3(...b);
  const d = B.clone().sub(A);
  const mesh = new THREE.Mesh(cyl(r, d.length(), 12), m);
  mesh.position.copy(A).addScaledVector(d, 0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  parent.add(mesh);
}

export function live(name: string, parent: THREE.Object3D, p: V3 = [0, 0, 0]) {
  const g = new THREE.Group();
  g.name = name;
  g.userData.live = true;
  g.position.set(...p);
  parent.add(g);
  return g;
}

function tyreGeo(r: number, w: number, inner: number) {
  const h = w / 2;
  const s = Math.min(0.08, h * 0.6);
  const pts = [
    [inner, -h * 0.8], [r - s, -h], [r - s * 0.3, -h + s * 0.35], [r, -h + s],
    [r, h - s], [r - s * 0.3, h - s * 0.35], [r - s, h], [inner, h * 0.8],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  const g = new THREE.LatheGeometry(pts, 36);
  g.rotateX(Math.PI / 2);
  return g;
}

function wheel(parent: THREE.Object3D, p: V3, r: number, w: number, rim: string, lugs = 0) {
  const g = live("wheel", parent, p);
  g.userData.radius = r;
  const inner = r * 0.62;
  add(g, tyreGeo(r, w, inner), rubber());
  add(g, cyl(inner * 1.02, w * 0.72, 28), mat(rim, 0.4, 0.1), [0, 0, 0], [Math.PI / 2, 0, 0]);
  const side = p[2] >= 0 ? 1 : -1;
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    add(g, cyl(inner * 0.2, 0.02, 12), dark(), [Math.cos(a) * inner * 0.62, Math.sin(a) * inner * 0.62, side * w * 0.36], [Math.PI / 2, 0, 0]);
  }
  add(g, cyl(inner * 0.26, w * 0.86, 16), steel(), [0, 0, 0], [Math.PI / 2, 0, 0]);
  for (let i = 0; i < lugs; i++) {
    for (const s of [-1, 1]) {
      const a = ((i + (s > 0 ? 0.5 : 0)) / lugs) * Math.PI * 2;
      const lug = new THREE.Mesh(box(r * 0.13, r * 0.12, w * 0.56, 0.01), rubber());
      lug.position.set(Math.cos(a) * r * 1.01, Math.sin(a) * r * 1.01, s * w * 0.22);
      lug.rotation.set(0, 0, a - Math.PI / 2);
      lug.rotateY(s * 0.6);
      g.add(lug);
    }
  }
  return g;
}

/** Merge static meshes by material, recursively, leaving live groups as nodes. */
export function bake(root: THREE.Object3D): THREE.Object3D {
  const visit = (node: THREE.Object3D) => {
    const buckets = new Map<THREE.Material, THREE.BufferGeometry[]>();
    const lives: THREE.Object3D[] = [];
    node.updateMatrixWorld(true);
    const inv = node.matrixWorld.clone().invert();
    const walk = (o: THREE.Object3D) => {
      for (const c of [...o.children]) {
        if (c.userData.live) {
          lives.push(c);
          continue;
        }
        if (c instanceof THREE.Mesh) {
          let g = c.geometry.clone() as THREE.BufferGeometry;
          if (g.index) g = g.toNonIndexed();
          for (const k of Object.keys(g.attributes)) if (k !== "position" && k !== "normal") g.deleteAttribute(k);
          g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, c.matrixWorld));
          const list = buckets.get(c.material as THREE.Material) ?? [];
          list.push(g);
          buckets.set(c.material as THREE.Material, list);
        }
        walk(c);
      }
    };
    walk(node);
    for (const c of [...node.children]) if (!c.userData.live) node.remove(c);
    for (const [m, list] of buckets) {
      const mesh = new THREE.Mesh(mergeGeometries(list, false)!, m);
      mesh.castShadow = mesh.receiveShadow = true;
      node.add(mesh);
    }
    lives.forEach(visit);
  };
  visit(root);
  return root;
}

/* ------------------------------------------------------------------ fleet */

export function suv(color = PAINT.red) {
  const g = new THREE.Group();
  const p = mat(color, 0.32);
  const arches = [{ x: -0.82, r: 0.37, y: 0.32 }, { x: 0.82, r: 0.37, y: 0.32 }];
  add(g, slab(archedBody(0.3, -1.3, 1.28, arches, [[1.28, 0.74], [1.2, 0.84], [0.5, 0.88], [-1.24, 0.88], [-1.3, 0.8]]), 1.16, 0.06), p);
  // flared arches
  for (const a of arches)
    for (const z of [-0.58, 0.58]) {
      const ring = new THREE.Shape();
      ring.absarc(a.x, a.y, 0.46, 0, Math.PI, false);
      ring.absarc(a.x, a.y, 0.37, Math.PI, 0, true);
      const f = slab(ring, 0.18, 0.02);
      add(g, f, dark(), [0, 0, z]);
    }
  add(g, slab([[-1.2, 0.84], [-1.2, 1.32], [0.18, 1.32], [0.42, 0.84]], 1.02, 0.04), glass());
  add(g, box(1.5, 0.09, 1.1, 0.04), mat(PAINT.white, 0.4), [-0.5, 1.35, 0]);
  for (const z of [-0.52, 0.52]) {
    for (const x of [-1.19, -0.42]) add(g, box(0.09, 0.5, 0.05, 0.015), p, [x, 1.09, z]);
    strut(g, [0.43, 0.86, z], [0.2, 1.33, z], 0.035, p);
    add(g, box(0.1, 0.12, 0.12, 0.03), dark(), [0.38, 0.98, z * 1.24]);
    add(g, box(0.12, 0.03, 0.03, 0.01), dark(), [-0.3, 0.78, z * 1.14]);
    add(g, box(1.0, 0.05, 0.12, 0.02), dark(), [0, 0.27, z * 1.14]);
    add(g, cyl(0.1, 0.06, 20), lamp(), [1.28, 0.68, z * 0.72], [0, 0, Math.PI / 2]);
    add(g, box(0.05, 0.15, 0.09, 0.01), mat("#ff4a3d", 0.3, 0, 0.4), [-1.31, 0.72, z * 0.9]);
  }
  for (let i = 0; i < 6; i++) add(g, box(0.05, 0.2, 0.045, 0.012), dark(), [1.275, 0.67, -0.21 + i * 0.084]);
  add(g, box(0.16, 0.13, 1.22, 0.04), dark(), [1.33, 0.4, 0]);
  add(g, box(0.14, 0.13, 1.18, 0.04), dark(), [-1.34, 0.4, 0]);
  add(g, box(0.7, 0.03, 0.72, 0.01), dark(), [0.86, 0.875, 0]);
  add(g, box(0.62, 0.05, 0.64, 0.02), p, [0.86, 0.89, 0]);
  // roof rack and load
  for (const z of [-0.42, 0.42]) add(g, box(1.2, 0.03, 0.03, 0.01), dark(), [-0.5, 1.45, z]);
  for (const x of [-0.95, -0.5, -0.05]) add(g, box(0.03, 0.03, 0.86, 0.01), dark(), [x, 1.45, 0]);
  add(g, box(0.5, 0.2, 0.6, 0.05), mat(PAINT.marigold), [-0.72, 1.56, 0]);
  add(g, box(0.32, 0.14, 0.5, 0.05), mat(PAINT.blue), [-0.22, 1.53, 0]);
  // spare
  const spare = new THREE.Group();
  add(spare, tyreGeo(0.29, 0.2, 0.16), rubber());
  add(spare, cyl(0.17, 0.16, 20), mat(PAINT.white), [0, 0, 0], [Math.PI / 2, 0, 0]);
  spare.position.set(-1.42, 0.82, 0);
  spare.rotation.y = Math.PI / 2;
  g.add(spare);
  for (const x of [-0.82, 0.82]) for (const z of [-0.5, 0.5]) wheel(g, [x, 0.32, z], 0.32, 0.24, PAINT.white);
  return bake(g);
}

export function hatch(color = PAINT.mint, roof = PAINT.white) {
  const g = new THREE.Group();
  const p = mat(color, 0.28);
  const arches = [{ x: -0.72, r: 0.31, y: 0.27 }, { x: 0.74, r: 0.31, y: 0.27 }];
  const s = archedBody(0.22, -1.12, 1.14, arches, [[1.16, 0.5]]);
  s.curves.pop();
  const b = new THREE.Shape();
  b.moveTo(-1.12, 0.22);
  for (const a of arches) {
    b.lineTo(a.x - 0.306, 0.22);
    b.absarc(a.x, a.y, 0.31, Math.PI + 0.16, -0.16, true);
  }
  b.lineTo(1.12, 0.22);
  b.quadraticCurveTo(1.2, 0.5, 1.08, 0.64);
  b.quadraticCurveTo(0.9, 0.76, 0.6, 0.8);
  b.lineTo(-1.02, 0.84);
  b.quadraticCurveTo(-1.18, 0.7, -1.12, 0.22);
  add(g, slab(b, 1.08, 0.08), p);
  const c = new THREE.Shape();
  c.moveTo(-1.02, 0.78);
  c.quadraticCurveTo(-0.98, 1.14, -0.72, 1.2);
  c.quadraticCurveTo(-0.2, 1.27, 0.12, 1.16);
  c.quadraticCurveTo(0.42, 1.02, 0.7, 0.76);
  add(g, slab(c, 0.96, 0.07), glass());
  add(g, box(0.92, 0.07, 0.86, 0.035), mat(roof, 0.35), [-0.36, 1.21, 0]);
  for (const z of [-0.47, 0.47]) {
    add(g, box(0.08, 0.42, 0.05, 0.02), p, [-0.32, 0.98, z]);
    add(g, box(0.12, 0.1, 0.1, 0.04), p, [0.5, 0.86, z * 1.24]);
    add(g, new THREE.SphereGeometry(0.09, 20, 14), lamp(), [1.09, 0.56, z * 0.78]);
    add(g, box(0.05, 0.09, 0.2, 0.02), mat("#ff4a3d", 0.3, 0, 0.4), [-1.13, 0.62, z * 0.75]);
  }
  add(g, box(0.05, 0.1, 0.6, 0.02), dark(), [1.14, 0.36, 0]);
  for (const x of [-0.72, 0.74]) for (const z of [-0.45, 0.45]) wheel(g, [x, 0.27, z], 0.27, 0.19, PAINT.white);
  return bake(g);
}

/** Compact electric SUV: cladding, floating roof, full-width light bar. */
export function crossover(color = PAINT.blue) {
  const g = new THREE.Group();
  const p = mat(color, 0.26);
  const arches = [{ x: -0.84, r: 0.36, y: 0.32 }, { x: 0.86, r: 0.36, y: 0.32 }];
  const b = new THREE.Shape();
  b.moveTo(-1.32, 0.262);
  for (const a of arches) {
    b.lineTo(a.x - 0.3554, 0.262);
    b.absarc(a.x, a.y, 0.36, Math.PI + 0.16, -0.16, true);
  }
  b.lineTo(1.32, 0.262);
  b.quadraticCurveTo(1.42, 0.62, 1.28, 0.78);
  b.quadraticCurveTo(1.0, 0.9, 0.62, 0.93);
  b.lineTo(-1.18, 0.98);
  b.quadraticCurveTo(-1.4, 0.86, -1.32, 0.262);
  add(g, slab(b, 1.18, 0.08), p);
  const c = new THREE.Shape();
  c.moveTo(-1.16, 0.92);
  c.quadraticCurveTo(-0.98, 1.24, -0.66, 1.33);
  c.quadraticCurveTo(-0.1, 1.42, 0.2, 1.29);
  c.quadraticCurveTo(0.5, 1.12, 0.76, 0.88);
  add(g, slab(c, 1.04, 0.08), glass());
  // the roof panel follows the glass line, so it sits flush
  const line = c.getPoints(24).filter((q) => q.x > -0.98 && q.x < 0.24);
  const roof = [...line.map((q): Pt => [q.x, q.y + 0.03]), ...line.reverse().map((q): Pt => [q.x, q.y - 0.08])];
  add(g, slab(roof, 0.96, 0.02), mat(PAINT.white, 0.35));
  for (const z of [-0.6, 0.6]) {
    for (const a of arches) {
      const ring = new THREE.Shape();
      ring.absarc(a.x, a.y, 0.43, 0, Math.PI, false);
      ring.absarc(a.x, a.y, 0.36, Math.PI, 0, true);
      add(g, slab(ring, 0.06, 0.015), dark(), [0, 0, z * 0.98]);
    }
    add(g, box(0.98, 0.12, 0.07, 0.025), dark(), [0.01, 0.33, z * 0.98]);
    add(g, box(0.06, 0.4, 0.04, 0.015), p, [-0.32, 1.13, z * 0.87]);
    add(g, box(0.13, 0.1, 0.12, 0.04), p, [0.52, 1.0, z * 1.03]);
    for (const x of [-0.5, 0.2]) add(g, box(0.16, 0.025, 0.02, 0.008), steel(), [x, 0.8, z * 0.985]);
    add(g, box(0.08, 0.12, 0.22, 0.03), lamp(), [1.32, 0.56, z * 0.72]);
  }
  add(g, box(0.04, 0.045, 0.98, 0.015), lamp(), [1.33, 0.71, 0]);
  add(g, box(0.05, 0.06, 1.0, 0.02), mat("#ff4a3d", 0.3, 0, 0.5), [-1.35, 0.76, 0]);
  add(g, box(0.08, 0.14, 0.9, 0.03), dark(), [1.33, 0.38, 0]);
  add(g, box(0.08, 0.14, 0.9, 0.03), dark(), [-1.33, 0.4, 0]);
  for (const x of [-0.84, 0.86]) for (const z of [-0.5, 0.5]) wheel(g, [x, 0.32, z], 0.32, 0.22, PAINT.steel);
  return bake(g);
}

/** The big square electric off-roader: wide, flat-sided, on very large tyres. */
export function offroader(color = "#7d8f86") {
  const g = new THREE.Group();
  const p = mat(color, 0.45);
  const xs = [-1.0, 1.02];
  add(g, slab([
    [-1.62, 0.52], [-1.48, 0.4], [-1.42, 0.4], [-1.36, 0.74], [-1.2, 0.88], [-0.8, 0.88], [-0.64, 0.74], [-0.56, 0.4],
    [0.58, 0.4], [0.66, 0.74], [0.82, 0.88], [1.22, 0.88], [1.38, 0.74], [1.44, 0.44], [1.58, 0.56],
    [1.6, 0.94], [1.5, 1.05], [0.56, 1.1], [-1.56, 1.1], [-1.62, 1.02],
  ], 1.36, 0.05), p);
  // squared arch flares
  for (const x of xs) for (const z of [-0.68, 0.68]) {
    add(g, slab([[x - 0.52, 0.4], [x - 0.44, 0.78], [x - 0.26, 0.96], [x + 0.26, 0.96], [x + 0.44, 0.78], [x + 0.52, 0.4], [x + 0.42, 0.4], [x + 0.36, 0.72], [x + 0.2, 0.87], [x - 0.2, 0.87], [x - 0.36, 0.72], [x - 0.42, 0.4]], 0.16, 0.02), dark(), [0, 0, z]);
  }
  add(g, slab([[-1.5, 1.06], [-1.36, 1.52], [0.16, 1.52], [0.52, 1.06]], 1.18, 0.04), glass());
  add(g, box(1.62, 0.09, 1.24, 0.035), p, [-0.6, 1.55, 0]);
  add(g, box(1.2, 0.03, 0.9, 0.012), dark(), [-0.6, 1.605, 0]);
  for (const z of [-0.6, 0.6]) {
    for (const x of [-1.38, -0.92, -0.26]) add(g, box(0.1, 0.48, 0.05, 0.015), p, [x, 1.3, z]);
    strut(g, [0.54, 1.08, z * 0.98], [0.18, 1.53, z * 0.98], 0.04, p);
    add(g, box(0.12, 0.18, 0.14, 0.03), dark(), [0.42, 1.24, z * 1.25]);
    add(g, box(1.06, 0.08, 0.16, 0.03), dark(), [0, 0.36, z * 1.14]);
    for (const x of [-0.72, -0.08]) add(g, box(0.18, 0.04, 0.03, 0.01), dark(), [x, 0.98, z * 1.145]);
    for (const y of [0.74, 0.86]) add(g, box(0.05, 0.075, 0.26, 0.015), lamp(), [1.6, y, z * 0.8]);
    add(g, box(0.05, 0.26, 0.09, 0.015), mat("#ff4a3d", 0.3, 0, 0.5), [-1.63, 0.86, z * 0.94]);
    add(g, new THREE.TorusGeometry(0.06, 0.02, 8, 18), mat(PAINT.marigold), [1.68, 0.5, z * 0.7], [0, Math.PI / 2, 0]);
  }
  add(g, box(0.04, 0.2, 0.62, 0.015), dark(), [1.6, 0.8, 0]);
  add(g, box(0.05, 0.035, 0.62, 0.012), lamp(), [1.625, 0.8, 0]);
  add(g, box(0.2, 0.17, 1.34, 0.04), dark(), [1.6, 0.5, 0]);
  add(g, box(0.18, 0.17, 1.32, 0.04), dark(), [-1.62, 0.5, 0]);
  for (const z of [-0.36, 0.36]) add(g, slab([[0.66, 1.08], [1.42, 1.03], [1.42, 1.08], [0.66, 1.14]], 0.2, 0.015), p, [0, 0, z]);
  for (let i = 0; i < 4; i++) add(g, box(0.06, 0.05, 0.16, 0.015), lamp(), [0.22, 1.6, -0.42 + i * 0.28]);
  for (const x of xs) for (const z of [-0.58, 0.58]) wheel(g, [x, 0.42, z], 0.42, 0.3, PAINT.steel, 16);
  return bake(g);
}

export function tractor() {
  const g = new THREE.Group();
  const p = mat(PAINT.green, 0.34);
  add(g, box(1.35, 0.26, 0.34, 0.05), dark(), [0.35, 0.56, 0]);
  const hood = new THREE.Shape();
  hood.moveTo(0.02, 0.68);
  hood.lineTo(1.14, 0.68);
  hood.quadraticCurveTo(1.22, 0.86, 1.12, 1.0);
  hood.quadraticCurveTo(0.7, 1.12, 0.02, 1.14);
  add(g, slab(hood, 0.56, 0.07), p);
  add(g, box(0.05, 0.24, 0.4, 0.02), dark(), [1.17, 0.83, 0]);
  for (const z of [-0.14, 0.14]) add(g, cyl(0.055, 0.04, 16), lamp(), [1.2, 0.93, z], [0, 0, Math.PI / 2]);
  for (const z of [-0.285, 0.285]) {
    add(g, box(0.85, 0.05, 0.02, 0.008), mat(PAINT.marigold), [0.58, 0.95, z]);
    for (let i = 0; i < 5; i++) add(g, box(0.05, 0.13, 0.02, 0.008), dark(), [0.38 + i * 0.1, 0.8, z]);
  }
  add(g, cyl(0.04, 0.5, 14), dark(), [0.72, 1.28, 0.16]);
  add(g, cyl(0.05, 0.16, 14), steel(), [0.72, 1.24, 0.16]);
  // platform, seat, wheel
  add(g, box(0.86, 0.1, 0.62, 0.03), dark(), [-0.38, 0.66, 0]);
  add(g, box(0.34, 0.1, 0.36, 0.04), dark(), [-0.5, 0.92, 0]);
  add(g, box(0.1, 0.36, 0.36, 0.04), dark(), [-0.68, 1.1, 0]);
  strut(g, [-0.02, 0.9, 0], [-0.16, 1.16, 0], 0.025, dark());
  add(g, new THREE.TorusGeometry(0.13, 0.02, 10, 28), dark(), [-0.17, 1.17, 0], [0, Math.PI / 2, 0.5]);
  // canopy
  for (const z of [-0.36, 0.36]) {
    strut(g, [-0.86, 0.7, z], [-0.8, 1.74, z], 0.03, dark());
    strut(g, [0.02, 0.8, z], [-0.04, 1.74, z], 0.03, dark());
  }
  add(g, box(1.12, 0.09, 0.94, 0.045), p, [-0.4, 1.78, 0]);
  add(g, box(0.8, 0.04, 0.66, 0.02), mat(PAINT.marigold), [-0.4, 1.84, 0]);
  // fenders
  for (const z of [-0.6, 0.6]) {
    const f = new THREE.Shape();
    f.absarc(-0.56, 0.62, 0.74, Math.PI * 0.12, Math.PI * 0.86, false);
    f.absarc(-0.56, 0.62, 0.68, Math.PI * 0.86, Math.PI * 0.12, true);
    add(g, slab(f, 0.36, 0.02), p, [0, 0, z]);
  }
  add(g, box(0.1, 0.1, 1.0, 0.03), dark(), [0.84, 0.4, 0]);
  add(g, box(0.1, 0.16, 1.1, 0.03), dark(), [-0.56, 0.62, 0]);
  for (const z of [-0.62, 0.62]) wheel(g, [-0.56, 0.62, z], 0.62, 0.32, PAINT.marigold, 13);
  for (const z of [-0.5, 0.5]) wheel(g, [0.84, 0.36, z], 0.36, 0.2, PAINT.marigold, 11);
  return bake(g);
}

export function tipper() {
  const g = new THREE.Group();
  const p = mat(PAINT.blue, 0.34);
  const b = mat(PAINT.marigold, 0.45);
  for (const z of [-0.24, 0.24]) add(g, box(3.5, 0.16, 0.1, 0.02), dark(), [-0.1, 0.52, z]);
  add(g, slab([[0.92, 0.46], [1.78, 0.46], [1.82, 1.0], [1.7, 1.66], [0.98, 1.7], [0.92, 1.6]], 1.24, 0.07), p);
  strut(g, [1.835, 1.02, 0], [1.83, 1.03, 0], 0.01, p);
  add(g, box(0.05, 0.5, 1.04, 0.02), glass(), [1.775, 1.31, 0], [0, 0, 0.18]);
  for (const z of [-0.62, 0.62]) {
    add(g, box(0.44, 0.4, 0.03, 0.015), glass(), [1.42, 1.32, z]);
    add(g, box(0.05, 0.3, 0.12, 0.02), dark(), [1.8, 1.36, z * 1.16]);
    add(g, box(0.03, 0.03, 0.16, 0.01), dark(), [1.76, 1.46, z * 1.06]);
    add(g, box(0.3, 0.06, 0.12, 0.02), dark(), [1.4, 0.42, z * 0.96]);
    add(g, box(0.06, 0.12, 0.2, 0.02), lamp(), [1.83, 0.66, z * 0.72]);
    add(g, box(0.62, 0.22, 0.14, 0.05), steel(), [0.34, 0.44, z * 0.78]);
  }
  for (let i = 0; i < 4; i++) add(g, box(0.04, 0.035, 0.72, 0.01), mat(PAINT.white), [1.83, 0.78 + i * 0.07, 0]);
  add(g, box(0.14, 0.18, 1.26, 0.04), mat(PAINT.white), [1.84, 0.48, 0]);
  add(g, box(0.5, 0.12, 1.0, 0.04), mat(PAINT.red), [1.34, 1.76, 0]);
  // bed pivots at the tail
  const bed = live("bed", g, [-1.72, 0.66, 0]);
  add(bed, box(2.5, 0.08, 1.2, 0.02), b, [1.22, 0.04, 0]);
  for (const z of [-0.6, 0.6]) {
    add(bed, slab([[0, 0.04], [2.48, 0.04], [2.48, 0.86], [0.1, 0.78]], 0.07, 0.015), b, [0, 0, z]);
    for (let i = 0; i < 6; i++) add(bed, box(0.07, 0.72, 0.06, 0.015), b, [0.2 + i * 0.42, 0.42, z * 1.08]);
    add(bed, box(2.4, 0.06, 0.1, 0.02), b, [1.26, 0.83, z * 1.02], [0, 0, 0.034]);
  }
  add(bed, box(0.07, 0.84, 1.2, 0.02), b, [2.46, 0.46, 0]);
  add(bed, box(0.62, 0.05, 1.2, 0.02), b, [2.72, 0.9, 0]);
  add(bed, box(0.06, 0.7, 1.14, 0.02), mat(PAINT.red), [0.03, 0.42, 0]);
  // gravel
  const heap = new THREE.SphereGeometry(1, 18, 10);
  heap.scale(1.12, 0.42, 0.55);
  add(bed, heap, mat("#8d94a8", 0.95), [1.26, 0.52, 0]);
  for (const x of [-1.3, -0.62, 1.34]) for (const z of [-0.5, 0.5]) wheel(g, [x, 0.33, z], 0.33, x > 0 ? 0.2 : 0.3, PAINT.red);
  return bake(g);
}

/** Flatbed in the painted style of Nepali highway trucks. */
export function lorry() {
  const g = new THREE.Group();
  const p = mat(PAINT.red, 0.36), b = mat(PAINT.blue, 0.45), gold = mat(PAINT.marigold, 0.45), white = mat(PAINT.white, 0.5);
  for (const z of [-0.26, 0.26]) add(g, box(4.0, 0.16, 0.1, 0.02), dark(), [-0.2, 0.52, z]);
  add(g, slab([[1.0, 0.44], [1.94, 0.44], [1.98, 0.98], [1.9, 1.62], [1.06, 1.68], [1.0, 1.6]], 1.3, 0.07), p);
  add(g, box(0.05, 0.5, 1.08, 0.02), glass(), [1.945, 1.3, 0], [0, 0, 0.12]);
  // crown board over the cab
  add(g, slab([[-0.7, 0], [0.7, 0], [0.7, 0.26], [0.34, 0.42], [-0.34, 0.42], [-0.7, 0.26]], 0.14, 0.03), b, [1.72, 1.66, 0], [0, Math.PI / 2, 0]);
  for (const z of [-0.44, 0, 0.44]) add(g, cyl(z ? 0.1 : 0.14, 0.04, 24), gold, [1.81, z ? 1.8 : 1.86, z], [0, 0, Math.PI / 2]);
  for (let i = 0; i < 7; i++) add(g, box(0.05, 0.1, 0.1, 0.02), i % 2 ? white : gold, [2.0, 0.92, -0.45 + i * 0.15], [Math.PI / 4, 0, 0]);
  for (const z of [-0.65, 0.65]) {
    add(g, box(0.46, 0.4, 0.03, 0.015), glass(), [1.5, 1.3, z]);
    add(g, box(0.86, 0.07, 0.03, 0.01), gold, [1.48, 0.94, z * 1.005]);
    add(g, box(0.05, 0.3, 0.12, 0.02), dark(), [1.92, 1.34, z * 1.16]);
    add(g, cyl(0.1, 0.05, 20), lamp(), [1.985, 0.68, z * 0.72], [0, 0, Math.PI / 2]);
    // low sides with painted diamonds
    add(g, box(2.72, 0.46, 0.08, 0.02), b, [-0.5, 0.94, z]);
    add(g, box(2.76, 0.06, 0.11, 0.02), gold, [-0.5, 1.18, z]);
    for (let i = 0; i < 6; i++) add(g, box(0.19, 0.19, 0.03, 0.01), i % 2 ? white : gold, [-1.62 + i * 0.45, 0.93, z * 1.075], [0, 0, Math.PI / 4]);
  }
  add(g, box(0.16, 0.18, 1.34, 0.04), white, [1.98, 0.46, 0]);
  add(g, box(2.72, 0.1, 1.3, 0.02), mat("#c99a62", 0.85), [-0.5, 0.7, 0]);
  add(g, box(0.08, 0.95, 1.3, 0.02), b, [0.86, 1.15, 0]);
  add(g, box(0.08, 0.46, 1.3, 0.02), b, [-1.84, 0.94, 0]);
  for (const x of [-1.42, -0.74, 1.5]) for (const z of [-0.52, 0.52]) wheel(g, [x, 0.33, z], 0.33, x > 0 ? 0.2 : 0.3, PAINT.marigold);
  return bake(g);
}

export function excavator() {
  const g = new THREE.Group();
  const p = mat(PAINT.orange, 0.38);
  for (const z of [-0.52, 0.52]) {
    const t = new THREE.Shape();
    t.absarc(0.85, 0.28, 0.27, -Math.PI / 2, Math.PI / 2, false);
    t.absarc(-0.85, 0.28, 0.27, Math.PI / 2, (Math.PI * 3) / 2, false);
    add(g, slab(t, 0.34, 0.03), rubber(), [0, 0, z]);
    const n = 34;
    const per = 2 * 1.7 + 2 * Math.PI * 0.27;
    for (let i = 0; i < n; i++) {
      let d = (i / n) * per;
      let x: number, y: number, a: number;
      if (d < 1.7) [x, y, a] = [-0.85 + d, 0.01, 0];
      else if ((d -= 1.7) < Math.PI * 0.27) {
        const th = -Math.PI / 2 + d / 0.27;
        [x, y, a] = [0.85 + Math.cos(th) * 0.27, 0.28 + Math.sin(th) * 0.27, th + Math.PI / 2];
      } else if ((d -= Math.PI * 0.27) < 1.7) [x, y, a] = [0.85 - d, 0.55, 0];
      else {
        const th = Math.PI / 2 + (d - 1.7) / 0.27;
        [x, y, a] = [-0.85 + Math.cos(th) * 0.27, 0.28 + Math.sin(th) * 0.27, th + Math.PI / 2];
      }
      add(g, box(0.09, 0.045, 0.4, 0.01), dark(), [x, y, z], [0, 0, a]);
    }
    const side = z > 0 ? 1 : -1;
    for (const x of [-0.85, 0.85]) add(g, cyl(0.17, 0.04, 20), p, [x, 0.28, z + side * 0.17], [Math.PI / 2, 0, 0]);
    for (const x of [-0.45, -0.15, 0.15, 0.45]) add(g, cyl(0.08, 0.04, 14), steel(), [x, 0.17, z + side * 0.17], [Math.PI / 2, 0, 0]);
  }
  add(g, box(1.0, 0.2, 0.8, 0.04), dark(), [0, 0.38, 0]);
  add(g, cyl(0.42, 0.14, 28), dark(), [0, 0.58, 0]);

  const house = live("house", g, [0, 0.64, 0]);
  add(house, box(1.55, 0.18, 1.2, 0.05), dark(), [-0.12, 0.08, 0]);
  add(house, slab([[-0.98, 0.16], [0.02, 0.16], [0.02, 0.72], [-0.86, 0.76], [-1.02, 0.6]], 1.18, 0.07), p);
  add(house, box(0.62, 0.36, 0.5, 0.07), p, [0.36, 0.32, -0.32]);
  for (let i = 0; i < 5; i++) add(house, box(0.04, 0.26, 0.02, 0.008), dark(), [-0.72 + i * 0.1, 0.46, 0.595]);
  add(house, cyl(0.045, 0.24, 14), dark(), [-0.6, 0.86, -0.3]);
  // cab
  add(house, slab([[0.08, 0.16], [0.7, 0.16], [0.74, 0.62], [0.6, 1.16], [0.08, 1.16]], 0.52, 0.04), glass(), [0, 0, 0.32]);
  add(house, box(0.62, 0.07, 0.56, 0.03), p, [0.33, 1.18, 0.32]);
  for (const z of [0.06, 0.58]) {
    add(house, box(0.07, 1.02, 0.05, 0.015), p, [0.1, 0.66, z]);
    strut(house, [0.73, 0.62, z], [0.6, 1.16, z], 0.026, p);
    add(house, box(0.62, 0.3, 0.04, 0.015), p, [0.4, 0.3, z]);
  }
  // boom
  const boom = live("boom", house, [0.42, 0.3, -0.06]);
  boom.rotation.z = 0.12;
  const bs = new THREE.Shape();
  bs.moveTo(-0.06, -0.08);
  bs.quadraticCurveTo(0.42, 0.72, 1.56, 0.84);
  bs.lineTo(1.6, 1.0);
  bs.quadraticCurveTo(0.7, 1.2, 0.3, 0.82);
  bs.quadraticCurveTo(0.0, 0.5, -0.1, 0.06);
  add(boom, slab(bs, 0.2, 0.03), p);
  for (const z of [-0.15, 0.15]) {
    strut(boom, [0.28, 0.02, z], [0.5, 0.42, z], 0.045, dark());
    strut(boom, [0.5, 0.42, z], [0.66, 0.72, z], 0.026, steel());
  }
  strut(boom, [0.62, 1.04, 0], [1.1, 1.2, 0], 0.055, dark());
  strut(boom, [1.1, 1.2, 0], [1.6, 1.3, 0], 0.03, steel());
  const stick = live("stick", boom, [1.56, 0.92, 0]);
  stick.rotation.z = -0.32;
  add(stick, slab([[-0.16, 0.36], [0.02, 0.4], [0.12, 0], [0.1, -1.05], [-0.04, -1.05], [-0.14, -0.05]], 0.17, 0.025), p);
  strut(stick, [0.14, 0.2, 0], [0.2, -0.36, 0], 0.045, dark());
  strut(stick, [0.2, -0.36, 0], [0.2, -0.82, 0], 0.026, steel());
  const bucket = live("bucket", stick, [0.03, -1.02, 0]);
  bucket.rotation.z = -0.35;
  const bk = new THREE.Shape();
  bk.moveTo(-0.08, 0.08);
  bk.lineTo(0.22, 0.08);
  bk.quadraticCurveTo(0.34, -0.28, 0.06, -0.46);
  bk.quadraticCurveTo(-0.22, -0.56, -0.42, -0.4);
  bk.lineTo(-0.36, -0.33);
  bk.quadraticCurveTo(-0.08, -0.36, -0.08, 0.08);
  add(bucket, slab(bk, 0.52, 0.02), dark());
  for (let i = 0; i < 4; i++) add(bucket, box(0.16, 0.05, 0.06, 0.012), steel(), [-0.45, -0.37, -0.19 + i * 0.127], [0, 0, 0.5]);
  return bake(g);
}

export function motorbike(opts: { rider?: boolean; crate?: string; color?: string } = {}) {
  const g = new THREE.Group();
  const p = mat(opts.color ?? PAINT.red, 0.3);
  for (const x of [-0.62, 0.66]) {
    const w = live("wheel", g, [x, 0.33, 0]);
    w.userData.radius = 0.33;
    add(w, new THREE.TorusGeometry(0.265, 0.068, 14, 40), rubber());
    add(w, new THREE.TorusGeometry(0.205, 0.02, 8, 32), mat(PAINT.white));
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      strut(w, [0, 0, 0], [Math.cos(a) * 0.2, Math.sin(a) * 0.2, 0], 0.018, mat(PAINT.white));
    }
    add(w, cyl(0.05, 0.14, 16), steel(), [0, 0, 0], [Math.PI / 2, 0, 0]);
    add(w, cyl(0.12, 0.015, 24), steel(), [0, 0, 0.06], [Math.PI / 2, 0, 0]);
  }
  // battery pack is the visual mass where an engine would be
  add(g, slab([[-0.24, 0.3], [0.26, 0.3], [0.36, 0.62], [-0.2, 0.66]], 0.26, 0.04), dark());
  for (let i = 0; i < 4; i++) for (const z of [-0.135, 0.135]) add(g, box(0.4, 0.022, 0.02, 0.006), steel(), [0.04, 0.38 + i * 0.065, z]);
  const tank = new THREE.Shape();
  tank.moveTo(-0.16, 0.66);
  tank.lineTo(0.36, 0.62);
  tank.quadraticCurveTo(0.52, 0.72, 0.4, 0.88);
  tank.quadraticCurveTo(0.12, 0.98, -0.16, 0.78);
  add(g, slab(tank, 0.3, 0.08), p);
  for (const z of [-0.13, 0.13]) add(g, slab([[0.18, 0.44], [0.46, 0.56], [0.5, 0.74], [0.24, 0.68]], 0.05, 0.015), p, [0, 0, z]);
  add(g, slab([[-0.7, 0.8], [-0.66, 0.88], [-0.36, 0.8], [-0.12, 0.8], [-0.12, 0.7], [-0.4, 0.7]], 0.22, 0.035), dark());
  add(g, slab([[-0.86, 0.86], [-0.6, 0.72], [-0.34, 0.68], [-0.4, 0.62], [-0.64, 0.66]], 0.14, 0.02), p);
  add(g, box(0.05, 0.05, 0.12, 0.015), mat("#ff4a3d", 0.3, 0, 0.5), [-0.85, 0.83, 0]);
  for (const z of [-0.09, 0.09]) {
    strut(g, [-0.62, 0.33, z], [-0.16, 0.42, z], 0.025, steel());
    strut(g, [0.66, 0.33, z], [0.44, 0.96, z], 0.024, steel());
  }
  strut(g, [-0.5, 0.42, 0], [-0.3, 0.7, 0], 0.035, mat(PAINT.marigold));
  add(g, box(0.1, 0.16, 0.2, 0.03), dark(), [0.43, 0.93, 0]);
  strut(g, [0.4, 1.0, -0.28], [0.4, 1.0, 0.28], 0.018, dark());
  add(g, cyl(0.085, 0.09, 24), dark(), [0.53, 0.88, 0], [0, 0, Math.PI / 2 - 0.1]);
  add(g, cyl(0.07, 0.02, 24), lamp(), [0.58, 0.876, 0], [0, 0, Math.PI / 2 - 0.1]);
  const guard = new THREE.Shape();
  guard.absarc(0.66, 0.33, 0.37, 0.7, 2.4, false);
  guard.absarc(0.66, 0.33, 0.345, 2.4, 0.7, true);
  add(g, slab(guard, 0.13, 0.008), p);
  if (opts.rider) {
    const jacket = mat(PAINT.blue, 0.7);
    const trousers = mat(PAINT.ink, 0.8);
    add(g, slab([[-0.4, 0.82], [-0.12, 0.82], [0.06, 1.34], [-0.16, 1.4]], 0.32, 0.07), jacket);
    add(g, new THREE.SphereGeometry(0.165, 24, 18), mat(PAINT.white, 0.25), [0.02, 1.56, 0]);
    add(g, box(0.12, 0.11, 0.22, 0.04), glass(), [0.12, 1.56, 0]);
    for (const z of [-0.18, 0.18]) {
      strut(g, [-0.04, 1.28, z], [0.1, 1.04, z * 1.35], 0.05, jacket);
      strut(g, [0.1, 1.04, z * 1.35], [0.38, 1.02, z * 1.3], 0.042, jacket);
      strut(g, [-0.24, 0.86, z * 0.8], [0.16, 0.78, z * 1.15], 0.075, trousers);
      strut(g, [0.16, 0.78, z * 1.15], [-0.02, 0.4, z * 1.05], 0.058, trousers);
      add(g, box(0.18, 0.07, 0.09, 0.025), dark(), [0.02, 0.36, z * 1.05]);
    }
  }
  if (opts.crate) {
    add(g, box(0.44, 0.42, 0.44, 0.04), mat(opts.crate, 0.55), [-0.72, 1.1, 0]);
    add(g, box(0.46, 0.05, 0.46, 0.02), mat(PAINT.white), [-0.72, 1.28, 0]);
  }
  return bake(g);
}

/** Farm tyre on its own: deep chevron lugs, the thing BKT is known for. */
export function tyre() {
  const g = new THREE.Group();
  const w = live("wheel", g, [0, 0.98, 0]);
  w.userData.radius = 0.98;
  add(w, tyreGeo(0.9, 0.62, 0.48), rubber());
  add(w, new THREE.TorusGeometry(0.7, 0.02, 8, 64), mat(PAINT.marigold), [0, 0, 0.292]);
  add(w, new THREE.TorusGeometry(0.7, 0.02, 8, 64), mat(PAINT.marigold), [0, 0, -0.292]);
  const n = 22;
  for (let i = 0; i < n; i++)
    for (const s of [-1, 1]) {
      const a = ((i + (s > 0 ? 0.5 : 0)) / n) * Math.PI * 2;
      const lug = new THREE.Mesh(box(0.085, 0.12, 0.4, 0.015), rubber());
      lug.position.set(Math.cos(a) * 0.925, Math.sin(a) * 0.925, s * 0.155);
      lug.rotation.set(0, 0, a - Math.PI / 2);
      lug.rotateY(s * 0.72);
      w.add(lug);
    }
  const rim = mat(PAINT.white, 0.35);
  add(w, new THREE.TorusGeometry(0.47, 0.035, 12, 48), rim, [0, 0, 0.25]);
  add(w, new THREE.TorusGeometry(0.47, 0.035, 12, 48), rim, [0, 0, -0.25]);
  // the barrel is seen from inside, so it needs both faces
  const barrel = new THREE.MeshStandardMaterial({ color: PAINT.white, roughness: 0.5, side: THREE.DoubleSide });
  add(w, new THREE.CylinderGeometry(0.49, 0.49, 0.54, 48, 1, true), barrel, [0, 0, 0], [Math.PI / 2, 0, 0]);
  add(w, cyl(0.485, 0.06, 48), rim, [0, 0, 0], [Math.PI / 2, 0, 0]);
  add(w, cyl(0.17, 0.3, 28), mat(PAINT.red), [0, 0, 0], [Math.PI / 2, 0, 0]);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    add(w, cyl(0.03, 0.14, 6), steel(), [Math.cos(a) * 0.27, Math.sin(a) * 0.27, 0], [Math.PI / 2, 0, 0]);
    add(w, cyl(0.055, 0.072, 20), dark(), [Math.cos(a + 0.39) * 0.375, Math.sin(a + 0.39) * 0.375, 0], [Math.PI / 2, 0, 0]);
  }
  return bake(g);
}

/** PawSewa's patient. */
export function dog() {
  const g = new THREE.Group();
  const coat = mat(PAINT.tan, 0.8);
  const pale = mat("#fbe9d2", 0.85);
  const brown = mat("#8a5230", 0.8);
  const caps = (r: number, l: number) => new THREE.CapsuleGeometry(r, l, 8, 20);
  add(g, caps(0.3, 0.62), coat, [-0.05, 0.86, 0], [0, 0, Math.PI / 2 - 0.08]);
  add(g, caps(0.2, 0.2), pale, [0.36, 0.8, 0], [0, 0, 0.35]);
  for (const [x, z] of [[-0.4, 0.17], [-0.4, -0.17], [0.32, 0.16], [0.32, -0.16]] as Pt[]) {
    add(g, caps(0.1, 0.42), coat, [x, 0.4, z]);
    add(g, box(0.27, 0.13, 0.2, 0.06), pale, [x + 0.05, 0.065, z]);
  }
  add(g, caps(0.17, 0.24), coat, [0.45, 1.15, 0], [0, 0, -0.5]);
  const head = live("head", g, [0.56, 1.42, 0]);
  add(head, new THREE.SphereGeometry(0.29, 32, 24), coat);
  add(head, caps(0.13, 0.16), pale, [0.3, -0.07, 0], [0, 0, Math.PI / 2]);
  add(head, new THREE.SphereGeometry(0.065, 18, 14), dark(), [0.5, -0.01, 0]);
  for (const z of [-0.12, 0.12]) {
    add(head, new THREE.SphereGeometry(0.036, 14, 12), dark(), [0.24, 0.09, z]);
    add(head, box(0.15, 0.38, 0.07, 0.034), brown, [-0.04, 0.02, z * 2.35], [z * 1.6, 0, 0.12]);
  }
  const jaw = live("jaw", head, [0.16, -0.12, 0]);
  add(jaw, caps(0.085, 0.16), pale, [0.13, -0.035, 0], [0, 0, Math.PI / 2]);
  add(jaw, box(0.24, 0.03, 0.11, 0.014), mat(PAINT.red), [0.15, 0.045, 0]);
  add(g, new THREE.TorusGeometry(0.2, 0.038, 12, 32), mat(PAINT.red), [0.45, 1.18, 0], [Math.PI / 2, 0.45, 0]);
  add(g, cyl(0.065, 0.02, 20), mat(PAINT.marigold), [0.62, 1.03, 0], [0, 0, Math.PI / 2 - 0.4]);
  const tail = live("tail", g, [-0.66, 0.98, 0]);
  add(tail, caps(0.065, 0.36), coat, [-0.13, 0.19, 0], [0, 0, 0.6]);
  return bake(g);
}

/** The 10 AM report: an envelope with the numbers standing up out of it. */
export function report() {
  const g = new THREE.Group();
  add(g, box(2.5, 1.5, 0.12, 0.05), mat("#dbe6f3", 0.7), [0, 0.8, -0.24]);
  [[-0.78, 1.9, PAINT.green], [-0.26, 2.35, PAINT.marigold], [0.26, 2.1, PAINT.blue], [0.78, 2.75, PAINT.red]].forEach(([x, h, c]) =>
    add(g, box(0.38, h as number, 0.26, 0.05), mat(c as string, 0.4), [x as number, 0.1 + (h as number) / 2, 0]),
  );
  add(g, slab([[-1.25, 0.05], [1.25, 0.05], [1.25, 1.5], [0, 0.72], [-1.25, 1.5]], 0.14, 0.04), mat(PAINT.white, 0.6), [0, 0, 0.26]);
  add(g, slab([[-1.2, 0.08], [1.2, 0.08], [0, 0.98]], 0.1, 0.03), mat("#eef3fa", 0.6), [0, 0, 0.34]);
  add(g, cyl(0.24, 0.12, 32), mat(PAINT.red), [0, 0.84, 0.42], [Math.PI / 2, 0, 0]);
  return bake(g);
}

/** One slice of road with a queue on it, for the traffic study. */
export function queue() {
  const g = new THREE.Group();
  add(g, box(8.6, 0.34, 3.5, 0.08), mat("#f3e6c4", 0.9), [0, -0.2, 0]);
  add(g, box(8.6, 0.06, 3.1, 0.02), mat(PAINT.red, 0.8), [0, -0.02, 0]);
  for (let i = 0; i < 5; i++) add(g, box(0.95, 0.02, 0.1, 0.005), mat(PAINT.white, 0.8), [-3.4 + i * 1.7, 0.02, 0]);
  const put = (o: THREE.Object3D, x: number, z: number, flip = false) => {
    o.position.set(x, 0.02, z);
    if (flip) o.rotation.y = Math.PI;
    g.add(o);
  };
  const base = bake(g);
  put(tipper(), -2.1, -0.78);
  put(hatch(), 1.3, -0.78);
  put(motorbike({ rider: true, crate: PAINT.marigold }), 3.3, -0.78);
  put(hatch(PAINT.marigold, PAINT.ink), -2.9, 0.78, true);
  put(suv(PAINT.white), 0.2, 0.78, true);
  put(hatch(PAINT.sky), 3.1, 0.78, true);
  return base;
}

export type MachineId = "report" | "queue" | "suv" | "tractor" | "excavator" | "tipper" | "bike" | "tyre" | "dog" | "hatch" | "crossover" | "offroader";
export const BUILD: Record<MachineId, () => THREE.Object3D> = {
  suv: () => suv(),
  tractor,
  excavator,
  tipper,
  bike: () => motorbike(),
  tyre,
  dog,
  hatch: () => hatch(),
  crossover: () => crossover(),
  offroader: () => offroader(),
  report,
  queue,
};

/** Roll every wheel by the ground distance covered. */
export function roll(o: THREE.Object3D, distance: number) {
  o.traverse((n) => {
    if (n.name === "wheel") n.rotation.z -= distance / n.userData.radius;
  });
}
