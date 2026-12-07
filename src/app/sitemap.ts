import type { MetadataRoute } from 'next';

import { publicEnv } from '@/lib/env';

/**
 * The sitemap.
 *
 * Minimal plumbing rather than the phase-3 SEO work, but it exists from phase 0 for one
 * reason: §11.3 requires the four unannounced facilities to be provably absent from the
 * sitemap as well as the HTML, and `facilities.test.ts` asserts it against this function.
 *
 * Only marketing routes appear. The funnel, its return and confirmation pages, and the
 * booking lookup are all `noindex` (§9) and must never be listed here.
 *
 * Room category and policy URLs are added in phases 1 and 3, when there is content behind
 * them worth indexing.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const base = publicEnv.siteUrl.replace(/\/$/, '');

  const routes = [
    { path: '/', priority: 1 },
    { path: '/rooms', priority: 0.9 },
    { path: '/facilities', priority: 0.7 },
    { path: '/about', priority: 0.6 },
    { path: '/contact', priority: 0.6 },
    { path: '/policies', priority: 0.3 },
  ];

  const lastModified = new Date();

  return routes.map((route) => ({
    url: `${base}${route.path}`,
    lastModified,
    priority: route.priority,
  }));
}
