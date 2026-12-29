import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { PAINT, add, bake, box, cyl, mat, slab, strut } from "./machines";
import outlines from "./logos.json";

/**
 * Employer logos as chunky roadside signs. Outlines are traced from the real
 * logo files by scripts/trace-logos.py, then extruded.
 */
type Ring = number[][];
type LogoId = keyof typeof outlines;

const COLOURS: Record<LogoId, Record<string, string>> = {
  bhoj: { orange: "#f5851f", brown: "#5a2421", grey: "#b9c0cc" },
  foodmandu: { ink: "#0c2136" },
  mindrisers: { green: "#0b8a4a", grey: "#3f4657" },
  maw: { maw: "gradient", ink: "#1f2c5c" },
};
const MAW = ["#2456e6", "#8a35b5", "#d6197c"].map((c) => new THREE.Color(c));

export function logo(id: LogoId, width: number, depth = 0.16) {
  const layers = outlines[id] as Record<string, Ring[][]>;
  const all = Object.values(layers).flatMap((l) => l.flatMap((s) => s[0]));
  const xs = all.map((p) => p[0]), ys = all.map((p) => p[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const k = width / (x1 - x0);
  const pt = ([x, y]: number[]) => new THREE.Vector2((x - (x0 + x1) / 2) * k, ((y0 + y1) / 2 - y) * k);
  const geos: THREE.BufferGeometry[] = [];
  for (const [name, shapes] of Object.entries(layers)) {
    const paint = COLOURS[id][name];
    const flat = new THREE.Color(paint === "gradient" ? "#ffffff" : paint);
    const g = new THREE.ExtrudeGeometry(
      shapes.map(([outer, ...holes]) => {
        const s = new THREE.Shape(outer.map(pt));
        s.holes = holes.map((h) => new THREE.Path(h.map(pt)));
        return s;
      }),
      { depth, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.03, bevelSegments: 2, curveSegments: 1 },
    );
    g.deleteAttribute("uv");
    const p = g.attributes.position;
    const col = new Float32Array(p.count * 3);
    const c = new THREE.Color();
    const right = pt([80, 0]).x;
    for (let i = 0; i < p.count; i++) {
      c.copy(flat);
      if (paint === "gradient") {
        const t = THREE.MathUtils.clamp((p.getX(i) + width / 2) / (right + width / 2), 0, 1) * 2;
        c.copy(MAW[Math.min(1, Math.floor(t))]).lerp(MAW[Math.min(1, Math.floor(t)) + 1], t - Math.min(1, Math.floor(t)));
      }
      c.toArray(col, i * 3);
    }
    g.setAttribute("color", new THREE.BufferAttribute(col, 3));
    geos.push(g);
  }
  return new THREE.Mesh(mergeGeometries(geos)!, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4 }));
}

/** A framed board with raised lettering; origin is the board's bottom edge. */
export function board(face: THREE.Mesh, w: number, h: number, color: string, legs: number) {
  const g = new THREE.Group();
  add(g, box(w + 0.18, h + 0.18, 0.2, 0.1), mat(PAINT.ink, 0.5), [0, h / 2, -0.06]);
  add(g, box(w, h, 0.2, 0.08), mat(color, 0.55), [0, h / 2, 0]);
  for (const s of [-1, 1]) strut(g, [s * w * 0.36, -legs, -0.05], [s * w * 0.36, 0.1, -0.05], 0.09, mat(PAINT.ink));
  bake(g);
  face.position.set(0, h / 2, 0.1);
  g.add(face);
  return g;
}

/** The MV Dugar roundel, drawn from the logo's own geometry. */
export function dugarSign(r: number) {
  const g = new THREE.Group();
  const k = r / 270;
  const p = (x: number, y: number): [number, number] => [(x - 880) * k, (700 - y) * k];
  const red = mat("#e8202a", 0.4), white = mat(PAINT.white, 0.5);
  strut(g, [0, -5.1, -0.12], [0, 0, -0.12], 0.13, mat(PAINT.ink));
  add(g, cyl(r, 0.26, 72), red, [0, 0, 0], [Math.PI / 2, 0, 0]);
  add(g, new THREE.TorusGeometry(r * 0.945, r * 0.018, 10, 80), white, [0, 0, 0.135]);
  for (const x of [727, 964]) add(g, slab([p(x, 836), p(x + 69, 836), p(x + 69, 565), p(x, 565)], 0.16, 0.02), white, [0, 0, 0.16]);
  add(
    g,
    slab([p(735, 517), p(836, 787), p(926, 787), p(1026, 517), p(940, 517), p(881, 710), p(821, 517)], 0.24, 0.025),
    mat("#ccd1da", 0.35),
    [0, 0, 0.21],
  );
  bake(g);
  const c = document.createElement("canvas");
  c.width = 640;
  c.height = 96;
  const x = c.getContext("2d")!;
  x.fillStyle = "#fff";
  x.textAlign = "center";
  x.textBaseline = "middle";
  x.font = "700 84px 'Anek Latin', sans-serif";
  x.fillText("MV Dugar Group", 320, 54, 630);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  const text = new THREE.Mesh(new THREE.PlaneGeometry(330 * k, 50 * k), new THREE.MeshBasicMaterial({ map: t, transparent: true }));
  text.position.set(0, p(0, 868)[1], 0.137);
  g.add(text);
  return g;
}
