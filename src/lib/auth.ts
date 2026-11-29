/**
 * Admin login — one account (the café owner), a signed http-only session cookie.
 *
 * Password:
 *  - At first the password is ADMIN_PASSWORD from the server environment.
 *  - Once the owner sets their own in the panel (/admin/password) it is stored as a salted scrypt hash in
 *    the database, and ADMIN_PASSWORD stops working.
 *  - Forgotten password: set ADMIN_PASSWORD_RESET=true, sign in with ADMIN_PASSWORD (this deletes the
 *    stored password), then remove ADMIN_PASSWORD_RESET.
 *
 * Sessions carry a version number ("epoch"). Changing or resetting the password bumps it, which signs out
 * every other browser at once. Changing SESSION_SECRET also signs everyone out.
 */
import { createHmac, createHash, randomBytes, scrypt as scryptCb, timingSafeEqual, type ScryptOptions } from 'node:crypto';
import type { AstroCookies } from 'astro';
import { ADMIN_PASSWORD, ADMIN_PASSWORD_RESET, SESSION_SECRET } from 'astro:env/server';
import { database } from './store';
import { LIMITS } from './limits';

export const COOKIE = 'eo_admin';
const SESSION_DAYS = 7;

/* ====================================================================== */
/*  Password hashing (scrypt)                                             */
/* ====================================================================== */

// OWASP-recommended scrypt cost (N=2^15, r=8, p=1): ~50–100 ms per check, 32 MB of memory.
const COST = { N: 2 ** 15, r: 8, p: 1 };
const KEY_LEN = 64;
const scrypt = (password: string, salt: Buffer, keylen: number, opts: ScryptOptions) =>
  new Promise<Buffer>((resolve, reject) => scryptCb(password, salt, keylen, opts, (e, key) => (e ? reject(e) : resolve(key))));
const memFor = (N: number, r: number) => 128 * N * r * 2;

/** Same text, same bytes: "é" typed on a Mac or on Windows hashes the same. */
const norm = (password: string) => password.normalize('NFC');

/** Returns "scrypt$N$r$p$salt$hash" (salt and hash base64url). */
export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const key = await scrypt(norm(password), salt, KEY_LEN, { ...COST, maxmem: memFor(COST.N, COST.r) });
  return ['scrypt', COST.N, COST.r, COST.p, salt.toString('base64url'), key.toString('base64url')].join('$');
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [alg, n, r, p, saltB64, keyB64] = stored.split('$');
  const N = Number(n), R = Number(r), P = Number(p);
  // Refuse anything malformed or absurdly expensive rather than trusting the stored parameters blindly.
  if (alg !== 'scrypt' || !saltB64 || !keyB64 || !Number.isInteger(N) || N < 2 ** 10 || N > 2 ** 20 || R < 1 || R > 16 || P < 1 || P > 4) return false;
  const expected = Buffer.from(keyB64, 'base64url');
  if (expected.length !== KEY_LEN) return false;
  const actual = await scrypt(norm(password), Buffer.from(saltB64, 'base64url'), KEY_LEN, { N, r: R, p: P, maxmem: memFor(N, R) });
  return timingSafeEqual(actual, expected);
}

/** Constant-time comparison of two strings (hash first so different lengths don't leak). */
function same(a: string, b: string) {
  return timingSafeEqual(createHash('sha256').update(a).digest(), createHash('sha256').update(b).digest());
}

/* ====================================================================== */
/*  Account state (stored password + session version), cached briefly    */
/* ====================================================================== */

interface Account { hash: string | null; epoch: number }
let cached: { at: number; value: Account } | undefined;

async function account(): Promise<Account> {
  if (cached && Date.now() - cached.at < 5_000) return cached.value;
  const db = await database();
  const rows = (await db.execute(`SELECT key, value FROM admin_settings WHERE key IN ('password_hash', 'session_epoch')`)).rows;
  const get = (k: string) => rows.find((r) => r.key === k)?.value;
  const value = { hash: get('password_hash') ? String(get('password_hash')) : null, epoch: Number(get('session_epoch') ?? 0) || 0 };
  cached = { at: Date.now(), value };
  return value;
}

/** Stores a new password hash (or none) and bumps the session version, in one transaction. */
async function writeAccount(hash: string | null): Promise<number> {
  const db = await database();
  const now = new Date().toISOString();
  const tx = await db.transaction('write');
  try {
    const cur = await tx.execute(`SELECT value FROM admin_settings WHERE key = 'session_epoch'`);
    const epoch = (Number(cur.rows[0]?.value ?? 0) || 0) + 1;
    await tx.execute({
      sql: `INSERT INTO admin_settings (key, value, updated_at) VALUES ('session_epoch', ?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
      args: [String(epoch), now],
    });
    if (hash) {
      await tx.execute({
        sql: `INSERT INTO admin_settings (key, value, updated_at) VALUES ('password_hash', ?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
        args: [hash, now],
      });
    } else {
      await tx.execute(`DELETE FROM admin_settings WHERE key = 'password_hash'`);
    }
    await tx.commit();
    cached = undefined;
    return epoch;
  } catch (e) {
    if (!tx.closed) await tx.rollback().catch(() => {});
    throw e;
  } finally {
    tx.close();
  }
}

