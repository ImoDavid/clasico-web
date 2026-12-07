import type { Metadata } from 'next';
import Link from 'next/link';

import { ExperienceSection } from '@/components/marketing/experience-section';
import { PageHeader } from '@/components/marketing/page-header';
import { RatesPendingNotice } from '@/components/rooms/rates-pending-notice';
import { RoomCarousel } from '@/components/rooms/room-carousel';
import { RoomSlide } from '@/components/rooms/room-slide';
import { StaySearchForm } from '@/components/rooms/stay-search-form';
import { ArrowRightIcon, PhoneIcon } from '@/components/ui/icons';
import { JsonLdScript } from '@/components/ui/json-ld';
import { MediaImage } from '@/components/ui/media-image';
import { hotelApi } from '@/lib/api/adapters';
import { BOARD_GAMES, publicFacilities } from '@/lib/content/facilities';
import { HOTEL } from '@/lib/content/hotel';
import { MEDIA, facilityMedia } from '@/lib/content/media';
import { publicEnv } from '@/lib/env';
import { hotelJsonLd } from '@/lib/seo/structured-data';

/**
 * The home page.
 *
 * It is built to be read top to bottom as an introduction to a stay rather than as a
 * directory of a business: the hero and the search, then what the place is, then a wide
 * breath of photograph, then the rooms, then the three rooms a guest actually comes for —
 * each with its own image and its own paragraph — then the games, then one invitation to
 * book. Each section has a different shape from the one above it, which is what stops a
 * page of cards reading as a template.
 *
 * **What it is not allowed to say** is as load-bearing as what it says. No rate is typed
 * in anywhere; every figure comes from the catalogue through `CardRate`, and today there
 * are none, so the honest state ships. No check-in time, in any form. No star rating. No
 * room count, and no count of room *types* either — how much the hotel has is commercial
 * information. No map pin. The four facilities management has not announced are filtered
 * out here, in the server component, so they are absent from the HTML and the structured
 * data rather than hidden in it (§11.3).
 *
 * The copy is written against what management actually confirmed: the hotel's own
 * description of itself, the six published facilities and their descriptions, the board
 * games it names, and the fact that everything runs 24 hours. Nothing here promises a
 * restaurant, a pool, breakfast, an airport transfer or a distance to anywhere, because
 * none of those has been confirmed and several of them are facilities management has
 * explicitly asked us to keep off the site.
 */

export const revalidate = 300;

/**
 * No `title` and no `description` on purpose.
 *
 * The root layout already sets the default title to `${HOTEL.name} — ${HOTEL.tagline}`
 * and the description to the hotel's own words, which is exactly what `/` wants. Setting
 * a title here would route it through the layout's `%s — ${HOTEL.name}` template and
 * produce "El Clasico Hotel and Suites — El Clasico Hotel and Suites".
 *
 * No `openGraph.images` either: the only candidate is a drawn placeholder panel, and
 * publishing one as the hotel's social card is a claim about the property. It goes in
 * with the first real photograph.
 */
export const metadata: Metadata = {
  alternates: { canonical: '/' },
};

/** The three facilities that get a section of their own, in the order they appear. */
const FEATURED_FACILITIES = ['main-bar', 'indoor-bar', 'football-viewing-lounge'] as const;

/** The two that are better as a pair of images than as two more essays. */
const GAMES = ['snooker-board', 'table-tennis'] as const;

