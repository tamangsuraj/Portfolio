// Dev-only: renders stills of the models. Driven by scripts/render-stills.mjs.
import * as THREE from "three";
import { BUILD, type MachineId } from "../src/three/machines";
import { light, makeRenderer } from "../src/three/stage";

const canvas = document.getElementById("c") as HTMLCanvasElement;
const renderer = makeRenderer(canvas, { alpha: true, preserve: true });
const scene = new THREE.Scene();
light(scene, renderer, 7, 2048).position.set(-5, 13, 7);
const floor = new THREE.Mesh(new THREE.CircleGeometry(30, 32), new THREE.ShadowMaterial({ opacity: 0.22, color: "#14204b" }));
floor.rotation.x = -Math.PI / 2;
floor.receiveShadow = true;
scene.add(floor);
const cam = new THREE.PerspectiveCamera(24, 1, 0.1, 100);

Object.assign(window, {
  still(id: MachineId, w: number, h: number, yaw = -0.65, pitch = 0.3, pose = "") {
    renderer.setPixelRatio(1);
    renderer.setSize(w, h);
    const m = BUILD[id]();
    if (pose === "tip") m.traverse((o) => { if (o.name === "bed") o.rotation.z = 0.62; });
    scene.add(m);
    floor.visible = pose !== "side";
    const b = new THREE.Box3().setFromObject(m);
    const s = b.getBoundingSphere(new THREE.Sphere());
    cam.aspect = w / h;
    cam.updateProjectionMatrix();
    const f = Math.min(1, cam.aspect);
    const d = (s.radius * 1.04) / Math.sin((cam.fov * Math.PI) / 360) / f;
    cam.position.set(Math.sin(-yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)).multiplyScalar(d).add(s.center);
    cam.lookAt(s.center);
    renderer.render(scene, cam);
    const url = canvas.toDataURL("image/png");
    scene.remove(m);
    return url;
  },
  ready: true,
});

import { RoadWorld } from "../src/three/road";
let world: RoadWorld | undefined;
Object.assign(window, {
  async road(s: number, w: number, h: number) {
    const c = document.createElement("canvas");
    world = new RoadWorld(c, false, true);
    await world.build();
    world.resize(w, h);
    world.jump(s);
    world.render(1);
    const u = c.toDataURL("image/jpeg", 0.95);
    world.dispose();
    return u;
  },
});

import { Me } from "../src/three/exhibits";
Object.assign(window, {
  portrait(w: number, h: number) {
    const c = document.createElement("canvas");
    const r = makeRenderer(c, { alpha: true, preserve: true });
    r.setSize(w, h);
    const me = new Me(r);
    me.frame(w / h);
    me.update(0.5, 0);
    r.render(me.scene, me.cam);
    const u = c.toDataURL("image/png");
    r.dispose();
    return u;
  },
});
