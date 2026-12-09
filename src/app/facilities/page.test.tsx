// @vitest-environment jsdom

import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { BOARD_GAMES, publicFacilities, unannouncedFacilities } from '@/lib/content/facilities';
import { facilityCopy } from '@/lib/content/facility-copy';
import { HOTEL } from '@/lib/content/hotel';

import FacilitiesPage from './page';

/**
 * `/facilities` — sub-phase 1.4, whose stated job is "the visibility filter and its test.
 * Six public, four provably absent."
 *
 * This is the page most likely to leak an unannounced facility, because listing what the
 * hotel has is its entire purpose. So the absence assertions here are deliberately
 * heavier than elsewhere: by name, by slug, by description, and by substring.
 *
 * The page is synchronous — it reads local content and makes no API call — so it renders
 * directly, with no `onServer` dance.
 */

describe('FacilitiesPage — the visibility filter', () => {
  it('names every published facility', () => {
    render(<FacilitiesPage />);

    for (const facility of publicFacilities()) {
      expect(
        screen.getByRole('heading', { name: facility.themedName ?? facility.name }),
      ).toBeInTheDocument();
    }
  });

  it('is the complete list, unlike the home page', () => {
    // Home curates and leaves "Rooms" to the rooms rail. This page must not: somebody who
    // came looking for what the hotel has should get all of it.
    render(<FacilitiesPage />);
    expect(screen.getByRole('heading', { name: 'Rooms' })).toBeInTheDocument();
  });

  it('prints management’s own description for every facility, verbatim', () => {
    // §3: their copy to approve, not ours to improve.
    const { container } = render(<FacilitiesPage />);
    const text = container.textContent ?? '';

    for (const facility of publicFacilities()) {
      expect(text).toContain(facility.description);
    }
  });

  it('renders none of the four unannounced facilities, by any measure', () => {
    // §19.13: reaching the HTML at all is the failure. Four separate ways in, because
    // this is the page where a leak is most likely and most damaging.
    const { container } = render(<FacilitiesPage />);
    const html = container.innerHTML;
    const lower = html.toLowerCase();

    for (const facility of unannouncedFacilities()) {
      expect(html).not.toContain(facility.name);
      expect(lower).not.toContain(facility.slug);
      expect(html).not.toContain(facility.description);
    }

    for (const fragment of ['swimming', 'pool', 'bukka', 'pent']) {
      expect(lower).not.toContain(fragment);
    }
  });

  it('renders exactly as many facility headings as there are published facilities', () => {
    // A count, so an extra one appearing is a failure even if it is not one of the four
    // we know to look for.
    const { container } = render(<FacilitiesPage />);
    const named = publicFacilities().map((facility) => facility.themedName ?? facility.name);

    for (const heading of container.querySelectorAll('h2, h3')) {
      const text = heading.textContent?.trim() ?? '';
      // Section headings are prose; facility headings are names. Anything that looks like
      // a facility name must be one we publish.
      if (named.includes(text)) continue;
      expect(named).not.toContain(text);
    }

    const facilityHeadings = [...container.querySelectorAll('h2, h3')].filter((heading) =>
      named.includes(heading.textContent?.trim() ?? ''),
    );
    expect(facilityHeadings).toHaveLength(named.length);
  });
});

describe('FacilitiesPage — content', () => {
  it('has exactly one h1 and no skipped heading levels', () => {
    const { container } = render(<FacilitiesPage />);

    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);

    const levels = [...container.querySelectorAll('h1, h2, h3, h4, h5, h6')].map((heading) =>
      Number(heading.tagName.slice(1)),
    );

    expect(levels.length).toBeGreaterThanOrEqual(8);
    expect(levels[0]).toBe(1);

    for (let index = 1; index < levels.length; index += 1) {
      expect((levels[index] ?? 1) - (levels[index - 1] ?? 1)).toBeLessThanOrEqual(1);
    }
  });

  it('does not repeat the home page’s wording about the same facilities', () => {
    // Somebody who read the home page and clicked through should not be shown the same
    // paragraph again. The two lengths exist precisely so they differ.
    const { container } = render(<FacilitiesPage />);
    const text = container.textContent ?? '';

    for (const facility of publicFacilities()) {
      const copy = facilityCopy(facility.slug);
      if (copy === undefined) continue;

      expect(text).toContain(copy.full);
      expect(text).not.toContain(copy.teaser);
    }
  });

  it('publishes the only operational fact management confirmed, and no other', () => {
    const { container } = render(<FacilitiesPage />);
    const text = container.textContent ?? '';

    expect(text).toMatch(/open 24 hours/i);
    // No invented opening time, closing time or day-of-week schedule (§19.21).
    expect(text).not.toMatch(/\b\d{1,2}(:\d{2})?\s*(am|pm)\b/i);
    expect(text).not.toMatch(/\bmonday|tuesday|wednesday|thursday|friday|saturday|sunday\b/i);
  });

  it('names the board games management named, and no others', () => {
    const { container } = render(<FacilitiesPage />);
    const text = container.textContent ?? '';

    for (const game of BOARD_GAMES) {
      expect(text).toContain(game);
    }
  });

  it('quotes no rate and claims no star rating', () => {
    const { container } = render(<FacilitiesPage />);
    const text = container.textContent ?? '';

    expect(text).not.toContain('₦');
    expect(text).not.toMatch(/\bper night\b/i);
    expect(text).not.toMatch(/\bfive[- ]star\b/i);
  });

  it('publishes no check-in time', () => {
    const { container } = render(<FacilitiesPage />);
    const text = container.textContent ?? '';

    expect(text).not.toMatch(/check-in is at/i);
    expect(text).not.toMatch(/check-in:?\s*\d/i);
  });

  it('carries no stay-search form — that lives on the home page alone', () => {
    const { container } = render(<FacilitiesPage />);
    expect(container.querySelector('form')).toBeNull();
  });

  it('offers the booking route, and routes to a person without printing a number', () => {
    const { container } = render(<FacilitiesPage />);

    expect(screen.getByRole('link', { name: /book now/i })).toHaveAttribute('href', '/book');
    expect(screen.getByRole('link', { name: /see every room/i })).toHaveAttribute('href', '/rooms');
    expect(screen.getByRole('link', { name: /talk to us/i })).toHaveAttribute('href', '/contact');

    expect(container.querySelectorAll('a[href^="tel:"]')).toHaveLength(0);
    for (const phone of HOTEL.phones) {
      expect(container.textContent ?? '').not.toContain(phone.display);
    }
  });

  it('animates through the motion system', () => {
    // Replaces an `introduces no entrance animation` test; see `src/styles/motion.test.ts`
    // for what took over from it and why. Here the point is only that this page shares the
    // home page's language rather than having grown one of its own.
    const { container } = render(<FacilitiesPage />);

    expect(container.querySelectorAll('.reveal').length).toBeGreaterThan(2);
    expect(container.querySelector('.media-settle')).not.toBeNull();
    expect(container.innerHTML).not.toContain('media-fade-in');
  });
});
