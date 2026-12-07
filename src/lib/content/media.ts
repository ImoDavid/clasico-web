/**
 * The image registry (§11.2).
 *
 * **The hotel has no photography yet.** Management authorised temporary demo images, and
 * the failure mode this module exists to prevent is a stand-in quietly becoming the
 * hotel's homepage for a year because nobody could find it again.
 *
 * So every image the site owns is declared here with `isPlaceholder` and `usedOn`, and:
 *
 * - `scripts/check-placeholders.ts` fails a production build when a placeholder is
 *   registered and `ALLOW_PLACEHOLDER_MEDIA` is not explicitly `true`;
 * - `scripts/generate-content-pending.ts` reads this registry, so `docs/content-pending.md`
 *   lists every stand-in and where it renders without anyone maintaining that list by hand.
 *
 * The stand-ins are deliberately **drawn placeholders, not stock photographs**. A stock
 * photo of someone else's hotel is a claim about this one, and §3.4 asks the design to be
 * honest about the assets that exist — a visibly provisional panel is honest, costs almost
 * no bytes, and cannot be mistaken for the property.
 *
 * Room-category galleries are **not** here: those come from the API (Cloudinary) and
 * carry the backend's own `altText`.
 */

export type MediaRef = {
  /** Stable key, used by the pending-content report. */
  id: string;
  src: string;
  /**
   * Meaningful alternative text, or `''` for a decorative image (§12.4).
   * A placeholder's alt text describes what will eventually be there.
   */
  alt: string;
  width: number;
  height: number;
  isPlaceholder: boolean;
  /** Where this renders, so a replacement can be checked in place. */
  usedOn: string;
  /** What management still owes for this slot. */
  note?: string;
};

const PLACEHOLDER_NOTE = 'Awaiting real photography from management.';

