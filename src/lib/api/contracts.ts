import { z } from 'zod';

/**
 * The **public** contract (§8).
 *
 * None of this exists in the backend yet (§5). It is derived from ADR 11's constraints
 * and the existing staff response shapes, narrowed as far as ADR 11 allows, and every
 * gap is recorded in `docs/backend-contract-gaps.md`.
 *
 * Narrowing is the point: a field accepted here is a field that will eventually be sent,
 * and ADR 11 refuses to widen the staff DTOs to the public because they carry
 * `internalNotes`, `createdById`, per-room pricing breakdowns, allocated room numbers and
 * the guest's contact details.
 *
 * Conventions, and the reason for each:
 *
 * - **`.optional()`, never `.nullable()`.** The backend omits absent keys rather than
 *   nulling them (`exactOptionalPropertyTypes` is on there too).
 * - **Open vocabularies parse as `z.string().min(1)` on responses.** A status or reason
 *   the backend ships after this build then renders through a title-cased fallback
 *   instead of failing the parse and blanking the page. The `as const` tuples below exist
 *   for *requests*, where sending an unknown value is a certain `400`.
 * - **Money is `z.number().int()`** — kobo. A float is a contract violation, not a
 *   rounding question.
 * - **A stay date is a `YYYY-MM-DD` pattern; an instant is `z.iso.datetime()`.** The two
 *   are never interchangeable (§7.2), so they get different schemas.
 */

/* ---------------------------------------------------------------- primitives */

/** A calendar day. Rejects anything carrying a time, which the API also refuses. */
const stayDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'must be a YYYY-MM-DD calendar date with no time');

/** An ISO-8601 instant. Safe to pass to `new Date()`, unlike a stay date. */
const instant = z.iso.datetime();

/** Integer minor units. Never negative, never fractional. */
const kobo = z.number().int().min(0);

/** Always 'NGN' today, and always read rather than assumed (§7.1). */
const currency = z.string().length(3);

/**
 * A Cloudinary delivery URL in production, a relative path under fixtures.
 * `z.string()` rather than `z.url()` so the fixture adapter's local paths parse.
 */
const imageUrl = z.string().min(1).max(2048);

/** The hotel's booking reference: `CL-` plus ten Crockford base32 characters. */
export const BOOKING_REFERENCE_PATTERN = /^CL-[0-9A-HJKMNP-TV-Z]{10}$/;

const bookingReference = z.string().regex(BOOKING_REFERENCE_PATTERN);

/* -------------------------------------------------------------- vocabularies */

/** For requests only. The backend rejects an unknown value outright. */
export const BED_TYPES = ['single', 'double', 'queen', 'king', 'twin', 'bunk', 'sofa_bed'] as const;

export const AMENITY_CATEGORIES = [
  'room',
  'bathroom',
  'technology',
  'food_and_drink',
  'recreation',
  'wellness',
  'services',
  'general',
] as const;

/**
 * Reservation statuses, as the backend's enum actually defines them.
 *
 * Note `'departed'` is absent: §8's sketch lists it, but no such value exists in
 * `reservation.schema.ts`. Recorded as a doc slip in `docs/backend-contract-gaps.md`.
 */
export const BOOKING_STATUSES = [
  'pending',
  'confirmed',
  'checked_in',
  'checked_out',
  'cancelled',
  'no_show',
] as const;

export const PAYMENT_STATUSES = [
  'unpaid',
  'partially_paid',
  'paid',
  'partially_refunded',
  'refunded',
] as const;

export const UNAVAILABLE_REASONS = ['fully_booked', 'occupancy_exceeded'] as const;

export type BedType = (typeof BED_TYPES)[number];
export type AmenityCategory = (typeof AMENITY_CATEGORIES)[number];
export type BookingStatus = (typeof BOOKING_STATUSES)[number];
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];
export type UnavailableReason = (typeof UNAVAILABLE_REASONS)[number];

/* ------------------------------------------------- GET /public/room-categories */

export const publicAmenitySchema = z.object({
  name: z.string().min(1),
  slug: z.string().min(1),
  /** Open vocabulary on the way in — see the conventions note above. */
  category: z.string().min(1),
  /**
   * An Iconify name such as `"mdi:wifi"`.
   *
   * Rendering these will use Iconify, decided by the project owner, with the dependency
   * added when a page first renders one — sub-phase 1.1 at the earliest, not before
   * (§16.1). Use Iconify's offline route when it goes in: its default runtime fetches
   * icon data from a public API at request time, which this site's CSP forbids and which
   * would put a third party in the render path for a room page.
   *
   * Carried through untouched until then.
   */
  icon: z.string().min(1).optional(),
});

