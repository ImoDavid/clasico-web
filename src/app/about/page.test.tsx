// @vitest-environment jsdom

import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { BOARD_GAMES, unannouncedFacilities } from '@/lib/content/facilities';
import { HOTEL } from '@/lib/content/hotel';

import AboutPage from './page';

/**
 * `/about` — sub-phase 1.5, and the **only** page on this site permitted to mention a
 * swimming pool.
 *
 * §11.3 grants exactly one exception: the pool "may be mentioned as a future plan in the
 * *About* narrative — that is the hotel's own description of its vision — but it is not a
 * facility listing, not a card, and not a gallery entry." An exception with no boundary
 * is just a leak with better paperwork, so the boundary is asserted here in detail.
 *
 * The line that matters: management's lower-case "swimming pool", inside their own vision
 * sentence, in the future tense — not the proper-noun "Swimming Pool" that names the
 * unannounced facility, and never the Pool Bar, which is a separate facility with no
 * exception at all.
 */

describe('AboutPage — the swimming pool exception, and its limits', () => {
  it('mentions the pool only inside management’s own vision sentence', () => {
    const { container } = render(<AboutPage />);
    const text = container.textContent ?? '';
    const vision = HOTEL.narrative[2] ?? '';

    expect(vision).toContain('swimming pool');
    expect(text).toContain(vision);
  });

  it('says "swimming" exactly once on the whole page', () => {
    // Once is management's sentence. Twice means somebody added a second mention, which
    // is how a plan quietly becomes a feature.
    const { container } = render(<AboutPage />);
    const text = (container.textContent ?? '').toLowerCase();

    expect(text.match(/swimming/g) ?? []).toHaveLength(1);
  });

  it('keeps it in the future tense, and labels it as a plan', () => {
    const { container } = render(<AboutPage />);
    const text = container.textContent ?? '';

    expect(text).toContain('plans to introduce a swimming pool in the future');
    // Ours, immediately after, so the paragraph above cannot be read as a promise.
    expect(text).toMatch(/plan rather than a promise/i);
    expect(text).toMatch(/not here yet/i);
  });

  it('never presents the pool as a facility', () => {
    // The exception is for a sentence in a narrative. A heading, a list item or a link
    // would make it a facility listing, which §11.3 forbids outright.
    const { container } = render(<AboutPage />);

    for (const heading of container.querySelectorAll('h1, h2, h3, h4, h5, h6')) {
      expect((heading.textContent ?? '').toLowerCase()).not.toContain('pool');
    }
    for (const item of container.querySelectorAll('li')) {
      expect((item.textContent ?? '').toLowerCase()).not.toContain('pool');
    }
    for (const link of container.querySelectorAll('a')) {
      expect((link.textContent ?? '').toLowerCase()).not.toContain('pool');
    }
    for (const image of container.querySelectorAll('img')) {
      expect((image.getAttribute('alt') ?? '').toLowerCase()).not.toContain('pool');
      expect((image.getAttribute('src') ?? '').toLowerCase()).not.toContain('pool');
    }
  });

  it('never uses the facility’s proper name, only management’s prose', () => {
    // "Swimming Pool" capitalised is the facility in facilities.ts. Lower case inside a
    // sentence is management describing an ambition. The difference is the whole licence.
    const { container } = render(<AboutPage />);
    expect(container.innerHTML).not.toContain('Swimming Pool');
  });

  it('still renders none of the other unannounced facilities', () => {
    // The exception is for the pool alone. The Pool Bar in particular is a separate
    // facility and has no exception — it must not appear in any form.
    const { container } = render(<AboutPage />);
    const html = container.innerHTML;
    const lower = html.toLowerCase();

    for (const facility of unannouncedFacilities()) {
      if (facility.slug === 'swimming-pool') continue;
      expect(html).not.toContain(facility.name);
      expect(lower).not.toContain(facility.slug);
      expect(html).not.toContain(facility.description);
    }

    for (const fragment of ['pool bar', 'pent', 'bukka']) {
      expect(lower).not.toContain(fragment);
    }
  });
});

describe('AboutPage — the story', () => {
  it('prints management’s description in full, verbatim', () => {
    const { container } = render(<AboutPage />);
    const text = container.textContent ?? '';

    for (const paragraph of HOTEL.narrative) {
      expect(text).toContain(paragraph);
    }
  });

  it('names the board games management named', () => {
    const { container } = render(<AboutPage />);
    const text = container.textContent ?? '';

    for (const game of BOARD_GAMES) {
      expect(text).toContain(game);
    }
  });

  it('disclaims any affiliation with either club, and shows no badge', () => {
    const { container } = render(<AboutPage />);
    const text = container.textContent ?? '';

    expect(text).toMatch(/not affiliated with Real Madrid/i);
    expect(text).toMatch(/no club badges/i);
  });

  it('has exactly one h1 and no skipped heading levels', () => {
    const { container } = render(<AboutPage />);

    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);

    const levels = [...container.querySelectorAll('h1, h2, h3, h4, h5, h6')].map((heading) =>
      Number(heading.tagName.slice(1)),
    );

    expect(levels[0]).toBe(1);
    for (let index = 1; index < levels.length; index += 1) {
      expect((levels[index] ?? 1) - (levels[index - 1] ?? 1)).toBeLessThanOrEqual(1);
    }
  });

  it('carries no photograph, which is the point of the page', () => {
    // §18 calls this the page that proves the type scale. It is also the one page that
    // asks management for no photography at all.
    const { container } = render(<AboutPage />);
    expect(container.querySelectorAll('img')).toHaveLength(0);
  });

  it('quotes no rate, no check-in time and no star rating', () => {
    const { container } = render(<AboutPage />);
    const text = container.textContent ?? '';

    expect(text).not.toContain('₦');
    expect(text).not.toMatch(/\bper night\b/i);
    expect(text).not.toMatch(/\bfive[- ]star\b/i);
    expect(text).not.toMatch(/check-in is at/i);
  });

  it('carries no stay-search form — that lives on the home page alone', () => {
    const { container } = render(<AboutPage />);
    expect(container.querySelector('form')).toBeNull();
  });

  it('offers a way on, and both telephone numbers', () => {
    const { container } = render(<AboutPage />);

    expect(screen.getByRole('link', { name: /see every room/i })).toHaveAttribute('href', '/rooms');

    const telHrefs = [...container.querySelectorAll('a[href^="tel:"]')].map((link) =>
      link.getAttribute('href'),
    );
    for (const phone of HOTEL.phones) {
      expect(telHrefs).toContain(`tel:${phone.tel}`);
    }
  });
});
