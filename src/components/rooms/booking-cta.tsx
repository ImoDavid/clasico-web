import Link from 'next/link';

import { ArrowRightIcon } from '@/components/ui/icons';

/**
 * The call to action, and the contract between phase 1 and phase 2.
 *
 * §18 is explicit that every "Book now" and "check these dates" link carries its search
 * params from sub-phase 1.1 onwards, and that those params must be built properly from the
 * start rather than retrofitted — they are what the funnel will read.
 *
 * **On this route the only param that exists is the room.** The detail page is statically
 * generated (§9), and reading `searchParams` would opt it into dynamic rendering for every
 * room — paying server rendering on each visit to forward values the page does not have
 * anyway, because a guest arriving here has not chosen dates yet. Dates enter the picture
 * on `/rooms`, which runs a search; those links carry a stay as well.
 *
 * Params are passed through exactly as given, with absent ones dropped rather than
 * defaulted. A default stay invented here would quietly become the stay a guest is quoted
 * for.
 *
 * On a phone it is sticky at the bottom of the viewport. §4: the primary action belongs in
 * reach of a thumb, not at the end of a scroll. It is a normal block from `md` up, where
 * a sticky bar would just cover content.
 *
 * The wording changes with the rate. Without a confirmed price, "Check these dates" is
 * honest where "Book now" would imply a price the page has not shown.
 */
export type StayParams = {
  /** The room category's slug, so the funnel opens on the room the guest was reading. */
  category?: string | undefined;
  checkIn?: string | undefined;
  checkOut?: string | undefined;
  rooms?: string | undefined;
  adults?: string | undefined;
  children?: string | undefined;
};

export function bookingHref(params: StayParams): string {
  const search = new URLSearchParams();

  // Insertion order is fixed so the resulting URL is stable and diffable in a test.
  for (const key of ['category', 'checkIn', 'checkOut', 'rooms', 'adults', 'children'] as const) {
    const value = params[key];
    if (value !== undefined && value !== '') search.set(key, value);
  }

  const query = search.toString();
  return query === '' ? '/book' : `/book?${query}`;
}

export function BookingCta({ params, hasRate }: { params: StayParams; hasRate: boolean }) {
  return (
    <div className="sticky bottom-0 z-40 -mx-4 border-t border-border bg-surface-raised px-4 py-3 md:static md:mx-0 md:border-0 md:px-0 md:py-0">
      <Link
        href={bookingHref(params)}
        className="tap-target flex w-full items-center justify-center gap-2 rounded-md bg-surface-accent px-6 text-base font-semibold text-text-on-accent transition-opacity duration-150 hover:opacity-90"
      >
        {hasRate ? 'Book Now' : 'Check these dates'}
        <ArrowRightIcon />
      </Link>
      <p className="mt-2 text-center text-xs text-text-muted md:text-left">
        No payment is taken until you have seen the total for your stay.
      </p>
    </div>
  );
}
