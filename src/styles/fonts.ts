/**
 * Self-hosted fonts (no Google Fonts requests → faster and GDPR-friendly).
 * Browsers only download the fonts the active theme actually uses.
 *
 * To add a font: `npm i @fontsource-variable/<name>`, import its CSS and latin file below,
 * then use its family name in src/config/theme.ts.
 */
import '@fontsource-variable/fraunces/opsz.css';
import '@fontsource-variable/fraunces/opsz-italic.css';
import '@fontsource-variable/dm-sans';
import '@fontsource-variable/inter';
import '@fontsource-variable/inter-tight';

import fraunces from '@fontsource-variable/fraunces/files/fraunces-latin-opsz-normal.woff2?url';
import dmSans from '@fontsource-variable/dm-sans/files/dm-sans-latin-wght-normal.woff2?url';
import inter from '@fontsource-variable/inter/files/inter-latin-wght-normal.woff2?url';
import interTight from '@fontsource-variable/inter-tight/files/inter-tight-latin-wght-normal.woff2?url';

/** Family name -> latin file (preloaded for the active theme). */
export const FONTS: Record<string, { file: string; fallback: string }> = {
  'Fraunces Variable': { file: fraunces, fallback: 'Georgia, "Times New Roman", serif' },
  'DM Sans Variable': { file: dmSans, fallback: 'system-ui, -apple-system, "Segoe UI", sans-serif' },
  'Inter Variable': { file: inter, fallback: 'system-ui, -apple-system, "Segoe UI", sans-serif' },
  'Inter Tight Variable': { file: interTight, fallback: 'system-ui, -apple-system, "Segoe UI", sans-serif' },
};

/** Default fonts per theme (overridable in theme.ts). */
export const THEME_FONTS = {
  rustic: { heading: 'Fraunces Variable', body: 'DM Sans Variable' },
  modern: { heading: 'Inter Tight Variable', body: 'Inter Variable' },
} as const;
