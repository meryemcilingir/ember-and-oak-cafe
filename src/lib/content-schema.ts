/**
 * Validation for everything the admin panel can save.
 * The server rejects anything that doesn't match, so a mistake in the panel can never break the public
 * site or bloat the database. All limits come from lib/limits.ts.
 *
 * Every string is normalised before it is checked: Unicode NFC, invisible/control characters removed,
 * whitespace collapsed (single-line fields) or tidied (multi-line fields), then trimmed.
 */
import { z } from 'astro/zod';
import { photos } from '../config/photos';
import { DAYS } from './hours';
import { LIMITS, RESERVED_CATEGORY_IDS } from './limits';

/* ====================================================================== */
/*  Building blocks                                                       */
/* ====================================================================== */

// C0/C1 controls (except tab/newline), zero-width characters, bidi overrides, BOM, line/paragraph separators.
const INVISIBLE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F\u200B-\u200F\u202A-\u202E\u2060-\u2064\u2066-\u2069\u2028\u2029\uFEFF]/g;

export function cleanText(input: string, multiline = false): string {
  let s = input.normalize('NFC').replace(INVISIBLE, '');
  s = multiline
    ? s.replace(/\r\n?/g, '\n').replace(/\t/g, ' ').replace(/[  ]+\n/g, '\n').replace(/\n{3,}/g, '\n\n')
    : s.replace(/\s+/g, ' ');
  return s.trim();
}

/** Hard cap on raw input before cleaning, so a huge string is rejected cheaply. */
const raw = (max: number) => z.string().max(max * 4 + 100, `Too long (max ${max} characters)`);

const tooLong = (max: number) => `Too long — ${max} characters max`;

/** Required single-line text. */
const line = (max: number, multiline = false) =>
  raw(max).transform((s) => cleanText(s, multiline)).pipe(z.string().min(1, 'Required').max(max, tooLong(max)));

/** Optional text: empty becomes undefined (not stored). */
const optional = (max: number, multiline = false) =>
  raw(max).optional()
    .transform((s) => (s === undefined ? '' : cleanText(s, multiline)))
    .pipe(z.string().max(max, tooLong(max)))
    .transform((s) => s || undefined);

/** Text that may be empty but is always stored (e.g. descriptions). */
const text = (max: number, multiline = true) =>
  raw(max).transform((s) => cleanText(s, multiline)).pipe(z.string().max(max, tooLong(max)));

