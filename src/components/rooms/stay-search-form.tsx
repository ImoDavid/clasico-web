import { ArrowRightIcon } from '@/components/ui/icons';
import {
  MAX_NIGHTS,
  MAX_ROOMS_PER_BOOKING,
  addDaysToDay,
  hotelToday,
} from '@/lib/domain/stay-dates';

/**
 * The funnel's entry point.
 *
 * **A plain GET form whose action is `/book`.** No JavaScript, no client component, no
 * state: the browser collects the fields and navigates, which means it works while the
 * bundle is still loading on a congested connection — the common case in Uyo, not an edge
 * case (§4). The resulting URL is exactly the shape the funnel reads (§10.1), so the form
 * and the funnel cannot drift apart.
 *
 * Native `<input type="date">` is used on purpose. §4 asks for the date control to feel
 * native and warns against a 200KB desktop calendar library; on a phone this *is* the
 * platform picker, it is thumb-sized, it is translated, it is accessible, and its value is
 * already `YYYY-MM-DD` — the exact wire format, with no parsing between the guest and the
 * API. A custom range picker belongs in the funnel, where availability is known and a
 * nights count can be shown against real prices.
 *
 * Adults and children are separate fields rather than the draft's single "2 Guests,
 * Double" control, which conflated party size with bed type. Occupancy is three limits per
 * room, and children count towards them while being charged nothing.
 *
 * **Two tones.** `inverse` is the dark card the form was built as. `light` is for the home
 * page, where the form sits inside the hero: a pale card lifting off the photograph reads
 * as the page's one piece of business, which a dark card on a dark scrim does not. Only
 * the surface and the label colours change — every field, name, limit and validation is
 * the same form, because it is the same form.
 */
export function StaySearchForm({ tone = 'inverse' }: { tone?: 'inverse' | 'light' } = {}) {
  const light = tone === 'light';
  // Baked at build time on a statically generated page, and refreshed by `revalidate`.
  // It is only the picker's floor: the client is never the authority on the hotel's
  // clock, and the server refuses a past arrival regardless.
  const today = hotelToday();
  const tomorrow = addDaysToDay(today, 1) ?? today;
  const latest = addDaysToDay(today, 365) ?? today;

  return (
    <form
      action="/book"
      method="get"
      className={`rounded-lg p-4 md:p-5 ${
        light ? 'bg-surface-raised shadow-lg md:p-6' : 'bg-surface-inverse'
      }`}
      aria-labelledby="stay-search-heading"
    >
      <h2
        id="stay-search-heading"
        className={`text-lg font-semibold ${light ? 'text-text' : 'text-text-on-inverse'}`}
      >
        Check your dates
      </h2>
      <p className={`mt-1 text-sm ${light ? 'text-text-muted' : 'text-text-muted-on-inverse'}`}>
        Tell us when you are arriving and we will show you what is open for those nights.
      </p>

      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <Field label="Arrival" htmlFor="checkIn" light={light}>
          <input
            type="date"
            id="checkIn"
            name="checkIn"
            min={today}
            max={latest}
            className="tap-target w-full rounded-md border border-border bg-surface-raised px-3 text-base text-text"
          />
        </Field>

        <Field label="Departure" htmlFor="checkOut" light={light}>
          <input
            type="date"
            id="checkOut"
            name="checkOut"
            min={tomorrow}
            max={latest}
            className="tap-target w-full rounded-md border border-border bg-surface-raised px-3 text-base text-text"
          />
        </Field>

        <Field label="Rooms" htmlFor="rooms" light={light}>
          <input
            type="number"
            id="rooms"
            name="rooms"
            defaultValue={1}
            min={1}
            max={MAX_ROOMS_PER_BOOKING}
            inputMode="numeric"
            className="tap-target w-full rounded-md border border-border bg-surface-raised px-3 text-base text-text"
          />
        </Field>

        <Field label="Adults per room" htmlFor="adults" light={light}>
          <input
            type="number"
            id="adults"
            name="adults"
            defaultValue={2}
            min={1}
            max={40}
            inputMode="numeric"
            className="tap-target w-full rounded-md border border-border bg-surface-raised px-3 text-base text-text"
          />
        </Field>

        <Field label="Children per room" htmlFor="children" hint="Free, but counted" light={light}>
          <input
            type="number"
            id="children"
            name="children"
            defaultValue={0}
            min={0}
            max={40}
            inputMode="numeric"
            aria-describedby="children-hint"
            className="tap-target w-full rounded-md border border-border bg-surface-raised px-3 text-base text-text"
          />
        </Field>
      </div>

      <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <p className={`text-xs ${light ? 'text-text-muted' : 'text-text-muted-on-inverse'}`}>
          Up to {MAX_NIGHTS} nights. Nothing is charged until you have seen the total.
        </p>
        <button
          type="submit"
          className="tap-target inline-flex items-center justify-center gap-2 rounded-md bg-surface-accent px-6 text-base font-semibold text-text-on-accent transition-opacity duration-150 hover:opacity-90"
        >
          Check availability
          <ArrowRightIcon />
        </button>
      </div>
    </form>
  );
}

/** A real `<label>` tied to its control, with the hint announced alongside it (§12.4). */
function Field({
  label,
  htmlFor,
  hint,
  light = false,
  children,
}: {
  label: string;
  htmlFor: string;
  hint?: string;
  light?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1">
      <label
        htmlFor={htmlFor}
        className={`text-sm font-medium ${light ? 'text-text' : 'text-text-on-inverse'}`}
      >
        {label}
      </label>
      {children}
      {hint !== undefined && (
        // Tied to the control with `aria-describedby` at the call site, so a screen
        // reader hears it as part of the field rather than as loose text nearby.
        <span
          id={`${htmlFor}-hint`}
          className={`text-xs ${light ? 'text-text-muted' : 'text-text-muted-on-inverse'}`}
        >
          {hint}
        </span>
      )}
    </div>
  );
}