/** When the owner last changed the password (null = still using the server's ADMIN_PASSWORD). */
export async function passwordChangedAt(): Promise<string | null> {
  const db = await database();
  const r = await db.execute(`SELECT updated_at FROM admin_settings WHERE key = 'password_hash'`);
  return r.rows[0] ? String(r.rows[0].updated_at) : null;
}

/* ====================================================================== */
/*  Sign in / out                                                         */
/* ====================================================================== */

const secretOk = () => !!SESSION_SECRET && SESSION_SECRET.length >= 32;

/** Can anyone sign in at all? (A session secret, and a password from the panel or the environment.) */
export async function authConfigured() {
  if (!secretOk()) return false;
  return !!ADMIN_PASSWORD || !!(await account()).hash;
}

/**
 * Checks a password at sign-in. In reset mode the environment password is accepted and the stored one is
 * deleted (signing out every other browser).
 */
export async function checkPassword(input: string): Promise<boolean> {
  if (!input || input.length > LIMITS.passwordMax || !secretOk()) return false;
  if (ADMIN_PASSWORD_RESET && ADMIN_PASSWORD) {
    if (!same(norm(input), norm(ADMIN_PASSWORD))) return false;
    if ((await account()).hash) await writeAccount(null);
    return true;
  }
  const { hash } = await account();
  if (hash) return verifyPassword(input, hash);
  return !!ADMIN_PASSWORD && same(norm(input), norm(ADMIN_PASSWORD));
}

export type ChangeResult = { ok: true } | { ok: false; field: 'current' | 'next'; message: string };

/** Changes the password. Signs out every other browser; call startSession() afterwards to keep this one in. */
export async function changePassword(current: string, next: string): Promise<ChangeResult> {
  if (ADMIN_PASSWORD_RESET) return { ok: false, field: 'current', message: 'Password reset mode is on. Remove ADMIN_PASSWORD_RESET on the server first.' };
  if (!(await checkPassword(current))) return { ok: false, field: 'current', message: 'Your current password is wrong.' };
  if (next.length < LIMITS.adminPasswordMin) return { ok: false, field: 'next', message: `Use at least ${LIMITS.adminPasswordMin} characters.` };
  if (next.length > LIMITS.passwordMax) return { ok: false, field: 'next', message: `Use at most ${LIMITS.passwordMax} characters.` };
  if (!next.trim()) return { ok: false, field: 'next', message: "A password can't be only spaces." };
  if (norm(next) === norm(current)) return { ok: false, field: 'next', message: 'The new password is the same as the current one.' };
  await writeAccount(await hashPassword(next));
  return { ok: true };
}

const sign = (payload: string) => createHmac('sha256', SESSION_SECRET!).update(payload).digest('base64url');

export async function startSession(cookies: AstroCookies, secure: boolean) {
  const { epoch } = await account();
  const payload = `${Date.now() + SESSION_DAYS * 86_400_000}.${epoch}`;
  cookies.set(COOKIE, `${payload}.${sign(payload)}`, {
    httpOnly: true,
    secure,
    sameSite: 'strict',
    path: '/',
    maxAge: SESSION_DAYS * 86_400,
  });
}

export function endSession(cookies: AstroCookies) {
  cookies.delete(COOKIE, { path: '/' });
}

export async function isSignedIn(cookies: AstroCookies): Promise<boolean> {
  if (!secretOk()) return false;
  const value = cookies.get(COOKIE)?.value;
  if (!value || value.length > 200) return false;
  const [expires, epoch, mac] = value.split('.');
  if (!expires || !epoch || !mac || !same(mac, sign(`${expires}.${epoch}`))) return false;
  if (!(Number(expires) > Date.now())) return false;
  // A password change or reset since this cookie was issued signs it out.
  return Number(epoch) === (await account()).epoch;
}

/* ====================================================================== */
/*  Slow down password guessing: 5 wrong tries → 10 minutes locked (per IP) */
/* ====================================================================== */

const attempts = new Map<string, { fails: number; until: number }>();
const MAX_FAILS = 5;
const LOCK_MS = 10 * 60_000;

export function lockedFor(ip: string) {
  const a = attempts.get(ip);
  if (!a || a.until <= Date.now()) return 0;
  return Math.ceil((a.until - Date.now()) / 60_000);
}

export function recordFailure(ip: string) {
  // Forget old entries so the map can't grow without bound.
  if (attempts.size > 5000) for (const [k, v] of attempts) if (v.until <= Date.now()) attempts.delete(k);
  const a = attempts.get(ip) ?? { fails: 0, until: 0 };
  a.fails += 1;
  if (a.fails >= MAX_FAILS) { a.until = Date.now() + LOCK_MS; a.fails = 0; }
  attempts.set(ip, a);
}

export function recordSuccess(ip: string) {
  attempts.delete(ip);
}
