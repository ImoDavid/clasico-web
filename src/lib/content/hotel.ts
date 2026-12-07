/**
 * The hotel's own facts, as management supplied them (§11).
 *
 * Nothing here is invented, and nothing unconfirmed is presented as settled. §19.21 makes
 * inventing a fact — a rate, a check-in time, a map pin, a social URL, an opening hour, a
 * star rating — a rejection, so a value that management has not confirmed is either
 * absent or carries `verified: false` and an explanation.
 *
 * Note the two things deliberately missing:
 *
 * - **No star rating.** The backend's README calls it "a five-star hotel"; management's
 *   requirements record makes no such claim. Whether the public site may say it is an
 *   open question (§20), so it says nothing.
 * - **No check-in time.** See `lib/domain/policy.ts`.
 */

export type UnverifiedLink = {
  label: string;
  href: string;
  /** False while management has not confirmed the destination. */
  verified: boolean;
  note?: string;
};

export const HOTEL = {
  /** Management's own spelling, including "and Suites" rather than an ampersand. */
  name: 'El Clasico Hotel and Suites',
  shortName: 'El Clasico',

  /**
   * Management's description of the hotel, close to verbatim. The sports theme is the
   * hotel's own description of itself, not a decorative idea (§1), so the Real
   * Madrid–Barcelona rivalry stays in.
   */
  tagline: 'A sports-themed hotel in Uyo, built around the greatest rivalry in football.',

  description:
    'El Clasico Hotel and Suites is a sports-themed hospitality establishment inspired by the legendary football rivalry between Real Madrid and Barcelona. The hotel aims to provide a lively and welcoming destination for football lovers and the wider sports-loving community.',

  /**
   * Management's description of the hotel in full, verbatim, as the three paragraphs they
   * wrote it in. `description` above is the first part of it, kept short because it is
   * the page metadata and the structured-data summary.
   *
   * **The third paragraph is the only place a swimming pool may be mentioned anywhere on
   * this site.** §11.3 is explicit: the pool is one of the four facilities management has
   * not announced, and it "may be mentioned as a future plan in the *About* narrative —
   * that is the hotel's own description of its vision — but it is not a facility listing,
   * not a card, and not a gallery entry."
   *
   * So it survives here only as management's own sentence, in their words, in the future
   * tense, and `/about` is the only page that renders this array. It is deliberately
   * lower-case "swimming pool" as management wrote it, not the proper-noun "Swimming
   * Pool" that names the facility in `facilities.ts` — and a test holds that line: the
   * facility name must still appear nowhere on the site, and the Pool Bar, which is a
   * separate unannounced facility, must not appear at all in any form.
   */
  narrative: [
    'El Clasico Hotel and Suites is a sports-themed hospitality establishment inspired by the legendary football rivalry between Real Madrid and Barcelona.',
    'The hotel aims to provide a lively and welcoming destination for football lovers and the wider sports-loving community. Beyond accommodation, guests can enjoy various recreational activities, including snooker, table tennis and board games such as chess, Ludo, Scrabble, Monopoly and Whot.',
    'The vision is to create a vibrant environment where sports enthusiasts can gather, socialise and enjoy quality hospitality, with plans to introduce a swimming pool in the future.',
  ],

  address: {
    street: 'No. 14 Dove School Road',
    area: 'Osongoma Estate',
    city: 'Uyo',
    state: 'Akwa Ibom State',
    country: 'Nigeria',
    /** One line, for a single-line render and for structured data. */
    oneLine: 'No. 14 Dove School Road, Osongoma Estate, Uyo, Akwa Ibom State, Nigeria',
  },

  /**
   * Both numbers management supplied. Rendered as tappable `tel:` links (§14) — on a
   * phone, which is most of this traffic, a number that cannot be tapped is a dead end.
   *
   * `tel` carries the international form so it dials from outside Nigeria too; `display`
   * is the local form management gave, which is what a Nigerian guest expects to read.
   */
  phones: [
    { display: '0913 012 5401', tel: '+2349130125401' },
    { display: '0706 404 4703', tel: '+2347064044703' },
  ],

  /**
   * The hotel's current mailbox. Management wants a new address on the approved domain,
   * but the exact mailbox name is still to be confirmed, so this stays until it exists.
   */
  email: 'elclasicohotel@gmail.com',

  /** Approved, not yet registered. */
  domain: 'www.elclasicouyo.com',

  /** All facilities operate 24 hours, per management's confirmation. */
  facilitiesOpeningHours: '24 hours',

  /**
   * Recorded in the requirements document, but Stage 7 says the official links were "not
   * yet supplied" and the tracker contradicts it. Treated as unverified until someone
   * confirms them.
   *
   * The tracking parameters the document carried (`utm_source=chatgpt.com`, and a `bqrl`
   * value on the Instagram link) are stripped: they are an artefact of how the URLs were
   * collected, and publishing them would send the hotel's visitors through someone
   * else's analytics.
   */
  socials: [
    {
      label: 'Facebook',
      href: 'https://www.facebook.com/share/1FZyB9Yae1/',
      verified: false,
      note: 'Share-style URL recorded in the requirements document; needs confirming against the hotel’s actual page.',
    },
    {
      label: 'Instagram',
      href: 'https://www.instagram.com/elclasicohotel',
      verified: false,
      note: 'Handle derived from the recorded URL after stripping its tracking parameters.',
    },
  ] satisfies readonly UnverifiedLink[],

  /**
   * No Google Maps listing, Place ID or Business Profile exists yet. The contact page
   * builds the slot and leaves it empty: §14 is explicit that a wrong pin is worse than
   * no pin.
   */
  map: {
    available: false,
  },
} as const;

/** Links a guest can act on that are confirmed. Unverified socials are excluded. */
export function verifiedSocials(): readonly UnverifiedLink[] {
  return HOTEL.socials.filter((link) => link.verified);
}
