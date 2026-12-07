import type { Metadata } from 'next';

import { PageHeader } from '@/components/marketing/page-header';
import { RatesPendingNotice } from '@/components/rooms/rates-pending-notice';
import { RoomCard } from '@/components/rooms/room-card';
import { PhoneIcon } from '@/components/ui/icons';
import { hotelApi } from '@/lib/api/adapters';
import { HOTEL } from '@/lib/content/hotel';
import { MEDIA } from '@/lib/content/media';

/**
 * The room catalogue — sub-phase 1.2 (§18), and the page the supplied Figma draft
 * describes.
 *
 * Static and revalidated, as §9 specifies. The page reads no search params of its own and
 * stays statically generated.
 *
 * **The stay-search form lives on the home page only**, on the owner's instruction. A
 * visitor who has reached the catalogue has already started looking; asking them for
 * dates again here is the same question twice, and it pushed the rooms themselves — the
 * reason the page exists — below the fold. The persistent "Book now" in the site header
 * is the funnel entry from this page.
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
    'Every room at El Clasico Hotel and Suites, what each one sleeps and how it is laid out — so you can book the right one the first time.',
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
        title="A room for however you came"
        description="On your own, with someone, or with the group who travelled down together. Whatever time you get in, the bars and the viewing lounge are still open."
        image={{ src: MEDIA.roomsHeader.src, alt: MEDIA.roomsHeader.alt }}
      />

      <div className="mx-auto max-w-(--container-page) px-4 py-12 md:px-6 md:py-16">
        {!anyPriced && rooms.length > 0 && (
          <div className="mb-10">
            <RatesPendingNotice />
          </div>
        )}

        <section aria-labelledby="catalogue">
          <h2 id="catalogue" className="text-2xl md:text-3xl">
            Every room we have
          </h2>
          <p className="mt-3 max-w-(--measure) text-lg text-text-muted">
            Each one lists who it sleeps, the beds in it and its floor area, taken straight from our
            own records rather than written up to sound better. Open any of them for the full
            picture.
          </p>

          {rooms.length === 0 ? (
            <EmptyCatalogue />
          ) : (
            <ul className="mt-8 flex flex-col gap-6">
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
            Bringing a group down?
          </h2>
          <p className="mt-2 max-w-(--measure) text-base text-text-muted">
            Teams, families and anyone taking several rooms at once — call us rather than booking
            them one at a time. It is faster on the phone, and we can keep your party together
            rather than scattered across whatever happened to be free.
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
      <h3 className="text-xl text-text">Our rooms are not listed here yet</h3>
      <p className="mx-auto mt-3 max-w-(--measure) text-base text-text-muted">
        We are still writing up the room details properly rather than putting something vague
        online. In the meantime the phone works: tell us your dates and we will tell you exactly
        what is free and what it costs.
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
