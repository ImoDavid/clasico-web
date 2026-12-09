// @vitest-environment jsdom

import { render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { hotelApi, resetHotelApi } from '@/lib/api/adapters';
import { publicFacilities } from '@/lib/content/facilities';
import { HOTEL } from '@/lib/content/hotel';
import { formatMoney } from '@/lib/domain/money';
import { publicEnv, resetServerEnv } from '@/lib/env';

import HomePage from './page';

/**
 * The home page, end to end — the first page-level suite in this repository.
 *
 * It exists because the §11.3 proof is only a proof when it scans a whole rendered page.
 * "The four unannounced facilities appear nowhere" cannot be established by testing
 * components one at a time: the question is whether anything in the composed output —
 * the hero, the rooms rail, the facility sections, *and the JSON-LD script* — names them.
 *
 * `render(await HomePage())` works because every child of the page is a synchronous
 * component. It is not a faithful React Server Components render and is not a substitute
 * for the build; it is a DOM to make assertions against.
 *
 * Each block runs under one fixture scenario, because the three say different things:
 * `unpriced` is the state that ships today, `default` is the state that proves prices
 * come from data, and `empty` is the state a catalogue with nothing in it must survive.
 */

function withScenario(scenario: string) {
  beforeEach(() => {
    // serverEnv() validates HOTEL_API_BASE_URL and has no default for it.
    vi.stubEnv('HOTEL_API_BASE_URL', 'http://localhost:3000/api/v1');
    vi.stubEnv('HOTEL_API_ADAPTER', 'fixture');
    vi.stubEnv('HOTEL_FIXTURE_SCENARIO', scenario);
    // Both are memoised for the life of the process; both must be dropped per scenario.
    resetServerEnv();
    resetHotelApi();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    resetServerEnv();
    resetHotelApi();
  });
}

/**
 * Run something the way the server runs it: with no `window`.
 *
 * `serverEnv()` throws when `window` is defined — deliberately, because server
 * configuration must never reach the client bundle (§15) — and jsdom defines one. So the
 * page's own body, which is where every read happens, executes with the DOM global
 * removed, and the element tree it returns is rendered into jsdom afterwards as normal.
 *
 * That is closer to the truth than the trick looks: the page body really does run where
 * there is no window, and its children really do render where there is one.
 */
async function onServer<T>(fn: () => T | Promise<T>): Promise<T> {
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'window');
  Reflect.deleteProperty(globalThis, 'window');

  try {
    return await fn();
  } finally {
    if (descriptor !== undefined) Object.defineProperty(globalThis, 'window', descriptor);
  }
}

async function renderHome() {
  return render(await onServer(() => HomePage()));
}

/**
 * Rendered text as a guest reads it.
 *
 * jsdom counts the JSON-LD script's contents as text, which would let a `₦` in the
 * structured data pass a check on what the page "says". Scripts are asserted on
 * separately, and deliberately — see the structured-data block below.
 */
function visibleText(node: Node): string {
  if (node instanceof HTMLScriptElement) return '';
  if (node.nodeType === Node.TEXT_NODE) return node.textContent ?? '';

  let out = '';
  node.childNodes.forEach((child) => {
    out += visibleText(child);
  });
  return out;
}

/** A parsed JSON-LD document, narrowed by a guard rather than asserted. */
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

const UNANNOUNCED = ['Swimming Pool', 'Pool Bar', 'Pent Bar', 'Bukka Clasico'];

