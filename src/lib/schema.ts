/**
 * Structured data (schema.org JSON-LD) so search engines can show the café's hours, address,
 * price range and menu directly in results / Maps. Everything is derived from the config files.
 */
import { site } from '../config/site';
import { hours } from '../config/hours';
import { menu } from '../config/menu';
import { DAYS } from './hours';
import { categoryUrl } from './menu';
import { hasReservations } from './site';
import type { MenuCategory, MenuItem } from '../types/config';

const abs = (path: string) => new URL(path, site.url).href;
const SCHEMA_DAY = (d: string) => `https://schema.org/${d[0].toUpperCase()}${d.slice(1)}`;
const DIET: Record<string, string> = {
  vegan: 'https://schema.org/VeganDiet',
  vegetarian: 'https://schema.org/VegetarianDiet',
  'gluten-free': 'https://schema.org/GlutenFreeDiet',
};

export function businessSchema() {
  // Evaluated at build time: rebuild (or redeploy) to drop past holidays.
  const today = new Date().toISOString().slice(0, 10);
  return {
    '@context': 'https://schema.org',
    '@type': 'CafeOrCoffeeShop',
    '@id': abs('/#business'),
    name: site.name,
    description: site.description,
    slogan: site.tagline,
    url: abs('/'),
    logo: site.logo?.src ? abs(site.logo.src) : undefined,
    image: abs(site.ogImage),
    telephone: site.contact.phone || undefined,
    email: site.contact.email || undefined,
    priceRange: site.priceRange,
    currenciesAccepted: site.currency,
    servesCuisine: ['Coffee', 'Breakfast', 'Bakery'],
    hasMenu: abs('/menu'),
    acceptsReservations: hasReservations,
    address: {
      '@type': 'PostalAddress',
      streetAddress: site.address.street,
      addressLocality: site.address.city,
      addressRegion: site.address.region || undefined,
      postalCode: site.address.postalCode,
      addressCountry: site.address.country,
    },
    geo: { '@type': 'GeoCoordinates', latitude: site.geo.lat, longitude: site.geo.lng },
    openingHoursSpecification: DAYS.flatMap((d) =>
      hours.week[d].map((r) => ({ '@type': 'OpeningHoursSpecification', dayOfWeek: SCHEMA_DAY(d), opens: r.open, closes: r.close })),
    ),
    // Only upcoming exceptions; a closed day is expressed as opens = closes = 00:00.
    specialOpeningHoursSpecification: hours.exceptions
      .filter((e) => e.date >= today)
      .flatMap((e) =>
        e.closed || !e.ranges?.length
          ? [{ '@type': 'OpeningHoursSpecification', validFrom: e.date, validThrough: e.date, opens: '00:00', closes: '00:00' }]
          : e.ranges.map((r) => ({ '@type': 'OpeningHoursSpecification', validFrom: e.date, validThrough: e.date, opens: r.open, closes: r.close })),
      ),
    sameAs: site.social.map((s) => s.url),
  };
}

function offer(item: MenuItem) {
  if (typeof item.price === 'number') return { '@type': 'Offer', price: item.price.toFixed(2), priceCurrency: site.currency };
  return item.price.map((p) => ({ '@type': 'Offer', name: p.label, price: p.price.toFixed(2), priceCurrency: site.currency }));
}

function section(c: MenuCategory) {
  return {
    '@type': 'MenuSection',
    name: c.name,
    description: c.description,
    url: abs(categoryUrl(c)),
    hasMenuItem: c.items.map((item) => ({
      '@type': 'MenuItem',
      name: item.name,
      description: item.description,
      offers: offer(item),
      suitableForDiet: item.tags?.map((t) => DIET[t]).filter(Boolean),
    })),
  };
}

/** The whole menu (for /menu) or a single section (for /menu/[category]). */
export function menuSchema(only?: MenuCategory) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Menu',
    name: only ? `${site.name} — ${only.name}` : `${site.name} menu`,
    url: abs(only ? categoryUrl(only) : '/menu'),
    inLanguage: site.locale,
    provider: { '@id': abs('/#business') },
    hasMenuSection: (only ? [only] : menu).map(section),
  };
}

/** Serialises for a <script type="application/ld+json"> tag (drops undefined, escapes "<"). */
export const jsonLd = (data: unknown) => JSON.stringify(data).replace(/</g, '\\u003c');
