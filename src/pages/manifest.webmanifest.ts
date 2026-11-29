/** Web app manifest: name, colours and icons when the site is added to a phone's home screen. */
import type { APIRoute } from 'astro';
import { site } from '../config/site';
import { theme } from '../config/theme';

/** Doesn't depend on anything edited in the admin panel: built once. */
export const prerender = true;

export const GET: APIRoute = () => {
  const bg = theme.colors.bg ?? (theme.name === 'rustic' ? '#f6efe4' : '#f7f6f3');
  return new Response(
    JSON.stringify({
      name: site.name,
      short_name: site.name,
      description: site.description,
      start_url: '/',
      display: 'standalone',
      background_color: bg,
      theme_color: bg,
      icons: [
        { src: '/brand/icon-192.png', sizes: '192x192', type: 'image/png' },
        { src: '/brand/icon-512.png', sizes: '512x512', type: 'image/png' },
        { src: site.favicon, sizes: 'any', type: 'image/svg+xml' },
      ],
    }),
    { headers: { 'Content-Type': 'application/manifest+json' } },
  );
};
