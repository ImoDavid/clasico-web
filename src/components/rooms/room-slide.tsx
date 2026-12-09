import Link from 'next/link';

import { MediaImage } from '@/components/ui/media-image';
import type { PublicRoomCategory } from '@/lib/api/contracts';
import { MEDIA } from '@/lib/content/media';
import { bedSummary, occupancySummary, roomSizeLabel } from '@/lib/domain/room-vocabulary';

import { CardRate } from './card-rate';

/**
 * One room, as a card in the home page's rail.
 *
 * **Why this is not `RoomCard`.** The catalogue card is a horizontal row — image in a
 * 5/12 column, text beside it — which is right for scanning a long list and wrong for a
 * rail, where a card has to be taller than it is wide. The two shapes answer different
 * questions, so this is a second layout over the same vocabulary rather than a second
 * component with its own opinions. `/rooms` is untouched.
 *
 * ## The whole card is one link, and that is deliberate here
 *
 * The catalogue card carries two anchors — the room, and a Book Now straight to the
 * funnel — because a visitor reading the full list is close to deciding. The home page is
 * earlier than that: its job is to get someone to *look* at a room, not to pick dates for
 * one they have not seen. So the card has a single destination, the room itself, and the
 * booking call to action is made once for the whole section rather than four times down a
 * rail.
 *
 * The accessible way to do that is **one real link, stretched**. The room name is the
 * anchor — so a screen reader announces "Clasico Suite, link", not a paragraph of card
 * contents — and an absolutely-positioned `::after` on that anchor covers the card, which
 * makes the whole surface clickable with no second interactive element to tab past and no
 * click handler to conflict. Hover and focus are both handled on the card via
 * `group-hover` and `group-focus-within`, so the affordance is never hover-only (§12.4).
 *
 * Everything that states a fact comes from data: `CardRate` for the rate and its honest
 * no-rate state, `occupancySummary` and `bedSummary` for who the room sleeps. Nothing is
 * typed in.
 *
 * The caption sits **below** the photograph on the page ground rather than over it. It
 * needs no scrim, it survives weak photography, and it will still read correctly when the
 * placeholder panels are replaced by images nobody has been able to contrast-check.
 */
export function RoomSlide({ room }: { room: PublicRoomCategory }) {
  const primary = room.images.find((image) => image.isPrimary) ?? room.images[0];
  const image = primary ?? { url: MEDIA.roomGeneric.src, altText: MEDIA.roomGeneric.alt };

  return (
    <article className="group hover-lift relative flex h-full flex-col">
      <div className="relative aspect-[4/5] w-full overflow-hidden rounded-lg bg-surface-sunken">
        <MediaImage
          src={image.url}
          alt={image.altText ?? `The ${room.name}`}
          sizes="(min-width: 1024px) 31vw, (min-width: 640px) 46vw, 78vw"
          className="hover-media"
        />
        {/* Warms the image very slightly on hover and on keyboard focus — the scrim is
            what carries the *focus* half of the affordance, since a keyboard user gets no
            hover. The zoom and the 2px lift are hover-only decoration on top of it. */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-neutral-950/0 transition-colors duration-150 group-focus-within:bg-neutral-950/15 group-hover:bg-neutral-950/15"
        />
      </div>

      <div className="mt-4 flex flex-1 flex-col">
        <CardRate basePrice={room.basePrice} currency={room.currency} variant="eyebrow" />

        <h3 className="mt-1.5 font-display text-xl text-text md:text-2xl">
          <Link
            href={`/rooms/${room.slug}`}
            className="underline-offset-4 transition-colors duration-150 ease-entrance group-hover:text-text-accent group-hover:underline after:absolute after:inset-0 after:content-['']"
          >
            {room.name}
          </Link>
        </h3>

        {/* Read off the category, never written down. */}
        <p className="mt-2 text-sm text-text-muted">
          {occupancySummary(room)} · {bedSummary(room.bedConfiguration)}
          {room.roomSize !== undefined && ` · ${roomSizeLabel(room.roomSize)}`}
        </p>

        {room.shortDescription !== undefined && (
          <p className="clamp-2 mt-3 text-sm text-text-muted">{room.shortDescription}</p>
        )}
      </div>
    </article>
  );
}
