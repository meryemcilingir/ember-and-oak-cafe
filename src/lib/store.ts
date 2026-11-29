/**
 * Content store for the admin panel.
 *
 * One table of JSON documents, one row per section (menu, specials, hours, events, wifi), plus a capped
 * history of earlier versions so a save can be undone. Sections never saved fall back to the defaults
 * in src/config/*.ts.
 *
 * Guarantees:
 *  - Everything written is validated and size-checked first (content-schema.ts, limits.ts).
 *  - Each save is one transaction: history row + new value + history trim, all or nothing.
 *  - Optimistic concurrency: a save based on an outdated version is refused (two tabs can't silently
 *    overwrite each other).
 *  - Bounded size: at most 1 current + LIMITS.historyPerSection versions per section.
 *  - Reads re-validate: a damaged row falls back to the default instead of breaking the site.
 *
 * Database: libSQL. Locally a single file (data/cafe.db); in production a file on a persistent disk,
 * or a hosted Turso database (DATABASE_URL=libsql://…, DATABASE_AUTH_TOKEN=…).
 */
import { createClient, type Client } from '@libsql/client';
import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { DATABASE_URL, DATABASE_AUTH_TOKEN, TURSO_DATABASE_URL, TURSO_AUTH_TOKEN } from 'astro:env/server';
import { defaultMenu, setMenu } from '../config/menu';
import { defaultSpecials, setSpecials } from '../config/specials';
import { defaultHours, setHours } from '../config/hours';
import { defaultEvents, setEvents } from '../config/events';
import { defaultWifi } from '../config/wifi';
import { SCHEMAS, validateSection, type SectionKey, type ValidationIssue } from './content-schema';
import { LIMITS } from './limits';
import type { EventItem, HoursConfig, MenuCategory, SpecialItem, WifiConfig } from '../types/config';

export interface SectionData {
  menu: MenuCategory[];
  specials: SpecialItem[];
  hours: HoursConfig;
  events: EventItem[];
  wifi: WifiConfig;
}

export const DEFAULTS: SectionData = {
  menu: defaultMenu,
  specials: defaultSpecials,
  hours: defaultHours,
  events: defaultEvents,
  wifi: defaultWifi,
};

/* ---------- Connection ---------- */

let client: Client | undefined;
let ready: Promise<Client> | undefined;

function connect(): Promise<Client> {
  ready ??= (async () => {
    const url = DATABASE_URL || TURSO_DATABASE_URL || 'file:data/cafe.db';
    const isFile = url.startsWith('file:');
    if (isFile && process.env.VERCEL) {
      // Serverless functions have no persistent disk: a file database would silently lose every save.
      throw new Error('No database configured: set DATABASE_URL (or connect the Turso integration) in the Vercel project.');
    }
    // A local database file: make sure its folder exists.
    if (isFile) mkdirSync(dirname(resolve(url.slice('file:'.length))), { recursive: true });
    client = createClient({ url, authToken: DATABASE_AUTH_TOKEN || TURSO_AUTH_TOKEN || undefined });
    if (isFile) {
      // WAL: readers never block the writer; busy_timeout: wait instead of failing when the file is locked.
      await client.execute('PRAGMA journal_mode = WAL');
      await client.execute('PRAGMA busy_timeout = 5000');
      await client.execute('PRAGMA synchronous = NORMAL');
    }
    await client.batch(
      [
        `CREATE TABLE IF NOT EXISTS content (
           key        TEXT PRIMARY KEY,
           value      TEXT NOT NULL CHECK (length(value) <= ${LIMITS.sectionBytes}),
           updated_at TEXT NOT NULL
         )`,
        `CREATE TABLE IF NOT EXISTS content_history (
           id       INTEGER PRIMARY KEY AUTOINCREMENT,
           key      TEXT NOT NULL,
           value    TEXT NOT NULL CHECK (length(value) <= ${LIMITS.sectionBytes}),
           saved_at TEXT NOT NULL
         )`,
        `CREATE INDEX IF NOT EXISTS content_history_key ON content_history (key, id)`,
        // Admin account (password hash, session version) — see lib/auth.ts.
        `CREATE TABLE IF NOT EXISTS admin_settings (
           key        TEXT PRIMARY KEY,
           value      TEXT NOT NULL CHECK (length(value) <= 1000),
           updated_at TEXT NOT NULL
         )`,
      ],
      'write',
    );
    return client;
  })().catch((e) => {
    ready = undefined; // allow a retry on the next request instead of caching the failure
    throw e;
  });
  return ready;
}

/** The shared database connection (tables created on first use). */
export const database = connect;

/* ---------- Reading (cached briefly, cleared on every write) ---------- */

export interface Snapshot { data: SectionData; updated: Partial<Record<SectionKey, string>> }
let cache: { at: number; value: Snapshot } | undefined;
let inflight: Promise<Snapshot> | undefined;
const TTL_MS = 5_000;

