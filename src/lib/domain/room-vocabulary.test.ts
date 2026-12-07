import { describe, expect, it } from 'vitest';

import {
  bedSummary,
  bedTypeForSchema,
  bedTypeLabel,
  labelForKey,
  occupancySummary,
  pluralise,
  roomSizeLabel,
  roomSizeUnitCode,
} from './room-vocabulary';

describe('labelForKey', () => {
  it('turns a snake_case enum value into a word', () => {
    expect(labelForKey('sofa_bed')).toBe('Sofa bed');
    expect(labelForKey('food_and_drink')).toBe('Food and drink');
  });

  it('handles a value with no separators', () => {
    expect(labelForKey('king')).toBe('King');
  });

  it('survives an empty string rather than producing a stray capital', () => {
    expect(labelForKey('')).toBe('');
  });
});

describe('bedTypeLabel', () => {
  it('uses the table for known types', () => {
    expect(bedTypeLabel('queen')).toBe('Queen bed');
    expect(bedTypeLabel('twin')).toBe('Twin beds');
    expect(bedTypeLabel('sofa_bed')).toBe('Sofa bed');
  });

  it('falls back for a bed type shipped after this build', () => {
    // The vocabulary is open on the way in, so an unknown value must render as a word
    // rather than blank the page.
    expect(bedTypeLabel('water_bed')).toBe('Water bed');
  });
});

describe('bedTypeForSchema', () => {
  it('gives schema.org the bare kind, without the word "bed"', () => {
    expect(bedTypeForSchema('queen')).toBe('Queen');
    expect(bedTypeForSchema('sofa_bed')).toBe('Sofa');
    expect(bedTypeForSchema('king')).toBe('King');
  });
});

describe('pluralise', () => {
  it('pluralises regularly and irregularly', () => {
    expect(pluralise(1, 'adult')).toBe('adult');
    expect(pluralise(2, 'adult')).toBe('adults');
    expect(pluralise(1, 'child', 'children')).toBe('child');
    expect(pluralise(3, 'child', 'children')).toBe('children');
  });

  it('treats zero as plural', () => {
    expect(pluralise(0, 'night')).toBe('nights');
  });
});

describe('bedSummary', () => {
  it('describes a single bed', () => {
    expect(bedSummary([{ bedType: 'king', quantity: 1 }])).toBe('1 king bed');
  });

  it('pluralises the noun, not the qualifier', () => {
    expect(bedSummary([{ bedType: 'queen', quantity: 2 }])).toBe('2 queen beds');
  });

  it('leaves an already-plural label alone', () => {
    // "twin beds" is the label even for one, so this must not become "twin bedss".
    expect(bedSummary([{ bedType: 'twin', quantity: 1 }])).toBe('1 twin beds');
  });

  it('joins a multi-bed configuration', () => {
    expect(
      bedSummary([
        { bedType: 'king', quantity: 1 },
        { bedType: 'sofa_bed', quantity: 1 },
      ]),
    ).toBe('1 king bed · 1 sofa bed');
  });

  it('says so honestly when the configuration is unknown', () => {
    // Bed configurations are pending from management, so an empty list is a real state.
    expect(bedSummary([])).toBe('Bed configuration confirmed with the hotel');
  });
});

describe('occupancySummary', () => {
  it('states all three limits', () => {
    expect(occupancySummary({ maxOccupancy: 3, maxAdults: 2, maxChildren: 1 })).toBe(
      'Sleeps 3 · up to 2 adults and 1 child',
    );
  });

  it('omits children when none are allowed, rather than saying "0 children"', () => {
    expect(occupancySummary({ maxOccupancy: 1, maxAdults: 1, maxChildren: 0 })).toBe(
      'Sleeps 1 · up to 1 adult',
    );
  });

  it('describes the awkward suite correctly', () => {
    // The case that catches a maxOccupancy-only reading: sleeps four, but only two of
    // them may be adults.
    expect(occupancySummary({ maxOccupancy: 4, maxAdults: 2, maxChildren: 2 })).toBe(
      'Sleeps 4 · up to 2 adults and 2 children',
    );
  });
});

describe('roomSizeLabel', () => {
  it('reads the unit rather than assuming metric', () => {
    expect(roomSizeLabel({ value: 22, unit: 'sqm' })).toBe('22 m²');
    expect(roomSizeLabel({ value: 240, unit: 'sqft' })).toBe('240 sq ft');
  });

  it('maps each unit to the right UN/CEFACT code for schema.org', () => {
    expect(roomSizeUnitCode({ value: 22, unit: 'sqm' })).toBe('MTK');
    expect(roomSizeUnitCode({ value: 240, unit: 'sqft' })).toBe('FTK');
  });
});
