/**
 * Optimises raw .glb models for the web.
 *   npm run models            -> processes every job below
 *   npm run models -- cake    -> only the "cake" job
 *
 * Input  : models-raw/*.glb   (never modified)
 * Output : public/models/<key>.glb
 *
 * To add a model for a new client: drop the .glb in models-raw/, add a job here,
 * run `npm run models`, then add its credit to src/config/models.ts.
 */
import fs from 'node:fs';
import path from 'node:path';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, EXTMeshoptCompression } from '@gltf-transform/extensions';
import {
  dedup, prune, flatten, join, weld, simplify, textureCompress, quantize,
  getBounds, transformMesh, clearNodeTransform, resample, sparse, cloneDocument,
} from '@gltf-transform/functions';
import { MeshoptSimplifier, MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer';
import sharp from 'sharp';

/**
 * texture = max texture size in px (default MAX_TEXTURE). ratio = target share of vertices to keep, error = max allowed deviation (fraction of mesh size).
 * realSize = longest side of the real dish in metres — used for the AR version, so it appears life-size on the table.
 */
const JOBS = [
  { key: 'coffee',    src: 'coffee_cup.glb',                     ratio: 1,    error: 0, texture: 2048, realSize: 0.15 }, // cup on saucer
  { key: 'breakfast', src: 'eggs_chives_and_parmesan_toast.glb', ratio: 0.15, error: 0.002,          realSize: 0.16 }, // slice of toast
  { key: 'cake',      src: 'strawberry_cake.glb',                ratio: 0.12, error: 0.002,          realSize: 0.22 }, // whole cake
  { key: 'cookie',    src: 'cookie_school_project.glb',          ratio: 1,    error: 0,              realSize: 0.09 },
  { key: 'tart',      src: 'cake_1_-_maison_alyzee.glb',         ratio: 1,    error: 0, texture: 2048, realSize: 0.09 }, // individual tartlet
];

/** AR copies (public/models/ar/<key>.glb): life-size, standing on y = 0, plain JPEG/PNG textures and no
 *  meshopt/quantization — Android Scene Viewer can't read those, and iOS gets a USDZ converted from this file. */
const AR_TEXTURE = 2048;
const AR_BUDGET = 8 * 1024 * 1024;

const TARGET_SIZE = 1;      // longest side of the bounding box, in metres/units
const MAX_TEXTURE = 1024;   // px
const BUDGET = 3 * 1024 * 1024;

const root = path.resolve(import.meta.dirname, '..');
const RAW = path.join(root, 'models-raw');
const OUT = path.join(root, 'public', 'models');
fs.mkdirSync(OUT, { recursive: true });

await MeshoptSimplifier.ready;
await MeshoptEncoder.ready;
const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });

const AR_OUT = path.join(OUT, 'ar');
fs.mkdirSync(AR_OUT, { recursive: true });

/** Life-size AR copy: bottom-centre at the origin (sits on the detected table), lit materials, JPEG/PNG textures. */
async function writeAR(doc, job) {
  const root = doc.getRoot();
  const scene = root.getDefaultScene() ?? root.listScenes()[0];

  // Size + placement: longest side = realSize metres, centred in X/Z, resting on y = 0.
  const { min, max } = getBounds(scene);
  const s = job.realSize / Math.max(...max.map((v, i) => v - min[i]));
  const cx = (min[0] + max[0]) / 2, cz = (min[2] + max[2]) / 2;
  const m = [s,0,0,0, 0,s,0,0, 0,0,s,0, -cx*s,-min[1]*s,-cz*s,1];
  for (const mesh of root.listMeshes()) transformMesh(mesh, m);

  // Unlit (scanned) materials → plain matte PBR: iOS Quick Look's converter skips unlit materials,
  // and real-world lighting looks more natural in AR anyway.
  const unlit = root.listExtensionsUsed().find((e) => e.extensionName === 'KHR_materials_unlit');
  if (unlit) {
    for (const mat of root.listMaterials()) if (mat.getExtension('KHR_materials_unlit')) mat.setMetallicFactor(0).setRoughnessFactor(0.9);
    unlit.dispose();
  }

  // Textures: PNG when they have transparency, JPEG otherwise; max AR_TEXTURE px.
  for (const tex of root.listTextures()) {
    const img = sharp(tex.getImage()).resize(AR_TEXTURE, AR_TEXTURE, { fit: 'inside', withoutEnlargement: true });
    const { hasAlpha } = await sharp(tex.getImage()).metadata();
    const alpha = hasAlpha && !(await sharp(tex.getImage()).stats()).isOpaque;
    tex.setImage(alpha ? await img.png({ compressionLevel: 9 }).toBuffer() : await img.jpeg({ quality: 85, mozjpeg: true }).toBuffer())
      .setMimeType(alpha ? 'image/png' : 'image/jpeg')
      .setURI('');
  }
  for (const ext of root.listExtensionsUsed()) {
    if (['EXT_texture_webp', 'EXT_meshopt_compression', 'KHR_mesh_quantization'].includes(ext.extensionName)) ext.dispose();
  }
  await doc.transform(prune(), dedup());

  const outPath = path.join(AR_OUT, `${job.key}.glb`);
  await io.write(outPath, doc);
  const bytes = fs.statSync(outPath).size;
  const b = getBounds(scene);
  console.log(`${`${job.key} (AR)`.padEnd(14)} ${(bytes / 1024 / 1024).toFixed(2)} MB  real size ${b.max.map((v, i) => ((v - b.min[i]) * 100).toFixed(1)).join(' x ')} cm${bytes > AR_BUDGET ? '  !! OVER AR BUDGET' : ''}`);
}

