import Link from 'next/link';

import { ArrowRightIcon } from '@/components/ui/icons';
import { MediaImage } from '@/components/ui/media-image';
import type { PublicRoomCategory } from '@/lib/api/contracts';
import { MEDIA } from '@/lib/content/media';
import { formatMoney } from '@/lib/domain/money';
import { bedSummary, occupancySummary, roomSizeLabel } from '@/lib/domain/room-vocabulary';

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
      className={`flex flex-col overflow-hidden rounded-lg border border-border bg-surface-raised md:flex-row ${
        reverse ? 'md:flex-row-reverse' : ''
      }`}
    >
      <div className="relative aspect-[3/2] w-full shrink-0 bg-surface-sunken md:aspect-auto md:min-h-64 md:w-5/12">
        <MediaImage
          src={image.url}
          alt={image.altText ?? `The ${room.name}`}
          sizes="(min-width: 768px) 42vw, 100vw"
        />
      </div>

      <div className="flex flex-1 flex-col gap-3 p-5 md:p-6">
        <div>
          <h3 className="font-display text-2xl text-text">
            <Link
              href={`/rooms/${room.slug}`}
              className="underline-offset-4 hover:text-text-accent hover:underline"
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

          <Link
            href={`/book?category=${room.slug}`}
            className="tap-target inline-flex items-center gap-2 rounded-md bg-surface-inverse px-5 text-sm font-semibold text-text-on-inverse transition-colors duration-150 hover:bg-neutral-800"
          >
            Book Now
            <ArrowRightIcon />
          </Link>
        </div>
      </div>
    </article>
  );
}

/**
 * The compact rate.
 *
 * Deliberately a different component from the detail page's `RateBlock`: a card has room
 * for a figure and a caveat, not for a telephone and an explanation. What the two share
 * is the rule — no rate means no number, never a dash and never an invented figure
 * (§11.5, §19.12).
 */
function CardRate({ basePrice, currency }: { basePrice?: number | undefined; currency: string }) {
  if (basePrice === undefined) {
    return (
      <p className="text-sm font-medium text-text">
        Rate confirmed with the hotel
        <span className="mt-0.5 block text-xs font-normal text-text-muted">
          Call us and we will price your dates
        </span>
      </p>
    );
  }

  return (
    <p className="flex flex-wrap items-baseline gap-1.5">
      <span className="text-xs tracking-[0.14em] text-text-muted uppercase">From</span>
      <span className="font-display text-2xl text-text">{formatMoney(basePrice, currency)}</span>
      <span className="text-sm text-text-muted">per night</span>
    </p>
  );
}
