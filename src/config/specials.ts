/**
 * SPECIALS — dishes of the day, of the week or of the season.
 * Shown at the top of /menu and /menu/list, only on the days they apply (if features.specials is on).
 *
 *   days        weekly: ['saturday', 'sunday'] — leave it out for every day
 *   from/until  a date range, "YYYY-MM-DD", both ends included — e.g. a seasonal drink
 *
 * The date is checked in the visitor's browser, in the café's time zone (site.timeZone),
 * so the right special shows up without rebuilding the site. If nothing applies today, the section is hidden.
 */
import type { SpecialItem } from '../types/config';

export const defaultSpecials: SpecialItem[] = [
  {
    name: 'Brown Butter Cinnamon Roll',
    description: 'Monday and Tuesday only: laminated dough, brown butter, cinnamon sugar and a cream cheese glaze. Out of the oven at 8.',
    price: 5.25,
    tags: ['vegetarian'],
    image: 'cinnamonRoll',
    days: ['monday', 'tuesday'],
  },
  {
    name: 'Smoked Salmon & Dill Toast',
    description: 'Seeded sourdough, whipped dill cream cheese, smoked salmon, capers and pickled shallot.',
    price: 14.5,
    image: 'salmonToast',
    days: ['wednesday', 'thursday'],
  },
  {
    name: 'Lavender Honey Latte',
    description: 'Our Friday treat: double espresso, house lavender syrup, local honey and steamed milk.',
    price: [{ label: '12 oz', price: 6.5 }, { label: '16 oz', price: 7.25 }],
    tags: ['vegetarian', 'gluten-free'],
    image: 'latte',
    days: ['friday'],
  },
  {
    name: 'Weekend French Toast Stack',
    description: 'Three slices of brioche, mascarpone, roasted pears, candied pecans and maple.',
    price: 15,
    tags: ['vegetarian', 'contains-nuts'],
    image: 'frenchToast',
    days: ['saturday', 'sunday'],
  },
  {
    name: 'Pumpkin Spice Oat Latte',
    description: 'Seasonal: espresso, oat milk and our own pumpkin spice syrup made with real pumpkin.',
    price: [{ label: '12 oz', price: 6.25 }, { label: '16 oz', price: 6.95 }],
    tags: ['vegan', 'dairy-free'],
    image: 'caramelLatte',
    from: '2026-09-15',
    until: '2026-12-15',
  },
];

/**
 * The live value used by the site. It starts as the default above and is replaced on every request
 * with the version saved in the admin panel (/admin) — see src/lib/store.ts.
 */
export let specials: SpecialItem[] = defaultSpecials;
export function setSpecials(value: SpecialItem[]) { specials = value; }