const only = process.argv[2];
for (const job of JOBS.filter((j) => !only || j.key === only)) {
  const doc = await io.read(path.join(RAW, job.src));
  const scene = doc.getRoot().getDefaultScene() ?? doc.getRoot().listScenes()[0];

  // 1. Clean up + bake all node transforms into vertices (Sketchfab wraps models in rotated/scaled nodes).
  await doc.transform(dedup(), prune(), flatten());
  for (const node of doc.getRoot().listNodes()) if (node.getMesh()) clearNodeTransform(node);
  await doc.transform(prune(), join({ keepNamed: false }), weld());

  // 2. Simplify geometry.
  if (job.ratio < 1) {
    await doc.transform(simplify({ simplifier: MeshoptSimplifier, ratio: job.ratio, error: job.error, lockBorder: true }));
  }

  // 3. Normalise: optional rotation, centre at origin, longest side = TARGET_SIZE.
  if (job.rotate) {
    for (const mesh of doc.getRoot().listMeshes()) transformMesh(mesh, job.rotate);
  }
  if (job.realSize) await writeAR(cloneDocument(doc), job);
  const { min, max } = getBounds(scene);
  const size = max.map((v, i) => v - min[i]);
  const c = max.map((v, i) => (v + min[i]) / 2);
  const s = TARGET_SIZE / Math.max(...size);
  // column-major 4x4: scale then translate (centre to origin)
  const m = [s,0,0,0, 0,s,0,0, 0,0,s,0, -c[0]*s,-c[1]*s,-c[2]*s,1];
  for (const mesh of doc.getRoot().listMeshes()) transformMesh(mesh, m);

  // 4. Textures -> WebP, max 1024px.
  await doc.transform(
    textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [job.texture ?? MAX_TEXTURE, job.texture ?? MAX_TEXTURE], quality: 82 }),
    prune(), dedup(), resample(), sparse(),
  );

  // 5. Meshopt compression.
  await doc.transform(quantize());
  doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.FILTER });

  const outPath = path.join(OUT, `${job.key}.glb`);
  await io.write(outPath, doc);

  // Report
  let tris = 0;
  for (const mesh of doc.getRoot().listMeshes()) for (const p of mesh.listPrimitives()) tris += (p.getIndices()?.getCount() ?? p.getAttribute('POSITION').getCount()) / 3;
  const bytes = fs.statSync(outPath).size;
  const b = getBounds(scene);
  const dims = b.max.map((v, i) => (v - b.min[i]).toFixed(2)).join(' x ');
  console.log(`${job.key.padEnd(10)} ${(bytes / 1024 / 1024).toFixed(2)} MB  ${Math.round(tris)} tris  dims(XxYxZ) ${dims}  textures ${doc.getRoot().listTextures().map((t) => t.getSize()?.join('x')).join(', ')}${bytes > BUDGET ? '  !! OVER BUDGET' : ''}`);
  console.log(`           raw dims ${size.map((v) => v.toFixed(3)).join(' x ')}`);
}
