# 3D menu (archived)

The 3D model viewer / AR features were removed from the site on 2026-11-29.
Everything they used is kept here with its original folder structure, so it can be restored.

To bring it back:
1. Move each file back to the same path under the project root (e.g. `archive/3d/src/lib/ar.ts` → `src/lib/ar.ts`,
   `archive/3d/public/models` → `public/models`).
2. Re-add the components where they were used:
   - `<ModelPrefetch />` in `src/layouts/BaseLayout.astro` (after `<WhatsAppButton />`)
   - `<ModelTeaser />` on the home page (`src/pages/index.astro`)
   - `<MenuShowcase />` on `/menu` (`src/pages/menu/index.astro`)
   - `<ModelViewer model={c.model} image={c.image} name={c.name} priority />` on `src/pages/menu/[category].astro`
3. Restore the 3D model credits in `src/components/Footer.astro` (they read `src/config/models.ts`; the CC BY license requires them).

Raw models are still in `models-raw/`, and `npm run models` (scripts/optimize-models.mjs) still writes optimised copies to `public/models/`.
