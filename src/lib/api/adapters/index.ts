import 'server-only';

import { serverEnv } from '@/lib/env';

import type {
  AvailabilityQuery,
  BookingLookup,
  CreatePublicBooking,
  PublicAvailability,
  PublicBookingCreated,
  PublicBookingSummary,
  PublicRoomCategory,
} from '../contracts';

import { createFixtureAdapter } from './fixture';
import { createHttpAdapter } from './http';

/**
 * The seam between this site and the hotel API (§5).
 *
 * The backend has no public surface at all today, so this interface is the contract *we*
 * defined, with two implementations chosen by one environment variable:
 *
 * - `fixture` — static, realistic, deterministic. The default, and the only one that
 *   works until the backend's public controllers ship.
 * - `http` — the real thing, written but unreachable. It validates every response at the
 *   boundary, so the day the endpoints arrive a mismatch is a named parse error rather
 *   than an `any` spreading through the page tree.
 *
 * Both are server-only. Nothing under `components/` may import from this directory —
 * oxlint enforces that — because data reaches a component as props from a server
 * component or through a server action.
 *
 * Two methods return `undefined` rather than throwing for "not found", and that is a
 * deliberate shape:
 *
 * - `getRoomCategory` so a page can render its own 404 rather than catch an error;
 * - `lookupBooking` because a wrong reference and a wrong surname must be
 *   **indistinguishable** (§10.7), and an exception type is a difference a caller could
 *   accidentally expose.
 */
export type HotelApi = {
  getRoomCategories(): Promise<readonly PublicRoomCategory[]>;
  getRoomCategory(slug: string): Promise<PublicRoomCategory | undefined>;
  getAvailability(query: AvailabilityQuery): Promise<PublicAvailability>;
  createBooking(payload: CreatePublicBooking): Promise<PublicBookingCreated>;
  lookupBooking(lookup: BookingLookup): Promise<PublicBookingSummary | undefined>;
};

let cached: HotelApi | undefined;

/**
 * The adapter this deployment uses. Memoised: the choice cannot change while the process
 * lives, and the fixture adapter builds its dataset once.
 */
export function hotelApi(): HotelApi {
  if (cached !== undefined) return cached;

  const env = serverEnv();

  cached =
    env.HOTEL_API_ADAPTER === 'http'
      ? createHttpAdapter()
      : createFixtureAdapter(env.HOTEL_FIXTURE_SCENARIO);

  return cached;
}

/** Test seam: drop the memoised adapter so a test can switch scenarios. */
export function resetHotelApi(): void {
  cached = undefined;
}
