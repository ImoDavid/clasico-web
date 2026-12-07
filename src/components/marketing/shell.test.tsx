// @vitest-environment jsdom

import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { SkipLink } from '@/components/ui/skip-link';
import { HOTEL } from '@/lib/content/hotel';

import { SiteFooter } from './site-footer';
import { SiteHeader } from './site-header';

/**
 * The accessible structure the DOM can prove (§16.3).
 *
 * This is explicitly *not* the visual pass: real contrast, real focus visibility, real
 * touch targets and whether the thing looks good are the owner's manual review in a
 * browser, and §13 and §12 are its checklist. What is testable here is structure —
 * landmarks, headings, labels, and the links that have to work.
 */

describe('SkipLink', () => {
  it('is a real link to the main landmark, so it can be focused', () => {
    render(<SkipLink targetId="main" />);

    const link = screen.getByRole('link', { name: /skip to content/i });
    expect(link).toHaveAttribute('href', '#main');
  });
});

describe('SiteHeader', () => {
  it('names the home link for a screen reader, since the mark is a wordmark', () => {
    render(<SiteHeader />);
    expect(
      screen.getByRole('link', { name: /el clasico hotel and suites, home/i }),
    ).toHaveAttribute('href', '/');
  });

  it('keeps Book now outside the collapsible menu', () => {
    // §4: the only revenue path on the site stays reachable with a thumb without opening
    // anything. If this ever moves inside the disclosure, that is a conversion
    // regression, not a layout tweak.
    const { container } = render(<SiteHeader />);

    const disclosure = container.querySelector('details');
    expect(disclosure).not.toBeNull();

    const bookNow = screen.getAllByRole('link', { name: /book now/i });
    expect(bookNow.length).toBeGreaterThan(0);

    for (const link of bookNow) {
      expect(disclosure?.contains(link)).toBe(false);
    }
  });

  it('offers the mobile menu as a no-JavaScript disclosure', () => {
    // A <details> works while the bundle is still loading on a congested connection,
    // which is why no Radix dependency is installed for it yet.
    const { container } = render(<SiteHeader />);

    const disclosure = container.querySelector('details');
    const summary = disclosure?.querySelector('summary');

    expect(summary).not.toBeNull();
    expect(summary).toHaveAttribute('aria-label', 'Open navigation');
  });

  it('starts with the menu closed', () => {
    const { container } = render(<SiteHeader />);
    expect(container.querySelector('details')?.hasAttribute('open')).toBe(false);
  });

  it('links to every section of the site', () => {
    render(<SiteHeader />);

    for (const [label, href] of [
      ['Rooms', '/rooms'],
      ['Facilities', '/facilities'],
      ['About', '/about'],
      ['Contact', '/contact'],
    ] as const) {
      // Rendered twice, once per breakpoint, with one copy display:none — so assert at
      // least one and that they all point to the right place.
      const links = screen.getAllByRole('link', { name: label });
      expect(links.length).toBeGreaterThan(0);
      for (const link of links) expect(link).toHaveAttribute('href', href);
    }
  });
});

describe('SiteFooter', () => {
  it('makes both phone numbers tappable', () => {
    // On a phone a number that cannot be tapped is a dead end, and a phone call is the
    // hotel's only cancellation route.
    render(<SiteFooter />);

    for (const phone of HOTEL.phones) {
      const link = screen.getByRole('link', { name: new RegExp(phone.display) });
      expect(link).toHaveAttribute('href', `tel:${phone.tel}`);
    }
  });

  it('makes the email address a mailto link', () => {
    render(<SiteFooter />);
    expect(screen.getByRole('link', { name: new RegExp(HOTEL.email) })).toHaveAttribute(
      'href',
      `mailto:${HOTEL.email}`,
    );
  });

  it('publishes no unverified social link', () => {
    // Management's record says to keep social links pending until supplied and verified,
    // and §19.21 makes publishing an invented or unconfirmed URL a rejection.
    const { container } = render(<SiteFooter />);
    const html = container.innerHTML;

    expect(html).not.toContain('facebook.com');
    expect(html).not.toContain('instagram.com');
  });

  it('never leaks a tracking parameter from the recorded URLs', () => {
    const { container } = render(<SiteFooter />);
    expect(container.innerHTML).not.toContain('utm_source');
  });

  it('says plainly that rates are confirmed at booking', () => {
    render(<SiteFooter />);
    expect(
      screen.getByText(/rates and availability are confirmed at the time of booking/i),
    ).toBeInTheDocument();
  });

  it('publishes check-out but never a check-in time', () => {
    // §11.4, the sharpest trap on the site. Check-out at noon is confirmed; a check-in
    // time has not been established and publishing one would make it policy.
    const { container } = render(<SiteFooter />);
    const text = container.textContent ?? '';

    expect(text).toMatch(/check-out is at 12:00 noon/i);
    expect(text).not.toMatch(/check-in is at/i);
    expect(text).not.toMatch(/check-in:\s*\d/i);
  });
});

/**
 * `describe('HomePage')` used to live here.
 *
 * It moved to `src/app/page.test.tsx` when the home page started fetching its rooms and
 * became an async server component. That suite renders the whole composed page under
 * three fixture scenarios, which is what the §11.3 "the four unannounced facilities
 * appear nowhere" proof actually requires. This file is the shell: the skip link, the
 * header and the footer.
 */
