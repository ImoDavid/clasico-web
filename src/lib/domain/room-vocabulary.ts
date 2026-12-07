/**
 * Turning a room's composition into words.
 *
 * Its own module because two unrelated consumers need the same vocabulary: the page
 * components and the JSON-LD builder in `lib/seo/`. Putting it in either would make the
 * other import across a seam it should not — `lib/` must never depend on `components/`.
 *
 * **Every label falls back rather than failing.** `bedType` and an amenity `category`
 * are open vocabularies on the way in (see `lib/api/contracts.ts`): the backend can ship
 * a value this build has never seen, and the right outcome is a reasonably-formatted word
 * rather than a blank or a crash. That is the whole reason `labelForKey` exists.
 */

/** `sofa_bed` → `Sofa bed`. The last resort for any value not in a table below. */
export function labelForKey(value: string): string {
  const words = value.replace(/[_-]+/g, ' ').trim();
  if (words === '') return '';
  return words.charAt(0).toUpperCase() + words.slice(1).toLowerCase();
}

export function pluralise(count: number, singular: string, plural?: string): string {
  return count === 1 ? singular : (plural ?? `${singular}s`);
}

const BED_TYPE_LABELS: Readonly<Record<string, string>> = {
  single: 'Single bed',
  double: 'Double bed',
  queen: 'Queen bed',
  king: 'King bed',
  twin: 'Twin beds',
  bunk: 'Bunk bed',
  sofa_bed: 'Sofa bed',
};

/** A bed type as a guest would read it. */
export function bedTypeLabel(bedType: string): string {
  return BED_TYPE_LABELS[bedType] ?? labelForKey(bedType);
}

/**
 * schema.org's `typeOfBed` wants the bare kind — "Queen", not "Queen bed".
 * Kept beside the UI label so the two cannot drift apart unnoticed.
 */
export function bedTypeForSchema(bedType: string): string {
  return labelForKey(bedType).replace(/ bed(s)?$/i, '');
}

export type BedConfigurationItem = { bedType: string; quantity: number };

/**
 * `[{ king, 1 }, { sofa_bed, 1 }]` → `"1 king bed · 1 sofa bed"`.
 *
 * `twin` is the awkward one: it is already plural as a label, so a quantity of one still
 * reads "twin beds" rather than "twin bed".
 */
export function bedSummary(beds: readonly BedConfigurationItem[]): string {
  if (beds.length === 0) return 'Bed configuration confirmed with the hotel';

  return beds
    .map((bed) => {
      const label = bedTypeLabel(bed.bedType).toLowerCase();
      if (bed.quantity === 1) return `1 ${label}`;

      // Pluralise the noun, not the qualifier: "2 queen beds", not "2 queen bed".
      const plural = label.endsWith('bed') ? `${label}s` : label;
      return `${String(bed.quantity)} ${plural}`;
    })
    .join(' · ');
}

export type OccupancyLimits = {
  maxOccupancy: number;
  maxAdults: number;
  maxChildren: number;
};

/**
 * `"Sleeps 4 · up to 2 adults and 2 children"`.
 *
 * All three limits, always, and stated **per room** — four adults across two doubles is
 * fine, four in one double is not (§10.2). Children are included because they count
 * towards occupancy even though they are charged nothing, and a guest who does not know
 * that will size their booking wrongly.
 */
export function occupancySummary(limits: OccupancyLimits): string {
  const sleeps = `Sleeps ${String(limits.maxOccupancy)}`;

  const parts: string[] = [`${String(limits.maxAdults)} ${pluralise(limits.maxAdults, 'adult')}`];

  if (limits.maxChildren > 0) {
    parts.push(
      `${String(limits.maxChildren)} ${pluralise(limits.maxChildren, 'child', 'children')}`,
    );
  }

  return `${sleeps} · up to ${parts.join(' and ')}`;
}

export type RoomSize = { value: number; unit: 'sqm' | 'sqft' };

/** The unit is per category — never assume square metres. */
export function roomSizeLabel(size: RoomSize): string {
  return size.unit === 'sqft' ? `${String(size.value)} sq ft` : `${String(size.value)} m²`;
}

/** UN/CEFACT code for schema.org's `floorSize`: square metre vs square foot. */
export function roomSizeUnitCode(size: RoomSize): 'MTK' | 'FTK' {
  return size.unit === 'sqft' ? 'FTK' : 'MTK';
}
