import Link from 'next/link';

import { primaryDark } from '@/components/ui/button-styles';
import { ArrowRightIcon } from '@/components/ui/icons';
import { MediaImage } from '@/components/ui/media-image';
import type { PublicRoomCategory } from '@/lib/api/contracts';
import { MEDIA } from '@/lib/content/media';
import { bedSummary, occupancySummary, roomSizeLabel } from '@/lib/domain/room-vocabulary';

import { CardRate } from './card-rate';

/**
 * One room in the catalogue.
 *
 * The alternating image-left / image-right rhythm gives a long list a cadence and stops it
 * reading as a spreadsheet — but only from `md` up. On a phone every card stacks
 * image-over-text, because a reversed stack is just a different order, not a different
 * rhythm.
 *
 * The vocabulary is the one sub-phase 1.1 settled: the same bed and occupancy sentences,
 * the same money formatter, the same honest treatment when there is no rate. That reuse
 * is the point of building the detail page first.
 *
 * The whole card is **not** one big link. The heading links to the room and the call to
 * action links to the funnel — two destinations, so one wrapping anchor would have to
 * swallow the other, and a card-sized link target is miserable to skip past with a screen
 * reader.
 */
export function RoomCard({
  room,
  reverse = false,
}: {
  room: PublicRoomCategory;
  /** Image on the right from `md` up. Alternated by the list, not chosen by the card. */
  reverse?: boolean;
}) {
  const primary = room.images.find((image) => image.isPrimary) ?? room.images[0];
  const image = primary ?? { url: MEDIA.roomGeneric.src, altText: MEDIA.roomGeneric.alt };
  const summary = room.shortDescription ?? room.description;

  return (
    <article
      className={`group hover-lift flex flex-col overflow-hidden rounded-lg border border-border bg-surface-raised md:flex-row ${
        reverse ? 'md:flex-row-reverse' : ''
      }`}
    >
      {/*
        The image frame needs its own `overflow-hidden`, not just the card's: the card
        clips at a radius, but on a phone this frame is the full card width, and a 1.03×
        zoom without a local clip would push the photograph a pixel or two past the
        rounded corner.
      */}
      <div className="relative aspect-[3/2] w-full shrink-0 overflow-hidden bg-surface-sunken md:aspect-auto md:min-h-64 md:w-5/12">
        <MediaImage
          src={image.url}
          alt={image.altText ?? `The ${room.name}`}
          sizes="(min-width: 768px) 42vw, 100vw"
          className="hover-media"
        />
      </div>

      <div className="flex flex-1 flex-col gap-3 p-5 md:p-6">
        <div>
          <h3 className="font-display text-2xl text-text">
            <Link
              href={`/rooms/${room.slug}`}
              className="underline-offset-4 transition-colors duration-150 ease-entrance hover:text-text-accent hover:underline"
            >
              {room.name}
            </Link>
          </h3>

          {/* Truthful badges: read off the category rather than written down. */}
          <ul className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-text-muted">
            <li>{occupancySummary(room)}</li>
            <li aria-hidden="true">·</li>
            <li>{bedSummary(room.bedConfiguration)}</li>
            {room.roomSize !== undefined && (
              <>
                <li aria-hidden="true">·</li>
                <li>{roomSizeLabel(room.roomSize)}</li>
              </>
            )}
          </ul>
        </div>

        <p className="max-w-(--measure) text-base text-text-muted">{summary}</p>

        <div className="mt-auto flex flex-wrap items-end justify-between gap-4 pt-2">
          <CardRate basePrice={room.basePrice} currency={room.currency} />

          <Link href={`/book?category=${room.slug}`} className={`${primaryDark} px-5 text-sm`}>
            Book Now
            <ArrowRightIcon />
          </Link>
        </div>
      </div>
    </article>
  );
}
