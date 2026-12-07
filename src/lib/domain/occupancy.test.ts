import { describe, expect, it } from 'vitest';

import { occupancyProblem, quoteTotal } from './occupancy';

/** A double: sleeps three, but only two of them may be adults. */
const double = { maxAdults: 2, maxChildren: 2, maxOccupancy: 3 };

describe('occupancyProblem', () => {
  it('accepts a party that fits every limit', () => {
    expect(occupancyProblem(double, { adultsPerRoom: 2, childrenPerRoom: 1 })).toBeUndefined();
  });

  it('accepts a party at exactly the limits', () => {
    expect(occupancyProblem(double, { adultsPerRoom: 2, childrenPerRoom: 0 })).toBeUndefined();
    expect(occupancyProblem(double, { adultsPerRoom: 1, childrenPerRoom: 2 })).toBeUndefined();
  });

  it('catches too many adults even when the total would fit', () => {
    // The classic mistake: 3 people fits maxOccupancy 3, but 3 adults breaks maxAdults 2.
    // Checking maxOccupancy alone would let this through to a 422.
    expect(occupancyProblem(double, { adultsPerRoom: 3, childrenPerRoom: 0 })).toBe('adults');
  });

  it('catches too many children even when the total would fit', () => {
    const family = { maxAdults: 2, maxChildren: 1, maxOccupancy: 4 };
    expect(occupancyProblem(family, { adultsPerRoom: 1, childrenPerRoom: 2 })).toBe('children');
  });

  it('catches a total that exceeds the room even when each kind fits', () => {
    const snug = { maxAdults: 2, maxChildren: 2, maxOccupancy: 2 };
    expect(occupancyProblem(snug, { adultsPerRoom: 2, childrenPerRoom: 1 })).toBe('occupancy');
  });

  it('counts children towards occupancy, though they are charged nothing', () => {
    expect(occupancyProblem(double, { adultsPerRoom: 2, childrenPerRoom: 2 })).toBe('occupancy');
  });

  it('reports the most specific problem first, because the fix differs', () => {
    // Both maxAdults and maxOccupancy are broken here. "Too many adults" sends the guest
    // to a larger room; "too many people" might only mean a second room.
    expect(occupancyProblem(double, { adultsPerRoom: 5, childrenPerRoom: 0 })).toBe('adults');
  });

  it('judges each room, never the whole party', () => {
    // Four adults across two doubles is fine: the limits apply per room, so the party
    // size never enters the comparison.
    expect(occupancyProblem(double, { adultsPerRoom: 2, childrenPerRoom: 0 })).toBeUndefined();
  });
});

describe('quoteTotal', () => {
  it('multiplies the per-room total by the room count, in kobo', () => {
    expect(quoteTotal(7_500_000, 2)).toBe(15_000_000);
  });

  it('stays an integer', () => {
    expect(Number.isInteger(quoteTotal(3_333_333, 3))).toBe(true);
  });
});
