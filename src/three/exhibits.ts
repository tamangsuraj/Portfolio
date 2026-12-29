import * as THREE from "three";
import { CRATES } from "./crates";
import { PAINT, add, bake, box, cyl, dog, hatch, live, lorry, mat, motorbike, roll, slab, strut, suv, tipper } from "./machines";
import { light, makeRenderer } from "./stage";
import { suraj } from "./suraj";

/**
 * The project exhibits: four small live scenes, one WebGL context. Each frame
 * the visible ones are rendered offscreen and copied to their own 2D canvas,
 * so they scroll with the page like any other element.
 */
export type ExhibitId = "sales" | "report" | "pets" | "traffic" | "me" | "truck";

const clamp = THREE.MathUtils.clamp;
const ease = (rate: number, dt: number) => 1 - Math.exp(-dt * rate);
const hash = (n: number) => {
  const s = Math.sin(n * 127.1) * 43758.5453;
  return s - Math.floor(s);
};

/** Damped spring; overshoots slightly, which is what makes things pop. */
export class Spring {
  v = 0;
  constructor(public x: number, public to = x, private k = 130, private c = 15) {}
  step(dt: number) {
    this.v += ((this.to - this.x) * this.k - this.v * this.c) * dt;
    this.x += this.v * dt;
    return this.x;
  }
}

function cast(o: THREE.Object3D) {
  o.traverse((n) => {
    if (n instanceof THREE.Mesh) n.castShadow = n.receiveShadow = true;
  });
  return o;
}

function label(text: string, w: number, h: number, color: string = PAINT.ink) {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = Math.round((512 * h) / w);
  const x = c.getContext("2d")!;
  x.fillStyle = color;
  x.textAlign = "center";
  x.textBaseline = "middle";
  x.font = `800 ${c.height * 0.72}px 'Anek Latin', sans-serif`;
  x.fillText(text, 256, c.height * 0.56, 500);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, transparent: true, toneMapped: false }));
  m.rotation.x = -Math.PI / 2;
  return m;
}

export abstract class Exhibit {
  scene = new THREE.Scene();
  cam = new THREE.PerspectiveCamera(24, 1, 0.1, 90);
  root = new THREE.Group();
  sun: THREE.DirectionalLight;
  /** half width / half height that must stay in frame */
  protected reach = { w: 3.4, h: 2.4 };
  protected look = new THREE.Vector3(0, 1.1, 0);
  protected pitch = 0.36;
  protected baseYaw = -0.45;
  protected floor: THREE.Mesh;
  yaw = new Spring(0, 0, 50, 11);
  pointer = new THREE.Vector2();
  over = false;
  private ray = new THREE.Raycaster();

  constructor(r: THREE.WebGLRenderer, env?: THREE.Texture) {
    this.sun = light(this.scene, r, 6.5, 1024, env);
    this.sun.position.set(-5, 12, 7);
    const floor = (this.floor = new THREE.Mesh(new THREE.CircleGeometry(24, 40), new THREE.ShadowMaterial({ color: PAINT.ink, opacity: 0.2 })));
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.2;
    floor.receiveShadow = true;
    this.scene.add(floor, this.root);
  }
  frame(aspect: number) {
    const v = Math.tan((this.cam.fov * Math.PI) / 360);
    const d = Math.max(this.reach.h / v, this.reach.w / (v * aspect)) + 1.5;
    this.cam.aspect = aspect;
    this.cam.position.set(0, Math.sin(this.pitch) * d, Math.cos(this.pitch) * d).add(this.look);
    this.cam.lookAt(this.look);
    this.cam.updateProjectionMatrix();
  }
  update(dt: number, t: number) {
    this.root.rotation.y = this.baseYaw + this.yaw.step(dt);
    this.tick(dt, t);
  }
  hit(objects: THREE.Object3D[]) {
    this.ray.setFromCamera(this.pointer, this.cam);
    return this.ray.intersectObjects(objects, true)[0]?.object;
  }
  poke(): void {}
  feed(): void {}
  /** What the pointer is over, in words. */
  read(): string {
    return "";
  }
  abstract set(value: number, extra?: number): void;
  abstract tick(dt: number, t: number): void;
}

/* ------------------------------------------------ 1. sales platform */

const STAGES = ["Enquiry", "Booking", "Retail"];
const SALES = [
  [120, 48, 30], [90, 40, 27], [70, 22, 12], [50, 21, 15], [40, 14, 8],
];
const LINE_PAINT = [PAINT.red, PAINT.marigold, PAINT.blue, PAINT.green, PAINT.orange];

