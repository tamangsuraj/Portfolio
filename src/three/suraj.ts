import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { PAINT, add, bake, box, cyl, live, mat, slab } from "./machines";

/** Suraj in the green double-breasted suit from the portrait photo. */
export function suraj() {
  const g = new THREE.Group();
  const suit = mat("#44705a", 0.8), lapel = mat("#38604c", 0.75), shirt = mat(PAINT.white, 0.7), skin = mat("#d69d72", 0.65);
  const hair = mat("#1b1a22", 0.55), black = mat("#11131c", 0.15, 0.1), button = mat("#173d2a", 0.35);
  const ball = (r: number) => new THREE.SphereGeometry(r, 28, 20);

  /* legs and jacket */
  for (const s of [-1, 1]) add(g, cyl(0.3, 1.6, 24, 0.34), suit, [s * 0.36, 0.1, 0]);
  const t = new THREE.Shape();
  t.moveTo(-0.74, 0.62);
  t.bezierCurveTo(-0.7, 1.2, -0.62, 1.5, -0.7, 1.95);
  t.bezierCurveTo(-0.76, 2.3, -0.86, 2.4, -0.82, 2.56);
  t.bezierCurveTo(-0.74, 2.74, -0.4, 2.8, -0.2, 2.86);
  t.lineTo(0.2, 2.86);
  t.bezierCurveTo(0.4, 2.8, 0.74, 2.74, 0.82, 2.56);
  t.bezierCurveTo(0.86, 2.4, 0.76, 2.3, 0.7, 1.95);
  t.bezierCurveTo(0.62, 1.5, 0.7, 1.2, 0.74, 0.62);
  t.closePath();
  add(g, slab(t, 0.86, 0.2), suit);
  const z = 0.435;
  /* open collar, then the lapels crossing to the wearer's left */
  add(g, slab([[-0.27, 2.86], [0.27, 2.86], [0.05, 1.9], [0, 1.86]], 0.05, 0.015), shirt, [0, 0, z]);
  add(g, slab([[-0.1, 2.9], [0.1, 2.9], [0, 2.5]], 0.05, 0.01), skin, [0, 0, z + 0.02]);
  for (const s of [-1, 1]) {
    const m = (pts: [number, number][]) => (s < 0 ? pts.map(([x, y]) => [-x, y] as [number, number]).reverse() : pts);
    add(g, slab(m([[0.03, 2.52], [0.1, 2.9], [0.3, 2.86], [0.24, 2.5]]), 0.08, 0.02), shirt, [0, 0, z + 0.05]);
    add(g, slab(m([[0.26, 2.84], [0.02, 1.82], [0.1, 1.76], [0.5, 2.3], [0.62, 2.44], [0.4, 2.48], [0.42, 2.78]]), 0.08, 0.025), lapel, [0, 0, z + 0.03]);
    for (const [x, y] of [[0.3, 1.86], [0.24, 1.48], [0.24, 1.12]]) add(g, cyl(0.055, 0.04, 20), button, [s * x + 0.04, y, z + 0.02], [Math.PI / 2, 0, 0]);
    add(g, box(0.36, 0.09, 0.05, 0.02), lapel, [s * 0.5, 1.12, z - 0.02], [0, 0, s * 0.12]);
  }
  add(g, slab([[0.08, 1.8], [0.13, 1.76], [0.1, 0.66], [0.05, 0.66]], 0.03, 0.008), lapel, [0, 0, z + 0.005]);
  /* arms, hands in pockets */
  for (const s of [-1, 1]) {
    const c = new THREE.CatmullRomCurve3([[0.66, 2.48, 0], [0.86, 2.1, -0.04], [0.94, 1.62, 0], [0.8, 1.24, 0.24], [0.64, 1.08, 0.36]].map(([x, y, q]) => new THREE.Vector3(x * s, y, q)));
    add(g, new THREE.TubeGeometry(c, 28, 0.19, 20), suit);
    add(g, ball(0.215), suit, [s * 0.66, 2.48, 0]);
    add(g, ball(0.155), skin, [s * 0.62, 1.06, 0.38]);
  }
  add(g, cyl(0.22, 0.5, 24, 0.21), skin, [0, 2.98, 0]);

  /* head */
  const head = live("head", g, [0, 3.12, 0.02]);
  add(head, new RoundedBoxGeometry(1.08, 1.24, 1.02, 10, 0.48), skin, [0, 0.55, 0.02]);
  for (const s of [-1, 1]) {
    add(head, ball(0.14), skin, [s * 0.55, 0.52, 0]);
    add(head, box(0.27, 0.06, 0.07, 0.03), hair, [s * 0.24, 0.83, 0.5], [0, s * 0.2, s * -0.1]);
    // eyes, hidden until the sunglasses go up
    add(head, ball(0.085).scale(1, 1.15, 0.5), black, [s * 0.23, 0.62, 0.51]);
    add(head, ball(0.024), mat("#ffffff", 0.3, 0, 0.5), [s * 0.23 + 0.03, 0.655, 0.555]);
    add(head, box(0.13, 0.03, 0.03, 0.012), hair, [s * 0.075, 0.325, 0.53], [0, s * 0.15, s * -0.22]);
  }
  const lids = live("lids", head);
  for (const s of [-1, 1]) add(lids, ball(0.11).scale(1, 1.15, 0.6), skin, [s * 0.23, 0.62, 0.52]);
  lids.visible = false;
  add(head, new THREE.CapsuleGeometry(0.075, 0.1, 8, 16), mat("#c48658", 0.6), [0, 0.47, 0.55], [-0.2, 0, 0]);
  add(head, new THREE.TorusGeometry(0.21, 0.024, 10, 24, Math.PI * 0.5), mat("#8a3f36", 0.6), [0, 0.41, 0.515], [0.12, 0, Math.PI * 1.25]);
  add(head, box(0.12, 0.05, 0.04, 0.018), hair, [0, 0.05, 0.47], [0.3, 0, 0]);

  /* hair: short sides, volume on top swept to one side */
  const cap = new THREE.SphereGeometry(0.6, 36, 20, 0, Math.PI * 2, 0, Math.PI * 0.5);
  add(head, cap.scale(0.96, 0.72, 0.94), hair, [0, 0.93, -0.06]);
  add(head, new RoundedBoxGeometry(1.12, 0.8, 0.72, 6, 0.3), hair, [0, 0.72, -0.2]);
  for (const [x, y, q, r, a] of [
    [-0.34, 1.05, 0.28, 0.24, 0.5], [-0.12, 1.13, 0.36, 0.27, 0.35], [0.14, 1.15, 0.36, 0.27, 0.15], [0.36, 1.07, 0.27, 0.23, -0.2],
    [-0.22, 1.24, 0.08, 0.28, 0.3], [0.1, 1.29, 0.08, 0.3, 0.1], [0.32, 1.18, 0.02, 0.24, -0.2],
  ])
    add(head, ball(r).scale(1.25, 0.72, 1), hair, [x, y, q], [0.25, 0, a]);

  const shades = live("shades", head);
  const lens = new THREE.Shape();
  lens.moveTo(-0.2, 0.13);
  lens.lineTo(0.2, 0.15);
  lens.quadraticCurveTo(0.24, 0.0, 0.16, -0.13);
  lens.quadraticCurveTo(0, -0.19, -0.14, -0.13);
  lens.quadraticCurveTo(-0.2, -0.04, -0.2, 0.13);
  for (const s of [-1, 1]) {
    const l = add(shades, slab(lens, 0.09, 0.025), black, [s * 0.255, 0.62, 0.6], [0, s * 0.12, 0]);
    if (s < 0) l.rotation.set(0, Math.PI - 0.12, 0);
    add(shades, box(0.05, 0.08, 0.62, 0.02), black, [s * 0.555, 0.7, 0.3]);
    add(shades, box(0.12, 0.07, 0.08, 0.02), black, [s * 0.5, 0.71, 0.58]);
    add(shades, box(0.035, 0.17, 0.01, 0.005), mat("#5f6f96", 0.3), [s * 0.255 - 0.07, 0.64, 0.652], [0, 0, -0.5]);
  }
  add(shades, box(0.14, 0.055, 0.07, 0.02), black, [0, 0.69, 0.62]);
  return bake(g);
}
