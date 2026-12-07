import type { MetadataRoute } from 'next';

import { publicEnv } from '@/lib/env';

/**
 * Robots.
 *
 * The funnel, the Paystack return, the confirmation page and the booking lookup are
 * disallowed as well as being `noindex` (§9). Belt and braces is right here: a
 * confirmation URL carries a booking reference, and a reference indexed by a search
 * engine is a reference published (§15).
 */
export default function robots(): MetadataRoute.Robots {
  const base = publicEnv.siteUrl.replace(/\/$/, '');

  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/book', '/book/', '/booking', '/booking/'],
      },
    ],
    sitemap: `${base}/sitemap.xml`,
  };
}
