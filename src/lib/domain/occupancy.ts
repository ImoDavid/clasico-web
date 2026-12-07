/**
 * Does the party fit the room?
 *
 * **Occupancy limits are per room, not per party** (§10.2). Four adults across two
 * doubles is fine; four in one double is not. The figures the API accepts are
 * `adultsPerRoom` and `childrenPerRoom`, and reading them as party totals is how a
 * booking gets refused with `OCCUPANCY_EXCEEDED` after the guest has filled in the form.
 *
 * Children are free but **counted** for occupancy (management's rule), so they are
 * checked here and charged nowhere.
 */

/** The three limits every category carries. Narrowed so an availability row fits too. */
export type OccupancyLimits = {
  maxAdults: number;
  maxChildren: number;
  maxOccupancy: number;
};

export type Party = {
  adultsPerRoom: number;
  childrenPerRoom: number;
};

/**
 * Which limit the party breaks, or `undefined` when it fits.
 *
 * **Three rules, not two.** Checking `maxOccupancy` alone is the classic mistake: a
 * category sleeping four could have `maxAdults: 2`, and a party of four adults fits the
 * total while breaking the rule the hotel actually cares about.
 *
 * Reported one at a time, most specific first, because the fix differs: too many adults
 * means a different category, while too many people overall may just mean a second room.
 */
export type OccupancyProblem = 'adults' | 'children' | 'occupancy';

export function occupancyProblem(
  limits: OccupancyLimits,
  party: Party,
): OccupancyProblem | undefined {
  if (party.adultsPerRoom > limits.maxAdults) return 'adults';
  if (party.childrenPerRoom > limits.maxChildren) return 'children';
  if (party.adultsPerRoom + party.childrenPerRoom > limits.maxOccupancy) return 'occupancy';
  return undefined;
}

/**
 * The price of a stay for `roomCount` rooms, in kobo.
 *
 * Named a **quote** on purpose: it is what to show beside a search result, derived from
 * the availability response's own `totalPerRoom`. It is never shown beside a created
 * booking, whose money comes only from the server's frozen `pricing.totalAmount` (§7.1).
 */
export function quoteTotal(totalPerRoom: number, roomCount: number): number {
  return totalPerRoom * roomCount;
}
