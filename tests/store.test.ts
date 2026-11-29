import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { rmSync } from 'node:fs';

// A throwaway database for this test file.
const db = vi.hoisted(() => ({ dir: '' }));
vi.mock('astro:env/server', async () => {
  const { mkdtempSync: mk } = await import('node:fs');
  const { tmpdir: tmp } = await import('node:os');
  const { join: j } = await import('node:path');
  db.dir = mk(j(tmp(), 'cafe-store-test-'));
  return { DATABASE_URL: `file:${j(db.dir, 'test.db').replace(/\\/g, '/')}`, DATABASE_AUTH_TOKEN: undefined, TURSO_DATABASE_URL: undefined, TURSO_AUTH_TOKEN: undefined, ADMIN_PASSWORD: undefined, SESSION_SECRET: undefined };
});

const { save, undo, loadAll, hydrate, historyCount, DEFAULTS } = await import('../src/lib/store');
const { LIMITS } = await import('../src/lib/limits');
const config = await import('../src/config/menu');

afterAll(() => {
  try { rmSync(db.dir, { recursive: true, force: true }); } catch { /* Windows may keep the file open */ }
});

const wifi = (password: string) => ({ network: 'Cafe-Guest', password, security: 'WPA', note: '' });
/** Saves on top of whatever is current. */
async function saveLatest(key: 'wifi' | 'menu', value: unknown) {
  const { updated } = await loadAll();
  return save(key, value, updated[key] ?? null);
}

describe('store', () => {
  beforeEach(async () => {
    // Undo everything saved by earlier tests so each starts from the defaults.
    for (;;) {
      const { updated } = await loadAll();
      const r = await undo('wifi', updated.wifi ?? null);
      if (!r.ok) break;
    }
  });

  it('starts from the defaults', async () => {
    const { data, updated } = await loadAll();
    expect(data.menu).toEqual(DEFAULTS.menu);
    expect(updated.menu).toBeUndefined();
  });

  it('saves cleaned data and reads it back', async () => {
    const r = await saveLatest('wifi', { ...wifi('slowcoffee'), network: '  Cafe\u200B-Guest  ' });
    expect(r.ok).toBe(true);
    const { data, updated } = await loadAll();
    expect(data.wifi.network).toBe('Cafe-Guest');
    expect(updated.wifi).toBe(r.ok && r.updated);
  });

  it('never writes invalid data', async () => {
    const before = (await loadAll()).data.wifi;
    const r = await saveLatest('wifi', wifi('short'));
    expect(r).toMatchObject({ ok: false, reason: 'invalid' });
    expect((await loadAll()).data.wifi).toEqual(before);
  });

  it('refuses a save based on an outdated version (two tabs)', async () => {
    const start = (await loadAll()).updated.wifi ?? null;
    const tabA = await save('wifi', wifi('from-tab-a'), start);
    expect(tabA).toMatchObject({ ok: true });
    const tabB = await save('wifi', wifi('from-tab-b'), start); // still thinks `start` is current
    expect(tabB).toMatchObject({ ok: false, reason: 'conflict' });
    expect((await loadAll()).data.wifi.password).toBe('from-tab-a');
  });

  it('undo restores the previous version, and the defaults after the first save', async () => {
    await saveLatest('wifi', wifi('first-pass'));
    await saveLatest('wifi', wifi('second-pass'));
    let { updated } = await loadAll();
    expect((await undo('wifi', updated.wifi!)).ok).toBe(true);
    expect((await loadAll()).data.wifi.password).toBe('first-pass');
    ({ updated } = await loadAll());
    expect((await undo('wifi', updated.wifi!)).ok).toBe(true);
    expect((await loadAll()).data.wifi).toEqual(DEFAULTS.wifi);
  });

  it(`keeps at most ${LIMITS.historyPerSection} earlier versions`, async () => {
    for (let i = 0; i < LIMITS.historyPerSection + 5; i++) {
      const r = await saveLatest('wifi', wifi(`password-${i}`));
      expect(r.ok).toBe(true);
    }
    expect(await historyCount('wifi')).toBe(LIMITS.historyPerSection);
  });

  it('gives every save a strictly newer timestamp, even within one millisecond', async () => {
    const a = await saveLatest('wifi', wifi('stamp-one'));
    const b = await saveLatest('wifi', wifi('stamp-two'));
    expect(a.ok && b.ok && b.updated > a.updated).toBe(true);
  });

  it('hides "hidden" dishes from the public site but keeps them in the panel', async () => {
    const menu = structuredClone(DEFAULTS.menu) as any[];
    const name = menu[0].items[0].name;
    menu[0].items[0].hidden = true;
    expect((await saveLatest('menu', menu)).ok).toBe(true);
    await hydrate();
    expect(config.menu[0].items.some((i) => i.name === name)).toBe(false);
    expect((await loadAll()).data.menu[0].items.some((i) => i.name === name)).toBe(true);
    const { updated } = await loadAll();
    await undo('menu', updated.menu!);
  });
});