class Sales extends Exhibit {
  private cols: { m: THREE.Mesh; line: number; stage: number; s: Spring[] }[] = [];
  private lift?: THREE.Object3D;
  constructor(r: THREE.WebGLRenderer, env?: THREE.Texture) {
    super(r, env);
    this.reach = { w: 3.75, h: 2.55 };
    this.look.set(0, 1.25, 0);
    this.root.add(cast(new THREE.Mesh(box(6.4, 0.2, 4.4, 0.08), mat(PAINT.white, 0.7))).translateY(-0.1));
    STAGES.forEach((n, i) => {
      const l = label(n, 1.7, 0.42);
      l.position.set((i - 1) * 2, 0.012, 1.86);
      this.root.add(l);
    });
    const geo = box(1, 1, 1, 0.05);
    geo.translate(0, 0.5, 0);
    SALES.forEach((row, line) =>
      row.forEach((_, stage) => {
        const m = new THREE.Mesh(geo, mat(LINE_PAINT[line], 0.38).clone());
        m.castShadow = m.receiveShadow = true;
        m.userData = { line, stage };
        this.root.add(m);
        // x, y, z, width, height, depth
        const k = 90 - (line + stage * 2) * 5;
        this.cols.push({ m, line, stage, s: [0, 0, 0, 0.01, 0.01, 0.01].map((v) => new Spring(v, v, k, 13)) });
      }),
    );
    this.set(0);
  }
  /** 0 whole company (stacked), 1 every line side by side, 2 one line only */
  set(view: number) {
    for (const c of this.cols) {
      const v = SALES[c.line][c.stage], x = (c.stage - 1) * 2;
      let t: number[];
      if (view === 0) {
        const k = 3.1 / 370;
        const below = SALES.slice(0, c.line).reduce((a, r) => a + r[c.stage], 0);
        t = [x, below * k, 0, 1.25, v * k, 1.25];
      } else if (view === 1) t = [x, 0, (c.line - 2) * 0.7, 1.05, (v * 2.7) / 120, 0.5];
      else t = c.line === 1 ? [x, 0, 0, 1.25, (v * 2.9) / 90, 1.25] : [x, 0, (c.line - 2) * 0.7, 0.9, 0.012, 0.45];
      c.s.forEach((s, i) => (s.to = t[i]));
    }
  }
  read() {
    const d = this.hit(this.cols.map((c) => c.m))?.userData;
    return d ? `Line ${"ABCDE"[d.line]}, ${STAGES[d.stage].toLowerCase()}: ${SALES[d.line][d.stage]}` : "";
  }
  tick(dt: number) {
    this.lift = this.over ? this.hit(this.cols.map((c) => c.m)) : undefined;
    for (const c of this.cols) {
      const [x, y, z, w, h, d] = c.s.map((s) => s.step(dt));
      c.m.position.set(x, y, z);
      c.m.scale.set(Math.max(0.01, w), Math.max(0.01, h), Math.max(0.01, d));
      const m = c.m.material as THREE.MeshStandardMaterial;
      m.emissive.set("#ffffff");
      m.emissiveIntensity += ((this.lift === c.m ? 0.14 : 0) - m.emissiveIntensity) * ease(14, dt);
    }
  }
}

/* ---------------------------------------------------- 2. the report */

class Report extends Exhibit {
  private bars: { m: THREE.Mesh; s: Spring; h: number; from: number }[] = [];
  private hour: THREE.Group;
  private minute: THREE.Group;
  private clock = new THREE.Group();
  private mail = new THREE.Group();
  private rise = new Spring(0, 0, 90, 11);
  private hands = new Spring(480, 480, 60, 14);
  private ring = 0;
  private sent = false;
  constructor(r: THREE.WebGLRenderer, env?: THREE.Texture) {
    super(r, env);
    this.floor.position.y = 0;
    this.reach = { w: 3.15, h: 2.1 };
    this.look.set(0, 1.3, 0);
    this.baseYaw = -0.28;
    this.pitch = 0.2;
    // alarm clock
    const body = new THREE.Group();
    add(body, cyl(1.12, 0.62, 56), mat(PAINT.red, 0.3), [0, 1.42, 0], [Math.PI / 2, 0, 0]);
    add(body, new THREE.TorusGeometry(1.08, 0.09, 16, 64), mat(PAINT.white, 0.35), [0, 1.42, 0.3]);
    add(body, cyl(1.02, 0.02, 56), mat(PAINT.white, 0.8), [0, 1.42, 0.31], [Math.PI / 2, 0, 0]);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2, big = i % 3 === 0;
      add(body, box(big ? 0.09 : 0.05, big ? 0.24 : 0.13, 0.03, 0.01), mat(PAINT.ink), [Math.sin(a) * 0.82, 1.42 + Math.cos(a) * 0.82, 0.335], [0, 0, -a]);
    }
    for (const s of [-1, 1]) {
      strut(body, [s * 0.62, 0.62, 0], [s * 0.84, 0.05, 0.1], 0.08, mat(PAINT.ink));
      const bell = new THREE.SphereGeometry(0.4, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2);
      add(body, bell, mat(PAINT.marigold, 0.3), [s * 0.6, 2.42, 0], [0, 0, -s * 0.5]);
    }
    strut(body, [0, 2.5, 0], [0, 2.86, 0], 0.05, mat(PAINT.ink));
    add(body, new THREE.SphereGeometry(0.11, 18, 14), mat(PAINT.ink), [0, 2.88, 0]);
    this.clock.add(bake(body));
    const hand = (len: number, w: number, z: number, color: string) => {
      const g = live("hand", this.clock, [0, 1.42, z]);
      add(g, box(w, len, 0.03, 0.012), mat(color), [0, len / 2 - 0.08, 0]);
      return g;
    };
    this.hour = hand(0.55, 0.11, 0.36, PAINT.ink);
    this.minute = hand(0.82, 0.07, 0.4, PAINT.red);
    add(this.clock, new THREE.SphereGeometry(0.08, 16, 12), mat(PAINT.ink), [0, 1.42, 0.42]);
    this.clock.position.set(-1.65, 0, -0.35);
    this.root.add(this.clock);
    // bars that collect through the morning
    [[1.45, PAINT.green, 0], [2.1, PAINT.marigold, 0.18], [1.75, PAINT.blue, 0.36], [2.5, PAINT.red, 0.5]].forEach(([h, c, from], i) => {
      const g = box(0.42, 1, 0.3, 0.05).clone();
      g.translate(0, 0.5, 0);
      const m = new THREE.Mesh(g, mat(c as string, 0.38));
      m.position.set(0.62 + i * 0.56, 0, 0);
      this.bars.push({ m, s: new Spring(0.05, 0.05, 110, 12), h: h as number, from: from as number });
      this.root.add(m);
    });
    // envelope front, rises when the report goes out
    add(this.mail, slab([[-1.35, 0], [1.35, 0], [1.35, 1.42], [0, 0.66], [-1.35, 1.42]], 0.14, 0.04), mat(PAINT.white, 0.65), [0, 0, 0.34]);
    add(this.mail, slab([[-1.3, 0.03], [1.3, 0.03], [0, 0.92]], 0.1, 0.03), mat("#e8eff8", 0.65), [0, 0, 0.43]);
    add(this.mail, box(2.7, 1.42, 0.1, 0.04), mat("#cfdded", 0.7), [0, 0.71, -0.3]);
    add(this.mail, cyl(0.24, 0.12, 32), mat(PAINT.red), [0, 0.78, 0.52], [Math.PI / 2, 0, 0]);
    this.mail.position.x = 1.46;
    this.root.add(cast(this.mail));
    cast(this.root);
    this.set(480);
  }
  /** minutes since midnight, 360 to 600 */
  set(min: number) {
    this.hands.to = min;
    const p = clamp((min - 360) / 240, 0, 1);
    for (const b of this.bars) b.s.to = Math.max(0.04, clamp((p - b.from) / (1 - b.from), 0, 1) * b.h);
    const sent = min >= 600;
    if (sent && !this.sent) this.ring = 1.3;
    this.sent = sent;
    this.rise.to = sent ? 1 : 0;
  }
  tick(dt: number, t: number) {
    const m = this.hands.step(dt);
    this.minute.rotation.z = -(m / 60) * Math.PI * 2;
    this.hour.rotation.z = -(m / 720) * Math.PI * 2;
    this.ring = Math.max(0, this.ring - dt);
    this.clock.rotation.z = this.ring > 0 ? Math.sin(t * 62) * 0.05 * Math.min(1, this.ring) : 0;
    this.clock.position.y = this.ring > 0 ? Math.abs(Math.sin(t * 31)) * 0.07 : 0;
    const k = Math.max(0.001, this.rise.step(dt));
    this.mail.scale.set(k, k, k);
    this.mail.visible = k > 0.02;
    for (const b of this.bars) {
      b.m.scale.y = Math.max(0.03, b.s.step(dt));
      b.m.position.y = this.sent ? Math.max(0, k - 1) * 1.5 + 0.06 : 0;
    }
  }
}

