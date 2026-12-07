/**
 * Calendar arithmetic for a stay. **The only module here that does any** (§6.3), and
 * deliberately written without a date library: §6.2 forbids one and §7.2 explains why a
 * `Date`-based one is actively dangerous in this domain.
 *
 * A stay date is a **calendar day** and stays one. `checkIn` and `checkOut` travel as
 * `YYYY-MM-DD` in the hotel's own calendar (`Africa/Lagos`) and reach the API exactly as
 * typed — a value carrying a time is a `400`, not an interpretation.
 *
 * ```
 * new Date('2026-12-24')            // ❌ UTC midnight. In New York this renders 23 Dec,
 *                                   //    so the guest's confirmation shows the wrong day.
 * parseDay('2026-12-24')            // ✅ { year: 2026, month: 12, day: 24 }
 * ```
 *
 * There are deliberately **no** day→instant converters in this module. `createdAt` and
 * `confirmedAt` are instants and may be passed to `new Date()` freely; a stay date may
 * not, and the way to keep that true is to give the conversion no home here.
 *
 * Internally, arithmetic goes through `Date.UTC` used purely as a day counter — never as
 * an instant with meaning. UTC has no daylight saving, so adding a day cannot gain or
 * lose an hour. Lagos is UTC+1 all year and would survive naive local arithmetic, but a
 * developer's machine in a DST locale would not.
 */

/** The property's own calendar, fixed by the API contract rather than carried in a payload. */
export const HOTEL_TIME_ZONE = 'Africa/Lagos';

/** The shortest and longest stays the API will sell. Beyond them: `422 STAY_DATES_INVALID`. */
export const MIN_NIGHTS = 1;
export const MAX_NIGHTS = 30;

/** The most rooms one reservation may hold. */
export const MAX_ROOMS_PER_BOOKING = 10;

const DAY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const MS_PER_DAY = 86_400_000;

/** A calendar day with a 1-based month, so `month` reads the way a human writes it. */
export type CalendarDay = { year: number; month: number; day: number };

/**
 * Parse a `YYYY-MM-DD` string, or `undefined` if it is not one.
 *
 * Validated by round-trip rather than by range checks, which is what rejects `2026-02-31`
 * instead of silently rolling it forward to 2 March — the failure mode that makes a
 * hand-edited URL produce a stay nobody asked for.
 */
export function parseDay(value: string): CalendarDay | undefined {
  if (!DAY_PATTERN.test(value)) return undefined;

  const year = Number(value.slice(0, 4));
  const month = Number(value.slice(5, 7));
  const day = Number(value.slice(8, 10));

  const stamp = Date.UTC(year, month - 1, day);
  const probe = new Date(stamp);

  if (
    probe.getUTCFullYear() !== year ||
    probe.getUTCMonth() !== month - 1 ||
    probe.getUTCDate() !== day
  ) {
    return undefined;
  }

  return { year, month, day };
}

/** `true` when a string is a well-formed, real calendar date. */
export function isCalendarDate(value: string): boolean {
  return parseDay(value) !== undefined;
}

const pad = (value: number, width: number) => String(value).padStart(width, '0');

/** A calendar day back to its wire form. */
export function formatDay(day: CalendarDay): string {
  return `${pad(day.year, 4)}-${pad(day.month, 2)}-${pad(day.day, 2)}`;
}

/**
 * Constructed once — formatter construction is expensive and this is read on every render
 * of a date field. It holds no time of its own, so caching cannot stale.
 */
