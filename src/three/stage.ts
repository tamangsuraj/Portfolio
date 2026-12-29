import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

/** Renderer and lighting shared by the road, the turntable and the still studio. */
export function makeRenderer(canvas: HTMLCanvasElement, opts: { alpha?: boolean; preserve?: boolean } = {}) {
  const r = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: opts.alpha ?? false,
    preserveDrawingBuffer: opts.preserve ?? false,
    powerPreference: "high-performance",
  });
  r.toneMapping = THREE.NeutralToneMapping;
  r.toneMappingExposure = 1.0;
  r.shadowMap.enabled = true;
  r.shadowMap.type = THREE.PCFSoftShadowMap;
  return r;
}

export function light(scene: THREE.Scene, renderer: THREE.WebGLRenderer, span: number, mapSize: number, env?: THREE.Texture) {
  if (env) scene.environment = env;
  else {
    const pm = new THREE.PMREMGenerator(renderer);
    scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    pm.dispose();
  }
  scene.environmentIntensity = 0.42;
  scene.add(new THREE.HemisphereLight("#dcecff", "#6f8f7a", 0.9));
  const sun = new THREE.DirectionalLight("#fff0d2", 2.5);
  sun.position.set(-9, 14, 10);
  sun.castShadow = true;
  sun.shadow.mapSize.set(mapSize, mapSize);
  sun.shadow.camera.left = sun.shadow.camera.bottom = -span;
  sun.shadow.camera.right = sun.shadow.camera.top = span;
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 80;
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.03;
  scene.add(sun, sun.target);
  return sun;
}