const isRealDate = (v: string) => {
  const d = new Date(`${v}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v && d.getUTCFullYear() >= 2000 && d.getUTCFullYear() <= 2100;
};
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Pick a date').refine(isRealDate, 'Not a real date');
const optionalDate = z.union([date, z.literal('')]).optional().transform((v) => v || undefined);
const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Use a 24-hour time, e.g. 08:30');
const minutes = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));

const photoKey = z.string().max(100).refine((k) => Object.hasOwn(photos, k), 'Pick a photo from the list');
const optionalPhoto = z.union([photoKey, z.literal('')]).optional().transform((v) => v || undefined);

/** Only real web links: blocks javascript:, data: and other schemes that could run code on the site. */
const safeUrl = raw(LIMITS.url)
  .transform((s) => cleanText(s))
  .pipe(z.string().max(LIMITS.url, tooLong(LIMITS.url)))
  .refine((v) => {
    if (!v) return true;
    try {
      const u = new URL(v);
      return (u.protocol === 'https:' || u.protocol === 'http:') && !!u.hostname && !u.username && !u.password;
    } catch {
      return false;
    }
  }, 'Must be a web link starting with https://')
  .optional()
  .transform((v) => v || undefined);

const unique = <T,>(list: T[]) => [...new Set(list)];

const dietTag = z.enum(['vegan', 'vegetarian', 'gluten-free', 'dairy-free', 'contains-nuts']);
const tags = z.array(dietTag).max(LIMITS.tags).optional().transform((v) => (v?.length ? unique(v) : undefined));
const dayKey = z.enum(DAYS as [string, ...string[]]);

const money = z
  .number('Enter a price') // rejects NaN and ±Infinity
  .min(0, "Price can't be negative")
  .max(LIMITS.priceMax, `Price can't be more than ${LIMITS.priceMax}`)
  .transform((n) => Math.round(n * 100) / 100);

const price = z.union([
  money,
  z
    .array(z.object({ label: line(LIMITS.sizeLabel), price: money }))
    .min(1, 'Add at least one size')
    .max(LIMITS.sizes, `${LIMITS.sizes} sizes max`)
    .superRefine((sizes, ctx) => {
      const seen = new Set<string>();
      sizes.forEach((s, i) => {
        const k = s.label.toLowerCase();
        if (seen.has(k)) ctx.addIssue({ code: 'custom', message: 'Two sizes have the same name', path: [i, 'label'] });
        seen.add(k);
      });
    }),
]);

/** Opening ranges for one day: valid times, closing after opening, no overlaps; stored sorted. */
const ranges = z
  .array(z.object({ open: time, close: time }))
  .max(LIMITS.rangesPerDay, `${LIMITS.rangesPerDay} time ranges max`)
  .transform((list) => [...list].sort((a, b) => minutes(a.open) - minutes(b.open)))
  .superRefine((list, ctx) => {
    list.forEach((r, i) => {
      if (minutes(r.close) <= minutes(r.open)) ctx.addIssue({ code: 'custom', message: 'Closing time must be after opening time', path: [i, 'close'] });
      if (i > 0 && minutes(r.open) < minutes(list[i - 1].close)) ctx.addIssue({ code: 'custom', message: 'Time ranges overlap', path: [i, 'open'] });
    });
  });

/* ====================================================================== */
/*  Sections                                                              */
/* ====================================================================== */

const menuItem = z.object({
  name: line(LIMITS.name),
  description: text(LIMITS.description),
  price,
  tags,
  image: optionalPhoto,
  featured: z.boolean().optional().transform((v) => v || undefined),
  new: z.boolean().optional().transform((v) => v || undefined),
  hidden: z.boolean().optional().transform((v) => v || undefined),
});

const category = z.object({
  id: z
    .string()
    .max(LIMITS.categoryId, tooLong(LIMITS.categoryId))
    .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'Lowercase letters, numbers and dashes only, e.g. "hot-drinks"')
    .refine((id) => !(RESERVED_CATEGORY_IDS as readonly string[]).includes(id), 'This address is used by another page — pick another'),
  name: line(LIMITS.name),
  description: text(LIMITS.description),
  model: z.string().max(40).nullable().optional().transform((v) => (v ?? null) as never),
  image: photoKey,
  note: optional(LIMITS.note),
  items: z.array(menuItem).max(LIMITS.itemsPerCategory, `${LIMITS.itemsPerCategory} items per section max`),
});

export const menuSchema = z
  .array(category)
  .min(1, 'The menu needs at least one section')
  .max(LIMITS.categories, `${LIMITS.categories} sections max`)
  .superRefine((cats, ctx) => {
    const seen = new Set<string>();
    cats.forEach((c, i) => {
      if (seen.has(c.id)) ctx.addIssue({ code: 'custom', message: 'Two sections have the same address', path: [i, 'id'] });
      seen.add(c.id);
    });
  });

export const specialsSchema = z
  .array(
    z
      .object({
        name: line(LIMITS.name),
        description: text(LIMITS.description),
        price,
        tags,
        image: optionalPhoto,
        days: z.array(dayKey).max(7).optional().transform((v) => (v?.length ? DAYS.filter((d) => v.includes(d)) : undefined)),
        from: optionalDate,
        until: optionalDate,
      })
      .superRefine((s, ctx) => {
        if (s.from && s.until && s.until < s.from) ctx.addIssue({ code: 'custom', message: 'End date is before the start date', path: ['until'] });
      }),
  )
  .max(LIMITS.specials, `${LIMITS.specials} specials max`);

export const hoursSchema = z.object({
  week: z.object(Object.fromEntries(DAYS.map((d) => [d, ranges])) as Record<(typeof DAYS)[number], typeof ranges>),
  exceptions: z
    .array(
      z
        .object({
          date,
          label: optional(LIMITS.label),
          closed: z.boolean().optional(),
          ranges: ranges.optional(),
        })
        .superRefine((e, ctx) => {
          if (!e.closed && !e.ranges?.length) ctx.addIssue({ code: 'custom', message: 'Add opening hours, or tick "Closed all day"', path: ['ranges'] });
        })
        // A closed day doesn't need hours: drop them so the data stays unambiguous.
        .transform((e) => (e.closed ? { date: e.date, label: e.label, closed: true } : { date: e.date, label: e.label, ranges: e.ranges })),
    )
    .max(LIMITS.exceptions, `${LIMITS.exceptions} special days max`)
    .superRefine((list, ctx) => {
      const seen = new Set<string>();
      list.forEach((e, i) => {
        if (seen.has(e.date)) ctx.addIssue({ code: 'custom', message: 'This date is listed twice', path: [i, 'date'] });
        seen.add(e.date);
      });
    })
    .transform((list) => [...list].sort((a, b) => a.date.localeCompare(b.date)))
    .optional(),
  note: optional(LIMITS.note, true),
});

export const eventsSchema = z
  .array(
    z
      .object({
        title: line(LIMITS.name),
        date,
        start: time,
        end: z.union([time, z.literal('')]).optional().transform((v) => v || undefined),
        description: text(LIMITS.eventDescription),
        price: optional(LIMITS.label),
        image: optionalPhoto,
        link: safeUrl,
        linkLabel: optional(LIMITS.label),
      })
      .superRefine((e, ctx) => {
        if (e.end && minutes(e.end) <= minutes(e.start)) ctx.addIssue({ code: 'custom', message: 'End time must be after the start time', path: ['end'] });
      })
      // A button label without a link would show a dead button.
      .transform((e) => (e.link ? e : { ...e, linkLabel: undefined })),
  )
  .max(LIMITS.events, `${LIMITS.events} events max`);

const utf8Bytes = (s: string) => new TextEncoder().encode(s).length;

export const wifiSchema = z
  .object({
    network: line(LIMITS.wifiNetwork).refine((s) => utf8Bytes(s) <= LIMITS.wifiNetwork, `Network names can be ${LIMITS.wifiNetwork} bytes at most (fewer with accents/emoji)`),
    // Not cleaned like other text: spaces and symbols inside a password are significant.
    password: z.string().max(LIMITS.wifiPasswordMax, `Passwords can be ${LIMITS.wifiPasswordMax} characters at most`),
    security: z.enum(['WPA', 'WEP', 'nopass']),
    note: optional(LIMITS.wifiNote),
  })
  .superRefine((w, ctx) => {
    // An empty password means "not set up yet" (the table card can't be printed until it is).
    if (!w.password) return;
    if (w.security === 'WPA') {
      if (w.password.length < LIMITS.wifiPasswordMin) ctx.addIssue({ code: 'custom', message: `WPA passwords are at least ${LIMITS.wifiPasswordMin} characters`, path: ['password'] });
      else if (!/^[\x20-\x7E]+$/.test(w.password)) ctx.addIssue({ code: 'custom', message: 'WPA passwords can only use standard keyboard characters (no accents or emoji)', path: ['password'] });
    }
    if (w.security === 'WEP' && !/^([\x20-\x7E]{5}|[\x20-\x7E]{13}|[0-9a-fA-F]{10}|[0-9a-fA-F]{26})$/.test(w.password)) {
      ctx.addIssue({ code: 'custom', message: 'WEP keys are 5 or 13 characters (or 10 / 26 hex digits)', path: ['password'] });
    }
  })
  .transform((w) => (w.security === 'nopass' ? { ...w, password: '' } : w));

export const SCHEMAS = {
  menu: menuSchema,
  specials: specialsSchema,
  hours: hoursSchema,
  events: eventsSchema,
  wifi: wifiSchema,
} as const;

export type SectionKey = keyof typeof SCHEMAS;
export const SECTION_KEYS = Object.keys(SCHEMAS) as SectionKey[];
export const isSectionKey = (k: string): k is SectionKey => Object.hasOwn(SCHEMAS, k);

export interface ValidationIssue { path: string; message: string }
export type Validated<K extends SectionKey> = { ok: true; data: z.output<(typeof SCHEMAS)[K]>; json: string } | { ok: false; errors: ValidationIssue[] };

/** Validates a section and checks its stored size. Returns the cleaned data and its JSON. */
export function validateSection<K extends SectionKey>(key: K, input: unknown): Validated<K> {
  const parsed = SCHEMAS[key].safeParse(input);
  if (!parsed.success) {
    return { ok: false, errors: parsed.error.issues.slice(0, 25).map((i) => ({ path: i.path.join('.'), message: i.message })) };
  }
  const json = JSON.stringify(parsed.data);
  const bytes = utf8Bytes(json);
  if (bytes > LIMITS.sectionBytes) {
    return { ok: false, errors: [{ path: '', message: `Too much content: ${Math.ceil(bytes / 1024)} KB (max ${LIMITS.sectionBytes / 1024} KB). Shorten descriptions or remove items.` }] };
  }
  return { ok: true, data: parsed.data as z.output<(typeof SCHEMAS)[K]>, json };
}
