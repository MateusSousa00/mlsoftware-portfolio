import createMiddleware from 'next-intl/middleware';
import { routing } from './i18n/routing';

export default createMiddleware(routing);

export const config = {
  // Match all pathnames except API routes, Next.js internals, Vercel internals, static files and the
  // per-locale social images (served as-is at /{locale}/opengraph-image, including /pt/).
  matcher: '/((?!api|_next|_vercel|.*/(?:opengraph|twitter)-image|.*\\..*).*)'
};
