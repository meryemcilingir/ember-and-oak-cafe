/**
 * Runs before every on-demand page:
 *  1. Loads the content saved in the admin panel into the live config values (lib/store.ts → hydrate).
 *  2. Guards /admin: everything except the login page needs a valid session, and changes must come
 *     from this site (Origin check) so another website can't submit them on the owner's behalf.
 */
import { defineMiddleware } from 'astro:middleware';
import { hydrate } from './lib/store';
import { isSignedIn } from './lib/auth';

const PUBLIC_ADMIN = new Set(['/admin/login', '/admin/login/']);

export const onRequest = defineMiddleware(async (context, next) => {
  if (context.isPrerendered) return next();

  const { pathname } = context.url;
  const isAdmin = pathname === '/admin' || pathname.startsWith('/admin/');

  if (isAdmin) {
    const method = context.request.method;
    if (method !== 'GET' && method !== 'HEAD') {
      const origin = context.request.headers.get('origin');
      if (origin !== context.url.origin) return new Response('Forbidden', { status: 403 });
    }
    if (!PUBLIC_ADMIN.has(pathname) && !(await isSignedIn(context.cookies))) {
      if (pathname.startsWith('/admin/api/')) return Response.json({ error: 'Signed out' }, { status: 401 });
      return context.redirect(`/admin/login?next=${encodeURIComponent(pathname)}`);
    }
    const res = await next();
    // Admin pages are private: never cached, never indexed.
    res.headers.set('Cache-Control', 'no-store');
    res.headers.set('X-Robots-Tag', 'noindex, nofollow');
    return res;
  }

  try {
    await hydrate();
  } catch (e) {
    // Database unreachable: keep serving the site with the default content rather than failing.
    console.error('[middleware] Could not load saved content, using defaults:', e);
  }
  return next();
});
