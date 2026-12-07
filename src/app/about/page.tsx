import type { Metadata } from 'next';
import Link from 'next/link';

import { PageHeader } from '@/components/marketing/page-header';
import { ArrowRightIcon, PhoneIcon } from '@/components/ui/icons';
import { JsonLdScript } from '@/components/ui/json-ld';
import { HOTEL } from '@/lib/content/hotel';
import { publicEnv } from '@/lib/env';
import { breadcrumbJsonLd } from '@/lib/seo/structured-data';

/**
 * About — sub-phase 1.5 (§18): "The El Clásico story and the sports theme. Mostly
 * typography — the page that shows whether the type scale is any good."
 *
 * So it is taken literally. **This page carries no photograph at all**, including in its
 * header, where `PageHeader`'s tonal fallback does the work. That is a design decision
 * rather than an omission: a page whose brief is to prove the type scale should be made
 * of type, and it adds nothing to the list of photographs management still owes. It is
 * also the honest arrangement while the hotel has no pictures — the one page that does
 * not need any.
 *
 * The typographic range on display is the whole scale: the display face at `--text-4xl`
 * in the header, a standfirst at `--text-2xl`, management's own statement pulled out at
 * `--text-2xl` in the serif, body copy at `--text-lg` capped to `--measure`, section
 * headings between, and letterspaced labels at `--text-xs`. If the scale does not hold
 * together here it does not hold together anywhere.
 *
 * ## The swimming pool
 *
 * This is the one page on the site permitted to mention it, and the permission is narrow.
 * §11.3: the pool "may be mentioned as a future plan in the *About* narrative — that is
 * the hotel's own description of its vision — but it is not a facility listing, not a
 * card, and not a gallery entry."
 *
 * So it appears exactly once, inside management's own vision sentence, rendered verbatim
 * from `HOTEL.narrative`, in their lower-case wording and in the future tense — followed
 * by a line of ours saying plainly that it is not here yet. It is never a heading, never
 * a list item, never linked and never illustrated. The Pool Bar is a *different*
 * unannounced facility and appears nowhere at all. `page.test.tsx` holds every one of
 * those lines.
 */

export const metadata: Metadata = {
  title: 'About',
  description:
    'How a hotel in Uyo came to be named after a football match, and what that means for a night spent in it.',
  alternates: { canonical: '/about' },
};

export default function AboutPage() {
  const [origin, ambition, vision] = HOTEL.narrative;

  return (
    <>
      <JsonLdScript
        document={breadcrumbJsonLd(
          [
            { name: 'Home', path: '/' },
            { name: 'About', path: '/about' },
          ],
          publicEnv.siteUrl,
        )}
      />

      {/* No image, deliberately — see the note above. */}
      <PageHeader
        eyebrow="About"
        title="Named after a football match"
        description="Most hotels are named after the family that built them, or the street they stand on. This one is named after a fixture."
      />

      <div className="mx-auto max-w-(--container-page) px-4 pt-14 pb-16 md:px-6 md:pt-20 md:pb-24">
        <article className="max-w-(--measure)">
          <p className="text-2xl text-text md:text-3xl">
            El Clásico is the match between Real Madrid and Barcelona — the fixture people rearrange
            an evening around, argue about for a week afterwards, and remember the scoreline of
            years later. A hotel in {HOTEL.address.city} took its name from it, and then built
            itself to match.
          </p>

          <p className="mt-8 text-lg text-text-muted">
            That is not decoration. It decides what is in the building, what hours it keeps and who
            it is for. The two bars are named after the two stadiums — the Santiago Bernabeau and
            the Nou Camp — and there is a room between them given over entirely to watching
            football. Nothing closes. A fixture at an awkward hour is the reason the lights are on
            rather than a problem to be worked around.
          </p>

          <section aria-labelledby="about-own-words" className="mt-14">
            <p className="text-xs font-semibold tracking-[0.2em] text-text-accent uppercase">
              In the hotel’s own words
            </p>
            <h2 id="about-own-words" className="sr-only">
              The hotel’s own description
            </h2>

            {/* Management's description, verbatim and set apart as theirs — §3 makes this
                their copy to approve, so it is quoted rather than rewritten. */}
            <blockquote className="mt-4 border-l-2 border-border-accent pl-6">
              <p className="font-display text-2xl text-text md:text-3xl">{origin}</p>
              <p className="mt-5 text-lg text-text-muted">{ambition}</p>
              <p className="mt-4 text-lg text-text-muted">{vision}</p>
            </blockquote>
          </section>

          <section aria-labelledby="about-pool" className="mt-10">
            <h2 id="about-pool" className="sr-only">
              About the plans
            </h2>
            {/* The pool is management's stated ambition, not a facility. §11.3 permits it
                here as a plan and nowhere else — so the plan is immediately labelled as
                one, in case anyone reads the paragraph above as a promise. */}
            <p className="rounded-lg border border-border bg-surface-sunken p-5 text-base text-text-muted">
              That last line is a plan rather than a promise. It is not here yet, and we would
              rather tell you now than have you arrive expecting one.
            </p>
          </section>

          <section aria-labelledby="about-practice" className="mt-16">
            <h2 id="about-practice" className="text-2xl text-text md:text-3xl">
              What that looks like on an ordinary Tuesday
            </h2>

            <p className="mt-5 text-lg text-text-muted">
              Not every night is a Clásico. Most evenings the viewing lounge is showing whatever is
              on, the bars are open because they are always open, and somebody is at the snooker
              board who did not plan to be. The board games management keeps are the ones a Nigerian
              guest will actually look for — Ludo and Whot alongside the chess and the Scrabble —
              and they are the sort of thing that starts between strangers and finishes rather later
              than anyone intended.
            </p>

            <p className="mt-5 text-lg text-text-muted">
              It is a sports hotel without being only a sports hotel. You can come down for a match
              and spend the night talking about something else entirely, and plenty of people do.
            </p>
          </section>

          <section aria-labelledby="about-crests" className="mt-16">
            <h2 id="about-crests" className="text-2xl text-text md:text-3xl">
              A note on the two clubs
            </h2>

            <p className="mt-5 text-lg text-text-muted">
              El Clasico Hotel and Suites is not affiliated with Real Madrid, with Barcelona, or
              with any football club or competition. The hotel is named after the fixture in the way
              a bar might be named after a song — out of affection for it, and with no claim on it.
              You will find no club badges here, and that is on purpose.
            </p>
          </section>
        </article>

        <section
          aria-labelledby="about-visit"
          className="mt-20 rounded-lg bg-surface-inverse px-6 py-12 md:mt-28 md:px-12 md:py-16"
        >
          <h2 id="about-visit" className="max-w-2xl text-3xl text-text-on-inverse md:text-4xl">
            Easier to understand from the inside
          </h2>
          <p className="mt-4 max-w-(--measure) text-lg text-text-muted-on-inverse">
            Check your dates on the home page, or call and we will arrange it on the phone — quicker
            if you are booking several rooms, or if you want a price before you commit.
          </p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <Link
              href="/rooms"
              className="tap-target inline-flex items-center justify-center gap-2 rounded-md bg-surface-accent px-6 text-base font-semibold text-text-on-accent transition-opacity duration-150 hover:opacity-90"
            >
              See every room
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
