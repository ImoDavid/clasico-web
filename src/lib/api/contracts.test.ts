import { describe, expect, it } from 'vitest';

import {
  availabilityCategorySchema,
  createPublicBookingSchema,
  publicAvailabilitySchema,
  publicBookingCreatedSchema,
  publicBookingSummarySchema,
  publicRoomCategorySchema,
} from './contracts';

/**
 * §16.3: each schema accepts a known-good fixture and **rejects a plausible-but-wrong
 * one**. The second half is the point — a schema that only ever sees valid input is a
 * type annotation, not a boundary.
 */

const goodCategory = {
  id: '6740000000000000000000a1',
  slug: 'classic-double',
  name: 'Classic Double',
  description: 'A comfortable double room.',
  basePrice: 4_500_000,
  currency: 'NGN',
  maxOccupancy: 2,
  maxAdults: 2,
  maxChildren: 1,
  bedConfiguration: [{ bedType: 'double', quantity: 1 }],
  amenities: [{ name: 'Wi-Fi', slug: 'wi-fi', category: 'technology' }],
  images: [{ url: '/placeholder/room.svg', isPrimary: true, order: 0 }],
};

describe('publicRoomCategorySchema', () => {
  it('accepts a known-good category', () => {
    expect(publicRoomCategorySchema.safeParse(goodCategory).success).toBe(true);
  });

  it('accepts a category with no rate, which is a real state today', () => {
    // Management has supplied no rates (§11.5), so an unpriced catalogue must parse —
    // the page degrades to "rates are confirmed with the hotel" rather than inventing one.
    const { basePrice: _omitted, ...unpriced } = goodCategory;
    expect(publicRoomCategorySchema.safeParse(unpriced).success).toBe(true);
  });

  it('rejects a price expressed in naira rather than kobo', () => {
    // 45000.50 naira is the mistake this catches: money is an integer of minor units.
    const result = publicRoomCategorySchema.safeParse({ ...goodCategory, basePrice: 45_000.5 });
    expect(result.success).toBe(false);
  });

  it('rejects a null where the API would omit the key', () => {
    // The backend omits absent keys rather than nulling them, so `.optional()` is
    // correct and `.nullable()` would have hidden a contract change.
    const result = publicRoomCategorySchema.safeParse({ ...goodCategory, shortDescription: null });
    expect(result.success).toBe(false);
  });

  it('rejects a missing currency rather than assuming naira', () => {
    const { currency: _omitted, ...noCurrency } = goodCategory;
    expect(publicRoomCategorySchema.safeParse(noCurrency).success).toBe(false);
  });

  it('rejects an unknown room-size unit', () => {
    const result = publicRoomCategorySchema.safeParse({
      ...goodCategory,
      roomSize: { value: 22, unit: 'acres' },
    });
    expect(result.success).toBe(false);
  });

  it('accepts a bed type it has never seen', () => {
    // Open vocabulary on responses: a bed type shipped after this build should render
    // through a fallback, not blank the page.
    const result = publicRoomCategorySchema.safeParse({
      ...goodCategory,
      bedConfiguration: [{ bedType: 'water_bed', quantity: 1 }],
    });
    expect(result.success).toBe(true);
  });
});

