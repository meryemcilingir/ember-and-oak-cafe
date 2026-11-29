/**
 * What the admin panel shows for each section: fields, labels and help texts.
 * The generic editor (editor.ts) builds the forms from these definitions; the server validates with
 * lib/content-schema.ts. Both take their limits from lib/limits.ts, so the form's maxlength and
 * character counters always match what the server accepts.
 */
import { LIMITS } from '../lib/limits';

type Base = { key: string; label: string; help?: string };
export type Field =
  | (Base & { type: 'text' | 'textarea' | 'url'; max: number; placeholder?: string; wide?: boolean; required?: boolean; mono?: boolean })
  | (Base & { type: 'date' | 'time'; required?: boolean })
  | (Base & { type: 'checkbox' })
  | (Base & { type: 'select'; options: { value: string; label: string }[] })
  | (Base & { type: 'multi'; options: { value: string; label: string }[]; max?: number })
  | (Base & { type: 'photo'; required?: boolean })
  | (Base & { type: 'price' })
  | (Base & { type: 'ranges'; max: number })
  | (Base & { type: 'group'; fields: Field[] })
  | (Base & {
      type: 'list';
      fields: Field[];
      /** Field shown as the card title. */
      titleKey: string;
      /** Shown next to the title. */
      summary?: 'price' | 'date';
      itemLabel: string;
      /** New, empty item. */
      blank: Record<string, unknown>;
      /** Most items allowed (the "Add" button disappears at the limit). */
      max: number;
      /** Start with cards closed (long lists). */
      collapsed?: boolean;
      searchable?: boolean;
    });

export const DAY_OPTIONS = [
  { value: 'monday', label: 'Monday' },
  { value: 'tuesday', label: 'Tuesday' },
  { value: 'wednesday', label: 'Wednesday' },
  { value: 'thursday', label: 'Thursday' },
  { value: 'friday', label: 'Friday' },
  { value: 'saturday', label: 'Saturday' },
  { value: 'sunday', label: 'Sunday' },
];

const TAGS: Field = {
  type: 'multi',
  key: 'tags',
  label: 'Dietary tags',
  max: LIMITS.tags,
  options: [
    { value: 'vegan', label: 'Vegan' },
    { value: 'vegetarian', label: 'Vegetarian' },
    { value: 'gluten-free', label: 'Gluten-free' },
    { value: 'dairy-free', label: 'Dairy-free' },
    { value: 'contains-nuts', label: 'Contains nuts' },
  ],
};

const ITEM_FIELDS: Field[] = [
  { type: 'text', key: 'name', label: 'Name', max: LIMITS.name, required: true },
  { type: 'price', key: 'price', label: 'Price', help: 'One price, or several sizes (e.g. 8 oz / 12 oz).' },
  { type: 'textarea', key: 'description', label: 'Description', max: LIMITS.description, wide: true },
  { type: 'photo', key: 'image', label: 'Photo', help: 'Dishes with a photo are shown as big cards on the menu.' },
  TAGS,
  { type: 'checkbox', key: 'hidden', label: 'Hide from the menu (sold out / out of season)' },
  { type: 'checkbox', key: 'featured', label: 'Show in "Favorites" on the home page' },
  { type: 'checkbox', key: 'new', label: 'Show a "New" badge' },
];

export interface SectionForm {
  title: string;
  intro: string;
  /** The whole section is either a list (menu, events…) or an object (hours, wifi). */
  root: Field;
}

