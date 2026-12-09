import Link from 'next/link';

import { primaryDark, primaryGold } from '@/components/ui/button-styles';
import { ArrowRightIcon } from '@/components/ui/icons';

import { MobileNav, MobileNavPanel } from './mobile-nav';
import { Wordmark } from './wordmark';

/**
 * The site header.
 *
 * Still a **server component**: the navigation's behaviour lives in `mobile-nav.tsx`,
 * which takes this file's markup as `children`, so nothing here is serialised into the
 * client bundle and the link list stays plain HTML.
 *
 * ## Two decisions carried forward, one changed
 *
 * **"Book now" is never only inside the menu.** It is the only revenue path on the site,
 * so it sits in the header bar beside the wordmark at every width, reachable with a thumb
 * without opening anything. That was true of the dropdown and it is still true now — and
 * the overlay *also* carries a booking call to action, as its visual anchor, because a
 * full-screen menu whose most important action is missing reads as an oversight. Two
 * entries for one action is the right answer here: one for the reader who has not opened
 * anything, one for the reader who has. `shell.test.tsx` holds the header copy in place.
 *
 * **The disclosure is still a `<details>` element**, so the menu works before JavaScript
 * loads. See `mobile-nav.tsx` for why that survived the redesign and why Radix did not go
 * in.
 *
 * **What changed:** the mobile menu was a 224px dropdown pinned under the hamburger —
 * which is the shape of a dashboard menu, not of a hotel. It is now a full-screen overlay
 * on the brand's own black, with the links at display size. The links are rendered twice,
 * once per breakpoint, with one copy `display: none`; `display: none` removes a subtree
 * from the accessibility tree, so nothing is announced twice.
 */

const NAV_LINKS = [
  { href: '/rooms', label: 'Rooms' },
  { href: '/facilities', label: 'Facilities' },
  { href: '/about', label: 'About' },
  { href: '/contact', label: 'Contact' },
] as const;

function BookNowButton({ className = '' }: { className?: string }) {
  // `button-styles` carries behaviour and colour but deliberately not size, so the padding
  // and type scale are stated here — unchanged from before the recipes were shared.
  return (
    <Link href="/book" className={`${primaryDark} px-4 text-sm ${className}`}>
      Book now
    </Link>
  );
}

export function SiteHeader() {
  return (
    <header className="header-shadow sticky top-0 z-50 border-b border-border bg-surface-raised">
      <div className="mx-auto flex max-w-(--container-page) items-center gap-3 px-4 py-3 md:px-6">
        <Link
          href="/"
          className="tap-target flex items-center"
          aria-label="El Clasico Hotel and Suites, home"
        >
          <Wordmark />
        </Link>

        {/* Wide viewports: the links sit inline. */}
        <nav aria-label="Main" className="ml-auto hidden md:block">
          <ul className="flex items-center gap-1">
            {NAV_LINKS.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className="tap-target inline-flex items-center rounded-md px-3 text-sm font-medium text-text transition-colors duration-150 ease-entrance hover:text-text-accent"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <BookNowButton className="ml-auto md:ml-3" />

        {/* Narrow viewports: the same links, as a full-screen overlay. */}
        <MobileNav>
          <MobileNavPanel>
            {/*
              The overlay repeats the header's own top row — wordmark at the same position,
              same padding — so the page appears to darken *underneath* the bar rather than
              the bar being replaced. The trigger does not move either, so there is no
              moment where the reader has to find anything.
            */}
            <div className="flex min-h-(--header-height) items-center px-4 py-3">
              <Wordmark onInverse />
            </div>

            <nav
              aria-label="Main"
              className="flex min-h-[calc(100dvh-var(--header-height))] flex-col px-4 pb-8"
            >
              <ul className="flex flex-col border-t border-border-inverse">
                {NAV_LINKS.map((link) => (
                  <li key={link.href} className="nav-item border-b border-border-inverse">
                    <Link
                      href={link.href}
                      className="block py-5 font-display text-3xl text-text-on-inverse transition-colors duration-150 ease-entrance hover:text-text-accent-on-inverse"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>

              {/*
                The anchor of the composition, and the last thing in the tab order so it is
                what a reader arrives at after the links. `mt-auto` pins it to the foot of
                the panel on a tall phone and lets it sit directly under the links on a
                short one, rather than being stranded either way.
              */}
              <div className="nav-cta mt-auto pt-10">
                <Link href="/book" className={`${primaryGold} w-full px-6 text-base`}>
                  Book now
                  <ArrowRightIcon />
                </Link>
              </div>
            </nav>
          </MobileNavPanel>
        </MobileNav>
      </div>
    </header>
  );
}
