import Link from 'next/link';

import { ArrowRightIcon, PhoneIcon } from '@/components/ui/icons';
import { publicFacilities } from '@/lib/content/facilities';
import { HOTEL } from '@/lib/content/hotel';

/**
 * The home page, as phase 0 leaves it.
 *
 * §18 puts the real home page at sub-phase **1.3**, and calls it "assembly, not
 * invention" — the search widget, featured rooms reusing the catalogue card, a facilities
 * teaser, location and a policy summary. None of those components exist yet, and building
 * them here would be building 1.1 and 1.2 out of order.
 *
 * What this page does instead is carry only facts management has actually confirmed: the
 * hotel's own description of itself, the six publishable facility names, the address and
 * the phone numbers. No rate, no check-in time, no invented photography, no star rating.
 * It is the honest minimum that still proves the tokens, the type scale and the shell on
 * a real phone.
 */
export default function HomePage() {
  const facilities = publicFacilities();

  return (
    <>
      <section className="bg-surface-inverse text-text-on-inverse">
        <div className="mx-auto max-w-(--container-page) px-4 py-16 md:px-6 md:py-24">
          <p className="text-xs font-semibold tracking-[0.2em] text-text-accent-on-inverse uppercase">
            {HOTEL.address.city}, {HOTEL.address.state}
          </p>

          <h1 className="mt-4 max-w-3xl text-4xl md:text-5xl">
            A sports-themed hotel built around the greatest rivalry in football.
          </h1>

          <p className="mt-6 max-w-(--measure) text-lg text-text-muted-on-inverse">
            {HOTEL.description}
          </p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link
              href="/book"
              className="tap-target inline-flex items-center justify-center gap-2 rounded-md bg-surface-accent px-6 text-base font-semibold text-text-on-accent transition-opacity duration-150 hover:opacity-90"
            >
              Book a room
              <ArrowRightIcon />
            </Link>

            <a
              href={`tel:${HOTEL.phones[0].tel}`}
              className="tap-target inline-flex items-center justify-center gap-2 rounded-md border border-border-inverse px-6 text-base font-semibold text-text-on-inverse transition-colors duration-150 hover:bg-neutral-800"
            >
              <PhoneIcon />
              {HOTEL.phones[0].display}
            </a>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-(--container-page) px-4 py-12 md:px-6 md:py-16">
        <h2 className="text-2xl md:text-3xl">What is here</h2>
        <p className="mt-3 max-w-(--measure) text-text-muted">Every facility is open 24 hours.</p>

        {/* Six items. The four unannounced facilities are filtered out in this server
            component, so they are absent from the HTML rather than hidden in it (§11.3). */}
        <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {facilities.map((facility) => (
            <li
              key={facility.slug}
              className="rounded-lg border border-border bg-surface-raised p-5"
            >
              <h3 className="text-xl text-text">{facility.themedName ?? facility.name}</h3>
              {facility.themedName !== undefined && (
                <p className="mt-1 text-xs font-semibold tracking-[0.14em] text-text-accent uppercase">
                  {facility.name}
                </p>
              )}
              <p className="mt-3 text-sm text-text-muted">{facility.description}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="border-t border-border bg-surface-sunken">
        <div className="mx-auto max-w-(--container-page) px-4 py-12 md:px-6 md:py-16">
          <h2 className="text-2xl md:text-3xl">Where we are</h2>
          <address className="mt-4 text-lg text-text-muted not-italic">
            {HOTEL.address.street}, {HOTEL.address.area}
            <br />
            {HOTEL.address.city}, {HOTEL.address.state}
          </address>

          <p className="mt-6 text-base text-text-muted">
            Rates and availability are confirmed at the time of booking. Check-in time is confirmed
            directly with the hotel.
          </p>
        </div>
      </section>
    </>
  );
}
