import { describe, expect, it } from 'vitest';
import { cleanText, validateSection, SCHEMAS } from '../src/lib/content-schema';
import { LIMITS } from '../src/lib/limits';
import { defaultMenu } from '../src/config/menu';
import { defaultSpecials } from '../src/config/specials';
import { defaultHours } from '../src/config/hours';
import { defaultEvents } from '../src/config/events';
import { defaultWifi } from '../src/config/wifi';

const clone = <T,>(v: T): T => structuredClone(v);
const menu = () => clone(defaultMenu) as any[];
const messages = (r: ReturnType<typeof validateSection>) => (r.ok ? [] : r.errors.map((e) => `${e.path}: ${e.message}`));

describe('default content', () => {
  it.each([
    ['menu', defaultMenu],
    ['specials', defaultSpecials],
    ['hours', defaultHours],
    ['events', defaultEvents],
    ['wifi', defaultWifi],
  ] as const)('the shipped %s passes validation', (key, value) => {
    const r = validateSection(key, clone(value));
    expect(messages(r)).toEqual([]);
  });

  it('the shipped menu is far below the size limit', () => {
    const r = validateSection('menu', menu());
    expect(r.ok && Buffer.byteLength(r.json)).toBeLessThan(LIMITS.sectionBytes / 4);
  });
});

describe('text cleaning', () => {
  it('removes invisible and control characters, collapses whitespace, trims', () => {
    expect(cleanText('  Flat\u200B White\u0000 \n\t latte \uFEFF ')).toBe('Flat White latte');
  });
  it('keeps paragraphs in multi-line text but limits blank lines', () => {
    expect(cleanText('One\r\n\r\n\r\n\r\nTwo  \nThree', true)).toBe('One\n\nTwo\nThree');
  });
  it('normalises Unicode so the same word is stored the same way', () => {
    expect(cleanText('Cafe\u0301')).toBe('Café');
  });
  it('strips bidi overrides that could disguise text', () => {
    expect(cleanText('price\u202E01$')).toBe('price01$');
  });
});

describe('length limits', () => {
  it('accepts a name of exactly the maximum length and rejects one character more', () => {
    const ok = menu(); ok[0].items[0].name = 'a'.repeat(LIMITS.name);
    expect(validateSection('menu', ok).ok).toBe(true);
    const bad = menu(); bad[0].items[0].name = 'a'.repeat(LIMITS.name + 1);
    expect(messages(validateSection('menu', bad))).toEqual([`0.items.0.name: Too long — ${LIMITS.name} characters max`]);
  });
  it('counts length after cleaning (padding spaces do not count)', () => {
    const m = menu(); m[0].items[0].name = `   ${'a'.repeat(LIMITS.name)}   `;
    expect(validateSection('menu', m).ok).toBe(true);
  });
  it('rejects a huge string before doing any work on it', () => {
    const m = menu(); m[0].items[0].description = 'x'.repeat(5_000_000);
    expect(validateSection('menu', m).ok).toBe(false);
  });
  it('rejects a name that is only spaces / invisible characters', () => {
    const m = menu(); m[0].items[0].name = ' \u200B \u00A0 ';
    expect(messages(validateSection('menu', m))).toEqual(['0.items.0.name: Required']);
  });
  it('caps the number of sections and dishes', () => {
    const m = menu();
    m[0].items = Array.from({ length: LIMITS.itemsPerCategory + 1 }, (_, i) => ({ name: `Dish ${i}`, description: '', price: 1 }));
    expect(validateSection('menu', m).ok).toBe(false);
    const many = Array.from({ length: LIMITS.categories + 1 }, (_, i) => ({ ...menu()[0], id: `s${i}`, items: [] }));
    expect(validateSection('menu', many).ok).toBe(false);
  });
  it('rejects a section whose total size is over the storage limit', () => {
    const m = Array.from({ length: LIMITS.categories }, (_, c) => ({
      ...menu()[0],
      id: `s${c}`,
      items: Array.from({ length: LIMITS.itemsPerCategory }, (_, i) => ({ name: `Dish ${c}-${i}`, description: 'd'.repeat(LIMITS.description), price: 1 })),
    }));
    const r = validateSection('menu', m);
    expect(r.ok).toBe(false);
    expect(messages(r)[0]).toMatch(/Too much content/);
  });
});

