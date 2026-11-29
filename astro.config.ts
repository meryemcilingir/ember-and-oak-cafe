import { defineConfig, envField } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import node from '@astrojs/node';
import { existsSync } from 'node:fs';
import { site } from './src/config/site';
import { features } from './src/config/features';
import { defaultMenu } from './src/config/menu';

/**
 * Optional pages live in src/optional-pages/ and are only built when their feature is on,
 * so a switched-off page has no URL, no nav link and no sitemap entry.
 */
const optionalPages = [
  { feature: features.events, pattern: '/events', entrypoint: './src/optional-pages/events.astro' },
  { feature: features.shop, pattern: '/shop', entrypoint: './src/optional-pages/shop.astro' },
];

export default defineConfig({
  site: site.url,
  // Pages are rendered on request so changes made in the admin panel (/admin) show up immediately.
  output: 'server',
  adapter: node({ mode: 'standalone' }),
  trailingSlash: 'ignore',
  env: {
    schema: {
      /** libSQL database: "file:data/cafe.db" (default) or a Turso URL "libsql://…". */
      DATABASE_URL: envField.string({ context: 'server', access: 'secret', optional: true }),
      DATABASE_AUTH_TOKEN: envField.string({ context: 'server', access: 'secret', optional: true }),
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
      customPages: defaultMenu.map((c) => new URL(`/menu/${c.id}`, site.url).href),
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