describe('publicAvailabilitySchema', () => {
  const goodAvailability = {
    checkIn: '2026-12-24',
    checkOut: '2026-12-27',
    nights: 3,
    roomCount: 1,
    adultsPerRoom: 2,
    childrenPerRoom: 0,
    categories: [
      {
        roomCategoryId: '6740000000000000000000a1',
        slug: 'classic-double',
        name: 'Classic Double',
        nightlyRate: 4_500_000,
        currency: 'NGN',
        maxOccupancy: 2,
        maxAdults: 2,
        maxChildren: 1,
        totalPerRoom: 13_500_000,
        isAvailable: true,
      },
    ],
  };

  it('accepts a known-good availability answer', () => {
    expect(publicAvailabilitySchema.safeParse(goodAvailability).success).toBe(true);
  });

  it('rejects a stay date carrying a time', () => {
    // The API refuses a timestamp where a calendar date belongs, with a 400. So do we,
    // at the boundary, rather than letting it reach a date formatter.
    const result = publicAvailabilitySchema.safeParse({
      ...goodAvailability,
      checkIn: '2026-12-24T00:00:00.000Z',
    });
    expect(result.success).toBe(false);
  });

  it('rejects a loosely formatted date the Date constructor would have accepted', () => {
    const result = publicAvailabilitySchema.safeParse({
      ...goodAvailability,
      checkOut: '2026-12-7',
    });
    expect(result.success).toBe(false);
  });

  it('strips a room count if the backend ever starts sending one', () => {
    // ADR 11 forbids publishing inventory. Zod strips unknown keys by default, so an
    // `availableRooms` added upstream cannot reach a component through this type.
    const result = availabilityCategorySchema.safeParse({
      ...goodAvailability.categories[0],
      availableRooms: 4,
    });

    expect(result.success).toBe(true);
    expect(result.data).not.toHaveProperty('availableRooms');
  });
});

describe('createPublicBookingSchema', () => {
  const goodBooking = {
    roomCategoryId: '6740000000000000000000a1',
    checkIn: '2026-12-24',
    checkOut: '2026-12-27',
    roomCount: 1,
    adultsPerRoom: 2,
    childrenPerRoom: 1,
    guest: {
      firstName: 'Ubong',
      lastName: 'Okon',
      email: 'ubong@example.com',
      phoneNumber: '+234 803 123 4567',
    },
  };

  it('accepts the minimum a booking needs', () => {
    expect(createPublicBookingSchema.safeParse(goodBooking).success).toBe(true);
  });

  it('rejects a phone number with no country code', () => {
    const result = createPublicBookingSchema.safeParse({
      ...goodBooking,
      guest: { ...goodBooking.guest, phoneNumber: '08031234567' },
    });
    expect(result.success).toBe(false);
  });

  it('strips a price if one is ever passed in', () => {
    // The server owns every figure and rejects a supplied one with a 400. Their absence
    // from the type is the compile-time guard; this is the runtime one.
    const result = createPublicBookingSchema.safeParse({
      ...goodBooking,
      totalAmount: 13_500_000,
      nights: 3,
      bookingSource: 'walk_in',
    });

    expect(result.success).toBe(true);
    expect(result.data).not.toHaveProperty('totalAmount');
    expect(result.data).not.toHaveProperty('nights');
    expect(result.data).not.toHaveProperty('bookingSource');
  });

  it('strips an identification field if one is ever passed in', () => {
    // ADR 9 forbids storing an ID; §10.3 forbids collecting one. Nothing about a guest's
    // identity document may survive this boundary.
    const result = createPublicBookingSchema.safeParse({
      ...goodBooking,
      identification: { type: 'national_id', number: '12345678901' },
      dateOfBirth: '1990-04-17',
    });

    expect(result.success).toBe(true);
    expect(result.data).not.toHaveProperty('identification');
    expect(result.data).not.toHaveProperty('dateOfBirth');
  });

  it('rejects more rooms than one reservation may hold', () => {
    expect(createPublicBookingSchema.safeParse({ ...goodBooking, roomCount: 11 }).success).toBe(
      false,
    );
  });
});

