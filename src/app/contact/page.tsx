import type { Metadata } from 'next';

import { ContactForm } from '@/components/contact/contact-form';
import { PageHeader } from '@/components/marketing/page-header';
import { MailIcon, PhoneIcon } from '@/components/ui/icons';
import { JsonLdScript } from '@/components/ui/json-ld';
import { HOTEL } from '@/lib/content/hotel';
import { CANCELLATION_ROUTE, CHECK_IN, CHECK_OUT } from '@/lib/domain/policy';
import { publicEnv } from '@/lib/env';
import { breadcrumbJsonLd } from '@/lib/seo/structured-data';

/**
 * Contact — sub-phase 1.7 (§18): "Tappable `tel:` links for both numbers, the address,
 * the empty map slot (§14), and the cancellation route (§1)."
 *
 * **This page and the site footer are the only two places the telephone numbers appear
 * openly**, on the owner's instruction. Everywhere else that used to print them — the
 * rates notice, the empty catalogue, the group-booking band, the room detail's unpriced
 * state, the error and not-found pages — now routes here instead. A floating WhatsApp
 * control is planned and will become the quick route from any page; it is not built here
 * because management has not confirmed which number sends on WhatsApp, and inventing one
 * would be §19.21.
 *
 * **The map slot is built and deliberately left empty.** §14: the embed waits until
 * management supplies the Google listing, because "a wrong pin is worse than no pin". The
 * space is reserved and labelled rather than hidden, so nobody has to redesign the page
 * when the listing arrives — and so the absence is visible rather than forgotten.
 *
 * **The cancellation route lives here** because there is none anywhere else: this site
 * offers no self-service cancellation (ADR 11, §19.15), so a guest who needs to change or
 * cancel has to reach a person, and this is the page that tells them how.
 *
 * No check-in time, in any form — the approved interim wording is used instead.
 */

export const metadata: Metadata = {
  title: 'Contact',
  description:
    'Two numbers that reach a person, an address on Dove School Road, and the quickest way to change a booking once it is made.',
  alternates: { canonical: '/contact' },
};

export default function ContactPage() {
  return (
    <>
      <JsonLdScript
        document={breadcrumbJsonLd(
          [
            { name: 'Home', path: '/' },
            { name: 'Contact', path: '/contact' },
          ],
          publicEnv.siteUrl,
        )}
      />

      <PageHeader
        eyebrow="Contact"
        title="Talk to us"
        description="Someone is on the desk around the clock. Call, email, or send a message and we will come back to you."
      />

      <div className="mx-auto max-w-(--container-page) px-4 pt-14 pb-16 md:px-6 md:pt-20 md:pb-24">
        <div className="grid gap-10 md:grid-cols-12 md:gap-12">
          {/*
            The direct routes come first in the DOM and first on a phone. They are plain
            HTML and work with no JavaScript, which the form below does not — so the fast
            path is never the one that can fail.
          */}
          <section aria-labelledby="contact-direct" className="md:col-span-5">
            <h2 id="contact-direct" className="text-2xl text-text md:text-3xl">
              The quickest ways
            </h2>

            <h3 className="mt-8 text-xs font-semibold tracking-[0.2em] text-text-accent uppercase">
              By phone
            </h3>
            <ul className="mt-3 flex flex-col gap-2">
              {HOTEL.phones.map((phone) => (
                <li key={phone.tel}>
                  <a
                    href={`tel:${phone.tel}`}
                    className="tap-target inline-flex items-center gap-2 rounded-md bg-surface-inverse px-5 text-base font-semibold text-text-on-inverse transition-colors duration-150 hover:bg-neutral-800"
                  >
                    <PhoneIcon />
                    {phone.display}
                  </a>
                </li>
              ))}
            </ul>

            <h3 className="mt-8 text-xs font-semibold tracking-[0.2em] text-text-accent uppercase">
              By email
            </h3>
            <p className="mt-3">
              <a
                href={`mailto:${HOTEL.email}`}
                className="tap-target inline-flex items-center gap-2 rounded-md border border-border-strong px-5 text-base font-medium text-text transition-colors duration-150 hover:bg-surface-sunken"
              >
                <MailIcon />
                {HOTEL.email}
              </a>
            </p>

            <h3 className="mt-8 text-xs font-semibold tracking-[0.2em] text-text-accent uppercase">
              Where we are
            </h3>
            <address className="mt-3 text-lg text-text not-italic">
              {HOTEL.address.street}, {HOTEL.address.area}
              <br />
              {HOTEL.address.city}, {HOTEL.address.state}
              <br />
              {HOTEL.address.country}
            </address>

            <h3 className="mt-8 text-xs font-semibold tracking-[0.2em] text-text-accent uppercase">
              Hours
            </h3>
            <p className="mt-3 text-base text-text-muted">
              Every facility runs {HOTEL.facilitiesOpeningHours}, and so does the desk. There is no
              bad time to ring.
            </p>
          </section>

          <div className="md:col-span-7">
            <ContactForm email={HOTEL.email} hotelName={HOTEL.name} />
          </div>
        </div>

        {/*
          §14: the embed waits for management's Google listing. The slot is reserved and
          says why it is empty rather than being hidden, so the gap is visible to whoever
          can close it — and the address above is the thing a guest actually needs.
        */}
        <section aria-labelledby="contact-map" className="mt-16 md:mt-20">
          <h2 id="contact-map" className="text-2xl text-text md:text-3xl">
            Finding us
          </h2>
          <div className="mt-5 rounded-lg border border-dashed border-border-strong bg-surface-sunken p-8 text-center">
            <p className="mx-auto max-w-(--measure) text-base text-text-muted">
              A map will sit here once our listing is confirmed. We have left it out rather than
              drop a pin in roughly the right place — the address above is exact, and any driver in{' '}
              {HOTEL.address.city} will know Osongoma Estate.
            </p>
          </div>
        </section>

        <section
          aria-labelledby="contact-changes"
          className="mt-16 rounded-lg border border-border bg-surface-raised p-6 md:mt-20 md:p-8"
        >
          <h2 id="contact-changes" className="text-2xl text-text md:text-3xl">
            {CANCELLATION_ROUTE.title}
          </h2>
          {/* Management's approved wording. Their copy, not ours (§3). */}
          <p className="mt-4 max-w-(--measure) text-lg text-text-muted">
            {CANCELLATION_ROUTE.body}
          </p>

          <dl className="mt-8 grid gap-6 sm:grid-cols-2">
            <div>
              <dt className="font-display text-xl text-text">{CHECK_IN.title}</dt>
              <dd className="mt-2 text-base text-text-muted">{CHECK_IN.body}</dd>
            </div>
            <div>
              <dt className="font-display text-xl text-text">{CHECK_OUT.title}</dt>
              <dd className="mt-2 text-base text-text-muted">{CHECK_OUT.body}</dd>
            </div>
          </dl>
        </section>
      </div>
    </>
  );
}
