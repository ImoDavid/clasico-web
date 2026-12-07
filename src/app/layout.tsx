import type { Metadata, Viewport } from 'next';
import { Inter, Playfair_Display } from 'next/font/google';

import { SiteFooter } from '@/components/marketing/site-footer';
import { SiteHeader } from '@/components/marketing/site-header';
import { FixtureNotice } from '@/components/ui/fixture-notice';
import { SkipLink } from '@/components/ui/skip-link';
import { HOTEL } from '@/lib/content/hotel';
import { publicEnv, serverEnv } from '@/lib/env';

import '@/styles/globals.css';

/**
 * Two families, three weights, self-hosted and subset to Latin (§12.2).
 *
 * Playfair Display at 600 is the display face: it gives the wordmark and the headings a
 * hospitality register that a sans could not, which matters more than usual on a site
 * whose photography does not exist yet (§11.2).
 *
 * Only the display face is preloaded. It is what renders above the fold in the header;
 * preloading both would cost two blocking requests on a congested mobile connection to
 * save a repaint on one.
 */
const playfair = Playfair_Display({
  subsets: ['latin'],
  weight: ['600'],
  display: 'swap',
  variable: '--font-playfair',
  preload: true,
});

const inter = Inter({
  subsets: ['latin'],
  weight: ['400', '600'],
  display: 'swap',
  variable: '--font-inter',
  preload: false,
});

export const metadata: Metadata = {
  metadataBase: new URL(publicEnv.siteUrl),
  title: {
    default: `${HOTEL.name} — ${HOTEL.tagline}`,
    template: `%s — ${HOTEL.name}`,
  },
  description: HOTEL.description,
  applicationName: HOTEL.name,
  openGraph: {
    type: 'website',
    siteName: HOTEL.name,
    locale: 'en_NG',
  },
  // No star rating anywhere: the backend's README claims five stars, management's
  // requirements record does not, and whether the public site may say it is open (§20).
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  // Deliberately NOT capped: `maximumScale` or `userScalable: false` would break the
  // 200%-zoom requirement (§12.4) and is an accessibility failure, not a polish choice.
  colorScheme: 'light',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  // The layout reads configuration so that nothing under `components/` has to.
  const env = serverEnv();

  return (
    <html lang="en-NG" className={`${playfair.variable} ${inter.variable}`}>
      <body className="flex min-h-dvh flex-col">
        {/* First focusable element on the page, so one Tab reaches it (§12.4). */}
        <SkipLink targetId="main" />

        {env.HOTEL_API_ADAPTER === 'fixture' && (
          <FixtureNotice scenario={env.HOTEL_FIXTURE_SCENARIO} />
        )}

        <SiteHeader />

        <main id="main" className="flex-1">
          {children}
        </main>

        <SiteFooter />
      </body>
    </html>
  );
}
