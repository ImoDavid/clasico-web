import 'server-only';

import { occupancyProblem } from '@/lib/domain/occupancy';
import { addDaysToDay, hotelToday, nightsBetween } from '@/lib/domain/stay-dates';

import type {
  AvailabilityCategory,
  AvailabilityQuery,
  BookingLookup,
  CreatePublicBooking,
  PublicBookingCreated,
  PublicBookingSummary,
  PublicRoomCategory,
} from '../contracts';
import { ApiError, ERROR_CODE } from '../errors';

import type { HotelApi } from './index';

/**
 * The fixture adapter: the only working implementation until the backend ships its public
 * controllers (§5).
 *
 * Two things it is **not**:
 *
 * - It is not a mock with convenient answers. It enforces the same rules the API does —
 *   occupancy per room, the half-open stay interval, a frozen price, `ROOM_UNAVAILABLE`
 *   as a normal outcome — because a funnel built against a permissive fake is a funnel
 *   that breaks on contact with the real thing.
 * - It is not a source of publishable content. **Every name, description and rate below
 *   is invented for development.** Management has supplied none of them (§11.5), the
 *   shell renders a development banner saying so, and `docs/content-pending.md` lists
 *   them as outstanding. Nothing here may be quoted to a guest as the hotel's.
 *
 * `HOTEL_FIXTURE_SCENARIO` selects a dataset, which is what makes every funnel state
 * reachable without completing the five steps before it (§16.3). The README lists them.
 */

export type FixtureScenario =
  | 'default'
  | 'unpriced'
  | 'empty'
  | 'fully-booked'
  | 'occupancy-blocked'
  | 'hold-lapsed'
  | 'payment-pending';

const NGN = 'NGN';

/** 15 minutes, a plausible checkout window. The real one is the backend's to choose. */
const HOLD_MINUTES = 15;

type FixtureCategory = PublicRoomCategory & { readonly fixtureRooms: number };

/**
 * Four categories, sized and priced plausibly so the layout is exercised honestly: one
 * without a `shortDescription`, one without a `roomSize`, one single-occupancy, and a
 * suite whose party limits differ from its total — which is what catches the
 * `maxOccupancy`-only occupancy bug (§10.2).
 */
