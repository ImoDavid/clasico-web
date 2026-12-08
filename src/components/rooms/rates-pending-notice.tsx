import Link from 'next/link';

/**
 * Said once per page: there are no published rates yet, and here is what to do instead.
 *
 * Extracted from `/rooms` when the home page needed the identical sentence for the
 * identical reason — the second real use, which is the repo's promotion trigger.
 *
 * It takes **no props** on purpose. Both call sites then render byte-identical markup, so
 * the wording cannot drift between the two places a guest might first read it.
 *
 * The decision it encodes is already in the deviations log: while no rates are published
 * the page says so **once, near the top**, rather than repeating a caveat on every card.
 * A dash reads as a broken page and an invented figure is worse — §11.5 calls a
 * plausible-looking placeholder rate "the worst possible placeholder".
 *
 * It used to print both telephone numbers inline. On the owner's instruction the numbers
 * now appear openly only on `/contact` and in the site footer, so this routes there
 * instead. The guest still reaches a person in one tap; the number simply is not repeated
 * on every page that lacks a rate.
 *
 * No margin of its own; each call site owns its spacing.
 */
export function RatesPendingNotice() {
  return (
    <p className="rounded-lg border border-border bg-surface-sunken p-4 text-sm text-text">
      Rates are being confirmed with the hotel and are not published yet.{' '}
      <Link href="/contact" className="font-medium text-text-accent underline">
        Talk to us
      </Link>{' '}
      and we will price your dates on the spot.
    </p>
  );
}
