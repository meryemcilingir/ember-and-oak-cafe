/**
 * "View on your table" — native AR, no app install:
 *   iPhone / iPad → AR Quick Look. Needs USDZ, which is converted in the browser from the life-size
 *                   AR .glb the first time it is opened (then cached for the visit).
 *   Android       → Google Scene Viewer, opened with the AR .glb (falls back to its 3D view
 *                   on phones without ARCore).
 * The AR files come from `npm run models` (public/models/ar/). Desktop browsers get no AR button.
 */
export type ARMode = 'quicklook' | 'sceneviewer';

export function arMode(): ARMode | null {
  const a = document.createElement('a');
  if (a.relList?.supports?.('ar')) return 'quicklook';
  const ua = navigator.userAgent;
  if (/android/i.test(ua) && !/firefox|oculus/i.test(ua)) return 'sceneviewer';
  return null;
}

export interface AROptions {
  /** Path of the life-size .glb, e.g. /models/ar/coffee.glb */
  glb: string;
  /** Shown in the AR viewer, e.g. "Coffee & Espresso · Ember & Oak". */
  title: string;
}

const usdzCache = new Map<string, Promise<string>>();

async function toUsdz(glb: string): Promise<string> {
  const [{ GLTFLoader }, { USDZExporter }] = await Promise.all([
    import('three/examples/jsm/loaders/GLTFLoader.js'),
    import('three/examples/jsm/exporters/USDZExporter.js'),
  ]);
  const gltf = await new GLTFLoader().loadAsync(glb);
  const data = await new USDZExporter().parseAsync(gltf.scene, {
    quickLookCompatible: true,
    maxTextureSize: 1024, // USDZ textures are always PNG; 1024 px is plenty for a dish this size and keeps the file small
    ar: { anchoring: { type: 'plane' }, planeAnchoring: { alignment: 'horizontal' } },
  });
  return URL.createObjectURL(new Blob([new Uint8Array(data)], { type: 'model/vnd.usdz+zip' }));
}

function openQuickLook(href: string) {
  // Quick Look only intercepts <a rel="ar"> links whose first child is an image.
  const a = document.createElement('a');
  a.rel = 'ar';
  a.href = `${href}#allowsContentScaling=0`; // keep it life-size: no pinch-to-resize
  a.download = 'model.usdz';
  a.append(document.createElement('img'));
  a.click();
}

function openSceneViewer({ glb, title }: AROptions) {
  const file = new URL(glb, location.href).href;
  const params = new URLSearchParams({ file, mode: 'ar_preferred', title, resizable: 'false' });
  const fallback = encodeURIComponent(location.href);
  const intent = `intent://arvr.google.com/scene-viewer/1.0?${params}#Intent;scheme=https;package=com.google.ar.core;action=android.intent.action.VIEW;S.browser_fallback_url=${fallback};end;`;
  const a = document.createElement('a');
  a.href = intent;
  a.click();
}

/** Opens the dish in AR. Resolves when the viewer has been handed the file. */
export async function openAR(mode: ARMode, opts: AROptions): Promise<void> {
  if (mode === 'sceneviewer') return openSceneViewer(opts);
  if (!usdzCache.has(opts.glb)) {
    const p = toUsdz(opts.glb);
    p.catch(() => usdzCache.delete(opts.glb));
    usdzCache.set(opts.glb, p);
  }
  openQuickLook(await usdzCache.get(opts.glb)!);
}