describe('publicBookingCreatedSchema', () => {
  const goodCreated = {
    reference: 'CL-7K4M29XQPR',
    status: 'pending',
    paymentStatus: 'unpaid',
    nights: 3,
    checkIn: '2026-12-24',
    checkOut: '2026-12-27',
    roomCategory: { name: 'Classic Double', slug: 'classic-double' },
    roomCount: 1,
    adults: 2,
    children: 1,
    pricing: { currency: 'NGN', nightlyRate: 4_500_000, totalAmount: 13_500_000 },
    holdExpiresAt: '2026-12-03T09:30:00.000Z',
    payment: {
      provider: 'paystack',
      authorizationUrl: 'https://checkout.paystack.com/abc123',
    },
  };

  it('accepts a known-good created booking', () => {
    expect(publicBookingCreatedSchema.safeParse(goodCreated).success).toBe(true);
  });

  it('requires holdExpiresAt', () => {
    // Without it the guest cannot be told how long they have, and a checkout that
    // silently expires is the worst version of this flow (§8).
    const { holdExpiresAt: _omitted, ...withoutHold } = goodCreated;
    expect(publicBookingCreatedSchema.safeParse(withoutHold).success).toBe(false);
  });

  it('rejects a hold expiry that is a calendar date rather than an instant', () => {
    // The one place the two date kinds are easiest to confuse. A hold expires at a
    // moment, not on a day.
    const result = publicBookingCreatedSchema.safeParse({
      ...goodCreated,
      holdExpiresAt: '2026-12-03',
    });
    expect(result.success).toBe(false);
  });

  it('rejects a booking that claims to be confirmed', () => {
    // A public booking is born pending/unpaid and is confirmed only by the Paystack
    // webhook (§10.6). A creation response asserting otherwise is a contract violation.
    expect(
      publicBookingCreatedSchema.safeParse({ ...goodCreated, status: 'confirmed' }).success,
    ).toBe(false);
    expect(
      publicBookingCreatedSchema.safeParse({ ...goodCreated, paymentStatus: 'paid' }).success,
    ).toBe(false);
  });

  it('rejects a malformed booking reference', () => {
    // Crockford base32 excludes I, L, O and U so they cannot be misread.
    for (const reference of ['CL-7K4M29XQP', 'XX-7K4M29XQPR', 'CL-7K4M29XQPI', '7K4M29XQPR']) {
      expect(publicBookingCreatedSchema.safeParse({ ...goodCreated, reference }).success).toBe(
        false,
      );
    }
  });
});

describe('publicBookingSummarySchema', () => {
  const goodSummary = {
    reference: 'CL-7K4M29XQPR',
    status: 'confirmed',
    paymentStatus: 'paid',
    checkIn: '2026-12-24',
    checkOut: '2026-12-27',
    nights: 3,
    roomCategory: { name: 'Classic Double' },
    roomCount: 1,
    adults: 2,
    children: 1,
    pricing: { currency: 'NGN', totalAmount: 13_500_000 },
    guestFirstName: 'Ubong',
  };

  it('accepts a known-good summary', () => {
    expect(publicBookingSummarySchema.safeParse(goodSummary).success).toBe(true);
  });

  it('strips everything a guest may not see', () => {
    // ADR 11 §8: no guest contact details, no allocated room numbers, no internal notes,
    // no pricing breakdown. If the backend widens its response, none of it gets through.
    const result = publicBookingSummarySchema.safeParse({
      ...goodSummary,
      guestEmail: 'ubong@example.com',
      guestPhone: '+2348031234567',
      internalNotes: 'VIP, friend of the manager',
      createdById: '6740000000000000000000ff',
      rooms: [{ roomNumber: '204' }],
    });

    expect(result.success).toBe(true);
    for (const forbidden of ['guestEmail', 'guestPhone', 'internalNotes', 'createdById', 'rooms']) {
      expect(result.data).not.toHaveProperty(forbidden);
    }
  });

  it('accepts a status the backend may add later', () => {
    // Open vocabulary. Note `departed` appears in the build prompt's sketch but not in
    // the backend enum — recorded in docs/backend-contract-gaps.md as a doc slip.
    expect(
      publicBookingSummarySchema.safeParse({ ...goodSummary, status: 'departed' }).success,
    ).toBe(true);
  });
});
