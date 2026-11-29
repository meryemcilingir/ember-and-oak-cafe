/**
 * SITE — the café's identity and contact details.
 * Everything here is used across the whole site (header, footer, SEO, map, prices).
 */
import type { SiteConfig } from '../types/config';

export const site: SiteConfig = {
  name: 'Ember & Oak',
  tagline: 'Slow coffee, warm bakes, good company.',
  description:
    'Ember & Oak is a neighborhood coffee house in Portland serving small-batch roasts, scratch-made breakfast and wood-fired bakes.',
  // The real address comes from the deployment (SITE_URL or the Vercel production URL, see astro.config.ts).
  url: ((import.meta.env?.SITE as string | undefined) ?? 'https://emberandoak.example').replace(/\/$/, ''),

  logo: {
    src: '/brand/logo.svg', // put the logo in /public/brand/ — or set to null for a text logo
    showName: true,
    subtitle: 'Café',
    width: 34,
    height: 40,
  },
  favicon: '/brand/favicon.svg',
  ogImage: '/brand/og-image.jpg',

  contact: {
    phone: '+15035550142',
    phoneDisplay: '(503) 555-0142',
    email: 'hello@emberandoak.example',
    whatsapp: '15035550142',
  },

  address: {
    street: '1847 SE Alder Street',
    city: 'Portland',
    region: 'OR',
    postalCode: '97214',
    country: 'US',
  },
  geo: { lat: 45.5186, lng: -122.6476 },

  social: [
    { network: 'instagram', url: 'https://www.instagram.com/', handle: '@emberandoak' },
    { network: 'facebook', url: 'https://www.facebook.com/' },
    { network: 'tiktok', url: 'https://www.tiktok.com/' },
  ],

  locale: 'en-US',
  currency: 'USD',
  timeFormat: '12h',
  timeZone: 'America/Los_Angeles',
  priceRange: '$$',

  credit: { label: 'Site by', name: 'Your Studio', url: 'https://example.com' },
};
