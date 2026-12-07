import type { PublicAmenity, PublicRoomCategory } from '@/lib/api/contracts';
import {
  bedSummary,
  labelForKey,
  occupancySummary,
  roomSizeLabel,
} from '@/lib/domain/room-vocabulary';

/**
 * The facts about a room: how it sleeps, what is in it, how big it is.
 *
 * Everything here reads from the category rather than being written down, which is the
 * rule that keeps the page honest when management finally supplies real categories.
 *
 * Amenities render as labelled chips with **no icons**. The backend's icon values are
 * Iconify names and Iconify is the chosen set, but it goes in with the code that first
 * needs it (§16.1) — and a chip reads perfectly well as a word. A missing icon is not a
 * missing fact.
 */

function Fact({ term, children }: { term: string; children: React.ReactNode }) {
  return (
    <div className="border-t border-border py-3 first:border-t-0 sm:py-4">
      <dt className="text-xs font-semibold tracking-[0.14em] text-text-muted uppercase">{term}</dt>
      <dd className="mt-1 text-base text-text">{children}</dd>
    </div>
  );
}

export function RoomFacts({ room }: { room: PublicRoomCategory }) {
  return (
    <section aria-labelledby="room-facts">
      <h2 id="room-facts" className="text-2xl md:text-3xl">
        The room
      </h2>

      <dl className="mt-4">
        <Fact term="Sleeps">
          {occupancySummary(room)}
          <span className="mt-1 block text-sm text-text-muted">
            These limits are per room. A larger party is welcome — it just needs more than one room.
          </span>
        </Fact>

        <Fact term="Beds">{bedSummary(room.bedConfiguration)}</Fact>

        {room.roomSize !== undefined && <Fact term="Size">{roomSizeLabel(room.roomSize)}</Fact>}

        {room.amenities.length > 0 && (
          <Fact term="In the room">
            <AmenityChips amenities={room.amenities} />
          </Fact>
        )}
      </dl>
    </section>
  );
}

export function AmenityChips({ amenities }: { amenities: readonly PublicAmenity[] }) {
  return (
    <ul className="mt-1 flex flex-wrap gap-2">
      {amenities.map((amenity) => (
        <li
          key={amenity.slug}
          className="rounded-full border border-border bg-surface-sunken px-3 py-1 text-sm text-text"
        >
          {amenity.name}
          <span className="sr-only"> ({labelForKey(amenity.category)})</span>
        </li>
      ))}
    </ul>
  );
}
