import { afterAll, describe, expect, it, vi } from 'vitest';
import { rmSync } from 'node:fs';

// Server started with ADMIN_PASSWORD_RESET=true (forgotten-password recovery).
const env = vi.hoisted(() => ({ dir: '' }));
vi.mock('astro:env/server', async () => {
  const { mkdtempSync } = await import('node:fs');
  const { tmpdir } = await import('node:os');
  const { join } = await import('node:path');
  env.dir = mkdtempSync(join(tmpdir(), 'cafe-auth-reset-test-'));
  return {
    DATABASE_URL: `file:${join(env.dir, 'test.db').replace(/\\/g, '/')}`,
    DATABASE_AUTH_TOKEN: undefined, TURSO_DATABASE_URL: undefined, TURSO_AUTH_TOKEN: undefined,
    ADMIN_PASSWORD: 'recovery-password',
    ADMIN_PASSWORD_RESET: true,
    SESSION_SECRET: 'y'.repeat(48),
  };
});

const auth = await import('../src/lib/auth');
const { database } = await import('../src/lib/store');

afterAll(() => { try { rmSync(env.dir, { recursive: true, force: true }); } catch { /* file may still be open on Windows */ } });

function jar() {
  const m = new Map<string, string>();
  return { get: (k: string) => (m.has(k) ? { value: m.get(k)! } : undefined), set: (k: string, v: string) => void m.set(k, v), delete: (k: string) => void m.delete(k) } as any;
}

describe('password reset mode', () => {
  it('lets the server password in, deletes the forgotten one and signs everyone out', async () => {
    // The owner had set (and forgotten) their own password, and was signed in on another device.
    const db = await database();
    await db.execute({
      sql: `INSERT INTO admin_settings (key, value, updated_at) VALUES ('password_hash', ?, ?)`,
      args: [await auth.hashPassword('forgotten password'), new Date().toISOString()],
    });
    const oldDevice = jar();
    await auth.startSession(oldDevice, false);

    expect(await auth.checkPassword('forgotten password')).toBe(false);
    expect(await auth.checkPassword('recovery-password')).toBe(true);
    expect(await auth.passwordChangedAt()).toBeNull();
    expect(await auth.isSignedIn(oldDevice)).toBe(false);
  });

  it('does not allow setting a new password until reset mode is switched off', async () => {
    expect(await auth.changePassword('recovery-password', 'brand new password')).toMatchObject({ ok: false });
  });
});
