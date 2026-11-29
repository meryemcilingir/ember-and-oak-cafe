import { site } from '../config/site';

/** Replaces {placeholders} in a content string. */
export function t(template: string, values: Record<string, string | number> = {}): string {
  return template.replace(/\{(\w+)\}/g, (_, k) => (k in values ? String(values[k]) : `{${k}}`));
}

const priceFormatter = new Intl.NumberFormat(site.locale, { style: 'currency', currency: site.currency });
/** 4.5 -> "$4.50" / "£4.50" / "4,50 €" depending on site.locale + site.currency. */
export const formatPrice = (amount: number) => priceFormatter.format(amount);

export function formatDate(iso: string, opts: Intl.DateTimeFormatOptions = { weekday: 'short', month: 'short', day: 'numeric' }) {
  return new Intl.DateTimeFormat(site.locale, { ...opts, timeZone: 'UTC' }).format(new Date(`${iso}T12:00:00Z`));
}

/** "Portland, OR 97214" (US style) — for UK/EU "London EC1V 9HX" leave region empty. */
export function cityLine() {
  const a = site.address;
  return [a.city, [a.region, a.postalCode].filter(Boolean).join(' ')].filter(Boolean).join(a.region ? ', ' : ' ');
}

export function fullAddress(sep = ', ') {
  return [site.address.street, cityLine()].join(sep);
}

export const directionsUrl = () =>
  `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${site.name}, ${fullAddress()}`)}`;

export const isExternal = (href: string) => /^https?:\/\//.test(href);

/** Escapes text and turns *word* into <em>word</em> for italic accents in headings (use with set:html). */
export function emphasis(text: string): string {
  const esc = text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  return esc.replace(/\*([^*]+)\*/g, '<em>$1</em>');
}
