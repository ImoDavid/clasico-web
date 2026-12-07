import { HOTEL } from '@/lib/content/hotel';
import { CHECK_OUT_TIME } from '@/lib/domain/policy';
import {
  type BedConfigurationItem,
  type RoomSize,
  bedTypeForSchema,
  roomSizeUnitCode,
} from '@/lib/domain/room-vocabulary';

/**
 * JSON-LD (§14).
 *
 * Two rules shape everything here:
 *
 * - **Never mark up a price you were not given.** Management has supplied no rates, so
 *   there is no `offers`, no `priceRange` and no `price` anywhere in this file — and
 *   there will not be one until a rate is real. Marking up an invented figure publishes it
 *   to every search engine, which is the most durable possible version of §19.12.
 * - **Never mark up a hidden facility, and never claim a star rating.** The four
 *   unannounced facilities are absent by construction because this file only ever
 *   receives what the page received, and no `starRating` is emitted because the hotel
 *   makes no such claim.
 */

/** A JSON-LD document, loose by nature — schema.org is not a closed type. */
export type JsonLd = Readonly<Record<string, unknown>>;

/**
 * Serialise for embedding in a `<script type="application/ld+json">`.
 *
 * `<`, `>` and `&` are escaped to their `\uXXXX` forms. That is not decoration: it closes
 * the `</script>` breakout, and it also means the resulting string contains nothing React
 * would escape, so the script can take it as an ordinary text child. Without that, this
 * would need `dangerouslySetInnerHTML` — which the linter bans, and rightly.
 *
 * A JSON parser decodes the escapes, so consumers see the original characters.
 */
export function serialiseJsonLd(document: JsonLd): string {
  return JSON.stringify(document).replace(
    /[<>&]/g,
    (character) => `\\u${character.charCodeAt(0).toString(16).padStart(4, '0')}`,
  );
}

const postalAddress = {
  '@type': 'PostalAddress',
  streetAddress: `${HOTEL.address.street}, ${HOTEL.address.area}`,
  addressLocality: HOTEL.address.city,
  addressRegion: HOTEL.address.state,
  addressCountry: 'NG',
} as const;

export type HotelJsonLdInput = {
  /**
   * **Publishable facilities only.** The caller passes `publicFacilities()`, and this
   * function emits exactly what it is handed without filtering. That is deliberate: the
   * visibility decision belongs in the server component, in one place, rather than being
   * re-implemented here where the two copies could drift apart.
   */
  facilities: readonly { name: string; themedName?: string | undefined }[];
};

/**
 * The hotel itself, for pages that describe the property.
 *
 * This is the block that produces the business panel beside a search result, which makes
 * it the most durable thing the site publishes — anything here is quoted back at the
 * hotel for years. What it omits is therefore as considered as what it carries:
 *
 * - **`checkinTime`** — never, in any form, including by reading the backend's constant.
 *   Management has established no check-in time. `checkoutTime` without it is valid.
 * - `starRating` — the hotel makes no such claim, and whether the site may is open (§20).
 * - `geo`, `hasMap` — no verified Maps listing. A wrong pin is worse than no pin (§14).
 * - `offers`, `price`, `priceRange`, `priceSpecification` — no rates. Marking up an
 *   invented figure publishes it to every search engine (§19.12).
 * - `numberOfRooms`, `availability` — inventory (ADR 11 §8).
 * - `openingHoursSpecification` — management confirmed that the *facilities* run 24
 *   hours. They confirmed nothing about reception, and inferring one is §19.21.
 * - `sameAs` — both social URLs are unverified.
 * - `image` — the only candidates are placeholder panels, and publishing one as the
 *   hotel's image is a claim about the property.
 */
export function hotelJsonLd(input: HotelJsonLdInput, siteUrl: string): JsonLd {
  const base = siteUrl.replace(/\/$/, '');

  return {
    '@context': 'https://schema.org',
    '@type': 'Hotel',
    // A stable node identity. Claims nothing on its own, and lets a HotelRoom reference
    // the hotel rather than repeating its name and address.
    '@id': `${base}/#hotel`,
    name: HOTEL.name,
    description: HOTEL.description,
    url: `${base}/`,
    address: postalAddress,
    telephone: HOTEL.phones.map((phone) => phone.tel),
    email: HOTEL.email,
    checkoutTime: CHECK_OUT_TIME,
    ...(input.facilities.length === 0
      ? {}
      : {
          amenityFeature: input.facilities.map((facility) => ({
            '@type': 'LocationFeatureSpecification',
            // Management's names, verbatim. The themed name is the brand ("Santiago
            // Bernabeau Bar"); the plain one is what a consumer can actually match on,
            // so it stays the machine-readable label and the brand becomes an alias.
            name: facility.name,
            ...(facility.themedName === undefined ? {} : { alternateName: facility.themedName }),
            value: true,
          })),
        }),
  };
}

export type RoomJsonLdInput = {
  name: string;
  description: string;
  slug: string;
  maxOccupancy: number;
  bedConfiguration: readonly BedConfigurationItem[];
  roomSize?: RoomSize | undefined;
  amenities: readonly { name: string }[];
  imageUrls: readonly string[];
};

/**
 * One room category.
 *
 * Note what is absent: no `offers`, no `price`, no availability. A `HotelRoom` with no
 * offer is a perfectly valid description of a room — and it is the only honest one while
 * the rate is unknown and availability is a thing the public surface may not publish
 * (ADR 11 §8).
 */
export function hotelRoomJsonLd(room: RoomJsonLdInput, siteUrl: string): JsonLd {
  const base = siteUrl.replace(/\/$/, '');

  return {
    '@context': 'https://schema.org',
    '@type': 'HotelRoom',
    name: room.name,
    description: room.description,
    url: `${base}/rooms/${room.slug}`,
    ...(room.imageUrls.length === 0
      ? {}
      : { image: room.imageUrls.map((url) => (url.startsWith('http') ? url : `${base}${url}`)) }),
    occupancy: {
      '@type': 'QuantitativeValue',
      maxValue: room.maxOccupancy,
      unitCode: 'C62', // UN/CEFACT: "one", i.e. a count of people
    },
    ...(room.bedConfiguration.length === 0
      ? {}
      : {
          bed: room.bedConfiguration.map((bed) => ({
            '@type': 'BedDetails',
            typeOfBed: bedTypeForSchema(bed.bedType),
            numberOfBeds: bed.quantity,
          })),
        }),
    ...(room.roomSize === undefined
      ? {}
      : {
          floorSize: {
            '@type': 'QuantitativeValue',
            value: room.roomSize.value,
            unitCode: roomSizeUnitCode(room.roomSize),
          },
        }),
    ...(room.amenities.length === 0
      ? {}
      : {
          amenityFeature: room.amenities.map((amenity) => ({
            '@type': 'LocationFeatureSpecification',
            name: amenity.name,
            value: true,
          })),
        }),
    containedInPlace: {
      '@type': 'Hotel',
      name: HOTEL.name,
      address: postalAddress,
    },
  };
}

export type Breadcrumb = { name: string; path: string };

export function breadcrumbJsonLd(trail: readonly Breadcrumb[], siteUrl: string): JsonLd {
  const base = siteUrl.replace(/\/$/, '');

  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: trail.map((crumb, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: crumb.name,
      item: `${base}${crumb.path}`,
    })),
  };
}