describe('menu rules', () => {
  it('rejects two sections with the same address', () => {
    const m = menu(); m[1].id = m[0].id;
    expect(messages(validateSection('menu', m))).toEqual(['1.id: Two sections have the same address']);
  });
  it.each(['list', 'admin'])('refuses the reserved address "%s"', (id) => {
    const m = menu(); m[0].id = id;
    expect(validateSection('menu', m).ok).toBe(false);
  });
  it.each(['Hot Drinks', 'tea_', '-tea', 'çay', ''])('refuses the badly formed address "%s"', (id) => {
    const m = menu(); m[0].id = id;
    expect(validateSection('menu', m).ok).toBe(false);
  });
  it('rejects unknown photos', () => {
    const m = menu(); m[0].items[0].image = '../../etc/passwd';
    expect(validateSection('menu', m).ok).toBe(false);
  });
  it('drops fields it does not know about', () => {
    const m = menu(); m[0].items[0].evil = '<script>'; m[0].items[0].__proto__polluted = 1;
    const r = validateSection('menu', m);
    expect(r.ok && Object.keys((r.data as any)[0].items[0])).not.toContain('evil');
  });
  it('removes duplicate dietary tags', () => {
    const m = menu(); m[0].items[0].tags = ['vegan', 'vegan', 'dairy-free'];
    const r = validateSection('menu', m);
    expect(r.ok && (r.data as any)[0].items[0].tags).toEqual(['vegan', 'dairy-free']);
  });
});

describe('prices', () => {
  const withPrice = (price: unknown) => { const m = menu(); m[0].items[0].price = price; return validateSection('menu', m); };
  it('rounds to cents', () => {
    const r = withPrice(4.999);
    expect(r.ok && (r.data as any)[0].items[0].price).toBe(5);
  });
  it.each([-1, LIMITS.priceMax + 1, Number.NaN, Number.POSITIVE_INFINITY, '4.50', null])('rejects %s', (p) => {
    expect(withPrice(p).ok).toBe(false);
  });
  it('accepts sizes, but not two sizes with the same name or too many sizes', () => {
    expect(withPrice([{ label: '8 oz', price: 5 }, { label: '12 oz', price: 6 }]).ok).toBe(true);
    expect(withPrice([{ label: '8 oz', price: 5 }, { label: '8 OZ', price: 6 }]).ok).toBe(false);
    expect(withPrice(Array.from({ length: LIMITS.sizes + 1 }, (_, i) => ({ label: `S${i}`, price: 1 }))).ok).toBe(false);
    expect(withPrice([]).ok).toBe(false);
  });
});

describe('dates, times and opening hours', () => {
  const hours = () => clone(defaultHours) as any;
  it('rejects dates that do not exist', () => {
    const h = hours(); h.exceptions = [{ date: '2026-02-31', closed: true }];
    expect(validateSection('hours', h).ok).toBe(false);
  });
  it('rejects a closing time before the opening time', () => {
    const h = hours(); h.week.monday = [{ open: '17:00', close: '07:00' }];
    expect(messages(validateSection('hours', h))).toEqual(['week.monday.0.close: Closing time must be after opening time']);
  });
  it('rejects overlapping ranges and sorts the valid ones', () => {
    const overlap = hours(); overlap.week.monday = [{ open: '07:00', close: '12:00' }, { open: '11:00', close: '15:00' }];
    expect(validateSection('hours', overlap).ok).toBe(false);
    const split = hours(); split.week.monday = [{ open: '13:00', close: '17:00' }, { open: '07:00', close: '11:00' }];
    const r = validateSection('hours', split);
    expect(r.ok && (r.data as any).week.monday.map((x: any) => x.open)).toEqual(['07:00', '13:00']);
  });
  it.each(['24:00', '7:00', '07:60', 'noon'])('rejects the time "%s"', (t) => {
    const h = hours(); h.week.monday = [{ open: t, close: '17:00' }];
    expect(validateSection('hours', h).ok).toBe(false);
  });
  it('needs hours for a special day that is not closed, and drops hours on closed days', () => {
    const open = hours(); open.exceptions = [{ date: '2026-12-24', label: 'Eve' }];
    expect(validateSection('hours', open).ok).toBe(false);
    const closed = hours(); closed.exceptions = [{ date: '2026-12-24', closed: true, ranges: [{ open: '08:00', close: '12:00' }] }];
    const r = validateSection('hours', closed);
    expect(r.ok && (r.data as any).exceptions[0].ranges).toBeUndefined();
  });
  it('rejects the same special day twice', () => {
    const h = hours(); h.exceptions = [{ date: '2026-12-25', closed: true }, { date: '2026-12-25', closed: true }];
    expect(validateSection('hours', h).ok).toBe(false);
  });
  it('rejects a special whose end date is before its start date', () => {
    const s = clone(defaultSpecials) as any[]; s[0].from = '2026-12-10'; s[0].until = '2026-12-01';
    expect(validateSection('specials', s).ok).toBe(false);
  });
  it('rejects an event that ends before it starts', () => {
    const e = clone(defaultEvents) as any[]; e[0].start = '18:00'; e[0].end = '17:00';
    expect(validateSection('events', e).ok).toBe(false);
  });
});

