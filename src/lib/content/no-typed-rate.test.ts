import { readFileSync, readdirSync } from 'node:fs';
import { extname, join, relative } from 'node:path';

import { describe, expect, it } from 'vitest';

/**
 * **No rate is ever typed into a page or a component.**
 *
 * §19.12 makes a hard-coded or invented room rate a rejection, and §11.5 calls a
 * plausible-looking placeholder rate "the worst possible placeholder". Every figure on
 * this site is rendered from catalogue data through `lib/domain/money.ts`, which is also
 * the only module permitted to divide by 100 or to know what a currency symbol looks
 * like.
 *
 * This replaces a narrower assertion that used to live on the home page's test — that the
 * rendered page contained no `₦`. That check stopped working the day a page legitimately
 * rendered a price from fixture data, and it only ever covered one page. A source scan
 * covers every page and component, including ones nobody has written yet, and it cannot
 * be satisfied by a page that merely happens not to render the offending literal today.
 *
 * Like `no-date-parsing.test.ts`, the allowlist is the enforcement mechanism rather than
 * a loophole: adding to it is a visible, reviewable act.
 */

const SRC = join(process.cwd(), 'src');
const SCANNED = ['app', 'components'];

/**
 * Files permitted to contain a money-shaped literal, each for a stated reason.
 *
 * A recurring and expected entry here is a page's own test asserting that the page quotes
 * no rate: to prove a currency mark is absent, the test has to name it. That is the
 * guard working, not a loophole — each new page test lands here deliberately, which is
 * the friction this allowlist exists to create.
 */
const ALLOWED = new Map<string, string>([
  [
    'app/contact/page.test.tsx',
    'Asserts that /contact quotes no rate, so it names the currency mark in order to prove its absence from the rendered page.',
  ],
  [
    'app/about/page.test.tsx',
    'Asserts that /about quotes no rate, so it names the currency mark in order to prove its absence from the rendered page.',
  ],
  [
    'components/rooms/catalogue.test.tsx',
    'Asserts that RoomCard renders ₦45,000.00 from fixture data. The figure is the expected output of a formatter, not a rate typed into a component.',
  ],
  [
    'components/rooms/room-page.test.tsx',
    'Asserts the same for RateBlock on the room detail page: the expected output of money.ts against a fixture value.',
  ],
  [
    'components/rooms/home-rooms.test.tsx',
    'Builds a fixture category with a kobo basePrice and asserts CardRate formats it to ₦45,000.00. Both the input and the expected output are the test subject, not a rate written into a component.',
  ],
  [
    'app/facilities/page.test.tsx',
    'Asserts that /facilities quotes no rate, so it names the currency mark in order to prove its absence from the rendered page.',
  ],
  [
    'app/page.test.tsx',
    'Scans the rendered home page for currency marks and money-shaped figures in order to assert their absence, so it necessarily contains the patterns it looks for.',
  ],
]);

function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) return sourceFiles(full);
    return ['.ts', '.tsx'].includes(extname(entry.name)) ? [full] : [];
  });
}

/**
 * Comments are stripped before scanning.
 *
 * A comment cannot render, and these rules are written about often enough that scanning
 * them produces noise rather than signal — `card-rate.tsx` explains that the currency
 * comes from the payload and "is never a hard-coded ₦", which is the correct thing for it
 * to say and exactly what this test would otherwise flag.
 */
function code(source: string): string {
  return source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
}

const PATTERNS = {
  'a naira sign': {
    pattern: /\u20a6/g,
    explanation:
      'The currency is read from the payload. money.ts formats it; nothing else names it.',
  },
  'a currency code literal': {
    pattern: /['"`]NGN['"`]/g,
    explanation: 'Same reason: the payload carries the currency, so a component never spells one.',
  },
  'a digit-grouped money figure': {
    pattern: /\b\d{1,3}(?:,\d{3})+\b|\b\d+(?:_\d{3})+/g,
    explanation: 'A figure like 45,000 or 4_500_000 in a page or component is a typed rate.',
  },
  'a fallback for a missing rate': {
    pattern: /basePrice\s*(?:\?\?|\|\|)/g,
    explanation:
      'A default for an absent rate IS an invented rate. The unpriced state is a different rendering, not a different number.',
  },
} as const satisfies Record<string, { pattern: RegExp; explanation: string }>;

describe('the typed-rate ban', () => {
  const files = SCANNED.flatMap((dir) => sourceFiles(join(SRC, dir)));

  it('scans a plausible number of source files', () => {
    // Guards the guard: a broken walk would pass everything below while checking nothing.
    expect(files.length).toBeGreaterThan(15);
  });

  for (const [name, { pattern, explanation }] of Object.entries(PATTERNS)) {
    it(`finds no page or component containing ${name}`, () => {
      const offenders: string[] = [];

      for (const file of files) {
        const key = relative(SRC, file).split('\\').join('/');
        if (ALLOWED.has(key)) continue;

        const matches = code(readFileSync(file, 'utf8')).match(new RegExp(pattern.source, 'g'));
        if (matches !== null) {
          offenders.push(`${key} — ${matches.slice(0, 3).join(', ')}`);
        }
      }

      expect(
        offenders,
        [
          '',
          `These files contain ${name}:`,
          ...offenders.map((entry) => `  - ${entry}`),
          '',
          explanation,
          '',
        ].join('\n'),
      ).toEqual([]);
    });
  }

  it('keeps the allowlist honest', () => {
    for (const [key, reason] of ALLOWED) {
      const source = code(readFileSync(join(SRC, key), 'utf8'));
      const matched = Object.values(PATTERNS).some(
        ({ pattern }) => source.match(new RegExp(pattern.source, 'g')) !== null,
      );

      expect(matched, `${key} is allowlisted but no longer needs to be`).toBe(true);
      expect(reason.length, `${key} needs a reason`).toBeGreaterThan(20);
    }
  });

  it('recognises the shapes it is looking for', () => {
    // A sanity check on the patterns themselves.
    const grouped = PATTERNS['a digit-grouped money figure'].pattern;

    expect('₦45,000'.match(PATTERNS['a naira sign'].pattern)).not.toBeNull();
    expect("const c = 'NGN';".match(PATTERNS['a currency code literal'].pattern)).not.toBeNull();
    expect('4_500_000'.match(grouped)).not.toBeNull();
    expect('45,000'.match(grouped)).not.toBeNull();
    expect(
      'room.basePrice ?? 0'.match(PATTERNS['a fallback for a missing rate'].pattern),
    ).not.toBeNull();

    // Not money: a four-digit year, a viewport unit, a plain integer.
    expect('2026'.match(grouped)).toBeNull();
    expect('sizes="100vw"'.match(grouped)).toBeNull();
  });
});
