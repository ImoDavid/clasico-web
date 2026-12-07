import type { Metadata } from 'next';
import Link from 'next/link';

import { ExperienceSection } from '@/components/marketing/experience-section';
import { PageHeader } from '@/components/marketing/page-header';
import { ArrowRightIcon, PhoneIcon } from '@/components/ui/icons';
import { JsonLdScript } from '@/components/ui/json-ld';
import { MediaImage } from '@/components/ui/media-image';
import { BOARD_GAMES, publicFacilities } from '@/lib/content/facilities';
import { facilityCopy } from '@/lib/content/facility-copy';
import { HOTEL } from '@/lib/content/hotel';
import { MEDIA, facilityMedia } from '@/lib/content/media';
import { publicEnv } from '@/lib/env';
import { breadcrumbJsonLd } from '@/lib/seo/structured-data';

/**
 * The facilities — sub-phase 1.4 (§18), whose stated job is "the visibility filter and
 * its test. Six public, four provably absent."
 *
 * **The filter is the whole point of this page.** Ten facilities exist; four of them are
 * ones management has told us to keep off the public site until they are ready to
 * announce them — the Swimming Pool, the Pool Bar, the Pent Bar and Bukka Clasico. This
 * page is the one most likely to leak them, because it is the page whose entire purpose
 * is to list what the hotel has. So `publicFacilities()` is called once, here, in the
 * server component, and `FACILITIES` is never imported: a test scans every page and
 * component to prove it (§11.3, §19.13). Hidden with CSS is not hidden.
 *
 * **Where it differs from the home page.** Home curates — three facilities get a section,
 * two share a pair, and the rooms are handled by the rooms rail instead. This page is the
 * complete answer, so every published facility gets equal weight and a longer
 * introduction, and `Rooms` is included rather than assumed. The editorial copy is a
 * different set of sentences for the same reason: somebody who read the home page and
 * then came here should not be shown the same paragraph twice (`lib/content/
 * facility-copy.ts`).
 *
 * Management's own one-line description is printed verbatim beneath our framing on every
 * one of them. Those are their words to approve, not ours to improve (§3).
 *
 * The only operational fact published is that everything runs twenty-four hours, which
 * management confirmed. No opening time, no closing time, no capacity, no equipment list
 * and no price appears anywhere, because none of those has been confirmed.
 */

export const metadata: Metadata = {
  title: 'Facilities',
  description:
    'Two bars named for two stadiums, a lounge built around the match, snooker and table tennis — and every one of them open twenty-four hours.',
  alternates: { canonical: '/facilities' },
};

/** Shown as a pair rather than two more full sections; they are smaller than the rest. */
const GAMES = ['snooker-board', 'table-tennis'];

/** Handled last, and linked onward — the rooms have a whole section of the site. */
const ROOMS = 'rooms';

