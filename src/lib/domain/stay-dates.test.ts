import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  addDaysToDay,
  formatDay,
  formatStayDay,
  hotelToday,
  isCalendarDate,
  nightsBetween,
  parseDay,
  stayProblem,
} from './stay-dates';

afterEach(() => {
  vi.useRealTimers();
});

describe('parseDay', () => {
  it('reads a well-formed calendar date', () => {
    expect(parseDay('2026-12-24')).toEqual({ year: 2026, month: 12, day: 24 });
  });

  it('rejects an impossible date rather than rolling it forward', () => {
    // The failure that matters: 2026-02-31 must not silently become 2 March.
    expect(parseDay('2026-02-31')).toBeUndefined();
    expect(parseDay('2026-13-01')).toBeUndefined();
    expect(parseDay('2026-00-10')).toBeUndefined();
    expect(parseDay('2026-04-31')).toBeUndefined();
  });

  it('accepts a real leap day and rejects a fake one', () => {
    expect(parseDay('2028-02-29')).toEqual({ year: 2028, month: 2, day: 29 });
    expect(parseDay('2026-02-29')).toBeUndefined();
  });

  it('rejects anything carrying a time, which the API refuses with a 400', () => {
    expect(parseDay('2026-12-24T00:00:00.000Z')).toBeUndefined();
    expect(parseDay('2026-12-24 12:00')).toBeUndefined();
  });

  it('rejects loose formatting that Date would have accepted', () => {
    expect(parseDay('2026-1-1')).toBeUndefined();
    expect(parseDay('24/12/2026')).toBeUndefined();
    expect(parseDay('')).toBeUndefined();
    expect(isCalendarDate('nonsense')).toBe(false);
  });
});

describe('formatDay', () => {
  it('zero-pads so string comparison stays sound', () => {
    expect(formatDay({ year: 2026, month: 1, day: 5 })).toBe('2026-01-05');
  });
});

describe('nightsBetween', () => {
  it('counts the half-open interval', () => {
    // §7.2's worked example: 24th to 27th is THREE nights, not four.
    expect(nightsBetween('2026-12-24', '2026-12-27')).toBe(3);
  });

  it('counts one night for consecutive days', () => {
    expect(nightsBetween('2026-12-24', '2026-12-25')).toBe(1);
  });

  it('reports zero for a same-day pair rather than hiding it', () => {
    expect(nightsBetween('2026-12-24', '2026-12-24')).toBe(0);
  });

  it('reports a negative figure for an inverted pair rather than hiding it', () => {
    expect(nightsBetween('2026-12-27', '2026-12-24')).toBe(-3);
  });

  it('crosses a month boundary', () => {
    expect(nightsBetween('2026-11-29', '2026-12-02')).toBe(3);
  });

  it('crosses a year boundary', () => {
    expect(nightsBetween('2026-12-30', '2027-01-02')).toBe(3);
  });

  it('crosses a leap day', () => {
    expect(nightsBetween('2028-02-28', '2028-03-01')).toBe(2);
    expect(nightsBetween('2026-02-28', '2026-03-01')).toBe(1);
  });

  it('is undefined when either day is unparseable', () => {
    expect(nightsBetween('2026-02-31', '2026-03-05')).toBeUndefined();
    expect(nightsBetween('2026-12-24', 'tomorrow')).toBeUndefined();
  });
});

describe('addDaysToDay', () => {
  it('shifts within a month', () => {
    expect(addDaysToDay('2026-12-24', 3)).toBe('2026-12-27');
  });

  it('shifts across a month boundary', () => {
    expect(addDaysToDay('2026-11-30', 1)).toBe('2026-12-01');
  });

  it('shifts across a year boundary', () => {
    expect(addDaysToDay('2026-12-31', 1)).toBe('2027-01-01');
  });

  it('shifts backwards', () => {
    expect(addDaysToDay('2027-01-01', -1)).toBe('2026-12-31');
  });

  it('handles February in a leap year and a common year', () => {
    expect(addDaysToDay('2028-02-28', 1)).toBe('2028-02-29');
    expect(addDaysToDay('2026-02-28', 1)).toBe('2026-03-01');
  });

  it('is undefined for an unparseable day', () => {
    expect(addDaysToDay('2026-02-31', 1)).toBeUndefined();
  });

  it('never gains or loses a day across a DST transition elsewhere in the world', () => {
    // Lagos has no DST, but a developer's machine might. The arithmetic goes through
    // Date.UTC precisely so the result cannot depend on the host's zone.
    expect(addDaysToDay('2027-03-13', 1)).toBe('2027-03-14'); // US spring forward
    expect(addDaysToDay('2027-11-06', 1)).toBe('2027-11-07'); // US fall back
    expect(addDaysToDay('2027-03-27', 1)).toBe('2027-03-28'); // EU spring forward
  });
});

