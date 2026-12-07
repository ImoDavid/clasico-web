import type { Metadata } from 'next';

import { PageHeader } from '@/components/marketing/page-header';
import { RoomCard } from '@/components/rooms/room-card';
import { StaySearchForm } from '@/components/rooms/stay-search-form';
import { PhoneIcon } from '@/components/ui/icons';
import { hotelApi } from '@/lib/api/adapters';
import { HOTEL } from '@/lib/content/hotel';
import { MEDIA } from '@/lib/content/media';

/**
 * The room catalogue — sub-phase 1.2 (§18), and the page the supplied Figma draft
 * describes.
 *
 * Static and revalidated, as §9 specifies. The search form is a plain GET form that
 * navigates to `/book`, so the page needs no search params of its own and stays
 * statically generated.
 *
 * **Why the catalogue is not filtered by party size here.** §9 describes the page as
 * filterable, and the draft had a sort-and-filter bar. Filtering in place would be
 * actively misleading: occupancy limits are per room, so a party of four looking at a
 * hotel whose largest room sleeps four-with-two-adults would be shown "nothing matches"
 * when two rooms would house them comfortably. The guest would conclude the hotel is too
 * small and leave. So every room states who it sleeps, and the party goes to the funnel —
 * which knows about availability and room counts and can answer the question properly.
 *
 * It ships no application JavaScript.
 */

export const revalidate = 300;

export const metadata: Metadata = {
  title: 'Rooms',
  description:
    'Our rooms, what each one sleeps, and how to check your dates. Every facility is open 24 hours.',
  alternates: { canonical: '/rooms' },
};

export default async function RoomsPage() {
  const rooms = await hotelApi().getRoomCategories();

  // True today for every category: management has supplied no rates (§11.5). Said once,
  // plainly, rather than repeated as a caveat on every card.
  const anyPriced = rooms.some((room) => room.basePrice !== undefined);

  return (
    <>
      {/* Full-bleed, so it sits outside the page's container. It owns the page's only
          <h1> — nothing below repeats the title. */}
      <PageHeader
        eyebrow="Rooms and rates"
        title="Somewhere to sleep it off"
        description="Rooms for one, for two, and for the group who came for the match. Whatever time you get in, the bars and the viewing lounge are still open."
        image={{ src: MEDIA.roomsHeader.src, alt: MEDIA.roomsHeader.alt }}
      />

      <div className="mx-auto max-w-(--container-page) px-4 py-8 md:px-6 md:py-12">
        <div className="-mt-16 md:-mt-20">
          {/* Lifted into the header's foot so the search reads as part of it and lands
              above the fold on a phone, where it is the first thing a guest wants. */}
          <StaySearchForm />
        </div>

        {!anyPriced && rooms.length > 0 && (
          <p className="mt-6 rounded-lg border border-border bg-surface-sunken p-4 text-sm text-text">
            Rates are being confirmed with the hotel and are not published yet. Call us and we will
            price your dates on the spot —{' '}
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
        )}

        <section aria-labelledby="catalogue" className="mt-10">
          <h2 id="catalogue" className="sr-only">
            Our rooms
          </h2>

          {rooms.length === 0 ? (
            <EmptyCatalogue />
          ) : (
            <ul className="flex flex-col gap-6">
              {rooms.map((room, index) => (
                <li key={room.id}>
                  {/* Alternating rhythm. Parity is decided here rather than by the card,
                    so the card stays reusable elsewhere. */}
                  <RoomCard room={room} reverse={index % 2 === 1} />
                </li>
              ))}
            </ul>
          )}
        </section>

        <section
          aria-labelledby="group-booking"
          className="mt-12 rounded-lg border border-border bg-surface-raised p-6"
        >
          <h2 id="group-booking" className="text-xl text-text">
            Booking for a group?
          </h2>
          <p className="mt-2 max-w-(--measure) text-base text-text-muted">
            Teams, parties and anyone taking several rooms at once: call us and we will sort it out
            directly. It is quicker than booking them one at a time, and we can keep you together.
          </p>
          <ul className="mt-4 flex flex-wrap gap-3">
            {HOTEL.phones.map((phone) => (
              <li key={phone.tel}>
                <a
                  href={`tel:${phone.tel}`}
                  className="tap-target inline-flex items-center gap-2 rounded-md border border-border-strong px-5 text-sm font-semibold text-text transition-colors duration-150 hover:bg-surface-sunken"
                >
                  <PhoneIcon />
                  {phone.display}
                </a>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  );
}

/**
 * No rooms at all.
 *
 * A real state — management has not confirmed the room categories, so the catalogue can
 * legitimately be empty — and the one place a catalogue page must not simply render
 * nothing. It offers the telephone, because that is what works.
 */
function EmptyCatalogue() {
  return (
    <div className="rounded-lg border border-border bg-surface-sunken p-6 text-center">
      <h3 className="text-xl text-text">Our rooms are not listed online yet</h3>
      <p className="mx-auto mt-3 max-w-(--measure) text-base text-text-muted">
        We are still putting the room details together. In the meantime we are taking bookings by
        phone, and we can tell you exactly what is free for your dates.
      </p>
      <ul className="mt-5 flex flex-wrap justify-center gap-3">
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
