/**
 * Our writing about the facilities — as distinct from management's.
 *
 * `facilities.ts` holds the names and the one-sentence descriptions management approved.
 * Those are theirs: §3 makes a facility name a brand fact and forbids rewriting their
 * wording, and every page prints the description verbatim. This module holds the
 * editorial framing that sits **above** it, which is ours to write and ours to change.
 *
 * Two lengths per facility, because the two pages that use them are at different points
 * in a visit:
 *
 * - `teaser` — the home page, where a facility is one stop on a scroll and the job is to
 *   make somebody curious enough to keep reading.
 * - `full` — `/facilities`, where somebody has gone looking for this specific answer and
 *   a single line would be a wasted trip.
 *
 * They are deliberately different sentences rather than one string used twice. A visitor
 * who reads the home page and then opens this one should not be shown the same paragraph
 * again.
 *
 * **Everything here is checkable against what management confirmed**: the facility names
 * and their themed names, the board games named in the hotel's own description of itself,
 * and that every facility operates twenty-four hours. Nothing below promises food, a
 * pool, a view, a price, equipment we have not been told about, or an opening time other
 * than "always".
 */

export type FacilityCopy = {
  /** One or two sentences, for the home page. */
  teaser: string;
  /** A fuller introduction, for /facilities. */
  full: string;
};

const COPY: Readonly<Record<string, FacilityCopy>> = {
  rooms: {
    teaser:
      'Somewhere to land when the night is done — and close enough that stopping for one more is never a logistical decision.',
    full: 'The part of the hotel you will be gladdest of at two in the morning. Rooms for one, for two, and for a group who travelled down together, each listed with exactly who it sleeps and what is in it so there are no surprises at the door. Because everything else here runs through the night, getting to bed is a short walk rather than the end of the evening.',
  },

  'main-bar': {
    teaser:
      'The main bar, and the loudest room in the building once a game kicks off. It takes its name from the Santiago Bernabeau, and on the right night it earns it.',
    full: 'The main bar is the room the hotel is built around, and it is named after the Santiago Bernabeau for a reason — when there is a game on, this is where the noise is. It is open twenty-four hours, so a kick-off that lands at an awkward time is not a reason to watch it alone in a room. Come down for it, and whoever else came down for it will be here too.',
  },

  'indoor-bar': {
    teaser:
      'Indoors, and a few degrees calmer. This is the room for the long post-match argument, or for the evening you would rather watch the highlights quietly with a drink.',
    full: 'Named for the Nou Camp, and the quieter half of the pair. Indoors, more comfortable, and better suited to the conversation that follows a match than to the match itself — the long post-mortem, the argument that will not be settled tonight, or simply a drink somewhere you can hear the person across the table. It keeps the same hours as everything else, so it is there whether you came down at nine or at three.',
  },

  'football-viewing-lounge': {
    teaser:
      'The room most people book for. It exists for one purpose — the match, on a big screen, with other people who care how it ends.',
    full: 'A room given over entirely to football. No competing attractions, no television tucked in a corner behind a conversation — a dedicated space where the game is the point and the people in it came for the same reason you did. It is the facility the rest of the hotel is arranged around, and the reason a kick-off at an awkward hour is treated here as an occasion rather than an inconvenience.',
  },

  'snooker-board': {
    teaser: 'A table, a quiet hour, and no particular hurry.',
    full: 'For the afternoon before the evening, or the hour after a game when nobody is quite ready to turn in. The snooker board is open whenever you are, which is the useful thing about a hotel where nothing closes — there is no last frame called at eleven, and no sign-up sheet for the morning.',
  },

  'table-tennis': {
    teaser: 'Quicker than snooker, and considerably easier to start an argument over.',
    full: 'Faster, louder, and a better way to fill twenty minutes than a phone. Easy to start, hard to stop at one game, and a reliable way to end up playing somebody you have only just met. Like everything else here, the table is there at whatever hour you want it.',
  },
};

/**
 * Our framing for a facility, or `undefined` for one we have not written about.
 *
 * Returning `undefined` rather than a generic fallback is deliberate. A facility with no
 * copy should render management's description alone — honest and plain — instead of a
 * sentence written to fit anything, which is how a page ends up saying nothing. It also
 * means an unannounced facility cannot pick up marketing copy by accident.
 */
export function facilityCopy(slug: string): FacilityCopy | undefined {
  return COPY[slug];
}