describe('HomePage — the state that ships (unpriced)', () => {
  withScenario('unpriced');

  it('has exactly one h1', async () => {
    await renderHome();
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
  });

  it('puts its headings in order, with no level skipped', async () => {
    const { container } = await renderHome();

    const levels = [...container.querySelectorAll('h1, h2, h3, h4, h5, h6')].map((heading) =>
      Number(heading.tagName.slice(1)),
    );

    // A page that rendered almost nothing would pass the ordering check trivially.
    expect(levels.length).toBeGreaterThanOrEqual(8);
    expect(levels[0]).toBe(1);

    for (let index = 1; index < levels.length; index += 1) {
      const previous = levels[index - 1] ?? 1;
      const current = levels[index] ?? 1;
      expect(current - previous).toBeLessThanOrEqual(1);
    }
  });

  it('gives every published facility a heading, driven by the registry', async () => {
    const { container } = await renderHome();
    const text = visibleText(container);

    // Rooms have their own section, so the facility of that name is not repeated. Every
    // other published facility gets its own place on the page — and the bars are
    // introduced by their themed names, which is how management named them.
    for (const facility of publicFacilities().filter((item) => item.slug !== 'rooms')) {
      expect(
        screen.getByRole('heading', { name: facility.themedName ?? facility.name }),
      ).toBeInTheDocument();
      // Management's own description, verbatim. §3 makes this their copy, not ours.
      expect(text).toContain(facility.description);
    }
  });

  it('renders none of the four unannounced facilities anywhere in the page', async () => {
    // §19.13: reaching the HTML at all is the failure — hidden with CSS is not hidden.
    // innerHTML rather than textContent, so this covers attributes, image paths and the
    // JSON-LD too.
    const { container } = await renderHome();
    const html = container.innerHTML;

    for (const name of UNANNOUNCED) {
      expect(html).not.toContain(name);
    }

    // Substring scans, deliberately broader than the four names. On this site a stray
    // "pool table" or "bukka" in copy is a §11.3 incident until proven otherwise.
    for (const fragment of ['swimming', 'pool', 'bukka', 'pent bar']) {
      expect(html.toLowerCase()).not.toContain(fragment);
    }
  });

  it('quotes no rate, because management has supplied none', async () => {
    const { container } = await renderHome();
    const text = visibleText(container);

    expect(text).not.toContain('₦');
    expect(text).not.toMatch(/\bNGN\b/);
    expect(text).not.toMatch(/\bper night\b/i);
    // Any money-shaped figure at all, whatever mark it carries.
    expect(text).not.toMatch(/\d[\d,]*\.\d{2}/);
  });

  it('says once that rates are pending, and routes to a person', async () => {
    const { container } = await renderHome();

    expect(visibleText(container)).toMatch(/rates are being confirmed with the hotel/i);
    // The numbers themselves now live on /contact and in the footer only.
    expect(container.querySelector('a[href="/contact"]')).not.toBeNull();
  });

  it('publishes no check-in time and no star rating', async () => {
    const { container } = await renderHome();
    const text = visibleText(container);

    expect(text).not.toMatch(/check-in is at/i);
    expect(text).not.toMatch(/check-in:?\s*\d/i);
    expect(text).not.toMatch(/\bfive[- ]star\b/i);
  });

  it('carries the stay search, as a plain GET form to the funnel', async () => {
    const { container } = await renderHome();
    const forms = container.querySelectorAll('form');

    // Exactly one: the owner's instruction is that the availability search appears on the
    // home page and nowhere else, and twice on one page would be twice as wrong.
    expect(forms).toHaveLength(1);
    expect(forms[0]).toHaveAttribute('action', '/book');
    expect(forms[0]).toHaveAttribute('method', 'get');

    // The five params the funnel travels on (§10.1).
    for (const name of ['checkIn', 'checkOut', 'rooms', 'adults', 'children']) {
      expect(container.querySelector(`[name="${name}"]`)).not.toBeNull();
    }
  });

  it('puts the search inside the hero, above everything else on the page', async () => {
    const { container } = await renderHome();

    const heading = container.querySelector('h1');
    const form = container.querySelector('form');
    expect(heading).not.toBeNull();
    expect(form).not.toBeNull();

    // The form shares the hero section with the h1 rather than sitting below it.
    expect(heading?.closest('section')?.contains(form)).toBe(true);
  });

  it('makes each room card a single link to its room, with no Book Now of its own', async () => {
    await renderHome();
    const rooms = await onServer(() => hotelApi().getRoomCategories());

    for (const room of rooms) {
      const card = screen.getByRole('heading', { name: room.name }).closest('article');
      expect(card).not.toBeNull();

      // One destination per card. The whole surface is clickable via a stretched ::after
      // on this anchor, so a second link would be a second tab stop over the same card.
      const links = card?.querySelectorAll('a') ?? [];
      expect(links).toHaveLength(1);
      expect(links[0]).toHaveAttribute('href', `/rooms/${room.slug}`);
    }
  });

  it('asks for the booking once, for the whole page', async () => {
    const { container } = await renderHome();

    const bookingLinks = [...container.querySelectorAll('a[href^="/book"]')];
    expect(bookingLinks).toHaveLength(1);
    expect(bookingLinks[0]).toHaveAttribute('href', '/book');
  });

  it('no longer carries the location or policy blocks', async () => {
    // Removed on the owner's instruction. The address, both numbers, the email and the
    // check-out time all remain in the site footer on every page, so nothing was lost —
    // only the duplicate mid-page listings.
    const { container } = await renderHome();

    expect(container.querySelector('address')).toBeNull();
    expect(container.querySelector('section[aria-labelledby="home-location"]')).toBeNull();
    expect(container.querySelector('section[aria-labelledby="home-policies"]')).toBeNull();
  });

  it('prints no telephone number — those live on /contact and in the footer', async () => {
    const { container } = await renderHome();
    expect(container.querySelectorAll('a[href^="tel:"]')).toHaveLength(0);
    for (const phone of HOTEL.phones) {
      expect(container.textContent ?? '').not.toContain(phone.display);
    }
  });

  it('animates through the motion system, and animates the hero without fading it', async () => {
    // This replaces an `introduces no entrance animation` test. The instruction behind
    // that test — that the site carry no entrance animations — was reversed by the owner,
    // and `src/styles/motion.test.ts` now holds the line that matters instead: motion is
    // allowed, but only from a named pattern. What is asserted here is this page's half of
    // it, because the home page is where the language is set.
    const { container } = await renderHome();

    // The sections arrive on scroll, and the hero's text arrives in sequence on load.
    expect(container.querySelectorAll('.reveal').length).toBeGreaterThan(2);
    expect(container.querySelector('.enter-sequence')).not.toBeNull();

    // The hero image settles by scale and is never faded.
    //
    // This is the load-bearing assertion in this test. The hero photograph is the
    // largest-contentful-paint element, Chrome does not count an element at `opacity: 0`
    // as painted, and CI fails this project above 2000ms LCP on a throttled mobile
    // profile — so fading it in would charge the site's most-watched metric for a
    // flourish. `media-settle` animates `transform` only; `media-fade-in` was the old
    // opacity-based utility and is gone. If it ever comes back on a hero, LCP regresses
    // for a reason nobody will find by reading the CSS.
    const hero = container.querySelector('.media-settle');
    expect(hero).not.toBeNull();
    expect(container.innerHTML).not.toContain('media-fade-in');
  });
});

