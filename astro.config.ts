import { defineConfig, envField } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import node from '@astrojs/node';
import vercel from '@astrojs/vercel';
import { existsSync } from 'node:fs';
import { site } from './src/config/site';
import { features } from './src/config/features';
import { defaultMenu } from './src/config/menu';

/**
 * Optional pages live in src/optional-pages/ and are only built when their feature is on,
 * so a switched-off page has no URL, no nav link and no sitemap entry.
 */
/**
 * Where the site runs:
 *  - on Vercel (the VERCEL env var is set during Vercel builds) → serverless functions + Vercel image CDN
 *  - anywhere else → a standalone Node server (`npm start`)
 */
const onVercel = !!process.env.VERCEL;

/**
 * Public address used for canonical links, the sitemap and social-share images:
 * SITE_URL if set (your own domain), else the Vercel production address, else the placeholder in site.ts.
 */
const siteUrl =
  process.env.SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : site.url);

const optionalPages = [
  { feature: features.events, pattern: '/events', entrypoint: './src/optional-pages/events.astro' },
  { feature: features.shop, pattern: '/shop', entrypoint: './src/optional-pages/shop.astro' },
];

export default defineConfig({
  site: siteUrl,
  // Pages are rendered on request so changes made in the admin panel (/admin) show up immediately.
  output: 'server',
  adapter: onVercel
    ? vercel({
        imageService: true,
        // Vercel's image CDN only serves widths listed here; any other requested width is dropped.
        // Keep in sync with the `widths` used by <Photo> across the site.
        imagesConfig: {
          sizes: [128, 160, 240, 280, 320, 360, 400, 480, 520, 560, 600, 640, 720, 760, 800, 900, 960, 1000, 1100, 1200, 1280, 1600, 2000],
          formats: ['image/avif', 'image/webp'],
        },
      })
    : node({ mode: 'standalone' }),
  trailingSlash: 'ignore',
  env: {
    schema: {
      /** libSQL database: "file:data/cafe.db" (default) or a Turso URL "libsql://…". */
      DATABASE_URL: envField.string({ context: 'server', access: 'secret', optional: true }),
      DATABASE_AUTH_TOKEN: envField.string({ context: 'server', access: 'secret', optional: true }),
      /** Set automatically by the Turso integration on Vercel; used when DATABASE_URL is not set. */
      TURSO_DATABASE_URL: envField.string({ context: 'server', access: 'secret', optional: true }),
      TURSO_AUTH_TOKEN: envField.string({ context: 'server', access: 'secret', optional: true }),
      /**
       * First password for /admin. Once the owner sets their own password in the panel
       * (Admin → Password), this one stops working — unless ADMIN_PASSWORD_RESET is on.
       */
      ADMIN_PASSWORD: envField.string({ context: 'server', access: 'secret', optional: true }),
      /** Recovery for a forgotten password: set to true, sign in with ADMIN_PASSWORD, then remove it again. */
      ADMIN_PASSWORD_RESET: envField.boolean({ context: 'server', access: 'secret', optional: true, default: false }),
      /** Long random string that signs the admin session cookie (32+ characters). */
      SESSION_SECRET: envField.string({ context: 'server', access: 'secret', optional: true }),
    },
  },
  integrations: [
    sitemap({
      filter: (page) => !page.includes('/404') && !page.includes('/admin'),
      // Menu sections are rendered on request, so list them explicitly.
      customPages: defaultMenu.map((c) => new URL(`/menu/${c.id}`, siteUrl).href),
    }),
    {
      name: 'optional-pages',
      hooks: {
        'astro:config:setup': ({ injectRoute }) => {
          for (const p of optionalPages) {
            if (p.feature && existsSync(new URL(p.entrypoint, import.meta.url))) {
              injectRoute({ pattern: p.pattern, entrypoint: p.entrypoint });
            }
          }
        },
      },
    },
  ],
  image: {
    // Remote photos (Unsplash placeholders) are downloaded and optimised on the server.
    domains: ['images.unsplash.com'],
  },
  prefetch: { prefetchAll: false, defaultStrategy: 'hover' },
});
