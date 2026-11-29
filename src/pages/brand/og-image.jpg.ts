/** Social share image (site.ogImage), generated at build time from the home hero photo. */
import type { APIRoute } from 'astro';
import { ogImage } from '../../lib/brand-images';

/** Doesn't depend on anything edited in the admin panel: built once. */
export const prerender = true;

export const GET: APIRoute = async () =>
  new Response(new Uint8Array(await ogImage()), { headers: { 'Content-Type': 'image/jpeg' } });