/* ------------------------------------------------------- 3. PawSewa */

function phone() {
  const g = new THREE.Group();
  add(g, box(1.1, 2.1, 0.14, 0.07), mat(PAINT.ink, 0.3), [0, 1.08, 0]);
  add(g, box(0.98, 1.92, 0.02, 0.01), mat(PAINT.sky, 0.3), [0, 1.08, 0.075]);
  add(g, box(0.8, 0.5, 0.02, 0.01), mat(PAINT.white), [0, 1.65, 0.09]);
  add(g, cyl(0.15, 0.02, 24), mat(PAINT.tan), [-0.2, 1.65, 0.105], [Math.PI / 2, 0, 0]);
  for (let i = 0; i < 2; i++) add(g, box(0.8, 0.16, 0.02, 0.01), mat(PAINT.white), [0, 1.22 - i * 0.24, 0.09]);
  add(g, box(0.8, 0.26, 0.03, 0.012), mat(PAINT.red), [0, 0.42, 0.09]);
  return bake(g);
}
function vetBag() {
  const g = new THREE.Group();
  add(g, box(1.7, 1.1, 0.75, 0.14), mat(PAINT.white, 0.5), [0, 0.58, 0]);
  add(g, box(1.72, 0.08, 0.77, 0.03), mat(PAINT.steel, 0.4), [0, 0.86, 0]);
  add(g, box(0.56, 0.18, 0.06, 0.02), mat(PAINT.green), [0, 0.5, 0.38]);
  add(g, box(0.18, 0.56, 0.06, 0.02), mat(PAINT.green), [0, 0.5, 0.38]);
  add(g, new THREE.TorusGeometry(0.28, 0.055, 12, 28, Math.PI), mat(PAINT.ink), [0, 1.12, 0]);
  return bake(g);
}
function stall() {
  const g = new THREE.Group();
  add(g, box(2, 0.85, 0.9, 0.05), mat(PAINT.marigold, 0.6), [0, 0.43, 0]);
  for (const x of [-0.93, 0.93]) add(g, box(0.09, 2, 0.09, 0.02), mat(PAINT.white), [x, 1, 0.38]);
  for (let i = 0; i < 6; i++) add(g, box(0.36, 0.06, 1.3, 0.02), mat(i % 2 ? PAINT.white : PAINT.blue), [-0.9 + i * 0.36, 2.02, 0.1], [0.24, 0, 0]);
  for (let i = 0; i < 3; i++) add(g, box(0.38, 0.5, 0.3, 0.05), mat([PAINT.green, PAINT.red, PAINT.blue][i]), [-0.55 + i * 0.55, 1.1, 0]);
  return bake(g);
}
function kennel() {
  const g = new THREE.Group();
  add(g, slab([[-0.9, 0], [0.9, 0], [0.9, 1.05], [0, 1.75], [-0.9, 1.05]], 1.3, 0.03), mat(PAINT.blue, 0.6));
  for (const s of [-1, 1]) add(g, box(1.42, 0.12, 1.6, 0.03), mat(PAINT.white, 0.5), [s * 0.52, 1.48, 0], [0, 0, -s * 0.66]);
  const d = new THREE.Shape();
  d.moveTo(-0.38, 0.02);
  d.lineTo(-0.38, 0.62);
  d.absarc(0, 0.62, 0.38, Math.PI, 0, true);
  d.lineTo(0.38, 0.02);
  add(g, slab(d, 0.06, 0.01), mat(PAINT.ink), [0, 0, 0.66]);
  return bake(g);
}
function monitor() {
  const g = new THREE.Group();
  add(g, box(2.2, 1.4, 0.12, 0.06), mat(PAINT.ink, 0.35), [0, 1.35, 0]);
  add(g, box(2.02, 1.22, 0.02, 0.01), mat(PAINT.white), [0, 1.35, 0.065]);
  [0.35, 0.6, 0.48, 0.85].forEach((h, i) => add(g, box(0.2, h, 0.04, 0.012), mat([PAINT.green, PAINT.marigold, PAINT.blue, PAINT.red][i]), [-0.62 + i * 0.32, 0.88 + h / 2, 0.08]));
  add(g, box(0.45, 0.1, 0.03, 0.01), mat(PAINT.sky), [0.7, 1.7, 0.08]);
  add(g, box(0.18, 0.6, 0.1, 0.03), mat(PAINT.steel), [0, 0.4, -0.05]);
  add(g, box(0.9, 0.08, 0.5, 0.03), mat(PAINT.steel), [0, 0.04, 0]);
  return bake(g);
}