describe('hotelToday', () => {
  it('is the hotel’s day, not the visitor’s, just before Lagos midnight', () => {
    // 23:30 UTC on 24 December is already 00:30 on the 25th in Lagos (UTC+1).
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-24T23:30:00.000Z'));

    expect(hotelToday()).toBe('2026-12-25');
  });

  it('is the hotel’s day for a visitor whose own day is still yesterday', () => {
    // 00:30 UTC on 25 December is 19:30 on the 24th in New York, but Lagos is on the
    // 25th and that is the floor the API enforces.
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-25T00:30:00.000Z'));

    expect(hotelToday()).toBe('2026-12-25');
  });

  it('returns a well-formed calendar date', () => {
    expect(isCalendarDate(hotelToday())).toBe(true);
  });
});

describe('stayProblem', () => {
  const fixToday = (day: string) => {
    vi.useFakeTimers();
    // Midday UTC is the same calendar day in Lagos, so this fixes the hotel's today.
    vi.setSystemTime(new Date(`${day}T12:00:00.000Z`));
  };

  it('accepts a sellable stay', () => {
    fixToday('2026-12-01');
    expect(stayProblem('2026-12-24', '2026-12-27')).toBeUndefined();
  });

  it('accepts an arrival today, because a same-day booking is normal', () => {
    fixToday('2026-12-24');
    expect(stayProblem('2026-12-24', '2026-12-25')).toBeUndefined();
  });

  it('reports an incomplete pair', () => {
    expect(stayProblem(undefined, '2026-12-27')).toBe('incomplete');
    expect(stayProblem('2026-12-24', undefined)).toBe('incomplete');
    expect(stayProblem(undefined, undefined)).toBe('incomplete');
  });

  it('reports an unparseable day', () => {
    expect(stayProblem('2026-02-31', '2026-03-05')).toBe('unparseable');
  });

  it('reports a departure that is not after the arrival', () => {
    fixToday('2026-12-01');
    expect(stayProblem('2026-12-24', '2026-12-24')).toBe('not-after');
    expect(stayProblem('2026-12-27', '2026-12-24')).toBe('not-after');
  });

  it('reports a stay longer than the 30 nights the API will sell', () => {
    fixToday('2026-12-01');
    expect(stayProblem('2026-12-01', '2026-12-31')).toBeUndefined(); // exactly 30
    expect(stayProblem('2026-12-01', '2027-01-01')).toBe('too-long'); // 31
  });

  it('reports an arrival before the hotel’s today', () => {
    fixToday('2026-12-24');
    expect(stayProblem('2026-12-23', '2026-12-26')).toBe('past');
  });

  it('prefers not-after over too-long, which is the order a guest fixes them in', () => {
    fixToday('2026-12-01');
    expect(stayProblem('2027-06-01', '2026-12-01')).toBe('not-after');
  });
});

describe('formatStayDay', () => {
  it('renders the calendar day the string named, in any host timezone', () => {
    // The bug this guards: new Date('2026-12-24').toLocaleDateString() renders 23
    // December west of UTC. The output must always be the 24th.
    expect(formatStayDay('2026-12-24')).toContain('24');
    expect(formatStayDay('2026-12-24')).toContain('2026');
    expect(formatStayDay('2026-01-01')).toContain('1');
  });

  it('is undefined for an unparseable day rather than rendering Invalid Date', () => {
    expect(formatStayDay('2026-02-31')).toBeUndefined();
  });
});