export default async function HomePage() {
  const rooms = await hotelApi().getRoomCategories();

  // Called once, here. The filtered list is the only one that reaches JSX or JSON-LD, so
  // the four unannounced names never enter a variable that could render.
  const facilities = publicFacilities();
  const bySlug = new Map(facilities.map((facility) => [facility.slug, facility]));

  const featured = FEATURED_FACILITIES.map((slug) => bySlug.get(slug)).filter(
    (facility) => facility !== undefined,
  );
  const games = GAMES.map((slug) => bySlug.get(slug)).filter((facility) => facility !== undefined);

  // True for every category today: management has supplied no rates (§11.5). Said once,
  // where the rooms are, rather than repeated as a caveat on every card.
  const anyPriced = rooms.some((room) => room.basePrice !== undefined);

  return (
    <>
      <JsonLdScript document={hotelJsonLd({ facilities }, publicEnv.siteUrl)} />

      {/*
        The hero carries the search, which is the one thing §9 asks to be above the fold.
        It goes in the header's own slot rather than below it, as a pale card lifting off
        the photograph: on a phone that puts the heading and the arrival date on the first
        screen, and it reads as the page's single piece of business instead of competing
        with the headline for attention.

        This is the only page with it. A guest who has reached /rooms or /facilities has
        already started looking; repeating the form there asks the same question twice.
      */}
      <PageHeader
        eyebrow={`${HOTEL.address.city} · ${HOTEL.address.state}`}
        title="Where the match never ends"
        description={`A sports-themed hotel in ${HOTEL.address.city}, named for the rivalry between Real Madrid and Barcelona. Two bars, a viewing lounge, and a bed waiting when the final whistle goes.`}
        image={{ src: MEDIA.homeHeader.src, alt: MEDIA.homeHeader.alt }}
      >
        <StaySearchForm tone="light" />
      </PageHeader>

      <div className="mx-auto max-w-(--container-page) px-4 pt-14 pb-16 md:px-6 md:pt-20 md:pb-24">
        {/*
          The introduction. An editorial two-column rather than a centred heading over a
          paragraph: the photograph is half the argument, and a portrait image beside the
          text gives the page its first change of rhythm.
        */}
        <section aria-labelledby="home-story" className="grid gap-8 md:grid-cols-12 md:gap-12">
          <figure className="relative aspect-[4/5] w-full overflow-hidden rounded-lg bg-surface-sunken md:col-span-5">
            <MediaImage
              src={MEDIA.homeStory.src}
              alt={MEDIA.homeStory.alt}
              sizes="(min-width: 768px) 40vw, 100vw"
            />
          </figure>

          <div className="md:col-span-7">
            <p className="text-xs font-semibold tracking-[0.2em] text-text-accent uppercase">
              The hotel
            </p>

            <h2 id="home-story" className="mt-3 text-3xl md:text-4xl">
              Built for people who plan the evening around kick-off
            </h2>

            <div className="mt-5 flex flex-col gap-4 text-lg text-text-muted">
              <p>
                El Clasico Hotel and Suites stands on Dove School Road, in Osongoma Estate,
                {` ${HOTEL.address.city}`}. It was built around one idea — that football is better
                watched in company, and that nobody should have to leave good company to go and find
                a bed.
              </p>
              <p>
                So the two bars carry the names of the two stadiums, the Santiago Bernabeau and the
                Nou Camp, and a third room is given over entirely to the match. Everything here runs
                twenty-four hours. A late kick-off is not a problem to be worked around; it is the
                reason the lights are on.
              </p>
              <p>
                It is a sports hotel without being only that. There is snooker and table tennis for
                the slower hours, a board for whoever wants one, and a room of your own in the same
                building for when the night has gone the way it tends to.
              </p>
            </div>
          </div>
        </section>
      </div>

      {/*
        A full-bleed breath between the introduction and the rooms. No text over it — it
        is the one image on the page asked to do nothing but set a mood.
      */}
      <div className="relative aspect-[21/9] w-full bg-surface-sunken md:aspect-[12/4]">
        <MediaImage src={MEDIA.propertyWide.src} alt={MEDIA.propertyWide.alt} sizes="100vw" />
      </div>

      <div className="mx-auto max-w-(--container-page) px-4 py-16 md:px-6 md:py-24">
        {rooms.length > 0 && (
          <section aria-labelledby="home-rooms">
            <h2 id="home-rooms" className="text-3xl md:text-4xl">
              Somewhere to land
            </h2>
            <p className="mt-4 max-w-(--measure) text-lg text-text-muted">
              Rooms for one, for two, and for the group who came down together for the match. Every
              one of them says plainly who it sleeps and what it holds, so you can book the right
              one the first time.
            </p>

            {!anyPriced && (
              <div className="mt-8">
                <RatesPendingNotice />
              </div>
            )}

            {/*
              Cards, not booking forms. Each one is a single link to the room — the whole
              card is the target — and the call to action is made once, below, for the
              section. On the home page the job is to get someone to look at a room, not
              to pick dates for one they have not seen yet.
            */}
            <div className="mt-10">
              <RoomCarousel label="Our rooms" slideLabels={rooms.map((room) => room.name)}>
                {rooms.map((room) => (
                  <li key={room.id} className="w-[78%] shrink-0 snap-start sm:w-[46%] lg:w-[31%]">
                    <RoomSlide room={room} />
                  </li>
                ))}
              </RoomCarousel>
            </div>

            <p className="mt-8">
              <Link
                href="/rooms"
                className="tap-target inline-flex items-center gap-2 rounded-md border border-border-strong px-6 text-base font-semibold text-text transition-colors duration-150 hover:bg-surface-sunken"
              >
                See every room
                <ArrowRightIcon />
              </Link>
            </p>
          </section>
        )}

        {featured.length > 0 && (
          <section aria-labelledby="home-experiences" className="mt-20 md:mt-28">
            <h2 id="home-experiences" className="text-3xl md:text-4xl">
              Three rooms you will actually use
            </h2>
            <p className="mt-4 max-w-(--measure) text-lg text-text-muted">
              Most of a stay here happens outside the bedroom. These are the rooms it happens in —
              all three open around the clock.
            </p>

            <div className="mt-12 flex flex-col gap-14 md:gap-20">
              {featured.map((facility, index) => (
                <ExperienceSection
                  key={facility.slug}
                  titleId={`facility-${facility.slug}`}
                  eyebrow={facility.themedName === undefined ? undefined : facility.name}
                  title={facility.themedName ?? facility.name}
                  image={{
                    src: facilityMedia(facility.slug).src,
                    alt: facilityMedia(facility.slug).alt,
                  }}
                  reverse={index % 2 === 1}
                >
                  <p>{FACILITY_FRAMING[facility.slug]}</p>
                  {/* Management's own description, verbatim. Their copy to approve. */}
                  <p>{facility.description}</p>
                </ExperienceSection>
              ))}
            </div>
          </section>
        )}

        {games.length > 0 && (
          <section aria-labelledby="home-games" className="mt-20 md:mt-28">
            <h2 id="home-games" className="text-3xl md:text-4xl">
              For the hours when nothing is on
            </h2>
            <p className="mt-4 max-w-(--measure) text-lg text-text-muted">
              There is always something going. Snooker and table tennis if you want to be on your
              feet, and a board if you would rather sit — {formatList(BOARD_GAMES)}.
            </p>

            <ul className="mt-10 grid gap-6 sm:grid-cols-2 md:gap-8">
              {games.map((facility) => (
                <li key={facility.slug}>
                  <figure className="relative aspect-[4/3] w-full overflow-hidden rounded-lg bg-surface-sunken">
                    <MediaImage
                      src={facilityMedia(facility.slug).src}
                      alt={facilityMedia(facility.slug).alt}
                      sizes="(min-width: 640px) 46vw, 100vw"
                    />
                  </figure>
                  <h3 className="mt-4 font-display text-xl text-text">{facility.name}</h3>
                  <p className="mt-2 text-base text-text-muted">{facility.description}</p>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/*
          The one place on the page that asks for the booking. Both numbers are here
          because, with no published rates, a phone call is genuinely the faster route for
          anyone who wants a price before they commit.
        */}
        <section
          aria-labelledby="home-book"
          className="mt-20 rounded-lg bg-surface-inverse px-6 py-12 md:mt-28 md:px-12 md:py-16"
        >
          <h2 id="home-book" className="max-w-2xl text-3xl text-text-on-inverse md:text-4xl">
            Come down for a match. Stay for the weekend.
          </h2>
          <p className="mt-4 max-w-(--measure) text-lg text-text-muted-on-inverse">
            Tell us when you are arriving and we will show you what is open for those nights. Or
            call and we will sort it out on the phone — which is quicker if you are booking several
            rooms, or if you want a price before you commit.
          </p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <Link
              href="/book"
              className="tap-target inline-flex items-center justify-center gap-2 rounded-md bg-surface-accent px-6 text-base font-semibold text-text-on-accent transition-opacity duration-150 hover:opacity-90"
            >
              Book Now
              <ArrowRightIcon />
            </Link>

            {HOTEL.phones.map((phone) => (
              <a
                key={phone.tel}
                href={`tel:${phone.tel}`}
                className="tap-target inline-flex items-center justify-center gap-2 rounded-md border border-border-inverse px-6 text-base font-semibold text-text-on-inverse transition-colors duration-150 hover:bg-neutral-800"
              >
                <PhoneIcon />
                {phone.display}
              </a>
            ))}
          </div>
        </section>
      </div>
    </>
  );
}

/**
 * One sentence of ours per featured facility, to sit above management's own description.
 *
 * Keyed by slug and deliberately separate from `lib/content/facilities.ts`: that module
 * holds management's approved words, which are not ours to rewrite. This is the editorial
 * framing around them, and it is kept where it can be read and changed as copy rather
 * than buried in the markup.
 *
 * Every claim here is checkable against what management confirmed — the two bars and
 * their themed names, the viewing lounge, and that all facilities run 24 hours. Nothing
 * promises food, a pool, a transfer or a distance.
 */
const FACILITY_FRAMING: Readonly<Record<string, string>> = {
  'main-bar':
    'The main bar, and the loudest room in the building once a game kicks off. It takes its name from the Santiago Bernabeau, and on the right night it earns it.',
  'indoor-bar':
    'Indoors, and a few degrees calmer. This is the room for the long post-match argument, or for the evening you would rather watch the highlights quietly with a drink.',
  'football-viewing-lounge':
    'The room most people book for. It exists for one purpose — the match, on a big screen, with other people who care how it ends.',
};

/** "chess, Ludo, Scrabble, Monopoly and Whot" — an Oxford-free list, as the copy reads it. */
function formatList(items: readonly string[]): string {
  if (items.length < 2) return items[0] ?? '';
  return `${items.slice(0, -1).join(', ')} and ${items[items.length - 1] ?? ''}`;
}