function biscuit() {
  const g = new THREE.Group(), m = mat("#f3cf93", 0.7);
  add(g, new THREE.CapsuleGeometry(0.085, 0.3, 8, 16), m, [0, 0, 0], [0, 0, Math.PI / 2]);
  for (const x of [-0.2, 0.2]) for (const y of [-0.075, 0.075]) add(g, new THREE.SphereGeometry(0.11, 18, 14), m, [x, y, 0]);
  return bake(g);
}

class Pets extends Exhibit {
  private pup = dog();
  private head: THREE.Object3D;
  private tail: THREE.Object3D;
  private props: { o: THREE.Object3D; s: Spring }[];
  private hearts: { m: THREE.Mesh; life: number }[] = [];
  private jump = 0;
  private joy = 0;
  private jaw: THREE.Object3D;
  private biscuit = biscuit();
  private from = new THREE.Vector3(3.1, 2.9, 2.6);
  private crumbs: { m: THREE.Mesh; v: THREE.Vector3; life: number }[] = [];
  private plate = 0;
  /** Seconds into the current biscuit; negative when there is none. */
  private meal = -1;
  constructor(r: THREE.WebGLRenderer, env?: THREE.Texture) {
    super(r, env);
    this.floor.position.y = 0;
    this.reach = { w: 2.75, h: 1.75 };
    this.look.set(0.1, 1.15, 0);
    this.baseYaw = -0.5;
    this.pitch = 0.2;
    this.pup.position.set(-1.1, 0, 0.55);
    this.pup.scale.setScalar(1.25);
    this.head = this.pup.getObjectByName("head")!;
    this.tail = this.pup.getObjectByName("tail")!;
    this.jaw = this.pup.getObjectByName("jaw")!;
    this.root.add(this.pup, this.biscuit);
    this.biscuit.visible = false;
    for (let i = 0; i < 12; i++) {
      const m = new THREE.Mesh(box(0.07, 0.06, 0.06, 0.02), mat("#f3cf93", 0.8));
      m.visible = false;
      this.root.add(m);
      this.crumbs.push({ m, v: new THREE.Vector3(), life: 0 });
    }
    const rider = motorbike({ rider: true, crate: PAINT.marigold, color: PAINT.blue });
    rider.scale.setScalar(1.2);
    const wrap = new THREE.Group().add(rider);
    this.props = [phone(), vetBag(), wrap, stall(), kennel(), monitor()].map((o) => {
      const holder = new THREE.Group().add(o);
      holder.position.set(1.5, 0, -0.75);
      holder.rotation.y = 0.25;
      this.root.add(holder);
      return { o: holder, s: new Spring(0, 0, 150, 14) };
    });
    const h = new THREE.Shape();
    h.moveTo(0, -0.16);
    h.bezierCurveTo(-0.3, 0.06, -0.16, 0.26, 0, 0.12);
    h.bezierCurveTo(0.16, 0.26, 0.3, 0.06, 0, -0.16);
    const hg = slab(h, 0.09, 0.02);
    for (let i = 0; i < 8; i++) {
      const m = new THREE.Mesh(hg, mat(PAINT.white, 0.4));
      m.visible = false;
      this.scene.add(m);
      this.hearts.push({ m, life: 0 });
    }
    this.set(0);
  }
  set(role: number) {
    this.props.forEach((p, i) => (p.s.to = i === role ? 1 : 0));
  }
  poke() {
    this.jump = 1;
    this.joy = 2.2;
    this.hearts.forEach((h, i) => (h.life = 1 + i * 0.09));
  }
  /** Throws a biscuit; extra clicks wait their turn. */
  feed() {
    this.plate++;
  }
  private mouth() {
    this.root.updateMatrixWorld(true);
    return this.root.worldToLocal(this.head.localToWorld(new THREE.Vector3(0.42, -0.15, 0)));
  }
  /** Returns how far the head should turn to follow the biscuit, if there is one. */
  private eat(dt: number) {
    const CATCH = 0.85, DONE = 2.2;
    if (this.meal < 0) {
      if (!this.plate) return void (this.jaw.rotation.z += (0 - this.jaw.rotation.z) * ease(14, dt));
      this.plate--;
      this.meal = 0;
    }
    const was = this.meal;
    this.meal += dt;
    const now = this.meal;
    if (was < 0.5 && now >= 0.5) this.jump = 1;
    if (now < CATCH) {
      const k = now / CATCH, to = this.mouth();
      const p = this.biscuit.position.lerpVectors(this.from, to, k);
      p.y += Math.sin(k * Math.PI) * 0.75;
      this.biscuit.visible = true;
      this.biscuit.rotation.set(now * 5, now * 3, now * 9);
      this.biscuit.scale.setScalar(1 - k * 0.25);
      this.jaw.rotation.z = -0.75 * clamp((k - 0.35) / 0.35, 0, 1);
      const d = p.clone().sub(this.head.getWorldPosition(new THREE.Vector3()).applyMatrix4(this.root.matrixWorld.clone().invert()));
      return { yaw: clamp(Math.atan2(-d.z, d.x), -1.2, 0.3), lift: clamp(Math.atan2(d.y, Math.hypot(d.x, d.z)), -0.2, 0.6) };
    }
    if (was < CATCH) {
      this.biscuit.visible = false;
      const at = this.mouth();
      this.crumbs.forEach((c, i) => {
        c.m.position.copy(at);
        c.v.set((hash(i + 3) - 0.4) * 2.4, 0.8 + hash(i + 13) * 1.8, (hash(i + 23) - 0.4) * 2.4);
        c.life = 1.1;
      });
    }
    // chewing
    this.jaw.rotation.z = -0.2 * Math.abs(Math.sin((now - CATCH) * 13));
    if (now >= DONE) {
      this.meal = -1;
      this.joy = 1.6;
      this.hearts.slice(0, 4).forEach((h, i) => (h.life = 1 + i * 0.12));
    }
    return { yaw: -0.85, lift: Math.sin((now - CATCH) * 13) * 0.07 };
  }
  tick(dt: number, t: number) {
    this.joy = Math.max(0, this.joy - dt);
    this.jump = Math.max(0, this.jump - dt * 1.9);
    const food = this.eat(dt);
    for (const c of this.crumbs) {
      c.life -= dt;
      c.m.visible = c.life > 0;
      c.v.y -= dt * 7;
      c.m.position.addScaledVector(c.v, dt);
      if (c.m.position.y < 0.03) {
        c.m.position.y = 0.03;
        c.v.set(0, 0, 0);
      }
      c.m.scale.setScalar(clamp(c.life * 3, 0.01, 1));
    }
    this.pup.position.y = Math.sin(this.jump * Math.PI) * 0.55;
    this.pup.rotation.z = Math.sin(this.jump * Math.PI * 2) * 0.09;
    const px = this.over ? this.pointer.x : Math.sin(t * 0.5) * 0.35, py = this.over ? this.pointer.y : 0;
    // the head turns to the cursor, within what a neck allows
    this.head.rotation.y += ((food ? food.yaw : clamp(-0.85 - px * 0.75, -1.35, 0.2)) - this.head.rotation.y) * ease(food ? 14 : 7, dt);
    this.head.rotation.z += ((food ? food.lift : clamp(py * 0.45, -0.35, 0.4)) - this.head.rotation.z) * ease(food ? 16 : 7, dt);
    this.head.rotation.x = Math.sin(t * 0.9) * 0.05 + (this.joy > 0 ? Math.sin(t * 7) * 0.12 : 0);
    this.tail.rotation.x = Math.sin(t * (this.joy > 0 ? 26 : 8)) * (this.joy > 0 ? 0.75 : 0.35);
    for (const p of this.props) {
      const k = Math.max(0.001, p.s.step(dt));
      p.o.scale.setScalar(k);
      p.o.visible = k > 0.02;
    }
    this.hearts.forEach((h, i) => {
      if (h.life <= 0) return void (h.m.visible = false);
      h.life -= dt * 0.75;
      const k = 1 - h.life;
      h.m.visible = k > 0 && k < 1;
      const w = this.head.getWorldPosition(new THREE.Vector3());
      h.m.position.set(w.x + (hash(i + 1) - 0.5) * 1.7 + Math.sin(t * 3 + i) * 0.08, w.y + 0.3 + k * 1.5, w.z + 0.3);
      h.m.scale.setScalar(Math.sin(clamp(k, 0, 1) * Math.PI) * (0.8 + hash(i) * 0.7));
      h.m.rotation.set(0, Math.sin(t * 2 + i) * 0.5, 0);
    });
  }
}

