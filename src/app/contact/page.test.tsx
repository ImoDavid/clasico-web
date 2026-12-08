// @vitest-environment jsdom

import { readFileSync, readdirSync } from 'node:fs';
import { extname, join, relative } from 'node:path';

import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { HOTEL } from '@/lib/content/hotel';
import { CANCELLATION_ROUTE, CHECK_IN, CHECK_OUT } from '@/lib/domain/policy';

import ContactPage from './page';

/**
 * `/contact` — sub-phase 1.7: "tappable `tel:` links for both numbers, the address, the
 * empty map slot (§14), and the cancellation route (§1)."
 *
 * It is also one of the two places on the whole site allowed to print a telephone number
 * openly, so the last block here is a source scan holding that rule for every page that
 * will ever exist, not just the ones written today.
 */

describe('ContactPage — the four things §18 asks for', () => {
  it('makes both numbers tappable', () => {
    const { container } = render(<ContactPage />);
    const telHrefs = [...container.querySelectorAll('a[href^="tel:"]')].map((link) =>
      link.getAttribute('href'),
    );

    for (const phone of HOTEL.phones) {
      expect(telHrefs).toContain(`tel:${phone.tel}`);
      expect(container.textContent ?? '').toContain(phone.display);
    }
  });

  it('gives the address in full', () => {
    const { container } = render(<ContactPage />);
    const address = container.querySelector('address');

    expect(address).not.toBeNull();
    expect(address?.textContent).toContain(HOTEL.address.street);
    expect(address?.textContent).toContain(HOTEL.address.area);
    expect(address?.textContent).toContain(HOTEL.address.city);
  });

  it('makes the email address a mailto link', () => {
    render(<ContactPage />);
    expect(screen.getByRole('link', { name: new RegExp(HOTEL.email) })).toHaveAttribute(
      'href',
      `mailto:${HOTEL.email}`,
    );
  });

  it('builds the map slot and leaves it empty, rather than guessing a pin', () => {
    // §14: a wrong pin is worse than no pin. The slot is reserved and says why it is
    // empty, so the gap is visible to whoever can close it.
    const { container } = render(<ContactPage />);

    expect(screen.getByRole('heading', { name: /finding us/i })).toBeInTheDocument();
    expect(container.querySelector('iframe')).toBeNull();
    expect(container.innerHTML).not.toContain('maps.google');
    expect(container.innerHTML).not.toContain('google.com/maps');
    // No coordinates of any kind.
    expect(container.innerHTML).not.toMatch(/\b-?\d{1,3}\.\d{4,}\b/);
  });

  it('carries the cancellation route, in management’s approved wording', () => {
    // There is no self-service cancellation anywhere on this site (ADR 11, §19.15), so
    // this page is the one that has to tell a guest how to reach a person.
    const { container } = render(<ContactPage />);
    expect(container.textContent ?? '').toContain(CANCELLATION_ROUTE.body);
  });
});

describe('ContactPage — the enquiry form', () => {
  it('collects only what a hotel needs to answer a question', () => {
    const { container } = render(<ContactPage />);

    for (const name of ['name', 'phone', 'reason', 'message']) {
      expect(container.querySelector(`[name="${name}"]`)).not.toBeNull();
    }

    // ADR 11 forbids all of these outright, and none is any of this site's business.
    for (const forbidden of ['nin', 'dob', 'birth', 'passport', 'card', 'cvv', 'password']) {
      expect(container.querySelector(`[name*="${forbidden}" i]`)).toBeNull();
    }
  });

  it('gives every field a real label', () => {
    const { container } = render(<ContactPage />);

    for (const control of container.querySelectorAll('input, select, textarea')) {
      const id = control.getAttribute('id');
      expect(id, 'every control needs an id to be labelled by').not.toBeNull();
      expect(container.querySelector(`label[for="${id ?? ''}"]`)).not.toBeNull();
    }
  });

  it('has a no-JavaScript fallback at all', () => {
    // The form needs a script to compose the handoff, so a visitor without one must be
    // told where to go instead.
    //
    // Only the element's presence can be asserted here: React fills `<noscript>` when it
    // renders on the server, and leaves it empty on a client render, which is what
    // Testing Library does. The *contents* are checked against the production HTML
    // instead — see the build verification in the commit for this change.
    const { container } = render(<ContactPage />);
    expect(container.querySelector('noscript')).not.toBeNull();
  });

  it('keeps the direct routes in plain HTML, above the form', () => {
    // The real fallback is not the noscript: it is that the numbers, the email and the
    // address are server-rendered markup that needs no script at all, and they come
    // first in the DOM. The form is the enhancement, not the route.
    const { container } = render(<ContactPage />);
    const html = container.innerHTML;

    const firstTel = html.indexOf('tel:');
    const form = html.indexOf('<form');

    expect(firstTel).toBeGreaterThan(-1);
    expect(form).toBeGreaterThan(-1);
    expect(firstTel).toBeLessThan(form);
  });

  it('says plainly that nothing is stored', () => {
    const { container } = render(<ContactPage />);
    expect(container.textContent ?? '').toMatch(/nothing is stored on this website/i);
  });
});