export const publicImageSchema = z.object({
  url: imageUrl,
  altText: z.string().max(200).optional(),
  isPrimary: z.boolean(),
  order: z.number().int().min(0),
});

export const bedConfigurationSchema = z.object({
  bedType: z.string().min(1),
  quantity: z.number().int().min(1),
});

export const roomSizeSchema = z.object({
  value: z.number().int().min(1),
  /** Per category — do not assume square metres when rendering. */
  unit: z.enum(['sqm', 'sqft']),
});

/**
 * One bookable room category.
 *
 * `basePrice` is **optional** on purpose. Management has not supplied rates (§11.5), so
 * an unpriced catalogue is a real state the site must degrade to honestly — "rates are
 * confirmed with the hotel" — rather than render a plausible-looking fake.
 */
export const publicRoomCategorySchema = z.object({
  id: z.string().min(1),
  /** Derived from the name and **changes when the name changes** — never an identifier. */
  slug: z.string().min(1),
  name: z.string().min(1),
  shortDescription: z.string().max(200).optional(),
  description: z.string().min(1),
  basePrice: kobo.optional(),
  currency,
  maxOccupancy: z.number().int().min(1),
  maxAdults: z.number().int().min(1),
  maxChildren: z.number().int().min(0),
  bedConfiguration: z.array(bedConfigurationSchema),
  roomSize: roomSizeSchema.optional(),
  /**
   * Required on **every** category, including list rows.
   *
   * The staff API embeds `amenities` only on its detail route and omits it from list
   * rows; the public catalogue shows amenities on each card, so the public endpoint has
   * to include them. Confirmed by the project owner: this site never calls the amenities
   * endpoint — which is admin-only anyway — and categories arrive with their amenities.
   */
  amenities: z.array(publicAmenitySchema),
  images: z.array(publicImageSchema),
});

export const publicRoomCategoryListSchema = z.object({
  data: z.array(publicRoomCategorySchema),
  meta: z.object({
    total: z.number().int().min(0),
    page: z.number().int().min(1),
    limit: z.number().int().min(1),
    /** `0` when nothing matched — never render "page 1 of 0". */
    totalPages: z.number().int().min(0),
  }),
});

/* ---------------------------------------------------- GET /public/availability */

/**
 * One category's answer for the requested stay.
 *
 * **There is no `availableRooms`, and there must never be one.** The staff endpoint
 * returns a free-room count; ADR 11 forbids it publicly, because an endpoint that reports
 * inventory hands a competitor the hotel's occupancy every morning. `isAvailable` is the
 * whole public answer.
 */
export const availabilityCategorySchema = z.object({
  roomCategoryId: z.string().min(1),
  slug: z.string().min(1),
  name: z.string().min(1),
  nightlyRate: kobo,
  currency,
  maxOccupancy: z.number().int().min(1),
  maxAdults: z.number().int().min(1),
  maxChildren: z.number().int().min(0),
  /** One room, whole stay, in kobo. */
  totalPerRoom: kobo,
  isAvailable: z.boolean(),
  /** Only ever present when `isAvailable` is false. */
  unavailableReason: z.string().min(1).optional(),
});

/**
 * **An availability result is not a hold.** It writes nothing and reserves nothing; two
 * guests can both be told a room is free and only one will get it (§7.4). It echoes the
 * criteria back so a page can prove its figures belong to the dates on screen.
 */
export const publicAvailabilitySchema = z.object({
  checkIn: stayDate,
  checkOut: stayDate,
  /** The server's figure. Never replaced by one computed here (§7.2). */
  nights: z.number().int().min(1),
  roomCount: z.number().int().min(1),
  adultsPerRoom: z.number().int().min(1),
  childrenPerRoom: z.number().int().min(0),
  categories: z.array(availabilityCategorySchema),
});

/* ------------------------------------------------------ POST /public/bookings */

/**
 * What the site sends to create a booking.
 *
 * Everything absent here is absent deliberately, and its absence from the type is the
 * compile-time guard: **no price, no nights, no total, no `bookingSource`** (the server
 * knows it is `online`), **no `internalNotes`, and no identification.** The backend
 * rejects every one of them with a `400`, and ADR 9 forbids storing an ID document at
 * all — identification is checked in person at check-in (§10.3).
 */
