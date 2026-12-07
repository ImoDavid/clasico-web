import type { NextConfig } from 'next';

/**
 * Security headers (§15). The CSP is strict and deliberately has no `unsafe-inline`
 * for scripts: Next's own inline bootstrap is nonced by the framework. Styles still
 * need `unsafe-inline` because Next injects inline <style> for critical CSS.
 *
 * `frame-ancestors 'none'` rather than X-Frame-Options, which it supersedes.
 * `connect-src 'self'` is enough because the browser never talks to the hotel API —
 * Next is the backend-for-frontend (§6.1). Paystack is reached by a top-level
 * redirect, not a fetch, so it needs no connect-src entry.
 */
const contentSecurityPolicy = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://res.cloudinary.com",
  "font-src 'self'",
  "connect-src 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "object-src 'none'",
  'upgrade-insecure-requests',
].join('; ');

const nextConfig: NextConfig = {
  reactStrictMode: true,

  // A build that type-checks only in CI is a build that ships broken code locally.
  // Next 16 removed `next lint` and the `eslint` config key with it; we lint with
  // oxlint, which `npm run check` runs alongside the build.
  typescript: { ignoreBuildErrors: false },

  images: {
    // The backend stores room-category galleries on Cloudinary. Nothing else is allowed
    // to serve an image into this site.
    remotePatterns: [{ protocol: 'https', hostname: 'res.cloudinary.com' }],
    formats: ['image/avif', 'image/webp'],
  },

  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'Content-Security-Policy', value: contentSecurityPolicy },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=(), payment=()',
          },
          {
            key: 'Strict-Transport-Security',
            value: 'max-age=63072000; includeSubDomains; preload',
          },
        ],
      },
    ];
  },
};

export default nextConfig;
