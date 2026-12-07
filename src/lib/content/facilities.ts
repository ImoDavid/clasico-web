/**
 * The property's facilities (§11.3).
 *
 * Ten exist. **Six may be published and four may not.** Management's requirement is that
 * the planned facilities exist in the system but stay hidden from the public site until
 * management is ready to announce them.
 *
 * The backend cannot express that today, which is why this is local content: `amenities`
 * is a catalogue of *room features* with no hours, no photographs and only an
 * `active`/`inactive` flag — and `inactive` means "withdrawn from use", not "not yet
 * announced". A category deactivated for one reason would be published for the other.
 * ADR 11 names a property-facilities module with its own visibility concept as a
 * dependency of this site, and it does not exist yet.
 *
 * **`visibility` is filtered in the server component, never in CSS and never in the
 * client.** §19.13 makes a coming-soon facility reaching the HTML, the sitemap or the
 * structured data a rejection, and hidden with CSS is not hidden. `facilities.test.ts`
 * asserts the four names appear in no public output.
 *
 * Descriptions are management's own wording, verbatim apart from the stray trailing
 * `" ."` each row of their table carries.
 */

export type FacilityVisibility = 'public' | 'unannounced';

export type Facility = {
  slug: string;
  name: string;
  /** The themed name where the facility has one, e.g. "Santiago Bernabeau Bar". */
  themedName?: string;
  description: string;
  visibility: FacilityVisibility;
  /** Management confirmed every facility operates 24 hours. */
  openingHours: '24h';

  /* No image field yet, deliberately. Nothing renders a facility photograph until
     sub-phase 1.4 and the hotel has no photographs to associate, so wiring one to a
     placeholder now would be structure built ahead of its only reader. */
};

/**
 * Note the spelling "Bernabeau". That is management's own naming of their bar, not the
 * stadium's "Bernabéu", and §3 forbids rewriting a brand fact — so it is reproduced as
 * given and flagged in `docs/content-pending.md` for someone to confirm rather than
 * silently corrected.
 */
export const FACILITIES: readonly Facility[] = [
  {
    slug: 'rooms',
    name: 'Rooms',
    description:
      'Comfortable accommodation designed to provide guests with a relaxing and enjoyable stay.',
    visibility: 'public',
    openingHours: '24h',
  },
  {
    slug: 'main-bar',
    name: 'Main Bar',
    themedName: 'Santiago Bernabeau Bar',
    description:
      'A lively sports-themed bar where guests can relax, enjoy refreshments and connect with fellow sports lovers.',
    visibility: 'public',
    openingHours: '24h',
  },
  {
    slug: 'indoor-bar',
    name: 'Indoor Bar',
    themedName: 'Nou Camp Bar',
    description:
      'An indoor bar offering guests a comfortable space to unwind, socialise and enjoy their time at the hotel.',
    visibility: 'public',
    openingHours: '24h',
  },
  {
    slug: 'football-viewing-lounge',
    name: 'Football Viewing Lounge',
    description:
      'A dedicated space for football lovers to gather, watch live football matches and enjoy the excitement of the game together.',
    visibility: 'public',
    openingHours: '24h',
  },
  {
    slug: 'snooker-board',
    name: 'Snooker Board',
    description: 'A space for guests to enjoy snooker and friendly games in a relaxed environment.',
    visibility: 'public',
    openingHours: '24h',
  },
  {
    slug: 'table-tennis',
    name: 'Table Tennis',
    description:
      'A recreational facility where guests can enjoy friendly table tennis games during their stay.',
    visibility: 'public',
    openingHours: '24h',
  },

  /* ---------------------------------------------------------------------
     Unannounced. Present so the content exists and nobody "discovers" that
     it is missing and adds it to a public page — and absent from every
     public render by construction.
     --------------------------------------------------------------------- */
  {
    slug: 'swimming-pool',
    name: 'Swimming Pool',
    description:
      'A planned recreational facility that will provide guests with an additional space for relaxation and leisure.',
    visibility: 'unannounced',
    openingHours: '24h',
  },
  {
    slug: 'pool-bar',
    name: 'Pool Bar',
    description:
      'A planned poolside bar where guests will be able to enjoy refreshments in a relaxed setting.',
    visibility: 'unannounced',
    openingHours: '24h',
  },
  {
    slug: 'pent-bar',
    name: 'Pent Bar',
    description:
      'An upcoming bar experience designed to offer guests another enjoyable space to relax and socialise.',
    visibility: 'unannounced',
    openingHours: '24h',
  },
  {
    slug: 'bukka-clasico',
    name: 'Bukka Clasico',
    description:
      'An upcoming dining experience expected to offer guests enjoyable meals within the hotel.',
    visibility: 'unannounced',
    openingHours: '24h',
  },
];

/**
 * The only function a page may use to list facilities.
 *
 * Deliberately the sole export that returns facilities for rendering: there is no
 * `allFacilities()` for a component to reach for by mistake. A page that wants everything
 * has to import `FACILITIES` explicitly, which is greppable.
 */
export function publicFacilities(): readonly Facility[] {
  return FACILITIES.filter((facility) => facility.visibility === 'public');
}

/** The four management has not announced. For the pending-content report only. */
export function unannouncedFacilities(): readonly Facility[] {
  return FACILITIES.filter((facility) => facility.visibility === 'unannounced');
}

/**
 * The hotel's recreation, as prose.
 *
 * Management's description names these explicitly, and Ludo and Whot are the ones a
 * Nigerian guest will look for — so they stay exactly as given.
 *
 * Used by the home page and `/facilities` beside the snooker and table tennis, which is
 * where a guest is actually asking "what else is there to do". The About page (1.5) will
 * carry them again in the narrative; they are management's own words either way.
 */
export const BOARD_GAMES = ['chess', 'Ludo', 'Scrabble', 'Monopoly', 'Whot'] as const;
