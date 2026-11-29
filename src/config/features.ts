/**
 * FEATURES — switch parts of the site on (true) or off (false).
 * Turning off `events` or `shop` removes the page, its navigation link and its sitemap entry.
 */
import type { FeaturesConfig } from '../types/config';

export const features: FeaturesConfig = {
  onlineOrdering: true, // "Order" buttons (needs at least one link in ordering.ts)
  reservations: true,   // "Reserve" buttons + booking section on Visit (see reservations.ts)
  events: true,         // /events page
  shop: true,           // /shop page
  whatsapp: false,      // floating WhatsApp button (needs site.contact.whatsapp)
  newsletter: true,     // newsletter sign-up on the home page (see integrations.ts)
  instagram: true,      // Instagram section on the home page
  cookieBanner: true,   // only appears if something actually sets cookies (e.g. Google Analytics)
  multilingual: false,  // language switcher (see content.ts)
  specials: true,       // "Today's specials" on the menu pages (see specials.ts)
};