export const MEDIA = {
  ogDefault: {
    id: 'og-default',
    src: '/placeholder/og-default.svg',
    alt: '',
    width: 1200,
    height: 630,
    isPlaceholder: true,
    usedOn: 'Default OpenGraph image for pages without one of their own',
    note: 'Needs a real photograph of the property, or a designed card once a logo exists.',
  },

  roomGeneric: {
    id: 'room-generic',
    src: '/placeholder/room.svg',
    alt: 'Photography of this room is coming soon',
    width: 1600,
    height: 1067,
    isPlaceholder: true,
    usedOn: 'Fallback for a room category whose gallery is empty',
    note: PLACEHOLDER_NOTE,
  },

  roomsHeader: {
    id: 'rooms-header',
    src: '/placeholder/header-rooms.svg',
    alt: '',
    width: 2400,
    height: 1000,
    isPlaceholder: true,
    usedOn: 'Background of the page header on /rooms',
    note: 'Needs a wide photograph of a room interior. Must not show the pool, which is an unannounced facility.',
  },

  homeHeader: {
    id: 'home-header',
    src: '/placeholder/header-home.svg',
    alt: '',
    width: 2400,
    height: 1000,
    isPlaceholder: true,
    usedOn: 'Background of the hero on the home page, behind the headline and the stay search',
    note: 'The single most important photograph on the site. Needs a wide, low-light-tolerant shot of the property — the frontage after dark, or the main bar in use. Text sits over its lower half, so it wants quiet space there. Must not show the pool.',
  },

  facilitiesHeader: {
    id: 'facilities-header',
    src: '/placeholder/header-facilities.svg',
    alt: '',
    width: 2400,
    height: 1000,
    isPlaceholder: true,
    usedOn: 'Background of the page header on /facilities',
    note: 'Needs a wide photograph that reads as "there is a lot going on here" — the main bar busy, or the viewing lounge mid-match. Should not be the same shot as the home page hero. Must not show the pool.',
  },

  homeStory: {
    id: 'home-story',
    src: '/placeholder/story.svg',
    alt: 'The hotel interior',
    width: 1200,
    height: 1500,
    isPlaceholder: true,
    usedOn: 'The portrait photograph beside the hotel introduction on the home page',
    note: 'Needs an upright interior photograph with people in it — the bar mid-evening, or guests at the viewing lounge. Portrait orientation, roughly 4:5.',
  },

  propertyWide: {
    id: 'property-wide',
    src: '/placeholder/property-wide.svg',
    alt: 'El Clasico Hotel and Suites',
    width: 2400,
    height: 900,
    isPlaceholder: true,
    usedOn: 'The full-bleed photograph between the introduction and the rooms on the home page',
    note: 'Needs a wide establishing shot of the building or the grounds. This is the one image on the page that carries no text, so it can be the most atmospheric.',
  },

  mainBar: {
    id: 'main-bar',
    src: '/placeholder/bar-main.svg',
    alt: 'The Santiago Bernabeau Bar',
    width: 1600,
    height: 1200,
    isPlaceholder: true,
    usedOn: 'The Santiago Bernabeau Bar section on the home page',
    note: 'Needs a photograph of the main bar, ideally in the evening with the lights on.',
  },

  indoorBar: {
    id: 'indoor-bar',
    src: '/placeholder/bar-indoor.svg',
    alt: 'The Nou Camp Bar',
    width: 1600,
    height: 1200,
    isPlaceholder: true,
    usedOn: 'The Nou Camp Bar section on the home page',
    note: 'Needs a photograph of the indoor bar. Should read as a quieter room than the main bar, so the two sections do not look alike.',
  },

  viewingLounge: {
    id: 'viewing-lounge',
    src: '/placeholder/viewing-lounge.svg',
    alt: 'The football viewing lounge',
    width: 1600,
    height: 1200,
    isPlaceholder: true,
    usedOn: 'The Football Viewing Lounge section on the home page',
    note: 'Needs a photograph of the viewing lounge, ideally with a match on and seats occupied — this is the room the hotel is built around. No club crests or broadcast logos should be legible; the hotel has no licence for them.',
  },

  snooker: {
    id: 'snooker',
    src: '/placeholder/snooker.svg',
    alt: 'The snooker board',
    width: 1200,
    height: 900,
    isPlaceholder: true,
    usedOn: 'The games pair on the home page',
    note: 'Needs a photograph of the snooker board.',
  },

  tableTennis: {
    id: 'table-tennis',
    src: '/placeholder/table-tennis.svg',
    alt: 'The table tennis table',
    width: 1200,
    height: 900,
    isPlaceholder: true,
    usedOn: 'The games pair on the home page',
    note: 'Needs a photograph of the table tennis table.',
  },

  facilityGeneric: {
    id: 'facility-generic',
    src: '/placeholder/facility.svg',
    alt: 'Photography of this facility is coming soon',
    width: 1200,
    height: 800,
    isPlaceholder: true,
    usedOn: 'Fallback for a facility with no photograph',
    note: PLACEHOLDER_NOTE,
  },
} as const satisfies Record<string, MediaRef>;

export type MediaKey = keyof typeof MEDIA;

/** Every registered image. */
export function allMedia(): readonly MediaRef[] {
  return Object.values(MEDIA);
}

/** The stand-ins. Empty is the goal; the build gate exists to keep that honest. */
export function placeholderMedia(): readonly MediaRef[] {
  return allMedia().filter((media) => media.isPlaceholder);
}

/**
 * The photograph for a facility, by its slug.
 *
 * Kept here rather than as a field on `Facility` because `lib/content/facilities.ts`
 * holds management's own words and this holds our asset bookkeeping — a facility's
 * description is theirs to approve, its photograph is ours to source.
 *
 * An unknown slug falls back to the generic panel rather than throwing, so adding a
 * facility never breaks a page before its photograph is commissioned. Crucially, the
 * lookup is only ever reached with a slug that already passed `publicFacilities()`:
 * there is no entry here for an unannounced facility, and adding one would not publish
 * it either.
 */
const FACILITY_MEDIA: Readonly<Record<string, MediaKey>> = {
  'main-bar': 'mainBar',
  'indoor-bar': 'indoorBar',
  'football-viewing-lounge': 'viewingLounge',
  'snooker-board': 'snooker',
  'table-tennis': 'tableTennis',
};

export function facilityMedia(slug: string): MediaRef {
  const key = FACILITY_MEDIA[slug];
  return key === undefined ? MEDIA.facilityGeneric : MEDIA[key];
}
