import * as THREE from "three";
import { BUILD, PAINT, mat, roll, type MachineId } from "./machines";
import { light, makeRenderer } from "./stage";

/** Small machines are shown larger so each one fills the stand. */
const FIT: Partial<Record<MachineId, number>> = { bike: 1.75, hatch: 1.6, crossover: 1.4, offroader: 1.25, tyre: 1.4, suv: 1.35, tractor: 1.3, excavator: 1.05, tipper: 1.02 };

/** One machine on a stand. Swapping drives the old one off and the new one on. */
export class Turntable {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private cam = new THREE.PerspectiveCamera(26, 1, 0.1, 60);
  private spin = new THREE.Group();
  private pool = new Map<MachineId, THREE.Object3D>();
  private cur?: { o: THREE.Object3D; x: number; k: number };
  private old?: { o: THREE.Object3D; x: number; k: number };
  private dir: 1 | -1 = 1;
  private yaw = -0.6;
  private vel = 0.25;
  private dragging = false;
  private last = 0;
  private t = 0;
  private on = false;

  constructor(canvas: HTMLCanvasElement, private still: boolean) {
    this.renderer = makeRenderer(canvas, { alpha: true });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    const sun = light(this.scene, this.renderer, 4.5, 1024);
    sun.position.set(-4, 11, 6);
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(2.5, 2.5, 0.16, 80), mat(PAINT.white, 0.6));
    const edge = new THREE.Mesh(new THREE.CylinderGeometry(2.62, 2.62, 0.1, 80), mat(PAINT.red, 0.5));
    disc.position.y = -0.08;
    edge.position.y = -0.13;
    disc.receiveShadow = true;
    this.spin.add(disc, edge);
    for (let i = 0; i < 24; i++) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.005, 0.05), mat(PAINT.red, 0.6));
      const a = (i / 24) * Math.PI * 2;
      m.position.set(Math.cos(a) * 2.28, 0.003, Math.sin(a) * 2.28);
      m.rotation.y = -a + Math.PI / 2;
      this.spin.add(m);
    }
    this.scene.add(this.spin);
    this.cam.position.set(0, 3.1, 11.6);
    this.cam.lookAt(0, 0.85, 0);
  }
  /** dir 1 enters from behind, -1 reverses in from the front. */
  show(id: MachineId, dir: 1 | -1 = 1) {
    this.dir = dir;
    let o = this.pool.get(id);
    if (!o) this.pool.set(id, (o = BUILD[id]()));
    if (this.cur?.o === o) return;
    if (this.old) this.spin.remove(this.old.o);
    this.old = this.cur;
    this.cur = { o, x: this.still || !this.old ? 0 : -7 * dir, k: FIT[id] ?? 1 };
    if (this.still && this.old) {
      this.spin.remove(this.old.o);
      this.old = undefined;
    }
    o.position.set(this.cur.x, 0, 0);
    this.spin.add(o);
    if (this.still) this.draw();
  }
  resize(w: number, h: number) {
    this.renderer.setSize(w, h, false);
    this.cam.aspect = w / h;
    this.cam.fov = w / h < 1.15 ? 26 * (1.15 / (w / h)) : 26;
    this.cam.updateProjectionMatrix();
    if (this.still) this.draw();
  }
  grab(on: boolean) {
    this.dragging = on;
  }
  warm() {
    return this.renderer.compileAsync(this.scene, this.cam);
  }
  drag(dx: number) {
    this.yaw += dx;
    this.vel = THREE.MathUtils.clamp(dx * 40, -5, 5);
    if (this.still) this.draw();
  }
  private draw() {
    this.spin.rotation.y = this.yaw;
    this.renderer.render(this.scene, this.cam);
  }
  private loop = (now: number) => {
    const dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;
    this.t += dt;
    if (!this.dragging) {
      this.vel += (0.25 - this.vel) * (1 - Math.exp(-dt * 1.6));
      this.yaw += this.vel * dt;
    }
    const move = (m: { o: THREE.Object3D; x: number; k: number }, to: number, rate: number) => {
      const nx = m.x + (to - m.x) * (1 - Math.exp(-dt * rate));
      roll(m.o, (nx - m.x) / m.k);
      m.x = nx;
      m.o.position.x = nx;
      // shrink away beyond the stand so nothing drives through thin air
      const k = m.k * (1 - THREE.MathUtils.smoothstep(Math.abs(nx), 1.6, 3.6));
      m.o.scale.setScalar(Math.max(0.001, k));
    };
    if (this.cur) move(this.cur, 0, 5);
    if (this.old) {
      move(this.old, 7 * this.dir, 4);
      if (Math.abs(this.old.x) > 4) {
        this.spin.remove(this.old.o);
        this.old = undefined;
      }
    }
    this.cur?.o.traverse((n) => {
      if (n.name === "boom") n.rotation.z = 0.16 + Math.sin(this.t * 0.9) * 0.14;
      if (n.name === "stick") n.rotation.z = -0.25 + Math.sin(this.t * 0.9 + 1.2) * 0.3;
      if (n.name === "bed") n.rotation.z = (0.5 - 0.5 * Math.cos(this.t * 0.8)) * 0.6;
    });
    this.draw();
  };
  run(on: boolean) {
    if (this.still || on === this.on) return;
    this.on = on;
    this.last = performance.now();
    this.renderer.setAnimationLoop(on ? this.loop : null);
  }
  dispose() {
    this.renderer.setAnimationLoop(null);
    this.renderer.dispose();
  }
}
