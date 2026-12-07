import { describe, expect, it } from 'vitest';

import { breadcrumbJsonLd, hotelJsonLd, hotelRoomJsonLd, serialiseJsonLd } from './structured-data';

const SITE = 'https://www.elclasicouyo.com';

const room = {
  name: 'Clasico Suite',
  description: 'A suite with a king bed and a separate sitting room.',
  slug: 'clasico-suite',
  maxOccupancy: 4,
  bedConfiguration: [
    { bedType: 'king', quantity: 1 },
    { bedType: 'sofa_bed', quantity: 1 },
  ],
  roomSize: { value: 46, unit: 'sqm' as const },
  amenities: [{ name: 'Wi-Fi' }, { name: 'Air conditioning' }],
  imageUrls: ['/placeholder/room.svg'],
};

describe('serialiseJsonLd', () => {
  it('escapes the characters that could close the script element early', () => {
    const output = serialiseJsonLd({ note: '</script><script>alert(1)</script>' });

    expect(output).not.toContain('<');
    expect(output).not.toContain('>');
    expect(output).toContain('\\u003c');
  });

  it('escapes ampersands, so React has nothing left to re-escape', () => {
    // This is what lets the payload be an ordinary text child instead of needing
    // dangerouslySetInnerHTML, which the linter bans.
    expect(serialiseJsonLd({ note: 'Bar & Lounge' })).not.toContain('&');
  });

  it('still parses back to the original values', () => {
    const original = { name: 'Nou Camp Bar & Lounge', note: '<em>x</em>' };
    expect(JSON.parse(serialiseJsonLd(original))).toEqual(original);
  });
});

describe('hotelRoomJsonLd', () => {
  const document = hotelRoomJsonLd(room, SITE);
  const serialised = JSON.stringify(document);

  it('describes the room', () => {
    expect(document['@type']).toBe('HotelRoom');
    expect(document['name']).toBe('Clasico Suite');
    expect(document['url']).toBe(`${SITE}/rooms/clasico-suite`);
  });

  it('NEVER marks up a price', () => {
    // §14: never mark up a price you were not given. Marking up an invented figure
    // publishes it to every search engine — the most durable version of §19.12.
    for (const forbidden of ['offers', 'price', 'priceRange', 'priceSpecification']) {
      expect(serialised).not.toContain(forbidden);
    }
  });

  it('claims no star rating', () => {
    expect(serialised).not.toContain('starRating');
  });

  it('marks up occupancy as a count of people', () => {
    expect(document['occupancy']).toEqual({
      '@type': 'QuantitativeValue',
      maxValue: 4,
      unitCode: 'C62',
    });
  });

  it('marks up each bed with the bare kind', () => {
    expect(document['bed']).toEqual([
      { '@type': 'BedDetails', typeOfBed: 'King', numberOfBeds: 1 },
      { '@type': 'BedDetails', typeOfBed: 'Sofa', numberOfBeds: 1 },
    ]);
  });

  it('uses the category’s own size unit', () => {
    expect(document['floorSize']).toEqual({
      '@type': 'QuantitativeValue',
      value: 46,
      unitCode: 'MTK',
    });

    const imperial = hotelRoomJsonLd({ ...room, roomSize: { value: 240, unit: 'sqft' } }, SITE);
    expect(imperial['floorSize']).toMatchObject({ unitCode: 'FTK' });
  });

  it('makes a relative image absolute', () => {
    expect(document['image']).toEqual([`${SITE}/placeholder/room.svg`]);
  });

  it('leaves a remote image alone', () => {
    const remote = hotelRoomJsonLd(
      { ...room, imageUrls: ['https://res.cloudinary.com/x/a.jpg'] },
      SITE,
    );
    expect(remote['image']).toEqual(['https://res.cloudinary.com/x/a.jpg']);
  });

  it('omits optional blocks rather than emitting empty ones', () => {
    const bare = hotelRoomJsonLd(
      { ...room, roomSize: undefined, amenities: [], imageUrls: [], bedConfiguration: [] },
      SITE,
    );

    expect(bare).not.toHaveProperty('floorSize');
    expect(bare).not.toHaveProperty('amenityFeature');
    expect(bare).not.toHaveProperty('image');
    expect(bare).not.toHaveProperty('bed');
  });
});

describe('hotelJsonLd', () => {
  const document = hotelJsonLd();
  const serialised = JSON.stringify(document);

  it('carries the address and both telephone numbers', () => {
    expect(document['@type']).toBe('Hotel');
    expect(document['telephone']).toEqual(['+2349130125401', '+2347064044703']);
  });

  it('claims no star rating and pins no map location', () => {
    // There is no verified Maps listing, and a wrong pin is worse than no pin (§14).
    expect(serialised).not.toContain('starRating');
    expect(serialised).not.toContain('geo');
  });
});

describe('breadcrumbJsonLd', () => {
  it('numbers the trail from one', () => {
    const document = breadcrumbJsonLd(
      [
        { name: 'Home', path: '/' },
        { name: 'Rooms', path: '/rooms' },
      ],
      SITE,
    );

    expect(document['itemListElement']).toEqual([
      { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE}/` },
      { '@type': 'ListItem', position: 2, name: 'Rooms', item: `${SITE}/rooms` },
    ]);
  });
});
