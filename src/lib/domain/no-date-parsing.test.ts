import { readFileSync, readdirSync } from 'node:fs';
import { extname, join, relative } from 'node:path';

import { describe, expect, it } from 'vitest';

/**
 * The assertion §16.3 asks for by name: **no module parses an API date string with
 * `new Date()`.**
 *
 * §19.1 makes `new Date("2026-12-24")` anywhere near a stay date a rejection, because it
 * parses as UTC midnight — so a browser west of Lagos renders the day before, and a
 * guest's confirmation shows the wrong arrival date.
 *
 * This is a source scan, which is crude: it cannot know types, so it works on what a
 * reviewer would actually look for. `new Date(x)` with **any argument** is flagged
 * everywhere except an explicit allowlist. `new Date()` with no argument is always fine —
 * that is "now", not a parse.
 *
 * The allowlist is the enforcement mechanism, not a loophole: adding to it is a visible,
 * reviewable act, which is exactly the friction this rule wants. `stay-dates.ts` is on it
 * because it is the module that owns the conversion and tests it exhaustively.
 */

const SRC = join(process.cwd(), 'src');

/**
 * Files permitted to construct a `Date` from a value, each for a stated reason.
 * Paths are relative to `src/`, with forward slashes.
 */
const ALLOWED = new Map<string, string>([
  [
    'lib/domain/stay-dates.ts',
    'Owns all calendar arithmetic. Builds Dates from Date.UTC parts as a day counter, never by parsing a string.',
  ],
  [
    'lib/domain/stay-dates.test.ts',
    'Sets a fake system time to test the hotel’s today across the Lagos midnight boundary.',
  ],
  [
    'lib/api/adapters/fixture.ts',
    'Computes holdExpiresAt, which is an INSTANT (a moment, not a day) and is the correct use of a Date.',
  ],
  [
    'lib/domain/no-date-parsing.test.ts',
    'This file IS the guard: it holds the search pattern and the sample strings it is tested against, so it necessarily contains what it looks for.',
  ],
]);

function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) return sourceFiles(full);
    return ['.ts', '.tsx'].includes(extname(entry.name)) ? [full] : [];
  });
}

/** `new Date(` followed by anything other than an immediate `)`. */
const DATE_WITH_ARGUMENT = /new Date\((?!\s*\))/g;

describe('the new Date() ban', () => {
  const files = sourceFiles(SRC);

  it('scans a plausible number of source files', () => {
    // Guards the guard: a broken walk that found nothing would pass every assertion
    // below while checking precisely nothing.
    expect(files.length).toBeGreaterThan(15);
  });

  it('constructs a Date from a value only in allowlisted modules', () => {
    const offenders: string[] = [];

    for (const file of files) {
      const key = relative(SRC, file).split('\\').join('/');
      if (ALLOWED.has(key)) continue;

      const source = readFileSync(file, 'utf8');
      const matches = source.match(DATE_WITH_ARGUMENT);
      if (matches !== null) {
        offenders.push(`${key} (${String(matches.length)} occurrence(s))`);
      }
    }

    expect(
      offenders,
      [
        '',
        'These modules construct a Date from a value:',
        ...offenders.map((entry) => `  - ${entry}`),
        '',
        'A stay date is a YYYY-MM-DD calendar string and must go through',
        'lib/domain/stay-dates.ts. new Date("2026-12-24") parses as UTC midnight and',
        'renders the previous day west of Lagos (§7.2, §19.1).',
        '',
        'If the value is genuinely an INSTANT (createdAt, confirmedAt, holdExpiresAt),',
        'add the file to the allowlist in this test with the reason.',
        '',
      ].join('\n'),
    ).toEqual([]);
  });

  it('keeps the allowlist honest', () => {
    // An allowlist entry for a file that no longer needs it should be removed, or the
    // list stops meaning anything.
    for (const [key, reason] of ALLOWED) {
      const source = readFileSync(join(SRC, key), 'utf8');

      expect(
        source.match(DATE_WITH_ARGUMENT),
        `${key} is allowlisted but no longer needs to be`,
      ).not.toBeNull();

      expect(reason.length, `${key} needs a reason`).toBeGreaterThan(20);
    }
  });

  it('does not flag a bare new Date(), which is just "now"', () => {
    // A sanity check on the pattern itself.
    expect('const now = new Date();'.match(DATE_WITH_ARGUMENT)).toBeNull();
    expect('new Date( )'.match(DATE_WITH_ARGUMENT)).toBeNull();
    expect('new Date(reservation.checkIn)'.match(DATE_WITH_ARGUMENT)).not.toBeNull();
    expect('new Date(Date.UTC(y, m, d))'.match(DATE_WITH_ARGUMENT)).not.toBeNull();
  });
});