const CATEGORIES: readonly FixtureCategory[] = [
  {
    id: '6740000000000000000000a1',
    slug: 'classic-double',
    name: 'Classic Double',
    shortDescription: 'A double room with the essentials done properly.',
    description:
      'A comfortable double room with air conditioning, a private bathroom and a work surface. Suited to a single traveller or a couple staying a few nights.',
    basePrice: 4_500_000,
    currency: NGN,
    maxOccupancy: 2,
    maxAdults: 2,
    maxChildren: 1,
    bedConfiguration: [{ bedType: 'double', quantity: 1 }],
    roomSize: { value: 22, unit: 'sqm' },
    amenities: [
      {
        name: 'Air conditioning',
        slug: 'air-conditioning',
        category: 'room',
        icon: 'mdi:snowflake',
      },
      { name: 'Wi-Fi', slug: 'wi-fi', category: 'technology', icon: 'mdi:wifi' },
      { name: 'Private bathroom', slug: 'private-bathroom', category: 'bathroom' },
      {
        name: 'Flat-screen television',
        slug: 'television',
        category: 'technology',
        icon: 'mdi:television',
      },
    ],
    // A four-image gallery, so the detail page's strip, its `sizes` attribute and the
    // no-layout-shift requirement are genuinely exercised rather than trivially satisfied
    // by a single image. Note `isPrimary` is not on `order: 0` here: the API derives the
    // two independently, and a page that assumes they agree breaks on real data.
    images: [
      {
        url: '/placeholder/room-detail.svg',
        altText: 'Detail photography of the Classic Double is coming soon',
        isPrimary: false,
        order: 0,
      },
      {
        url: '/placeholder/room-1.svg',
        altText: 'Photography of the Classic Double is coming soon',
        isPrimary: true,
        order: 1,
      },
      {
        url: '/placeholder/room-bathroom.svg',
        altText: 'Photography of the Classic Double bathroom is coming soon',
        isPrimary: false,
        order: 2,
      },
      {
        url: '/placeholder/room-view.svg',
        altText: 'Photography of the view from the Classic Double is coming soon',
        isPrimary: false,
        order: 3,
      },
    ],
    fixtureRooms: 6,
  },
  {
    id: '6740000000000000000000a2',
    slug: 'executive-queen',
    name: 'Executive Queen',
    description:
      'A larger room with a queen bed, a seating area and a refrigerator. The quietest rooms in the hotel, away from the bars and the viewing lounge.',
    basePrice: 6_500_000,
    currency: NGN,
    maxOccupancy: 3,
    maxAdults: 2,
    maxChildren: 2,
    bedConfiguration: [{ bedType: 'queen', quantity: 1 }],
    roomSize: { value: 28, unit: 'sqm' },
    amenities: [
      {
        name: 'Air conditioning',
        slug: 'air-conditioning',
        category: 'room',
        icon: 'mdi:snowflake',
      },
      { name: 'Wi-Fi', slug: 'wi-fi', category: 'technology', icon: 'mdi:wifi' },
      {
        name: 'Refrigerator',
        slug: 'refrigerator',
        category: 'food_and_drink',
        icon: 'mdi:fridge',
      },
      { name: 'Private bathroom', slug: 'private-bathroom', category: 'bathroom' },
    ],
    images: [
      {
        url: '/placeholder/room-2.svg',
        altText: 'Photography of the Executive Queen is coming soon',
        isPrimary: true,
        order: 0,
      },
      {
        url: '/placeholder/room-view.svg',
        altText: 'Photography of the view from the Executive Queen is coming soon',
        isPrimary: false,
        order: 1,
      },
      {
        url: '/placeholder/room-bathroom.svg',
        altText: 'Photography of the Executive Queen bathroom is coming soon',
        isPrimary: false,
        order: 2,
      },
    ],
    fixtureRooms: 4,
  },
  {
    id: '6740000000000000000000a3',
    slug: 'single-room',
    name: 'Single Room',
    shortDescription: 'One bed, one guest, priced accordingly.',
    description:
      'A compact room with a single bed, air conditioning and a private bathroom. The most affordable way to stay.',
    basePrice: 3_000_000,
    currency: NGN,
    maxOccupancy: 1,
    maxAdults: 1,
    maxChildren: 0,
    bedConfiguration: [{ bedType: 'single', quantity: 1 }],
    amenities: [
      {
        name: 'Air conditioning',
        slug: 'air-conditioning',
        category: 'room',
        icon: 'mdi:snowflake',
      },
      { name: 'Wi-Fi', slug: 'wi-fi', category: 'technology', icon: 'mdi:wifi' },
      { name: 'Private bathroom', slug: 'private-bathroom', category: 'bathroom' },
    ],
    images: [],
    fixtureRooms: 3,
  },
  {
    id: '6740000000000000000000a4',
    slug: 'clasico-suite',
    name: 'Clasico Suite',
    shortDescription: 'The largest rooms, with a separate sitting room.',
    description:
      'A suite with a king bed, a separate sitting room and a sofa bed. Sleeps four, of whom no more than two may be adults — the sitting room is where the sofa bed goes.',
    basePrice: 12_000_000,
    currency: NGN,
    // The deliberately awkward one: four people fit, but only two adults.
    maxOccupancy: 4,
    maxAdults: 2,
    maxChildren: 2,
    bedConfiguration: [
      { bedType: 'king', quantity: 1 },
      { bedType: 'sofa_bed', quantity: 1 },
    ],
    roomSize: { value: 46, unit: 'sqm' },
    amenities: [
      {
        name: 'Air conditioning',
        slug: 'air-conditioning',
        category: 'room',
        icon: 'mdi:snowflake',
      },
      { name: 'Wi-Fi', slug: 'wi-fi', category: 'technology', icon: 'mdi:wifi' },
      {
        name: 'Refrigerator',
        slug: 'refrigerator',
        category: 'food_and_drink',
        icon: 'mdi:fridge',
      },
      { name: 'Separate sitting room', slug: 'sitting-room', category: 'room' },
      { name: 'Private bathroom', slug: 'private-bathroom', category: 'bathroom' },
    ],
    images: [
      {
        url: '/placeholder/room-3.svg',
        altText: 'Photography of the Clasico Suite is coming soon',
        isPrimary: true,
        order: 0,
      },
    ],
    fixtureRooms: 2,
  },
];