const HOTEL_DAY_PARTS = new Intl.DateTimeFormat('en-US', {
  timeZone: HOTEL_TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/**
 * Today, as the **hotel** reckons it — the earliest date a guest may be offered.
 *
 * The visitor's own today is the wrong floor: the API refuses a `checkIn` before today in
 * `Africa/Lagos`, so a guest in London at 00:30 must not be offered a date the hotel
 * considers past, and one in New York must not be refused one it would have accepted.
 *
 * Read through `formatToParts` and reassembled rather than from a formatted string:
 * `en-CA` happens to render `YYYY-MM-DD` in current ICU builds, but that is locale data
 * rather than a contract and it has changed before — exactly the bug class this module
 * exists to prevent.
 *
 * Computed per call, never captured at module load, because a server process and an open
 * tab both outlive Lagos midnight. Even so this is only the picker's floor: the client is
 * not the authority on the hotel's clock, and `STAY_DATES_INVALID` settles a submission
 * made in the same second as the rollover.
 */
export function hotelToday(): string {
  const parts = HOTEL_DAY_PARTS.formatToParts(new Date());
  const read = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value ?? '';

  const day = `${read('year')}-${read('month')}-${read('day')}`;

  // A runtime whose Intl ignores `timeZone` would leave this malformed, and a malformed
  // floor would disable the date fields entirely. Fall back to the reader's own day: at
  // worst one day out, and the API's own check still catches it.
  if (isCalendarDate(day)) return day;

  const now = new Date();
  return formatDay({
    year: now.getFullYear(),
    month: now.getMonth() + 1,
    day: now.getDate(),
  });
}

/**
 * A day shifted by whole days — for a check-out default and a "tonight" preset.
 *
 * `undefined` for an unparseable day, so a hand-edited URL yields no date rather than a
 * date derived from `Invalid Date`.
 */
export function addDaysToDay(value: string, days: number): string | undefined {
  const parsed = parseDay(value);
  if (parsed === undefined) return undefined;

  const shifted = new Date(Date.UTC(parsed.year, parsed.month - 1, parsed.day + days));

  return formatDay({
    year: shifted.getUTCFullYear(),
    month: shifted.getUTCMonth() + 1,
    day: shifted.getUTCDate(),
  });
}

/**
 * The nights in the half-open interval `[checkIn, checkOut)` — the departure day is not a
 * night. 24th → 27th is **three** nights: the 24th, 25th and 26th. The 27th is free for
 * the next guest, which is why a departure and an arrival on the same date both succeed.
 *
 * Returns `0` for a same-day pair and a negative number for an inverted one rather than
 * hiding either: both are things a guest can produce, and the callers' messages differ.
 *
 * **For validation, not for display.** Every booking and availability response carries
 * the server's own `nights`, and that is the figure a page shows (§7.2). An off-by-one on
 * a half-open interval is the classic mistake in this domain, and the way to avoid making
 * it is not to recompute what has already been answered.
 */
export function nightsBetween(checkIn: string, checkOut: string): number | undefined {
  const from = parseDay(checkIn);
  const to = parseDay(checkOut);
  if (from === undefined || to === undefined) return undefined;

  const fromStamp = Date.UTC(from.year, from.month - 1, from.day);
  const toStamp = Date.UTC(to.year, to.month - 1, to.day);

  return (toStamp - fromStamp) / MS_PER_DAY;
}

/**
 * Why a pair of dates is not a stay the hotel can sell, or `undefined` when it is.
 *
 * Every one of these is a `422 STAY_DATES_INVALID`, so checking here saves a request
 * against a rate-limit budget every visitor shares (§7.5) — and, more importantly, lets
 * the page say *which* rule was broken, where the server's single code cannot.
 *
 * The order is the order a guest fixes them in. A same-day pair reports `not-after`
 * rather than `too-long`, and a past arrival is reported last because it is the only one
 * that can become true while the page is open.
 */
export type StayProblem = 'incomplete' | 'unparseable' | 'not-after' | 'too-long' | 'past';

export function stayProblem(
  checkIn: string | undefined,
  checkOut: string | undefined,
): StayProblem | undefined {
  if (checkIn === undefined || checkOut === undefined) return 'incomplete';

  const nights = nightsBetween(checkIn, checkOut);
  if (nights === undefined) return 'unparseable';

  // Half-open, so one night is the shortest stay and a same-day pair is none.
  if (nights < MIN_NIGHTS) return 'not-after';
  if (nights > MAX_NIGHTS) return 'too-long';

  // Compared as strings, which is sound for zero-padded `YYYY-MM-DD` and avoids a second
  // round of timezone arithmetic. Arriving today is legal; only *before* today is not.
  if (checkIn < hotelToday()) return 'past';

  return undefined;
}

/**
 * Constructed per call rather than cached: unlike the parts formatter above there is one
 * of these per locale-ish use, and a stay is rendered a handful of times per page.
 *
 * `timeZone: 'UTC'` is correct and not a contradiction — the `Date` handed to it was
 * built from `Date.UTC`, so reading it back in UTC returns the same calendar day the
 * string named. Any other zone would re-introduce the off-by-one this module prevents.
 */
export function formatStayDay(value: string, locale = 'en-NG'): string | undefined {
  const parsed = parseDay(value);
  if (parsed === undefined) return undefined;

  const stamp = new Date(Date.UTC(parsed.year, parsed.month - 1, parsed.day));

  return new Intl.DateTimeFormat(locale, {
    timeZone: 'UTC',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(stamp);
}