/* ------------------------------------------------------- 4. traffic */

/** Illustrative commuter shape: quiet nights, two peaks. */
export function trafficAt(hour: number, rain: boolean) {
  const g = (c: number, w: number) => Math.exp(-((hour - c) ** 2) / (2 * w * w));
  const v = 0.07 + 0.8 * g(8, 1.7) + 0.42 * g(13, 3) + 0.92 * g(17.3, 2);
  return Math.min(1, v) * (rain ? 0.72 : 1);
}

/** Small enough that a full lane is bumper to bumper, not overlapping. */
const SIZE = 0.5;

class Traffic extends Exhibit {
  private cars: { o: THREE.Object3D; x: number; dir: 1 | -1; s: Spring }[] = [];
  private rain: THREE.InstancedMesh;
  private drops: { x: number; y: number; z: number; v: number }[] = [];
  private clouds: { o: THREE.Object3D; s: Spring }[] = [];
  private orb: THREE.Mesh;
  private hour = new Spring(8, 8, 40, 12);
  private raining = false;
  private wet = 0;
  private beams: THREE.MeshBasicMaterial;
  private hemi: THREE.HemisphereLight;
  constructor(r: THREE.WebGLRenderer, env?: THREE.Texture) {
    super(r, env);
    this.floor.position.y = -0.38;
    this.reach = { w: 4.7, h: 2.9 };
    this.look.set(0, 1.1, 0);
    this.baseYaw = -0.42;
    this.pitch = 0.46;
    this.hemi = this.scene.children.find((c) => c instanceof THREE.HemisphereLight) as THREE.HemisphereLight;
    const g = new THREE.Group();
    add(g, box(9, 0.36, 5.2, 0.12), mat("#43a269", 0.95), [0, -0.2, 0]);
    add(g, box(9.02, 0.1, 3.3, 0.03), mat(PAINT.red, 0.8), [0, -0.04, 0]);
    for (const z of [-1.5, 1.5]) add(g, box(9.02, 0.02, 0.09, 0.005), mat(PAINT.white), [0, 0.012, z]);
    for (let i = 0; i < 6; i++) add(g, box(0.8, 0.02, 0.1, 0.005), mat(PAINT.white), [-3.75 + i * 1.5, 0.012, 0]);
    for (const [x, z, k] of [[-3.7, -2.1, 1], [-2.2, -2.2, 0.8], [1.2, -2.1, 1.1], [3.4, -2.2, 0.9], [-0.8, 2.15, 0.7], [3.8, 2.1, 0.8]]) {
      add(g, cyl(0.07 * k, 0.4, 8), mat("#7a5638"), [x, 0.15, z]);
      add(g, new THREE.IcosahedronGeometry(0.42 * k, 1), mat(k > 1 ? PAINT.red : "#1d7049", 0.9), [x, 0.3 + 0.45 * k, z]);
    }
    this.root.add(bake(g));

    this.beams = new THREE.MeshBasicMaterial({ color: "#ffe9a3", transparent: true, opacity: 0, depthWrite: false });
    const beam = new THREE.ConeGeometry(0.42, 1.7, 20, 1, true);
    beam.rotateZ(Math.PI / 2);
    beam.translate(0.85, 0, 0);
    const kinds = [() => hatch(), () => suv(PAINT.white), () => hatch(PAINT.sky), tipper, () => motorbike({ rider: true, crate: PAINT.marigold }), () => hatch(PAINT.marigold, PAINT.ink)];
    for (let i = 0; i < 10; i++) {
      const dir = i % 2 ? 1 : -1;
      const o = new THREE.Group();
      const body = kinds[(i * 5 + 1) % 6]();
      const front = new THREE.Box3().setFromObject(body).max.x;
      const b = new THREE.Mesh(beam, this.beams);
      b.position.set(front, 0.5, 0);
      o.add(body, b);
      o.scale.setScalar(SIZE);
      o.rotation.y = dir > 0 ? 0 : Math.PI;
      // left-hand traffic
      o.position.z = dir > 0 ? -0.75 : 0.75;
      this.root.add(o);
      this.cars.push({ o, x: -4.4 + Math.floor(i / 2) * 1.86 + (dir > 0 ? 0.6 : 0), dir, s: new Spring(0, 0, 90, 14) });
    }
    const drop = new THREE.BoxGeometry(0.018, 0.26, 0.018);
    this.rain = new THREE.InstancedMesh(drop, new THREE.MeshBasicMaterial({ color: "#3f6fd0", transparent: true, opacity: 0.75 }), 260);
    this.rain.frustumCulled = false;
    for (let i = 0; i < 260; i++) this.drops.push({ x: (hash(i) - 0.5) * 8.6, y: hash(i + 500) * 3.4, z: (hash(i + 900) - 0.5) * 4.6, v: 6 + hash(i + 77) * 3 });
    this.root.add(this.rain);
    for (let i = 0; i < 3; i++) {
      const c = new THREE.Group();
      for (const [x, y, k] of [[0, 0, 0.62], [0.62, -0.08, 0.46], [-0.6, -0.1, 0.44], [0.2, 0.28, 0.42]]) add(c, new THREE.IcosahedronGeometry(k, 3), mat("#dfe8f4", 0.95), [x, y, 0]);
      const o = new THREE.Group().add(bake(c));
      o.position.set(-2.8 + i * 2.8, 3.55 + (i % 2) * 0.25, -0.6 + (i % 2) * 0.9);
      this.root.add(o);
      this.clouds.push({ o, s: new Spring(0, 0, 90, 13) });
    }
    this.orb = new THREE.Mesh(new THREE.SphereGeometry(0.42, 32, 24), new THREE.MeshBasicMaterial({ color: PAINT.marigold }));
    this.scene.add(this.orb);
    this.set(8, 0);
  }
  set(hour: number, rain = 0) {
    this.hour.to = hour;
    this.raining = rain > 0;
    const n = Math.max(1, Math.round(trafficAt(hour, this.raining) * 10));
    // fill both lanes evenly
    const order = [1, 4, 7, 2, 9, 0, 5, 8, 3, 6];
    this.cars.forEach((c, i) => (c.s.to = order.indexOf(i) < n ? 1 : 0));
    this.clouds.forEach((c) => (c.s.to = this.raining ? 1 : 0));
  }
  tick(dt: number, t: number) {
    const h = this.hour.step(dt);
    const day = clamp(Math.sin(((h - 5.5) / 13) * Math.PI) * 2.2, 0, 1);
    this.wet += ((this.raining ? 1 : 0) - this.wet) * ease(3, dt);
    const shade = 1 - this.wet * 0.4;
    this.sun.intensity = (0.25 + 2.25 * day) * shade;
    this.sun.color.set(day > 0.98 ? "#fff0d2" : "#ffd3a0").lerp(new THREE.Color("#8fb0ff"), 1 - day);
    this.hemi.intensity = 0.28 + 0.62 * day * shade;
    this.scene.environmentIntensity = 0.12 + 0.3 * day;
    this.beams.opacity = (1 - day) * 0.34 + this.wet * day * 0.08;
    // the sun by day and the moon by night cross the same arc
    const isDay = h >= 5.5 && h < 18.5;
    const a = isDay ? (h - 5.5) / 13 : (((h - 18.5 + 24) % 24) / 11);
    this.orb.position.set(-3.9 + a * 7.8, 1.5 + Math.sin(a * Math.PI) * 2.0, -3.4);
    (this.orb.material as THREE.MeshBasicMaterial).color.set(isDay ? PAINT.marigold : "#f4f6ff");
    this.orb.scale.setScalar(isDay ? 1 : 0.75);
    const speed = 1.7 - this.wet * 0.75;
    for (const c of this.cars) {
      c.x += c.dir * speed * dt;
      if (Math.abs(c.x) > 4.65) c.x = -4.65 * Math.sign(c.x);
      const k = Math.max(0.001, c.s.step(dt));
      const edge = clamp((4.65 - Math.abs(c.x)) / 0.55, 0.001, 1);
      c.o.position.x = c.x * 0.9;
      c.o.scale.setScalar(SIZE * k * edge);
      c.o.visible = k * edge > 0.03;
      roll(c.o, (speed * dt) / SIZE);
    }
    const m = new THREE.Matrix4();
    this.rain.visible = this.wet > 0.03;
    this.rain.count = Math.round(260 * this.wet);
    if (this.rain.visible) {
      this.drops.forEach((d, i) => {
        d.y -= d.v * dt;
        if (d.y < 0) d.y += 3.4;
        this.rain.setMatrixAt(i, m.makeTranslation(d.x, d.y, d.z));
      });
      this.rain.instanceMatrix.needsUpdate = true;
    }
    this.clouds.forEach((c, i) => {
      const k = Math.max(0.001, c.s.step(dt));
      c.o.scale.setScalar(k);
      c.o.visible = k > 0.02;
      c.o.position.x = -2.8 + i * 2.8 + Math.sin(t * 0.3 + i) * 0.2;
    });
  }
}

