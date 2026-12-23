import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin();

const CANONICAL_ORIGIN = 'https://mlsoftware.com.br';

/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    // Enables React <ViewTransition> (locale-switch crossfade).
    viewTransition: true
  },
  async redirects() {
    return [
      // The bare domain redirects to www (same behavior the site had on Vercel).
      {
        source: '/:path*',
        has: [{ type: 'host', value: 'mlsoftware\\.com\\.br' }],
        destination: 'https://www.mlsoftware.com.br/:path*',
        statusCode: 308
      },
      // mlsoftware.tech (and www) permanently moves to mlsoftware.com.br, preserving path.
      {
        source: '/:path*',
        has: [{ type: 'host', value: '(www\\.)?mlsoftware\\.tech' }],
        destination: `${CANONICAL_ORIGIN}/:path*`,
        statusCode: 301
      },
      // The personal experience page was removed; send old links to the locale's home.
      { source: '/:locale(en|es)/:slug(experience|experiencia)', destination: '/:locale', statusCode: 301 },
      { source: '/pt/:slug(experience|experiencia)', destination: '/', statusCode: 301 },
      { source: '/:slug(experience|experiencia)', destination: '/', statusCode: 301 },
      // Old raster logos may still be hotlinked (e-mail signatures, profiles): point them at the new icon.
      { source: '/:file(M|mlsoftware|ML_SOFTWARE).png', destination: '/icons/icon-512.png', statusCode: 301 },
      // Portuguese is now the unprefixed default; old /pt URLs move permanently.
      { source: '/pt', destination: '/', statusCode: 301 },
      // (except the per-locale social images, which keep their /pt/ URL)
      { source: '/pt/:path((?!opengraph-image|twitter-image).*)', destination: '/:path', statusCode: 301 }
    ];
  }
};

export default withNextIntl(nextConfig);

import { initOpenNextCloudflareForDev } from '@opennextjs/cloudflare';
initOpenNextCloudflareForDev();
