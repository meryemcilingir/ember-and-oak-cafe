import { menu } from '../config/menu';
import type { MenuCategory, MenuItem } from '../types/config';
import { formatPrice } from './format';

export const categoryUrl = (c: MenuCategory) => `/menu/${c.id}`;

/** Featured items with their category, in menu order. */
export function featuredItems(limit = 4): { item: MenuItem; category: MenuCategory }[] {
  return menu.flatMap((category) => category.items.filter((i) => i.featured).map((item) => ({ item, category }))).slice(0, limit);
}

/** Price lines for display: [{ label?: '8 oz', text: '$5.00' }] */
export function priceLines(item: MenuItem): { label?: string; text: string }[] {
  return typeof item.price === 'number'
    ? [{ text: formatPrice(item.price) }]
    : item.price.map((p) => ({ label: p.label, text: formatPrice(p.price) }));
}
