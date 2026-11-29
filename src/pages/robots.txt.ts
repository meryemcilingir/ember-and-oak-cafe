import type { APIRoute } from 'astro';
import { site } from '../config/site';

/** Doesn't depend on anything edited in the admin panel: built once. */
export const prerender = true;

export const GET: APIRoute = () =>
  new Response(`User-agent: *\nAllow: /\nDisallow: /admin\n\nSitemap: ${new URL('/sitemap-index.xml', site.url).href}\n`, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
