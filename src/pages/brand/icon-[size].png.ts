/** Home-screen icons generated from the logo: /brand/icon-180.png (iOS), 192 and 512 (Android / manifest). */
import type { APIRoute, GetStaticPaths } from 'astro';
import { iconPng } from '../../lib/brand-images';

/** Doesn't depend on anything edited in the admin panel: built once. */
export const prerender = true;

export const SIZES = [180, 192, 512] as const;
export const getStaticPaths: GetStaticPaths = () => SIZES.map((s) => ({ params: { size: String(s) } }));

export const GET: APIRoute = async ({ params }) =>
  new Response(new Uint8Array(await iconPng(Number(params.size))), { headers: { 'Content-Type': 'image/png' } });