export async function loadAll(): Promise<Snapshot> {
  if (cache && Date.now() - cache.at < TTL_MS) return cache.value;
  // Many requests arriving together share one database read.
  inflight ??= (async () => {
    const db = await connect();
    const rows = (await db.execute('SELECT key, value, updated_at FROM content')).rows;
    const data = { ...DEFAULTS } as SectionData;
    const updated: Snapshot['updated'] = {};
    for (const r of rows) {
      const key = String(r.key);
      if (!Object.hasOwn(SCHEMAS, key)) continue;
      // The version is the row's, whatever its content: saves compare against it (see save()),
      // so a damaged row must never make the section impossible to save again.
      updated[key as SectionKey] = String(r.updated_at);
      try {
        const parsed = SCHEMAS[key as SectionKey].safeParse(JSON.parse(String(r.value)));
        if (parsed.success) {
          (data as unknown as Record<string, unknown>)[key] = parsed.data;
        } else {
          console.error(`[store] Saved "${key}" is invalid, using the default:`, parsed.error.issues[0]);
        }
      } catch (e) {
        console.error(`[store] Could not read saved "${key}", using the default:`, e);
      }
    }
    const value = { data, updated };
    cache = { at: Date.now(), value };
    return value;
  })().finally(() => { inflight = undefined; });
  return inflight;
}

/** Puts the saved content into the live config values the pages read. Called by the middleware on every page request. */
export async function hydrate() {
  const { data } = await loadAll();
  // Items marked "hidden" (sold out) stay in the panel but never reach the public pages.
  setMenu(data.menu.map((c) => ({ ...c, items: c.items.filter((i) => !i.hidden) })));
  setSpecials(data.specials);
  setHours(data.hours);
  setEvents(data.events);
}

/* ---------- Writing ---------- */

export type SaveResult =
  | { ok: true; updated: string; history: number }
  | { ok: false; reason: 'invalid'; errors: ValidationIssue[] }
  | { ok: false; reason: 'conflict'; updated: string | null };

/**
 * Validates and saves a section.
 * `base` is the updated_at the editor started from (null = it started from the defaults). If someone
 * saved in the meantime the save is refused with reason 'conflict'.
 */
export async function save(key: SectionKey, input: unknown, base: string | null): Promise<SaveResult> {
  const valid = validateSection(key, input);
  if (!valid.ok) return { ok: false, reason: 'invalid', errors: valid.errors };

  const db = await connect();
  const tx = await db.transaction('write');
  try {
    const current = await tx.execute({ sql: 'SELECT value, updated_at FROM content WHERE key = ?', args: [key] });
    const row = current.rows[0];
    const currentUpdated = row ? String(row.updated_at) : null;
    if (currentUpdated !== base) {
      await tx.rollback();
      return { ok: false, reason: 'conflict', updated: currentUpdated };
    }
    // Strictly increasing timestamps, even for two saves within the same millisecond.
    const now = nextTimestamp(currentUpdated);
    // Keep what was there before (or the default, on the first save) so it can be restored.
    const previous = row ? String(row.value) : JSON.stringify(DEFAULTS[key]);
    await tx.execute({ sql: 'INSERT INTO content_history (key, value, saved_at) VALUES (?, ?, ?)', args: [key, previous, now] });
    await tx.execute({
      sql: 'INSERT INTO content (key, value, updated_at) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at',
      args: [key, valid.json, now],
    });
    await tx.execute({
      sql: 'DELETE FROM content_history WHERE key = ? AND id NOT IN (SELECT id FROM content_history WHERE key = ? ORDER BY id DESC LIMIT ?)',
      args: [key, key, LIMITS.historyPerSection],
    });
    const count = await tx.execute({ sql: 'SELECT COUNT(*) AS n FROM content_history WHERE key = ?', args: [key] });
    await tx.commit();
    cache = undefined;
    return { ok: true, updated: now, history: Number(count.rows[0]?.n ?? 0) };
  } catch (e) {
    if (!tx.closed) await tx.rollback().catch(() => {});
    throw e;
  } finally {
    tx.close();
  }
}

export type UndoResult = { ok: true; updated: string; history: number } | { ok: false; reason: 'empty' | 'conflict' };

/** Restores the version saved before the current one (same concurrency rule as save). */
export async function undo(key: SectionKey, base: string | null): Promise<UndoResult> {
  const db = await connect();
  const tx = await db.transaction('write');
  try {
    const current = await tx.execute({ sql: 'SELECT updated_at FROM content WHERE key = ?', args: [key] });
    const currentUpdated = current.rows[0] ? String(current.rows[0].updated_at) : null;
    if (currentUpdated !== base) { await tx.rollback(); return { ok: false, reason: 'conflict' }; }
    const last = await tx.execute({ sql: 'SELECT id, value FROM content_history WHERE key = ? ORDER BY id DESC LIMIT 1', args: [key] });
    if (!last.rows[0]) { await tx.rollback(); return { ok: false, reason: 'empty' }; }
    const now = nextTimestamp(currentUpdated);
    await tx.execute({
      sql: 'INSERT INTO content (key, value, updated_at) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at',
      args: [key, String(last.rows[0].value), now],
    });
    await tx.execute({ sql: 'DELETE FROM content_history WHERE id = ?', args: [last.rows[0].id] });
    const count = await tx.execute({ sql: 'SELECT COUNT(*) AS n FROM content_history WHERE key = ?', args: [key] });
    await tx.commit();
    cache = undefined;
    return { ok: true, updated: now, history: Number(count.rows[0]?.n ?? 0) };
  } catch (e) {
    if (!tx.closed) await tx.rollback().catch(() => {});
    throw e;
  } finally {
    tx.close();
  }
}

export async function historyCount(key: SectionKey): Promise<number> {
  const db = await connect();
  const r = await db.execute({ sql: 'SELECT COUNT(*) AS n FROM content_history WHERE key = ?', args: [key] });
  return Number(r.rows[0]?.n ?? 0);
}

function nextTimestamp(previous: string | null) {
  let t = Date.now();
  if (previous) t = Math.max(t, Date.parse(previous) + 1);
  return new Date(t).toISOString();
}