export const FORMS: Record<string, SectionForm> = {
  menu: {
    title: 'Menu & prices',
    intro: 'Edit sections and dishes. Click a dish to open it. Changes go live on the site as soon as you save.',
    root: {
      type: 'list', key: 'value', label: 'Menu sections', itemLabel: 'section', titleKey: 'name', collapsed: true, max: LIMITS.categories,
      blank: { id: '', name: '', description: '', model: null, image: 'menuCoffee', items: [] },
      fields: [
        { type: 'text', key: 'name', label: 'Section name', max: LIMITS.name, required: true },
        { type: 'text', key: 'id', label: 'Web address', max: LIMITS.categoryId, required: true, mono: true, help: 'The page address: /menu/… — lowercase letters, numbers and dashes, e.g. "hot-drinks". Filled in from the name.' },
        { type: 'textarea', key: 'description', label: 'Description', max: LIMITS.description, wide: true },
        { type: 'text', key: 'note', label: 'Note (optional)', max: LIMITS.note, wide: true, help: 'Small print under the section, e.g. "Oat milk at no extra charge."' },
        { type: 'photo', key: 'image', label: 'Section photo', required: true },
        {
          type: 'list', key: 'items', label: 'Dishes', itemLabel: 'dish', titleKey: 'name', summary: 'price', collapsed: true, searchable: true, max: LIMITS.itemsPerCategory,
          blank: { name: '', description: '', price: 0, tags: [] },
          fields: ITEM_FIELDS,
        },
      ],
    },
  },

  specials: {
    title: "Today's specials",
    intro: 'Dishes shown above the menu only on certain days or between two dates. Leave the days empty to show it every day.',
    root: {
      type: 'list', key: 'value', label: 'Specials', itemLabel: 'special', titleKey: 'name', summary: 'price', max: LIMITS.specials,
      blank: { name: '', description: '', price: 0, days: [] },
      fields: [
        { type: 'text', key: 'name', label: 'Name', max: LIMITS.name, required: true },
        { type: 'price', key: 'price', label: 'Price' },
        { type: 'textarea', key: 'description', label: 'Description', max: LIMITS.description, wide: true },
        { type: 'multi', key: 'days', label: 'Which days', options: DAY_OPTIONS, help: 'Leave empty for every day.' },
        { type: 'date', key: 'from', label: 'From (optional)' },
        { type: 'date', key: 'until', label: 'Until (optional)' },
        { type: 'photo', key: 'image', label: 'Photo' },
        TAGS,
      ],
    },
  },

  hours: {
    title: 'Opening hours',
    intro: 'Weekly hours, plus holidays and days with different hours. Use 24-hour times. A day with no time range shows as closed.',
    root: {
      type: 'group', key: 'value', label: '',
      fields: [
        {
          type: 'group', key: 'week', label: 'Weekly hours',
          fields: DAY_OPTIONS.map((d) => ({ type: 'ranges' as const, key: d.value, label: d.label, max: LIMITS.rangesPerDay })),
        },
        {
          type: 'list', key: 'exceptions', label: 'Special days', itemLabel: 'special day', titleKey: 'label', summary: 'date', max: LIMITS.exceptions,
          help: 'Holidays, or days open with different hours. Past dates are ignored automatically.',
          blank: { date: '', label: '', closed: true },
          fields: [
            { type: 'date', key: 'date', label: 'Date', required: true },
            { type: 'text', key: 'label', label: 'Name', max: LIMITS.label, placeholder: "e.g. New Year's Day" },
            { type: 'checkbox', key: 'closed', label: 'Closed all day' },
            { type: 'ranges', key: 'ranges', label: 'Hours (if open)', max: LIMITS.rangesPerDay },
          ],
        },
        { type: 'textarea', key: 'note', label: 'Note under the hours', max: LIMITS.note, wide: true },
      ],
    },
  },

  events: {
    title: 'Events',
    intro: "Past events disappear from the site automatically — there's no need to delete them.",
    root: {
      type: 'list', key: 'value', label: 'Events', itemLabel: 'event', titleKey: 'title', summary: 'date', max: LIMITS.events,
      blank: { title: '', date: '', start: '10:00', description: '' },
      fields: [
        { type: 'text', key: 'title', label: 'Title', max: LIMITS.name, required: true },
        { type: 'date', key: 'date', label: 'Date', required: true },
        { type: 'time', key: 'start', label: 'Starts', required: true },
        { type: 'time', key: 'end', label: 'Ends (optional)' },
        { type: 'textarea', key: 'description', label: 'Description', max: LIMITS.eventDescription, wide: true },
        { type: 'text', key: 'price', label: 'Price', max: LIMITS.label, placeholder: 'e.g. Free, $35 per person' },
        { type: 'photo', key: 'image', label: 'Photo' },
        { type: 'url', key: 'link', label: 'Booking link (optional)', max: LIMITS.url, placeholder: 'https://…' },
        { type: 'text', key: 'linkLabel', label: 'Button text', max: LIMITS.label, placeholder: 'e.g. Book a seat' },
      ],
    },
  },

  wifi: {
    title: 'Wi-Fi',
    intro: 'Guest network details are never shown on the website. Save, then print the table card with a QR code that joins the network.',
    root: {
      type: 'group', key: 'value', label: '',
      fields: [
        { type: 'text', key: 'network', label: 'Network name (SSID)', max: LIMITS.wifiNetwork, required: true, mono: true },
        { type: 'text', key: 'password', label: 'Password', max: LIMITS.wifiPasswordMax, mono: true, help: `WPA passwords are ${LIMITS.wifiPasswordMin}–${LIMITS.wifiPasswordMax} characters, standard keyboard characters only.` },
        {
          type: 'select', key: 'security', label: 'Security',
          help: 'WPA for almost every router. Choose "Open" for a network without a password.',
          options: [
            { value: 'WPA', label: 'WPA / WPA2 / WPA3' },
            { value: 'WEP', label: 'WEP (old routers)' },
            { value: 'nopass', label: 'Open (no password)' },
          ],
        },
        { type: 'text', key: 'note', label: 'Note on the card (optional)', max: LIMITS.wifiNote, placeholder: 'e.g. Laptop seats are by the window', wide: true },
      ],
    },
  },
};
