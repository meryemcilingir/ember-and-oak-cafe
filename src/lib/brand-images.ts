/**
 * Build-time image generation for social sharing and home-screen icons (see src/pages/brand/*).
 * Uses sharp (already used for the photo and 3D-model pipelines).
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import sharp, { type OverlayOptions } from 'sharp';
import { photos } from '../config/photos';
import { site } from '../config/site';
import { content } from '../config/content';

const root = process.cwd();
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

async function readSource(src: string): Promise<Buffer> {
  if (/^https?:\/\//.test(src)) {
    const res = await fetch(src);
    if (!res.ok) throw new Error(`Could not download ${src} (${res.status})`);
    return Buffer.from(await res.arrayBuffer());
  }
  return fs.readFile(path.join(root, 'src/assets/photos', src.replace(/^\/+/, '')));
}

async function readLogo(): Promise<Buffer | null> {
  const src = site.logo?.src ?? site.favicon;
  if (!src?.endsWith('.svg')) return null;
  try { return await fs.readFile(path.join(root, 'public', src)); } catch { return null; }
}

/** 1200×630 share card: the home hero photo, a warm gradient, the logo and the café name. */
export async function ogImage(): Promise<Buffer> {
  const W = 1200, H = 630;
  const photoKey = content.home.hero.image;
  const base = sharp(await readSource(photos[photoKey]?.src ?? photoKey)).resize(W, H, { fit: 'cover', position: 'attention' });

  const overlay = Buffer.from(`
    <svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
      <defs>
        <linearGradient id="v" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0.35" stop-color="#140c08" stop-opacity="0.05"/>
          <stop offset="1" stop-color="#140c08" stop-opacity="0.85"/>
        </linearGradient>
        <linearGradient id="h" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stop-color="#140c08" stop-opacity="0.55"/>
          <stop offset="0.7" stop-color="#140c08" stop-opacity="0"/>
        </linearGradient>
      </defs>
      <rect width="100%" height="100%" fill="url(#v)"/>
      <rect width="100%" height="100%" fill="url(#h)"/>
      <text x="72" y="${H - 132}" font-family="Georgia, 'Times New Roman', serif" font-size="76" font-weight="600" fill="#f6efe4">${esc(site.name)}</text>
      <text x="74" y="${H - 78}" font-family="'Segoe UI', Helvetica, Arial, sans-serif" font-size="30" fill="#f6efe4" fill-opacity="0.88">${esc(site.tagline)}</text>
    </svg>`);

  const layers: OverlayOptions[] = [{ input: overlay }];
  const logo = await readLogo();
  if (logo) layers.push({ input: await sharp(logo, { density: 300 }).resize(96, 96).png().toBuffer(), left: 72, top: 64 });

  return base.composite(layers).jpeg({ quality: 84, mozjpeg: true }).toBuffer();
}

/** Square PNG icon from the logo (or favicon) SVG on the site background colour, for iOS / Android home screens. */
export async function iconPng(size: number, background = '#f6efe4'): Promise<Buffer> {
  const logo = await readLogo();
  const pad = Math.round(size * 0.12);
  const canvas = sharp({ create: { width: size, height: size, channels: 4, background } });
  if (!logo) return canvas.png().toBuffer();
  const mark = await sharp(logo, { density: 600 }).resize(size - pad * 2, size - pad * 2).png().toBuffer();
  return canvas.composite([{ input: mark, left: pad, top: pad }]).png().toBuffer();
}