export default function FacilitiesPage() {
  // Called once, here. The filtered list is the only one that reaches JSX, so the four
  // unannounced names never enter a variable that could render.
  const facilities = publicFacilities();

  const rooms = facilities.find((facility) => facility.slug === ROOMS);
  const games = facilities.filter((facility) => GAMES.includes(facility.slug));
  const featured = facilities.filter(
    (facility) => facility.slug !== ROOMS && !GAMES.includes(facility.slug),
  );

  return (
    <>
      <JsonLdScript
        document={breadcrumbJsonLd(
          [
            { name: 'Home', path: '/' },
            { name: 'Facilities', path: '/facilities' },
          ],
          publicEnv.siteUrl,
        )}
      />

      <PageHeader
        eyebrow="Facilities"
        title="Nothing here closes"
        description="Two bars named for two stadiums, a lounge built around the match, and a table for the hours in between — every one of them open around the clock."
        image={{ src: MEDIA.facilitiesHeader.src, alt: MEDIA.facilitiesHeader.alt }}
      />

      <div className="mx-auto max-w-(--container-page) px-4 pt-14 pb-16 md:px-6 md:pt-20 md:pb-24">
        <section aria-labelledby="facilities-intro" className="max-w-(--measure)">
          <h2 id="facilities-intro" className="text-2xl md:text-3xl">
            Open twenty-four hours, which is the point
          </h2>
          <p className="mt-4 text-lg text-text-muted">
            Football does not keep office hours. The games worth staying up for rarely land at a
            convenient time, and most hotels will have locked the bar long before the second half.
            This one does not. Every facility below runs twenty-four hours, so the question is never
            whether somewhere is open — only which room you would rather be in.
          </p>
        </section>

        {/* The three rooms an evening actually happens in, one at a time. */}
        <div className="mt-16 flex flex-col gap-14 md:mt-20 md:gap-20">
          {featured.map((facility, index) => {
            const copy = facilityCopy(facility.slug);
            const image = facilityMedia(facility.slug);

            return (
              <ExperienceSection
                key={facility.slug}
                as="h2"
                titleId={`facility-${facility.slug}`}
                eyebrow={facility.themedName === undefined ? undefined : facility.name}
                title={facility.themedName ?? facility.name}
                image={{ src: image.src, alt: image.alt }}
                reverse={index % 2 === 1}
              >
                {copy !== undefined && <p>{copy.full}</p>}
                {/* Management's own description, verbatim. Their copy to approve. */}
                <p>{facility.description}</p>
                <p className="text-sm text-text-accent">Open 24 hours</p>
              </ExperienceSection>
            );
          })}
        </div>

        {games.length > 0 && (
          <section aria-labelledby="facilities-games" className="mt-20 md:mt-28">
            <h2 id="facilities-games" className="text-2xl md:text-3xl">
              And for the hours in between
            </h2>
            <p className="mt-4 max-w-(--measure) text-lg text-text-muted">
              Not every hour of a stay is a match. There is a board if you would rather sit —{' '}
              {formatList(BOARD_GAMES)} — and two tables if you would rather not.
            </p>

            <ul className="mt-10 grid gap-8 sm:grid-cols-2">
              {games.map((facility) => {
                const copy = facilityCopy(facility.slug);
                const image = facilityMedia(facility.slug);

                return (
                  <li key={facility.slug}>
                    <figure className="relative aspect-[4/3] w-full overflow-hidden rounded-lg bg-surface-sunken">
                      <MediaImage
                        src={image.src}
                        alt={image.alt}
                        sizes="(min-width: 640px) 46vw, 100vw"
                      />
                    </figure>
                    <h3 className="mt-4 font-display text-xl text-text">{facility.name}</h3>
                    {copy !== undefined && (
                      <p className="mt-2 text-base text-text-muted">{copy.full}</p>
                    )}
                    <p className="mt-2 text-base text-text-muted">{facility.description}</p>
                    <p className="mt-2 text-sm text-text-accent">Open 24 hours</p>
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        {rooms !== undefined && (
          <section
            aria-labelledby="facilities-rooms"
            className="mt-20 rounded-lg border border-border bg-surface-raised p-6 md:mt-28 md:p-10"
          >
            <h2 id="facilities-rooms" className="text-2xl md:text-3xl">
              {rooms.name}
            </h2>

            {facilityCopy(rooms.slug) !== undefined && (
              <p className="mt-4 max-w-(--measure) text-lg text-text-muted">
                {facilityCopy(rooms.slug)?.full}
              </p>
            )}
            <p className="mt-3 max-w-(--measure) text-base text-text-muted">{rooms.description}</p>

            <p className="mt-6">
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

        <section
          aria-labelledby="facilities-book"
          className="mt-20 rounded-lg bg-surface-inverse px-6 py-12 md:mt-28 md:px-12 md:py-16"
        >
          <h2 id="facilities-book" className="max-w-2xl text-3xl text-text-on-inverse md:text-4xl">
            All of this is better with a room of your own
          </h2>
          <p className="mt-4 max-w-(--measure) text-lg text-text-muted-on-inverse">
            Check your dates on the home page, or call and we will arrange it on the phone — quicker
            if you are booking several rooms, or if you want a price before you commit.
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

/** "chess, Ludo, Scrabble, Monopoly and Whot". */
function formatList(items: readonly string[]): string {
  if (items.length < 2) return items[0] ?? '';
  return `${items.slice(0, -1).join(', ')} and ${items[items.length - 1] ?? ''}`;
}