describe('HomePage — priced catalogue (default)', () => {
  withScenario('default');

  it('shows a figure for every room, and every figure comes from the data', async () => {
    const { container } = await renderHome();
    const rooms = await onServer(() => hotelApi().getRoomCategories());
    const text = visibleText(container);

    const priced = rooms.filter((room) => room.basePrice !== undefined);
    expect(priced.length).toBeGreaterThan(0);

    for (const room of priced) {
      const price = room.basePrice;
      if (price === undefined) continue;
      expect(text).toContain(formatMoney(price, room.currency));
    }

    // One figure per priced room and not one more: a rate typed into the page would show
    // up here as an extra.
    expect(text.match(/₦/g) ?? []).toHaveLength(priced.length);
  });

  it('drops the rates-pending notice once there are rates', async () => {
    const { container } = await renderHome();
    expect(visibleText(container)).not.toMatch(/rates are being confirmed/i);
  });

  it('still routes to a person without the pending notice', async () => {
    // The notice carries the route in the unpriced state. When it goes, the closing band
    // has to be the one keeping a way through on the page.
    const { container } = await renderHome();
    expect(container.querySelector('a[href="/contact"]')).not.toBeNull();
  });

  it('still names none of the unannounced facilities', async () => {
    const { container } = await renderHome();
    for (const name of UNANNOUNCED) {
      expect(container.innerHTML).not.toContain(name);
    }
  });
});

describe('HomePage — nothing in the catalogue (empty)', () => {
  withScenario('empty');

  it('omits the rooms section rather than rendering an empty rail', async () => {
    const { container } = await renderHome();

    expect(container.querySelector('section[aria-labelledby="home-rooms"]')).toBeNull();
    expect(screen.queryByRole('link', { name: /see every room/i })).toBeNull();
  });

  it('still reads as a finished page', async () => {
    const { container } = await renderHome();

    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(container.querySelector('form')).toHaveAttribute('action', '/book');
    expect(container.querySelector('a[href="/contact"]')).not.toBeNull();
    // The facilities still carry the page on their own.
    expect(screen.getByRole('heading', { name: 'Santiago Bernabeau Bar' })).toBeInTheDocument();
  });

  it('still names none of the unannounced facilities', async () => {
    const { container } = await renderHome();
    for (const name of UNANNOUNCED) {
      expect(container.innerHTML).not.toContain(name);
    }
  });
});

describe('HomePage — structured data', () => {
  withScenario('unpriced');

  function parseJsonLd(container: HTMLElement): Record<string, unknown> {
    const script = container.querySelector('script[type="application/ld+json"]');
    const parsed: unknown = JSON.parse(script?.textContent ?? '{}');
    if (!isRecord(parsed)) throw new Error('The page rendered no JSON-LD object.');
    return parsed;
  }

  it('describes the hotel for search engines', async () => {
    const { container } = await renderHome();
    const document = parseJsonLd(container);

    expect(document['@type']).toBe('Hotel');
    expect(document['name']).toBe(HOTEL.name);
    expect(document['url']).toBe(`${publicEnv.siteUrl.replace(/\/$/, '')}/`);
    // Management's own description still reaches search engines even though the page's
    // visible introduction is now written copy.
    expect(document['description']).toBe(HOTEL.description);
  });

  it('marks up no price and no check-in time', async () => {
    const { container } = await renderHome();
    const serialised = JSON.stringify(parseJsonLd(container));

    expect(serialised).not.toMatch(/checkin/i);
    expect(serialised).not.toContain('offers');
    expect(serialised).not.toContain('priceRange');
    expect(serialised).not.toContain('starRating');
  });
});