/** `basePrice` dropped, to exercise the unpriced degradation (§11.5). */
function withoutPrices(categories: readonly FixtureCategory[]): readonly FixtureCategory[] {
  return categories.map((category) => {
    // `exactOptionalPropertyTypes` is on, so the key is removed rather than set to
    // undefined — which is also how the API omits it.
    const { basePrice: _omitted, ...rest } = category;
    return rest;
  });
}

function categoriesFor(scenario: FixtureScenario): readonly FixtureCategory[] {
  if (scenario === 'empty') return [];
  if (scenario === 'unpriced') return withoutPrices(CATEGORIES);
  return CATEGORIES;
}

/** Strip the fixture-only field, so callers see exactly the public contract. */
function toPublic(category: FixtureCategory): PublicRoomCategory {
  const { fixtureRooms: _rooms, ...rest } = category;
  return rest;
}

const BOOKING_REFERENCE = 'CL-7K4M29XQPR';

function minutesFromNow(minutes: number): string {
  return new Date(Date.now() + minutes * 60_000).toISOString();
}

export function createFixtureAdapter(scenario: FixtureScenario): HotelApi {
  const catalogue = categoriesFor(scenario);

  return {
    getRoomCategories() {
      return Promise.resolve(catalogue.map(toPublic));
    },

    getRoomCategory(slug) {
      const found = catalogue.find((category) => category.slug === slug);
      return Promise.resolve(found === undefined ? undefined : toPublic(found));
    },

    getAvailability(query: AvailabilityQuery) {
      // The fixture adapter stands in for the server here, so it is the one place
      // permitted to derive `nights`. Everything downstream reads this figure rather
      // than recomputing it, exactly as it will with the real API (§7.2).
      const nights = nightsBetween(query.checkIn, query.checkOut);

      if (nights === undefined || nights < 1) {
        return Promise.reject(
          new ApiError({
            code: ERROR_CODE.STAY_DATES_INVALID,
            message: 'checkOut must be after checkIn',
            status: 422,
          }),
        );
      }

      const categories: AvailabilityCategory[] = catalogue.map((category) => {
        const occupancy = occupancyProblem(category, {
          adultsPerRoom: query.adultsPerRoom,
          childrenPerRoom: query.childrenPerRoom,
        });

        // An unpriced category still has to answer, so it falls back to zero rather than
        // inventing a figure. The UI reads `basePrice === undefined` on the catalogue to
        // decide whether it may show money at all.
        const nightlyRate = category.basePrice ?? 0;

        const soldOut = scenario === 'fully-booked' || category.fixtureRooms < query.roomCount;
        const tooMany = scenario === 'occupancy-blocked' || occupancy !== undefined;

        const isAvailable = !soldOut && !tooMany;

        return {
          roomCategoryId: category.id,
          slug: category.slug,
          name: category.name,
          nightlyRate,
          currency: category.currency,
          maxOccupancy: category.maxOccupancy,
          maxAdults: category.maxAdults,
          maxChildren: category.maxChildren,
          totalPerRoom: nightlyRate * nights,
          isAvailable,
          // Present only when unavailable, as the API does it. Occupancy is reported in
          // preference to sold-out: it is the one the guest can fix themselves.
          ...(isAvailable
            ? {}
            : { unavailableReason: tooMany ? 'occupancy_exceeded' : 'fully_booked' }),
        };
      });

      const visible =
        query.includeUnavailable === true
          ? categories
          : categories.filter((category) => category.isAvailable);

      return Promise.resolve({
        checkIn: query.checkIn,
        checkOut: query.checkOut,
        nights,
        roomCount: query.roomCount,
        adultsPerRoom: query.adultsPerRoom,
        childrenPerRoom: query.childrenPerRoom,
        // Cheapest first, as the staff endpoint orders them.
        categories: visible.sort((a, b) => a.nightlyRate - b.nightlyRate),
      });
    },

    createBooking(payload: CreatePublicBooking) {
      const category = catalogue.find((item) => item.id === payload.roomCategoryId);

      if (category === undefined) {
        return Promise.reject(
          new ApiError({
            code: ERROR_CODE.ROOM_CATEGORY_NOT_BOOKABLE,
            message: 'Room category is unknown or inactive',
            status: 422,
          }),
        );
      }

      const occupancy = occupancyProblem(category, {
        adultsPerRoom: payload.adultsPerRoom,
        childrenPerRoom: payload.childrenPerRoom,
      });

      if (occupancy !== undefined) {
        return Promise.reject(
          new ApiError({
            code: ERROR_CODE.OCCUPANCY_EXCEEDED,
            message: 'The party is too large for one room of this category',
            status: 422,
            details: {
              requestedAdults: payload.adultsPerRoom,
              requestedChildren: payload.childrenPerRoom,
              maxAdults: category.maxAdults,
              maxChildren: category.maxChildren,
              maxOccupancy: category.maxOccupancy,
            },
          }),
        );
      }

      // Somebody took the last room between the search and the submission. Modelled
      // because §10.5 requires the recovery path to be designed, not discovered in
      // production — and this is how a test reaches it.
      if (scenario === 'fully-booked' || category.fixtureRooms < payload.roomCount) {
        return Promise.reject(
          new ApiError({
            code: ERROR_CODE.ROOM_UNAVAILABLE,
            message: 'Not enough rooms of that category are available for those dates',
            status: 409,
            details: {
              roomCategoryId: category.id,
              requestedRooms: payload.roomCount,
            },
          }),
        );
      }

      const nights = nightsBetween(payload.checkIn, payload.checkOut) ?? 1;
      const nightlyRate = category.basePrice ?? 0;

      const created: PublicBookingCreated = {
        reference: BOOKING_REFERENCE,
        status: 'pending',
        paymentStatus: 'unpaid',
        nights,
        checkIn: payload.checkIn,
        checkOut: payload.checkOut,
        roomCategory: { name: category.name, slug: category.slug },
        roomCount: payload.roomCount,
        // Party totals, where the request carried per-room figures.
        adults: payload.adultsPerRoom * payload.roomCount,
        children: payload.childrenPerRoom * payload.roomCount,
        pricing: {
          currency: category.currency,
          nightlyRate,
          totalAmount: nightlyRate * nights * payload.roomCount,
        },
        // Already expired in the `hold-lapsed` scenario, so the lapsed-hold wording is
        // reachable from a URL rather than by waiting fifteen minutes.
        holdExpiresAt:
          scenario === 'hold-lapsed' ? minutesFromNow(-1) : minutesFromNow(HOLD_MINUTES),
        payment: {
          provider: 'paystack',
          // Stands in for the hosted-checkout URL the backend will return. It is not a
          // Paystack URL, because there is no Paystack account yet and the site must
          // never construct one itself (§10.6).
          authorizationUrl: 'https://example.invalid/fixture-checkout',
        },
      };

      return Promise.resolve(created);
    },

    lookupBooking(lookup: BookingLookup) {
      // Normalised the way the backend does: upper-cased, non-alphanumerics dropped, a
      // leading CL stripped. Forgiving input, one strict comparison.
      const normalised = lookup.reference.toUpperCase().replace(/[^0-9A-Z]/g, '');
      const expected = BOOKING_REFERENCE.replace('-', '');

      const matches =
        (normalised === expected || `CL${normalised}` === expected) &&
        lookup.surname.trim().toLowerCase() === 'okon';

      // One answer whichever half is wrong (§10.7). There is deliberately no branch
      // here that could tell a caller which it was.
      if (!matches) return Promise.resolve(undefined);

      const category = CATEGORIES[0];
      const checkIn = addDaysToDay(hotelToday(), 14) ?? hotelToday();
      const checkOut = addDaysToDay(checkIn, 3) ?? checkIn;
      const nights = nightsBetween(checkIn, checkOut) ?? 3;
      const nightlyRate = category?.basePrice ?? 0;

      const paid = scenario !== 'payment-pending';

      const summary: PublicBookingSummary = {
        reference: BOOKING_REFERENCE,
        status: paid ? 'confirmed' : 'pending',
        paymentStatus: paid ? 'paid' : 'unpaid',
        checkIn,
        checkOut,
        nights,
        roomCategory: { name: category?.name ?? 'Classic Double' },
        roomCount: 1,
        adults: 2,
        children: 0,
        pricing: { currency: NGN, totalAmount: nightlyRate * nights },
        // First name only, to greet them. No email, no phone, no room number (ADR 11 §8).
        guestFirstName: 'Ubong',
      };

      return Promise.resolve(summary);
    },
  };
}
