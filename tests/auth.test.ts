import { afterAll, describe, expect, it, vi } from 'vitest';
import { rmSync } from 'node:fs';

const env = vi.hoisted(() => ({ dir: '' }));
vi.mock('astro:env/server', async () => {
  const { mkdtempSync } = await import('node:fs');
  const { tmpdir } = await import('node:os');
  const { join } = await import('node:path');
  env.dir = mkdtempSync(join(tmpdir(), 'cafe-auth-test-'));
  return {
    DATABASE_URL: `file:${join(env.dir, 'test.db').replace(/\\/g, '/')}`,
    DATABASE_AUTH_TOKEN: undefined, TURSO_DATABASE_URL: undefined, TURSO_AUTH_TOKEN: undefined,
    ADMIN_PASSWORD: 'server-password',
    ADMIN_PASSWORD_RESET: false,
    SESSION_SECRET: 'x'.repeat(48),
  };
});

const auth = await import('../src/lib/auth');
const { LIMITS } = await import('../src/lib/limits');

afterAll(() => { try { rmSync(env.dir, { recursive: true, force: true }); } catch { /* file may still be open on Windows */ } });

/** Minimal stand-in for Astro's cookie jar. */
function jar() {
  const m = new Map<string, string>();
  return {
    get: (k: string) => (m.has(k) ? { value: m.get(k)! } : undefined),
    set: (k: string, v: string) => void m.set(k, v),
    delete: (k: string) => void m.delete(k),
    raw: () => m.get(auth.COOKIE)!,
    put: (v: string) => void m.set(auth.COOKIE, v),
  } as any;
}

describe('password hashing', () => {
  it('stores scrypt hashes, never the password, with a fresh salt every time', async () => {
    const a = await auth.hashPassword('maple scone morning');
    const b = await auth.hashPassword('maple scone morning');
    expect(a).toMatch(/^scrypt\$32768\$8\$1\$[\w-]{22}\$[\w-]{86}$/);
    expect(a).not.toContain('maple');
    expect(a).not.toBe(b);
  });
  it('verifies the right password only', async () => {
    const h = await auth.hashPassword('maple scone morning');
    expect(await auth.verifyPassword('maple scone morning', h)).toBe(true);
    expect(await auth.verifyPassword('maple scone mornin', h)).toBe(false);
    expect(await auth.verifyPassword('Maple scone morning', h)).toBe(false);
  });
  it('treats the same accented text typed two ways as the same password', async () => {
    const h = await auth.hashPassword('café-latte-time');
    expect(await auth.verifyPassword('cafe\u0301-latte-time', h)).toBe(true);
  });
  it('rejects malformed or tampered hashes without throwing', async () => {
    const h = await auth.hashPassword('maple scone morning');
    const parts = h.split('$');
    for (const bad of ['', 'plain', 'md5$abc', [...parts.slice(0, 5), 'AAAA'].join('$'), ['scrypt', 2 ** 24, 8, 1, parts[4], parts[5]].join('$')]) {
      expect(await auth.verifyPassword('maple scone morning', bad)).toBe(false);
    }
  });
});

describe('signing in and changing the password', () => {
  it('starts with the server password', async () => {
    expect(await auth.authConfigured()).toBe(true);
    expect(await auth.checkPassword('server-password')).toBe(true);
    expect(await auth.checkPassword('wrong')).toBe(false);
    expect(await auth.checkPassword('')).toBe(false);
    expect(await auth.checkPassword('a'.repeat(LIMITS.passwordMax + 1))).toBe(false);
    expect(await auth.passwordChangedAt()).toBeNull();
  });

  it('issues a session that is accepted, and refuses tampered or expired ones', async () => {
    const c = jar();
    await auth.startSession(c, false);
    expect(await auth.isSignedIn(c)).toBe(true);

    const [expires, epoch, mac] = c.raw().split('.');
    c.put(`${Number(expires) + 1}.${epoch}.${mac}`); // extend expiry without the secret
    expect(await auth.isSignedIn(c)).toBe(false);
    c.put(`${expires}.${Number(epoch) + 1}.${mac}`); // forge a newer session version
    expect(await auth.isSignedIn(c)).toBe(false);
    c.put('garbage');
    expect(await auth.isSignedIn(c)).toBe(false);
    expect(await auth.isSignedIn(jar())).toBe(false);
  });

  it('refuses bad password changes', async () => {
    expect(await auth.changePassword('wrong', 'maple scone morning')).toMatchObject({ ok: false, field: 'current' });
    expect(await auth.changePassword('server-password', 'short')).toMatchObject({ ok: false, field: 'next' });
    expect(await auth.changePassword('server-password', ' '.repeat(12))).toMatchObject({ ok: false, field: 'next' });
    expect(await auth.changePassword('server-password', 'server-password')).toMatchObject({ ok: false, field: 'next' });
    expect(await auth.changePassword('server-password', 'a'.repeat(LIMITS.passwordMax + 1))).toMatchObject({ ok: false, field: 'next' });
    expect(await auth.passwordChangedAt()).toBeNull();
  });

  it('changes the password: the old one and every old session stop working', async () => {
    const otherDevice = jar();
    await auth.startSession(otherDevice, false);
    expect(await auth.isSignedIn(otherDevice)).toBe(true);

    expect(await auth.changePassword('server-password', 'maple scone morning')).toEqual({ ok: true });

    expect(await auth.checkPassword('server-password')).toBe(false);
    expect(await auth.checkPassword('maple scone morning')).toBe(true);
    expect(await auth.isSignedIn(otherDevice)).toBe(false);
    expect(await auth.passwordChangedAt()).not.toBeNull();

    const thisDevice = jar();
    await auth.startSession(thisDevice, false);
    expect(await auth.isSignedIn(thisDevice)).toBe(true);
  });

  it('can change it again with the new password', async () => {
    expect(await auth.changePassword('maple scone morning', 'cinnamon roll sunday')).toEqual({ ok: true });
    expect(await auth.checkPassword('maple scone morning')).toBe(false);
    expect(await auth.checkPassword('cinnamon roll sunday')).toBe(true);
  });
});
