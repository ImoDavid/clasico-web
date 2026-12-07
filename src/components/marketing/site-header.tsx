import Link from 'next/link';

import { MenuIcon } from '@/components/ui/icons';

import { Wordmark } from './wordmark';

/**
 * The site header.
 *
 * Two decisions worth stating, both from §4:
 *
 * **"Book now" is never inside the menu.** It is the only revenue path on the site, so on
 * a 360px viewport it sits in the header bar beside the wordmark, reachable with a thumb
 * without opening anything. The navigation links are what collapse.
 *
 * **The mobile disclosure is a `<details>` element, not a scripted menu.** It needs no
 * JavaScript, so it works while the bundle is still loading on a congested connection;
 * it is keyboard-operable and announced correctly by browsers natively; and because it is
 * not modal it needs no focus trap and no restore. That is also why no Radix dependency
 * is installed yet (§16.1).
 *
 * The nav links are rendered twice — once inline for wide viewports, once inside the
 * disclosure — with one copy `display: none` at each breakpoint. `display: none` removes
 * a subtree from the accessibility tree, so nothing is announced twice.
 */

const NAV_LINKS = [
  { href: '/rooms', label: 'Rooms' },
  { href: '/facilities', label: 'Facilities' },
  { href: '/about', label: 'About' },
  { href: '/contact', label: 'Contact' },
] as const;

function BookNowButton({ className = '' }: { className?: string }) {
  return (
    <Link
      href="/book"
      className={`tap-target inline-flex items-center justify-center rounded-md bg-surface-inverse px-4 text-sm font-semibold text-text-on-inverse transition-colors duration-150 hover:bg-neutral-800 ${className}`}
    >
      Book now
    </Link>
  );
}

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-50 border-b border-border bg-surface-raised">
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
                  className="tap-target inline-flex items-center rounded-md px-3 text-sm font-medium text-text transition-colors duration-150 hover:text-text-accent"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <BookNowButton className="ml-auto md:ml-3" />

        {/* Narrow viewports: the same links behind a no-JavaScript disclosure. */}
        <details className="group relative md:hidden">
          <summary
            className="tap-target flex list-none items-center justify-center rounded-md text-text marker:content-none"
            aria-label="Open navigation"
          >
            <MenuIcon className="text-2xl" />
          </summary>

          <nav
            aria-label="Main"
            className="absolute right-0 z-50 mt-2 w-56 rounded-lg border border-border bg-surface-raised p-2 shadow-lg"
          >
            <ul className="flex flex-col gap-1">
              {NAV_LINKS.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="tap-target flex items-center rounded-md px-3 text-base font-medium text-text hover:bg-surface-sunken"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </details>
      </div>
    </header>
  );
}