describe('links', () => {
  const withLink = (link: string) => { const e = clone(defaultEvents) as any[]; e[0].link = link; return validateSection('events', e); };
  it.each(['https://www.eventbrite.com/e/123', 'http://example.com'])('accepts %s', (l) => expect(withLink(l).ok).toBe(true));
  it.each(['javascript:alert(1)', 'JaVaScRiPt:alert(1)', 'data:text/html,<script>', 'vbscript:x', '//evil.example', 'https://user:pass@evil.example', 'not a url'])(
    'rejects %s',
    (l) => expect(withLink(l).ok).toBe(false),
  );
  it('drops a button label when there is no link', () => {
    const e = clone(defaultEvents) as any[]; e[0].link = ''; e[0].linkLabel = 'Book';
    const r = validateSection('events', e);
    expect(r.ok && (r.data as any)[0].linkLabel).toBeUndefined();
  });
});

describe('Wi-Fi', () => {
  const wifi = (w: object) => validateSection('wifi', { network: 'Cafe-Guest', password: 'slowcoffee', security: 'WPA', ...w });
  it('accepts a normal WPA network', () => expect(wifi({}).ok).toBe(true));
  it('allows an empty password (not set up yet)', () => expect(wifi({ password: '' }).ok).toBe(true));
  it('needs WPA passwords of 8–63 standard characters', () => {
    expect(wifi({ password: 'short' }).ok).toBe(false);
    expect(wifi({ password: 'a'.repeat(63) }).ok).toBe(true);
    expect(wifi({ password: 'a'.repeat(64) }).ok).toBe(false);
    expect(wifi({ password: 'şifreşifre' }).ok).toBe(false);
  });
  it('keeps spaces inside passwords exactly as typed', () => {
    const r = wifi({ password: ' two  spaces ' });
    expect(r.ok && (r.data as any).password).toBe(' two  spaces ');
  });
  it('limits the network name to 32 bytes, not characters', () => {
    expect(wifi({ network: 'a'.repeat(32) }).ok).toBe(true);
    expect(wifi({ network: 'é'.repeat(17) }).ok).toBe(false); // 34 bytes
  });
  it('clears the password of an open network', () => {
    const r = wifi({ security: 'nopass', password: 'leftover' });
    expect(r.ok && (r.data as any).password).toBe('');
  });
  it('checks WEP key lengths', () => {
    expect(wifi({ security: 'WEP', password: 'abcde' }).ok).toBe(true);
    expect(wifi({ security: 'WEP', password: 'abcdef' }).ok).toBe(false);
  });
});

describe('every schema', () => {
  it.each(Object.keys(SCHEMAS))('%s rejects garbage input without throwing', (key) => {
    for (const junk of [null, undefined, 42, 'text', {}, [], [null], { value: 1 }]) {
      expect(() => validateSection(key as never, junk)).not.toThrow();
    }
  });
});
