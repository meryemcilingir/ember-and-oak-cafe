import type { ImageMetadata } from 'astro';
import { photos } from '../config/photos';

const local = import.meta.glob<{ default: ImageMetadata }>('/src/assets/photos/**/*.{jpg,jpeg,png,webp,avif}', { eager: true });

export interface ResolvedPhoto { src: ImageMetadata | string; alt: string; remote: boolean }

/** Looks up a photo key from config/photos.ts (or accepts a direct URL / file name). */
export function getPhoto(keyOrSrc: string): ResolvedPhoto {
  const entry = photos[keyOrSrc] ?? { src: keyOrSrc, alt: '' };
  if (/^https?:\/\//.test(entry.src)) return { src: entry.src, alt: entry.alt, remote: true };
  const mod = local[`/src/assets/photos/${entry.src.replace(/^\/+/, '')}`];
  if (!mod) {
    throw new Error(`Photo "${keyOrSrc}" not found. Add it to src/config/photos.ts, or put "${entry.src}" in src/assets/photos/.`);
  }
  return { src: mod.default, alt: entry.alt, remote: false };
}
