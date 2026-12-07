import { describe, expect, it } from 'vitest';

import { formatMoney, fromKobo, toKobo } from './money';

describe('formatMoney', () => {
  it('renders kobo as naira', () => {
    expect(formatMoney(25_000_000, 'NGN')).toBe('₦250,000.00');
  });

  it('renders zero and small amounts without losing the minor units', () => {
    expect(formatMoney(0, 'NGN')).toBe('₦0.00');
    expect(formatMoney(1, 'NGN')).toBe('₦0.01');
    expect(formatMoney(99, 'NGN')).toBe('₦0.99');
  });

  it('reads the currency from the argument rather than assuming naira', () => {
    // §7.1: the sign is never hard-coded, so a second currency cannot break the page.
    expect(formatMoney(25_000_000, 'USD')).toContain('250,000.00');
    expect(formatMoney(25_000_000, 'USD')).not.toContain('₦');
  });

  it('degrades to a plain figure rather than throwing on an unusable currency code', () => {
    // A price is the most important number on the page: render it plainly rather than
    // take down the room card because a formatter could not be built.
    expect(formatMoney(25_000_000, 'NAIRA')).toBe('NAIRA 250000.00');
    expect(formatMoney(25_000_000, '')).toBe('250000.00');
  });
});

describe('toKobo', () => {
  it('builds the integer from digit groups, not by multiplication', () => {
    // The whole reason this function exists: Number('4.35') * 100 is 434.99999999999994.
    expect(toKobo('4.35')).toBe(435);
    expect(toKobo('0.07')).toBe(7);
    expect(toKobo('250000')).toBe(25_000_000);
    expect(toKobo('250000.07')).toBe(25_000_007);
  });

  it('pads a single decimal place', () => {
    expect(toKobo('4.3')).toBe(430);
  });

  it('tolerates grouping and whitespace', () => {
    expect(toKobo(' 250,000.00 ')).toBe(25_000_000);
  });

  it('rejects anything that is not a plain amount', () => {
    expect(toKobo('')).toBeUndefined();
    expect(toKobo('4.355')).toBeUndefined();
    expect(toKobo('-4.35')).toBeUndefined();
    expect(toKobo('₦4.35')).toBeUndefined();
    expect(toKobo('4.35abc')).toBeUndefined();
    expect(toKobo('1e5')).toBeUndefined();
  });
});

describe('round-tripping', () => {
  it('survives every amount a rate could plausibly be', () => {
    const amounts = [0, 1, 7, 99, 100, 435, 12_345, 25_000_000, 999_999_999];

    for (const kobo of amounts) {
      expect(toKobo(fromKobo(kobo))).toBe(kobo);
    }
  });

  it('drifts for no amount in a large sweep', () => {
    for (let kobo = 0; kobo < 20_000; kobo += 7) {
      expect(toKobo(fromKobo(kobo))).toBe(kobo);
    }
  });
});
