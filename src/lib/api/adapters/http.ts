import 'server-only';

import { requestJson } from '../client';
import {
  type AvailabilityQuery,
  type BookingLookup,
  type CreatePublicBooking,
  publicAvailabilitySchema,
  publicBookingCreatedSchema,
  publicBookingSummarySchema,
  publicRoomCategoryListSchema,
  publicRoomCategorySchema,
} from '../contracts';
import { ApiError, isNotFound } from '../errors';

import type { HotelApi } from './index';

/**
 * The real adapter. **Written, and unreachable today** (§5).
 *
 * The backend has no public controllers, so none of these paths exist yet. They are the
 * shape `docs/backend-contract-gaps.md` asks the backend team for, written down here so
 * the request is concrete rather than a description — and so the switch in phase 4 is one
 * environment variable rather than a feature.
 *
 * Every call parses its response through a schema. That is the whole point of having this
 * file now: our contract is a considered guess, and when the endpoints land the
 * difference will surface as a named field in one log line.
 */

/** Below `HOTEL_API_BASE_URL`, which already includes `/api/v1`. */
const PUBLIC_PREFIX = '/public';

/**
 * How long a catalogue read is cached server-side.
 *
 * Mandatory rather than an optimisation: the backend rate-limits per IP, and every
 * visitor shares this deployment's budget (§7.5). Tagged so the backend's future signed
 * revalidation webhook can invalidate precisely instead of waiting out the TTL.
 */
const CATALOGUE_REVALIDATE_SECONDS = 300;
export const ROOM_CATEGORY_TAG = 'room-categories';

export function createHttpAdapter(): HotelApi {
  return {
    async getRoomCategories() {
      const response = await requestJson({
        path: `${PUBLIC_PREFIX}/room-categories`,
        schema: publicRoomCategoryListSchema,
        // The catalogue is small and `limit` caps at 100, so one page is the whole of it.
        query: { limit: 100 },
        revalidate: CATALOGUE_REVALIDATE_SECONDS,
        tags: [ROOM_CATEGORY_TAG],
      });

      return response.data;
    },

    async getRoomCategory(slug) {
      try {
        return await requestJson({
          path: `${PUBLIC_PREFIX}/room-categories/${encodeURIComponent(slug)}`,
          schema: publicRoomCategorySchema,
          revalidate: CATALOGUE_REVALIDATE_SECONDS,
          tags: [ROOM_CATEGORY_TAG, `room-category:${slug}`],
        });
      } catch (error) {
        // A withdrawn or renamed category is a 404, and a 404 here means "render the
        // not-found page", not "something broke". Every other failure still throws.
        if (isNotFound(error)) return undefined;
        throw error;
      }
    },

    getAvailability(query: AvailabilityQuery) {
      return requestJson({
        path: `${PUBLIC_PREFIX}/availability`,
        schema: publicAvailabilitySchema,
        query: {
          checkIn: query.checkIn,
          checkOut: query.checkOut,
          roomCount: query.roomCount,
          adultsPerRoom: query.adultsPerRoom,
          childrenPerRoom: query.childrenPerRoom,
          ...(query.includeUnavailable === undefined
            ? {}
            : { includeUnavailable: query.includeUnavailable }),
        },
        // Never cached. Showing last week's answer under this week's dates is a lying UI,
        // and availability is not a hold in any case (§7.4).
        revalidate: false,
      });
    },

    createBooking(payload: CreatePublicBooking) {
      return requestJson({
        path: `${PUBLIC_PREFIX}/bookings`,
        schema: publicBookingCreatedSchema,
        method: 'POST',
        body: payload,
      });
    },

    async lookupBooking(lookup: BookingLookup) {
      try {
        return await requestJson({
          path: `${PUBLIC_PREFIX}/bookings/lookup`,
          schema: publicBookingSummarySchema,
          // Reference and surname travel together and are evaluated together in the
          // write filter — never read-then-compared (ADR 11 §3).
          query: { reference: lookup.reference, surname: lookup.surname },
          revalidate: false,
        });
      } catch (error) {
        // One indistinguishable answer whichever half was wrong. Returning `undefined`
        // rather than rethrowing is what makes the two cases the same code path, so a
        // caller cannot accidentally tell a guest that a reference exists.
        if (isNotFound(error)) return undefined;
        throw error;
      }
    },
  };
}

/** Re-exported so a caller can narrow without importing the errors module too. */
export { ApiError };
