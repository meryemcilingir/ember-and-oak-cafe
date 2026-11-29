/// <reference types="vitest/config" />
import { getViteConfig } from 'astro/config';

// Uses Astro's Vite setup so astro:* modules (astro:env, astro/zod…) resolve in tests.
export default getViteConfig({
  test: {
    include: ['tests/**/*.test.ts'],
    // Each test file gets its own throwaway database (see tests/store.test.ts).
    pool: 'forks',
  },
});
