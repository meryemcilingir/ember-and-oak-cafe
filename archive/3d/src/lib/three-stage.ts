/**
 * Shared "photo studio" for the 3D food models: renderer, soft studio reflections,
 * a warm key light with a soft contact shadow, and a model loader that sits every
 * model on the floor at the same size.
 */
import {
  ACESFilmicToneMapping, Box3, DirectionalLight, Group, HemisphereLight, Mesh, PCFSoftShadowMap,
  PlaneGeometry, PMREMGenerator, Scene, ShadowMaterial, SpotLight, SRGBColorSpace, Vector3,
  WebGLRenderer, type Material, type Object3D,
} from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);

export interface Stage {
  renderer: WebGLRenderer;
  scene: Scene;
}

export function createStage(canvas: HTMLCanvasElement): Stage {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFSoftShadowMap;

  const scene = new Scene();
  // Soft studio reflections (generated, no HDR download needed).
  const pmrem = new PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.55;
  pmrem.dispose();

  scene.add(new HemisphereLight('#ffe9d2', '#2a1a10', 0.6));

  // Warm key light from top-left — casts the shadow.
  const key = new SpotLight('#ffdcb4', 60, 0, Math.PI / 6, 0.85, 2);
  key.position.set(-2.2, 4.2, 2.6);
  key.target.position.set(0, 0.2, 0);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.radius = 6;
  key.shadow.bias = -0.0004;
  key.shadow.camera.near = 1;
  key.shadow.camera.far = 10;
  scene.add(key, key.target);

  // Cool rim light from behind for a clean silhouette against the dark background.
  const rim = new DirectionalLight('#cfe0ff', 1.4);
  rim.position.set(2.5, 2, -3);
  scene.add(rim);

  // Invisible floor that only shows the shadow.
  const floor = new Mesh(new PlaneGeometry(12, 12), new ShadowMaterial({ opacity: 0.42 }));
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  return { renderer, scene };
}

/** Loads a .glb, scales it so its diagonal is `size` (tall and flat dishes look equally big) and stands it on the floor (y = 0), centred. */
export async function loadModel(url: string, size = 1): Promise<{ pivot: Group; height: number; materials: Material[] }> {
  const gltf = await loader.loadAsync(url);
  const obj: Object3D = gltf.scene;
  const box = new Box3().setFromObject(obj);
  const dims = box.getSize(new Vector3());
  const s = size / dims.length();
  obj.scale.setScalar(s);
  const c = box.getCenter(new Vector3());
  obj.position.set(-c.x * s, -box.min.y * s, -c.z * s);

  const materials: Material[] = [];
  obj.traverse((o) => {
    const mesh = o as Mesh;
    if (!mesh.isMesh) return;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    for (const m of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) materials.push(m);
  });

  const pivot = new Group();
  pivot.add(obj);
  return { pivot, height: dims.y * s, materials };
}

/** Fades a model's materials. Only switches to transparent while actually fading (avoids sorting glitches). */
export function setOpacity(materials: Material[], opacity: number) {
  for (const m of materials) {
    const transparent = opacity < 0.999;
    if (m.transparent !== transparent) { m.transparent = transparent; m.needsUpdate = true; }
    m.opacity = opacity;
    m.depthWrite = !transparent || opacity > 0.6;
  }
}
