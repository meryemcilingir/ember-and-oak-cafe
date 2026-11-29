/**
 * THEME — change `name` to switch the whole look of the site.
 *   'rustic' : warm cream & coffee tones, terracotta accent, serif headings, paper grain
 *   'modern' : off-white & black, one bright accent, geometric sans, sharp minimal layout
 *
 * `colors` and `fonts` are optional fine-tuning on top of the chosen theme.
 * Leave them empty ({}) to use the theme exactly as designed.
 */
import type { ThemeConfig } from '../types/config';

export const theme: ThemeConfig = {
  name: 'rustic',
  colors: {
    // accent: '#b4532a',
  },
  fonts: {
    // heading: 'Fraunces Variable',  // available fonts: see src/styles/fonts.ts
    // body: 'DM Sans Variable',
  },
};