/* ------------------------------------------------------------- Suraj */

export class Me extends Exhibit {
  private body = suraj();
  private head = this.body.getObjectByName("head")!;
  private shades = this.body.getObjectByName("shades")!;
  private lids = this.body.getObjectByName("lids")!;
  private up = new Spring(0, 0, 120, 13);
  private hold = 0;
  constructor(r: THREE.WebGLRenderer, env?: THREE.Texture) {
    super(r, env);
    this.floor.visible = false;
    this.reach = { w: 1.62, h: 1.95 };
    this.look.set(0, 2.72, 0);
    this.pitch = 0.05;
    this.baseYaw = -0.2;
    this.root.add(this.body);
  }
  private nod = 0;
  /** Nods when he answers something. */
  set() {
    this.nod = 1;
  }
  /** Lifts the sunglasses for a moment. */
  poke() {
    this.hold = 2.4;
  }
  tick(dt: number, t: number) {
    this.hold = Math.max(0, this.hold - dt);
    this.up.to = this.hold > 0 ? 1 : 0;
    const k = this.up.step(dt);
    this.shades.position.y = k * 0.52;
    this.shades.position.z = k * -0.06;
    this.shades.rotation.x = -k * 0.42;
    this.lids.visible = this.hold > 0 && t % 1.7 < 0.13;
    const px = this.over ? this.pointer.x : Math.sin(t * 0.55) * 0.3, py = this.over ? this.pointer.y - 0.25 : 0;
    this.head.rotation.y += (clamp(0.15 + px * 0.6, -0.6, 0.75) - this.head.rotation.y) * ease(6, dt);
    this.head.rotation.x += (clamp(-py * 0.3, -0.25, 0.3) - this.head.rotation.x) * ease(6, dt);
    this.nod = Math.max(0, this.nod - dt * 1.5);
    this.head.rotation.z = Math.sin(t * 0.8) * 0.02;
    this.head.position.y = 3.12 - Math.abs(Math.sin(this.nod * Math.PI * 2)) * 0.07;
    this.body.scale.y = 1 + Math.sin(t * 1.7) * 0.004;
  }
}