describe('ContactPage — what it must not say', () => {
  it('publishes check-out but never a check-in time', () => {
    const { container } = render(<ContactPage />);
    const text = container.textContent ?? '';

    expect(text).toContain(CHECK_OUT.body);
    expect(text).toContain(CHECK_IN.body);
    expect(text).not.toMatch(/check-in is at/i);
    expect(text).not.toMatch(/check-in:?\s*\d/i);
  });

  it('quotes no rate and claims no star rating', () => {
    const { container } = render(<ContactPage />);
    const text = container.textContent ?? '';

    expect(text).not.toContain('₦');
    expect(text).not.toMatch(/\bper night\b/i);
    expect(text).not.toMatch(/\bfive[- ]star\b/i);
  });

  it('names none of the four unannounced facilities', () => {
    const { container } = render(<ContactPage />);
    const lower = container.innerHTML.toLowerCase();

    for (const fragment of ['swimming', 'pool', 'bukka', 'pent bar']) {
      expect(lower).not.toContain(fragment);
    }
  });

  it('has exactly one h1 and no skipped heading levels', () => {
    const { container } = render(<ContactPage />);

    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);

    const levels = [...container.querySelectorAll('h1, h2, h3, h4, h5, h6')].map((heading) =>
      Number(heading.tagName.slice(1)),
    );

    expect(levels[0]).toBe(1);
    for (let index = 1; index < levels.length; index += 1) {
      expect((levels[index] ?? 1) - (levels[index - 1] ?? 1)).toBeLessThanOrEqual(1);
    }
  });
});

describe('the telephone numbers appear in exactly two places', () => {
  /**
   * The owner's rule: numbers are displayed openly on `/contact` and in the site footer,
   * and nowhere else. A floating WhatsApp control is planned as the quick route from any
   * page; until the sending number is confirmed, this is the arrangement.
   *
   * A source scan rather than a render check, because it has to hold for pages nobody has
   * written yet — the same shape as the `FACILITIES` and typed-rate guards.
   */
  const ALLOWED = new Set(['app/contact/page.tsx', 'components/marketing/site-footer.tsx']);

  it('is true of every page and component in the repository', () => {
    const SRC = join(process.cwd(), 'src');

    const walk = (dir: string): string[] =>
      readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
        const full = join(dir, entry.name);
        if (entry.isDirectory()) return walk(full);
        return ['.ts', '.tsx'].includes(extname(entry.name)) ? [full] : [];
      });

    const files = [join(SRC, 'app'), join(SRC, 'components')]
      .flatMap(walk)
      .filter((file) => !file.endsWith('.test.ts') && !file.endsWith('.test.tsx'));

    expect(files.length).toBeGreaterThan(15);

    const offenders = files
      .map((file) => relative(SRC, file).split('\\').join('/'))
      .filter((key) => !ALLOWED.has(key))
      .filter((key) => /tel:|HOTEL\.phones/.test(readFileSync(join(SRC, key), 'utf8')));

    expect(
      offenders,
      'A page or component prints a telephone number. They belong on /contact and in the site footer only — link to /contact instead.',
    ).toEqual([]);
  });
});
