import { PhoneIcon } from '@/components/ui/icons';
import { HOTEL } from '@/lib/content/hotel';
import { formatMoney } from '@/lib/domain/money';

/**
 * What a room costs — including when nobody knows yet.
 *
 * **The unpriced state is not an edge case; it is what ships today.** Management has
 * supplied no rates (§11.5), which is why `basePrice` is optional in our contract. So this
 * component has two first-class states, and the unpriced one is given the same care as the
 * priced one: a dash where a price should be reads as a bug, and a plausible-looking
 * placeholder figure is worse than either — §11.5 calls it "the worst possible
 * placeholder", and §19.12 makes an invented rate a rejection.
 *
 * When there is no rate the page offers the thing that does work: the telephone. That is
 * not a consolation prize — it is how the hotel takes bookings today.
 *
 * The priced state deliberately does **not** show a total. Nights are unknown until a stay
 * is searched, and the total for a stay is the server's figure to give (§7.2).
 */
export function RateBlock({
  basePrice,
  currency,
}: {
  /** Kobo. Absent when management has not confirmed a rate for this category. */
  basePrice?: number | undefined;
  currency: string;
}) {
  if (basePrice === undefined) {
    return (
      <div className="rounded-lg border border-border bg-surface-sunken p-5">
        <h2 className="text-lg font-semibold text-text">Rates for this room</h2>
        <p className="mt-2 text-base text-text-muted">
          This room’s rate is confirmed directly with the hotel. Call us and we will give you the
          price for your dates, and hold the room while we talk.
        </p>

        <ul className="mt-4 flex flex-col gap-2">
          {HOTEL.phones.map((phone) => (
            <li key={phone.tel}>
              <a
                href={`tel:${phone.tel}`}
                className="tap-target inline-flex items-center gap-2 rounded-md bg-surface-inverse px-5 text-sm font-semibold text-text-on-inverse transition-colors duration-150 hover:bg-neutral-800"
              >
                <PhoneIcon />
                {phone.display}
              </a>
            </li>
          ))}
        </ul>
      </div>
    );
  }

  return (
    <div className="rounded-lg border border-border bg-surface-raised p-5">
      <h2 className="text-xs font-semibold tracking-[0.18em] text-text-muted uppercase">From</h2>
      <p className="mt-1 flex flex-wrap items-baseline gap-2">
        {/* formatMoney is the only module that divides by 100, and the currency comes
            off the payload — the naira sign is never hard-coded (§7.1). */}
        <span className="font-display text-3xl text-text">{formatMoney(basePrice, currency)}</span>
        <span className="text-sm text-text-muted">per night</span>
      </p>
      <p className="mt-3 text-sm text-text-muted">
        The total for your stay is confirmed when you choose your dates. Children stay free, though
        they count towards the room’s occupancy.
      </p>
    </div>
  );
}