/* ----------------------------------------------------- services truck */

class Truck extends Exhibit {
  private rig = new THREE.Group();
  private crates: { m: THREE.Object3D; x: Spring; y: Spring; z: Spring; k: Spring }[] = [];
  private order: number[] = [];
  private sag = new Spring(0, 0, 170, 9);
  constructor(r: THREE.WebGLRenderer, env?: THREE.Texture) {
    super(r, env);
    this.floor.position.y = 0;
    this.reach = { w: 2.65, h: 1.75 };
    this.look.set(0, 1.15, 0);
    this.baseYaw = -0.55;
    this.pitch = 0.36;
    this.rig.add(lorry());
    this.root.add(this.rig);
    CRATES.forEach((c) => {
      const g = new THREE.Group();
      add(g, box(0.56, 0.68, 0.54, 0.05), mat(c, 0.55), [0, 0.34, 0]);
      for (const y of [0.12, 0.56]) add(g, box(0.58, 0.06, 0.56, 0.02), mat(PAINT.white, 0.6), [0, y, 0]);
      const m = cast(bake(g));
      m.visible = false;
      this.rig.add(m);
      this.crates.push({ m, x: new Spring(0), y: new Spring(4, 4, 120, 15), z: new Spring(0), k: new Spring(0, 0, 160, 18) });
    });
  }
  /** Bit i of the mask is crate i. */
  set(mask: number) {
    const has = (i: number) => (mask >> i) & 1;
    const fresh = this.crates.map((_, i) => i).filter((i) => has(i) && !this.order.includes(i));
    this.order = [...this.order.filter(has), ...fresh];
    this.crates.forEach((c, i) => {
      const n = this.order.indexOf(i);
      c.k.to = n < 0 ? 0 : 1;
      if (n < 0) return;
      // two abreast, four long, then a second layer
      const x = 0.48 - (Math.floor(n / 2) % 4) * 0.64, z = n % 2 ? -0.29 : 0.29, y = 0.76 + Math.floor(n / 8) * 0.69;
      if (fresh.includes(i)) {
        c.x.x = x;
        c.z.x = z;
        c.y.x = 3.4;
        c.y.v = 0;
        c.k.x = 0.6;
      }
      c.x.to = x;
      c.y.to = y;
      c.z.to = z;
    });
    if (fresh.length) this.sag.v = -0.9;
  }
  tick(dt: number, t: number) {
    for (const c of this.crates) {
      const k = Math.max(0.001, c.k.step(dt));
      c.m.position.set(c.x.step(dt), c.y.step(dt), c.z.step(dt));
      c.m.scale.setScalar(k);
      c.m.visible = k > 0.03;
    }
    this.rig.position.y = clamp(this.sag.step(dt), -0.05, 0.05);
    this.rig.rotation.z = this.sag.x * 0.12;
    this.yaw.to = Math.sin(t * 0.35) * 0.22;
  }
}

