/**
 * Values derived from the config files (which buttons/pages exist, etc.).
 * Components read from here so the rules live in one place.
 */
import { content } from '../config/content';
import { features } from '../config/features';
import { ordering } from '../config/ordering';
import { reservations } from '../config/reservations';
import type { FeaturesConfig, OrderProviderId, SocialNetwork } from '../types/config';

export const ORDER_PROVIDER_LABELS: Record<OrderProviderId, string> = {
  square: 'Pickup (Square)',
  toast: 'Toast',
  ubereats: 'Uber Eats',
  doordash: 'DoorDash',
  grubhub: 'Grubhub',
  deliveroo: 'Deliveroo',
  justeat: 'Just Eat',
  wolt: 'Wolt',
  lieferando: 'Lieferando',
};

export interface LinkItem { label: string; href: string; id?: string }

export const orderLinks: LinkItem[] = features.onlineOrdering
  ? [
      ...(Object.entries(ordering.providers) as [OrderProviderId, string | undefined][])
        .filter(([, url]) => !!url)
        .map(([id, url]) => ({ id, label: ORDER_PROVIDER_LABELS[id], href: url! })),
      ...ordering.custom.map((c) => ({ label: c.label, href: c.url })),
    ]
  : [];

/** Where "Reserve" points: external booking site, or the form on the Visit page. */
export const reserveHref: string | null = !features.reservations
  ? null
  : reservations.mode === 'link'
    ? reservations.link.url || null
    : '/visit#reserve';

export const hasOrdering = orderLinks.length > 0;
export const hasReservations = reserveHref !== null;

/** The highlighted header button. */
export const primaryCta: 'order' | 'reserve' | null = (() => {
  const want = content.header.cta;
  if (want === 'order' && hasOrdering) return 'order';
  if (want === 'reserve' && hasReservations) return 'reserve';
  if (hasOrdering) return 'order';
  if (hasReservations) return 'reserve';
  return null;
})();

export const navItems: LinkItem[] = content.nav
  .filter((n) => !('feature' in n) || !n.feature || features[n.feature as keyof FeaturesConfig])
  .map(({ label, href }) => ({ label, href }));

export const isActive = (href: string, path: string) =>
  href === '/' ? path === '/' : path === href || path.startsWith(`${href}/`);

export const SOCIAL_LABELS: Record<SocialNetwork, string> = {
  instagram: 'Instagram',
  facebook: 'Facebook',
  tiktok: 'TikTok',
  x: 'X (Twitter)',
  youtube: 'YouTube',
  pinterest: 'Pinterest',
  yelp: 'Yelp',
  tripadvisor: 'Tripadvisor',
  google: 'Google',
};
