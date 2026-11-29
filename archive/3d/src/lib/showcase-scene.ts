/**
 * Scroll-driven menu showcase (/menu). One pinned 3D stage; each menu section is a "chapter".
 * As a chapter scrolls through the middle of the screen its dish rises in, turns with the scroll
 * and hands over to the next one. Chapters without a 3D model show their photo in the same spot.
 * Loaded on demand — lite-mode visitors never download three.js.
 */
import type { Group, Material } from 'three';
import { whenIdle } from './idle';

interface Chapter {
  el: HTMLElement;
  photo: HTMLElement | null;
  model?: { pivot: Group; materials: Material[]; height: number };
  weight: number;
  t: number;
}

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const smooth = (x: number) => x * x * (3 - 2 * x);
const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));

export async function mountShowcase(root: HTMLElement, opts: { webgl: boolean }) {
  const stage = root.querySelector<HTMLElement>('.showcase__stage')!;
  const canvas = root.querySelector<HTMLCanvasElement>('.showcase__canvas')!;
  const counter = root.querySelector<HTMLElement>('[data-counter]');
  const dots = [...root.querySelectorAll<HTMLElement>('.showcase__dot')];

  const chapters: Chapter[] = [...root.querySelectorAll<HTMLElement>('[data-chapter]')].map((el, i) => ({
    el,
    photo: stage.querySelector<HTMLElement>(`[data-photo="${i}"]`),
    weight: 0,
    t: 1,
  }));

  // ---- Scroll → per-chapter position (t: +1 below centre … 0 centred … −1 above) ----
  let active = -1;
  function measure() {
    const vh = innerHeight;
    for (const c of chapters) {
      const r = c.el.getBoundingClientRect();
      c.t = (r.top + r.height / 2 - vh / 2) / (r.height * 0.85);
      c.weight = smooth(clamp(1 - Math.abs(c.t) * 1.35, 0, 1));
    }
    const best = chapters.reduce((b, c, i) => (c.weight > chapters[b].weight ? i : b), 0);
    if (best !== active) {
      active = best;
      root.style.setProperty('--glow', chapters[best].el.dataset.glow ?? '');
      if (counter) counter.textContent = String(best + 1).padStart(2, '0');
      dots.forEach((d, i) => d.toggleAttribute('data-active', i === best));
    }
    for (const c of chapters) {
      c.el.style.setProperty('--w', c.weight.toFixed(3));
      if (c.photo && !c.model) {
        c.photo.style.opacity = c.weight.toFixed(3);
        c.photo.style.transform = `translateY(${(c.t * 8).toFixed(2)}%) scale(${(0.9 + 0.1 * c.weight).toFixed(3)})`;
      }
    }
  }
  addEventListener('scroll', measure, { passive: true });
  addEventListener('resize', measure);
  measure();

  if (!opts.webgl) return;
  await whenIdle(); // photos are already in place; 3D takes over once the page has settled

  // ---- 3D (three.js is only downloaded from here on) ----
  const [{ PerspectiveCamera }, { createStage, loadModel, setOpacity }] = await Promise.all([import('three'), import('./three-stage')]);
  const { renderer, scene } = createStage(canvas);
  const camera = new PerspectiveCamera(30, 1, 0.05, 50);
  let wide = true;

  function resize() {
    const w = stage.clientWidth, h = stage.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    wide = w >= 900;
    // Desktop: dish sits in the right half (text on the left). Phone: dish in the upper half.
    if (wide) camera.setViewOffset(w, h, -w * 0.2, 0, w, h);
    else camera.setViewOffset(w, h, 0, h * 0.24, w, h);
    const dist = wide ? 3.1 : Math.max(3.4, 3.1 / camera.aspect * 0.95);
    camera.position.set(0, dist * 0.42, dist);
    camera.lookAt(0, 0.32, 0);
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(stage);
  resize();

  // Load models in chapter order; each one replaces its photo when ready.
  (async () => {
    for (const c of chapters) {
      const url = c.el.dataset.model;
      if (!url) continue;
      try {
        const m = await loadModel(url, 1.6);
        m.pivot.visible = false;
        scene.add(m.pivot);
        c.model = m;
        if (c.photo) c.photo.style.opacity = '0';
        stage.dataset.ready = '';
        start();
      } catch { /* keep the photo */ }
    }
  })();

  // ---- Drag to turn the current dish ----
  let spin = 0, velocity = 0, dragging = false, lastX = 0, lastT = 0;
  canvas.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'mouse') return; // touch scrolls the page; no hijacking
    dragging = true; lastX = e.clientX; lastT = performance.now();
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const now = performance.now();
    const dx = (e.clientX - lastX) / canvas.clientWidth * Math.PI * 1.6;
    spin += dx;
    velocity = dx / Math.max((now - lastT) / 1000, 1 / 120);
    lastX = e.clientX; lastT = now;
  });
  const end = () => { dragging = false; };
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', end);

  // ---- Render loop (only while the showcase is on screen) ----
  let visible = false, raf = 0, prev = performance.now(), idle = 0;
  function frame(now: number) {
    const dt = Math.min((now - prev) / 1000, 0.05);
    prev = now;
    if (!dragging) {
      velocity *= Math.exp(-dt * 3);
      spin += velocity * dt;
    }
    if (!reducedMotion.matches) idle += dt * 0.12;

    for (const c of chapters) {
      if (!c.model) continue;
      const { pivot, materials } = c.model;
      const w = c.weight;
      pivot.visible = w > 0.01;
      if (!pivot.visible) continue;
      // Rises from below, settles, lifts away; turns with the scroll.
      pivot.position.y = -c.t * 0.55;
      pivot.rotation.y = -0.5 - c.t * 1.6 + idle + spin;
      pivot.rotation.x = c.t * 0.12;
      pivot.scale.setScalar(0.82 + 0.18 * w);
      setOpacity(materials, w);
    }
    renderer.render(scene, camera);
    raf = visible ? requestAnimationFrame(frame) : 0;
  }
  function start() { if (!raf && visible) { prev = performance.now(); raf = requestAnimationFrame(frame); } }

  new IntersectionObserver(([e]) => { visible = e.isIntersecting; start(); }).observe(root);
  document.addEventListener('visibilitychange', () => {
    visible = !document.hidden && root.getBoundingClientRect().bottom > 0 && root.getBoundingClientRect().top < innerHeight;
    start();
  });
}
