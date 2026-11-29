/**
 * Admin API for one section (menu, specials, hours, events, wifi). Signed-in only (see middleware.ts).
 *   GET                                   → { value, updated, history }
 *   PUT  { value, base }                  → validate and save; 409 if someone saved since `base`
 *   POST ?action=undo  { base }           → restore the version before the last save
 *
 * Errors are JSON: { error } or { errors: [{ path, message }] }. Internal details are never sent to the browser.
 */
import type { APIRoute } from 'astro';
import { isSectionKey } from '../../../lib/content-schema';
import { loadAll, save, undo, historyCount } from '../../../lib/store';
import { LIMITS } from '../../../lib/limits';
import { COOKIE } from '../../../lib/auth';

const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });

/** Reads a JSON body without ever holding more than `max` bytes in memory. */
async function readJson(request: Request, max: number): Promise<{ ok: true; body: unknown } | { ok: false; res: Response }> {
  if (!request.headers.get('content-type')?.toLowerCase().startsWith('application/json')) {
    return { ok: false, res: json({ error: 'Expected JSON' }, 415) };
  }
  const declared = Number(request.headers.get('content-length') ?? 0);
  if (declared > max) return { ok: false, res: json({ error: 'Too much content to save at once' }, 413) };
  if (!request.body) return { ok: false, res: json({ error: 'Empty request' }, 400) };

  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > max) {
      await reader.cancel();
      return { ok: false, res: json({ error: 'Too much content to save at once' }, 413) };
    }
    chunks.push(value);
  }
  try {
    return { ok: true, body: JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(Buffer.concat(chunks))) };
  } catch {
    return { ok: false, res: json({ error: 'Invalid JSON' }, 400) };
  }
}

/* ---------- Save rate limit: per session, sliding one-minute window ---------- */
const recent = new Map<string, number[]>();
function allowSave(id: string) {
  const now = Date.now();
  const list = (recent.get(id) ?? []).filter((t) => now - t < 60_000);
  if (list.length >= LIMITS.savesPerMinute) { recent.set(id, list); return false; }
  list.push(now);
  recent.set(id, list);
  // Keep the map from growing without bound.
  if (recent.size > 1000) for (const [k, v] of recent) if (!v.some((t) => now - t < 60_000)) recent.delete(k);
  return true;
}

const baseOf = (body: unknown): string | null | undefined => {
  const b = (body as { base?: unknown } | null)?.base;
  return b === null ? null : typeof b === 'string' && b.length <= 40 ? b : undefined;
};

export const GET: APIRoute = async ({ params }) => {
  const key = params.section ?? '';
  if (!isSectionKey(key)) return json({ error: 'Unknown section' }, 404);
  try {
    const { data, updated } = await loadAll();
    return json({ value: data[key], updated: updated[key] ?? null, history: await historyCount(key) });
  } catch (e) {
    console.error('[admin api] GET failed', e);
    return json({ error: 'Could not load — please try again' }, 500);
  }
};

export const PUT: APIRoute = async ({ params, request, cookies }) => {
  const key = params.section ?? '';
  if (!isSectionKey(key)) return json({ error: 'Unknown section' }, 404);
  if (!allowSave(cookies.get(COOKIE)?.value ?? 'anon')) return json({ error: 'Too many saves — wait a minute and try again' }, 429);

  const read = await readJson(request, LIMITS.requestBytes);
  if (!read.ok) return read.res;
  const base = baseOf(read.body);
  if (base === undefined || !('value' in (read.body as object))) return json({ error: 'Malformed request' }, 400);

  try {
    const result = await save(key, (read.body as { value: unknown }).value, base);
    if (result.ok) return json({ updated: result.updated, history: result.history });
    if (result.reason === 'invalid') return json({ errors: result.errors }, 422);
    return json({ error: 'This section was changed somewhere else (another tab or device). Reload to see the latest version.', updated: result.updated }, 409);
  } catch (e) {
    console.error('[admin api] save failed', e);
    return json({ error: 'Could not save — please try again' }, 500);
  }
};

export const POST: APIRoute = async ({ params, url, request }) => {
  const key = params.section ?? '';
  if (!isSectionKey(key)) return json({ error: 'Unknown section' }, 404);
  if (url.searchParams.get('action') !== 'undo') return json({ error: 'Unknown action' }, 400);
  const read = await readJson(request, 1024);
  if (!read.ok) return read.res;
  const base = baseOf(read.body);
  if (base === undefined) return json({ error: 'Malformed request' }, 400);

  try {
    const result = await undo(key, base);
    if (!result.ok) {
      return result.reason === 'empty'
        ? json({ error: 'Nothing to undo' }, 409)
        : json({ error: 'This section was changed somewhere else. Reload to see the latest version.' }, 409);
    }
    const { data } = await loadAll();
    return json({ value: data[key], updated: result.updated, history: result.history });
  } catch (e) {
    console.error('[admin api] undo failed', e);
    return json({ error: 'Could not undo — please try again' }, 500);
  }
};
