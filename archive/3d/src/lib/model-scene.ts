/**
 * Single dish viewer for <ModelViewer> (category pages, home "Menu in 3D"). Loaded on demand
 * (dynamic import), so pages without a model — and visitors in lite mode — never download three.js.
 *
 * Once mounted, the root element fires a `model:ready` event whose `detail` is a ModelController,
 * which lets other components switch the dish (`show(url)`) with a short cross-fade.
 */
import { MathUtils, PerspectiveCamera, type Group, type Material, type Mesh, type Texture } from 'three';
import { createStage, loadModel, setOpacity } from './three-stage';

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

export interface ModelController {
  /** Loads (once, then cached) and cross-fades to another .glb. Resolves when it is on screen. */
  show(url: string): Promise<void>;
  /** Starts downloading a .glb in the background (e.g. on hover), so a later show() is instant. */
  preload(url: string): void;
}

interface Loaded { pivot: Group; height: number; materials: Material[] }

export async function mountModel(root: HTMLElement): Promise<ModelController> {
  const canvas = root.querySelector('canvas')!;
  const { renderer, scene } = createStage(canvas);
  const cache = new Map<string, Promise<Loaded>>();
  const camera = new PerspectiveCamera(30, 1, 0.05, 50);

  /** Uploads textures and compiles shaders ahead of time, so the first frame of a switched-in dish doesn't stutter. */
  async function warmUp(m: Loaded) {
    m.pivot.traverse((o) => {
      const mesh = o as Mesh;
      if (!mesh.isMesh) return;
      for (const mat of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
        for (const v of Object.values(mat)) if ((v as Texture | null)?.isTexture) renderer.initTexture(v as Texture);
      }
    });
    m.pivot.visible = true; // compile only visits visible objects; the scan happens synchronously
    const done = renderer.compileAsync(m.pivot, camera, scene);
    m.pivot.visible = false;
    await done.catch(() => {});
  }

  const load = (url: string) => {
    if (!cache.has(url)) {
      const p = loadModel(url, 1.6).then(async (m) => {
        m.pivot.visible = false;
        scene.add(m.pivot);
        await warmUp(m);
        return m;
      });
      p.catch(() => cache.delete(url)); // allow a retry later
      cache.set(url, p);
    }
    return cache.get(url)!;
  };

  let current: Loaded = await load(root.dataset.modelViewer!);
  let leaving: Loaded | null = null;
  let leavingFrom = 1; // the old dish's opacity when the switch started (it may itself have been fading in)
  let currentOpacity = 1;
  let fade = 1; // 0 → 1 over a switch: the old dish leaves first, then the new one arrives (never both at once)
  current.pivot.visible = true;

  let lookY = current.height * 0.45;
  let lookFrom = lookY, lookTo = lookY;
  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const dist = 3.2 / Math.min(1, camera.aspect * 1.1);
    camera.position.set(0, dist * 0.42, dist);
    camera.lookAt(0, lookY, 0);
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(canvas);
  resize();

  // ---- Interaction: drag / arrow keys rotate, with momentum ----
  let angle = -0.5, tilt = 0, velocity = 0, dragging = false, lastX = 0, lastY = 0, lastT = 0;
  const AUTO = 0.22; // rad/s

  canvas.addEventListener('pointerdown', (e) => {
    dragging = true; lastX = e.clientX; lastY = e.clientY; lastT = performance.now(); velocity = 0;
    canvas.setPointerCapture(e.pointerId);
    root.dataset.interacted = '';
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const now = performance.now();
    const dx = (e.clientX - lastX) / canvas.clientWidth * Math.PI * 1.6;
    const dy = (e.clientY - lastY) / canvas.clientHeight * Math.PI * 0.5;
    angle += dx;
    tilt = MathUtils.clamp(tilt + dy, -0.25, 0.35);
    velocity = dx / Math.max((now - lastT) / 1000, 1 / 120);
    lastX = e.clientX; lastY = e.clientY; lastT = now;
  });
  const end = () => { dragging = false; };
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', end);
  canvas.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      velocity = 0;
      angle += e.key === 'ArrowLeft' ? -0.3 : 0.3;
      root.dataset.interacted = '';
    }
  });

  // ---- Render loop, paused while off-screen or the tab is hidden ----
  let visible = true, raf = 0, prev = performance.now();
  const SWITCH = reducedMotion.matches ? 0.3 : 0.7; // seconds, whole switch
  const OUT_END = 0.42, IN_START = 0.5; // old dish is gone before the new one appears
  const smooth = (x: number) => x * x * (3 - 2 * x);
  const phase = (x: number, a: number, b: number) => smooth(MathUtils.clamp((x - a) / (b - a), 0, 1));
  function resetPivot(m: Loaded) {
    m.pivot.scale.setScalar(1);
    m.pivot.position.y = 0;
    setOpacity(m.materials, 1);
  }
  function aimCamera(y: number) {
    lookY = y;
    camera.lookAt(0, lookY, 0);
  }
  function frame(now: number) {
    const dt = Math.min((now - prev) / 1000, 0.05);
    prev = now;
    if (!dragging) {
      velocity *= Math.exp(-dt * 3.5);
      angle += (velocity + (reducedMotion.matches ? 0 : AUTO)) * dt;
      tilt *= Math.exp(-dt * 2);
    }

    if (fade < 1) {
      fade = Math.min(1, fade + dt / SWITCH);
      const out = phase(fade, 0, OUT_END);
      const inn = phase(fade, IN_START, 1);
      if (leaving) {
        // Old dish shrinks a little and sinks while fading out.
        setOpacity(leaving.materials, leavingFrom * (1 - out));
        leaving.pivot.scale.setScalar(1 - 0.12 * out);
        leaving.pivot.position.y = -0.08 * out;
        if (out >= 1) { leaving.pivot.visible = false; resetPivot(leaving); leaving = null; }
      }
      // New dish appears only after the old one is gone: rises slightly and grows into place.
      currentOpacity = inn;
      current.pivot.visible = inn > 0;
      setOpacity(current.materials, inn);
      current.pivot.scale.setScalar(0.88 + 0.12 * inn);
      current.pivot.position.y = -0.06 * (1 - inn);
      // Camera glides to the new dish's height instead of jumping.
      aimCamera(lookFrom + (lookTo - lookFrom) * phase(fade, 0, 1));
    }
    for (const m of [current, leaving]) {
      if (!m) continue;
      m.pivot.rotation.y = angle;
      m.pivot.rotation.x = tilt;
    }
    renderer.render(scene, camera);
    raf = visible ? requestAnimationFrame(frame) : 0;
  }
  function start() { if (!raf) { prev = performance.now(); raf = requestAnimationFrame(frame); } }

  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting && !document.hidden;
    if (visible) start();
  }).observe(root);
  document.addEventListener('visibilitychange', () => {
    visible = !document.hidden;
    if (visible) start();
  });

  let request = 0;
  const controller: ModelController = {
    preload(url) {
      load(url).catch(() => { /* show() will retry and report */ });
    },
    async show(url) {
      const id = ++request;
      root.dataset.loading = '';
      try {
        const next = await load(url);
        if (id !== request || next === current) return; // a newer request won, or nothing to do
        // Switched again mid-transition: drop the dish that was already leaving.
        if (leaving) { leaving.pivot.visible = false; resetPivot(leaving); }
        leaving = current;
        leavingFrom = currentOpacity;
        current = next;
        resetPivot(current);
        current.pivot.visible = false;
        setOpacity(current.materials, 0);
        currentOpacity = 0;
        fade = 0;
        lookFrom = lookY;
        lookTo = current.height * 0.45;
        start();
      } finally {
        if (id === request) delete root.dataset.loading;
      }
    },
  };

  renderer.render(scene, camera);
  root.dataset.state = '3d';
  start();
  root.dispatchEvent(new CustomEvent<ModelController>('model:ready', { detail: controller }));
  return controller;
}