/* -------------------------------------------------------- the engine */

const MAKE = { sales: Sales, report: Report, pets: Pets, traffic: Traffic, me: Me, truck: Truck };

interface Slot {
  ex?: Exhibit;
  view: CanvasRenderingContext2D;
  on: boolean;
  w: number;
  h: number;
  pending?: [number, number?];
  onReady?: () => void;
}

export class Exhibits {
  private canvas = document.createElement("canvas");
  private renderer = makeRenderer(this.canvas, { alpha: true });
  private slots = new Map<ExhibitId, Slot>();
  private env?: THREE.Texture;
  private raf = 0;
  private last = 0;
  private t = 0;
  private dead = false;
  private queue: Promise<void> = Promise.resolve();
  private dpr = Math.min(devicePixelRatio, document.documentElement.clientWidth < 900 ? 1.5 : 1.75);

  attach(id: ExhibitId, view: HTMLCanvasElement, onReady: () => void) {
    this.slots.set(id, { view: view.getContext("2d")!, on: false, w: 0, h: 0, onReady });
    this.resize(id);
  }
  resize(id: ExhibitId) {
    const s = this.slots.get(id);
    if (!s) return;
    const c = s.view.canvas;
    s.w = c.width = Math.max(1, Math.round(c.clientWidth * this.dpr));
    s.h = c.height = Math.max(1, Math.round(c.clientHeight * this.dpr));
    const W = Math.max(...[...this.slots.values()].map((x) => x.w)), H = Math.max(...[...this.slots.values()].map((x) => x.h));
    this.renderer.setPixelRatio(1);
    if (this.canvas.width !== W || this.canvas.height !== H) this.renderer.setSize(W, H, false);
    s.ex?.frame(s.w / s.h);
    if (s.ex) this.draw(s, 0);
  }
  /** Scenes are built one at a time, the first time each comes near. */
  show(id: ExhibitId, on: boolean) {
    const s = this.slots.get(id);
    if (!s) return;
    s.on = on;
    if (on && !s.ex) {
      this.queue = this.queue.then(async () => {
        if (this.dead || s.ex) return;
        await new Promise((r) => setTimeout(r));
        const ex = new MAKE[id](this.renderer, this.env);
        this.env ??= ex.scene.environment ?? undefined;
        ex.frame(s.w / s.h);
        if (s.pending) ex.set(...s.pending);
        await this.renderer.compileAsync(ex.scene, ex.cam);
        if (this.dead) return;
        s.ex = ex;
        this.draw(s, 0.016);
        s.onReady?.();
      });
    }
    if (on && !this.raf) {
      this.last = performance.now();
      this.raf = requestAnimationFrame(this.loop);
    }
  }
  set(id: ExhibitId, value: number, extra?: number) {
    const s = this.slots.get(id);
    if (!s) return;
    s.pending = [value, extra];
    s.ex?.set(value, extra);
  }
  point(id: ExhibitId, x: number, y: number, over: boolean) {
    const ex = this.slots.get(id)?.ex;
    if (!ex) return "";
    ex.pointer.set(x, y);
    ex.over = over;
    return ex.read();
  }
  drag(id: ExhibitId, dx: number) {
    const ex = this.slots.get(id)?.ex;
    if (ex) ex.yaw.to = clamp(ex.yaw.to + dx, -1.1, 1.1);
  }
  poke(id: ExhibitId) {
    this.slots.get(id)?.ex?.poke();
  }
  feed(id: ExhibitId) {
    this.slots.get(id)?.ex?.feed();
  }
  private draw(s: Slot, dt: number) {
    const ex = s.ex!;
    ex.update(dt, this.t);
    const H = this.canvas.height;
    this.renderer.setViewport(0, H - s.h, s.w, s.h);
    this.renderer.setScissor(0, H - s.h, s.w, s.h);
    this.renderer.setScissorTest(true);
    this.renderer.render(ex.scene, ex.cam);
    s.view.clearRect(0, 0, s.w, s.h);
    s.view.drawImage(this.canvas, 0, 0, s.w, s.h, 0, 0, s.w, s.h);
  }
  private loop = (now: number) => {
    // springs need small steps to stay stable
    const dt = Math.min(0.033, (now - this.last) / 1000);
    this.last = now;
    this.t += dt;
    let any = false;
    for (const s of this.slots.values()) {
      if (!s.on) continue;
      any = true;
      if (s.ex) this.draw(s, dt);
    }
    this.raf = any ? requestAnimationFrame(this.loop) : 0;
  };
  dispose() {
    this.dead = true;
    cancelAnimationFrame(this.raf);
    this.renderer.dispose();
  }
}
