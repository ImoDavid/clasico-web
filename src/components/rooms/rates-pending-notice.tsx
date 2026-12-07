import { HOTEL } from '@/lib/content/hotel';

/**
 * Said once per page: there are no published rates yet, and here is what to do instead.
 *
 * Extracted from `/rooms` when the home page needed the identical sentence for the
 * identical reason — the second real use, which is the repo's promotion trigger.
 *
 * It takes **no props** on purpose. Both call sites then render byte-identical markup, so
 * lifting it out of `/rooms` cannot have changed that page, and the wording cannot drift
 * between the two places a guest might first read it.
 *
 * The decision it encodes is already in the deviations log: while no rates are published
 * the page says so **once, near the top**, rather than repeating a caveat on every card.
 * A dash reads as a broken page and an invented figure is worse — §11.5 calls a
 * plausible-looking placeholder rate "the worst possible placeholder".
 *
 * No margin of its own; each call site owns its spacing.
 */
export function RatesPendingNotice() {
  return (
    <p className="rounded-lg border border-border bg-surface-sunken p-4 text-sm text-text">
      Rates are being confirmed with the hotel and are not published yet. Call us and we will price
      your dates on the spot —{' '}
      {HOTEL.phones.map((phone, index) => (
        <span key={phone.tel}>
          {index > 0 && ' or '}
          <a href={`tel:${phone.tel}`} className="font-medium text-text-accent underline">
            {phone.display}
          </a>
        </span>
      ))}
      .
    </p>
  );
}