export const createPublicBookingSchema = z.object({
  roomCategoryId: z.string().min(1),
  checkIn: stayDate,
  checkOut: stayDate,
  roomCount: z.number().int().min(1).max(10),
  /** Per room, not per party. */
  adultsPerRoom: z.number().int().min(1).max(40),
  childrenPerRoom: z.number().int().min(0).max(40),
  guest: z.object({
    firstName: z.string().trim().min(1).max(100),
    lastName: z.string().trim().min(1).max(100),
    email: z.email().max(254),
    /**
     * International format, starting `+`. The backend does not validate dial codes, so a
     * country picker is input convenience only: whatever the guest typed is preserved
     * rather than rewritten (§10.3).
     */
    phoneNumber: z
      .string()
      .trim()
      .regex(/^\+[\d\s().-]{6,24}$/, 'Include the country code, for example +234 803 123 4567.'),
  }),
  specialRequests: z.string().trim().max(1000).optional(),
});

/** The pricing the server froze at booking time. Never re-derived from the category. */
const bookingPricingSchema = z.object({
  currency,
  nightlyRate: kobo,
  totalAmount: kobo,
});

/**
 * A created booking: `pending` / `unpaid`, with a short hold on the rooms.
 *
 * `holdExpiresAt` is **required**. Without it the guest cannot be told how long they
 * have, and a checkout that silently expires is the worst version of this flow — it is
 * the first thing §8 asks of the backend team.
 */
export const publicBookingCreatedSchema = z.object({
  /** Quote this to a guest, never the id. */
  reference: bookingReference,
  status: z.literal('pending'),
  paymentStatus: z.literal('unpaid'),
  nights: z.number().int().min(1),
  checkIn: stayDate,
  checkOut: stayDate,
  roomCategory: z.object({ name: z.string().min(1), slug: z.string().min(1) }),
  roomCount: z.number().int().min(1),
  /** Party totals, unlike the per-room figures sent on creation. */
  adults: z.number().int().min(1),
  children: z.number().int().min(0),
  pricing: bookingPricingSchema,
  holdExpiresAt: instant,
  payment: z.object({
    provider: z.literal('paystack'),
    /**
     * Where to redirect for hosted checkout. Returned by the backend so the browser never
     * constructs a payment URL and no Paystack key reaches this codebase (§10.6).
     */
    authorizationUrl: z.url(),
  }),
});

/* ------------------------------------------- GET /public/bookings/lookup */

/**
 * What a guest may see of their own booking.
 *
 * Reference **and** surname are required together — a reference alone is a bearer token
 * with no expiry, printed on folios and emailed in clear (ADR 11 §3).
 *
 * Absent on purpose: the guest's email and phone, allocated room numbers, internal notes,
 * `createdById`, and the per-room pricing breakdown. `guestFirstName` is here only so the
 * page can greet them.
 */
export const publicBookingSummarySchema = z.object({
  reference: bookingReference,
  status: z.string().min(1),
  paymentStatus: z.string().min(1),
  checkIn: stayDate,
  checkOut: stayDate,
  nights: z.number().int().min(1),
  roomCategory: z.object({ name: z.string().min(1) }),
  roomCount: z.number().int().min(1),
  adults: z.number().int().min(1),
  children: z.number().int().min(0),
  pricing: z.object({ currency, totalAmount: kobo }),
  guestFirstName: z.string().min(1),
});

/* ------------------------------------------------------------------ requests */

/** Query for an availability search. Built once, as a closed allow-list. */
export const availabilityQuerySchema = z.object({
  checkIn: stayDate,
  checkOut: stayDate,
  roomCount: z.number().int().min(1).max(10),
  adultsPerRoom: z.number().int().min(1).max(40),
  childrenPerRoom: z.number().int().min(0).max(40),
  /** Unavailable categories still tell the guest how to solve it (§10.2). */
  includeUnavailable: z.boolean().optional(),
});

export const bookingLookupSchema = z.object({
  reference: z.string().trim().min(1).max(32),
  surname: z.string().trim().min(1).max(100),
});

/* --------------------------------------------------------------------- types */

export type PublicAmenity = z.infer<typeof publicAmenitySchema>;
export type PublicImage = z.infer<typeof publicImageSchema>;
export type BedConfiguration = z.infer<typeof bedConfigurationSchema>;
export type RoomSize = z.infer<typeof roomSizeSchema>;
export type PublicRoomCategory = z.infer<typeof publicRoomCategorySchema>;
export type PublicRoomCategoryList = z.infer<typeof publicRoomCategoryListSchema>;
export type AvailabilityCategory = z.infer<typeof availabilityCategorySchema>;
export type PublicAvailability = z.infer<typeof publicAvailabilitySchema>;
export type CreatePublicBooking = z.infer<typeof createPublicBookingSchema>;
export type PublicBookingCreated = z.infer<typeof publicBookingCreatedSchema>;
export type PublicBookingSummary = z.infer<typeof publicBookingSummarySchema>;
export type AvailabilityQuery = z.infer<typeof availabilityQuerySchema>;
export type BookingLookup = z.infer<typeof bookingLookupSchema>;
