// @vitest-environment jsdom

import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import type { PublicRoomCategory } from '@/lib/api/contracts';

import { BookingCta, bookingHref } from './booking-cta';
import { RateBlock } from './rate-block';
import { RoomFacts } from './room-facts';
import { RoomGallery } from './room-gallery';

/**
 * The room detail page's components.
 *
 * The page itself is an async server component that awaits `params` and calls the adapter,
 * which Testing Library cannot mount directly — so these exercise the components it is
 * assembled from, which is where every rule actually lives. The page's own wiring is
 * covered by the build (it is statically generated, so a failure is a build failure) and
 * by the manual pass.
 */

const suite: PublicRoomCategory = {
  id: '6740000000000000000000a4',
  slug: 'clasico-suite',
  name: 'Clasico Suite',
  shortDescription: 'The largest rooms, with a separate sitting room.',
  description: 'A suite with a king bed, a separate sitting room and a sofa bed.',
  basePrice: 12_000_000,
  currency: 'NGN',
  maxOccupancy: 4,
  maxAdults: 2,
  maxChildren: 2,
  bedConfiguration: [
    { bedType: 'king', quantity: 1 },
    { bedType: 'sofa_bed', quantity: 1 },
  ],
  roomSize: { value: 46, unit: 'sqm' },
  amenities: [
    { name: 'Wi-Fi', slug: 'wi-fi', category: 'technology', icon: 'mdi:wifi' },
    { name: 'Air conditioning', slug: 'air-conditioning', category: 'room' },
  ],
  images: [
    { url: '/placeholder/room.svg', altText: 'Primary', isPrimary: true, order: 1 },
    { url: '/placeholder/room-view.svg', altText: 'The view', isPrimary: false, order: 0 },
  ],
};

describe('RateBlock — priced', () => {
  it('renders the rate through the money formatter', () => {
    render(<RateBlock basePrice={12_000_000} currency="NGN" />);
    expect(screen.getByText('₦120,000.00')).toBeInTheDocument();
  });

  it('reads the currency from the payload rather than assuming naira', () => {
    const { container } = render(<RateBlock basePrice={12_000_000} currency="USD" />);
    expect(container.textContent).not.toContain('₦');
  });

  it('quotes no total, because nights are not known yet', () => {
    const { container } = render(<RateBlock basePrice={12_000_000} currency="NGN" />);
    const text = container.textContent ?? '';

    expect(text).toMatch(/confirmed when you choose your dates/i);
    // Exactly one money figure on the block: the nightly rate.
    expect(text.match(/₦/g)).toHaveLength(1);
  });

  it('says children are free but counted', () => {
    render(<RateBlock basePrice={12_000_000} currency="NGN" />);
    expect(screen.getByText(/children stay free/i)).toBeInTheDocument();
  });
});

describe('RateBlock — unpriced, which is what ships today', () => {
  it('shows no money at all', () => {
    // §19.12: an invented or placeholder rate is a rejection. Management has supplied
    // none, so there must be nothing here that could be read as a price.
    const { container } = render(<RateBlock currency="NGN" />);
    const text = container.textContent ?? '';

    expect(text).not.toContain('₦');
    expect(text).not.toMatch(/\bNGN\b/);
    // No money-shaped figure. Deliberately not "no digits": the phone numbers are digits
    // and they are the whole point of this state.
    expect(text).not.toMatch(/\d[\d,]*\.\d{2}/);
    expect(text).not.toMatch(/per night/i);
  });

  it('says the rate is confirmed with the hotel', () => {
    render(<RateBlock currency="NGN" />);
    expect(screen.getByText(/confirmed directly with the hotel/i)).toBeInTheDocument();
  });

  it('offers both phone numbers as tappable links', () => {
    // The route that does work. On a phone, a number that cannot be tapped is a dead end.
    const { container } = render(<RateBlock currency="NGN" />);
    const tel = [...container.querySelectorAll('a[href^="tel:"]')].map((a) =>
      a.getAttribute('href'),
    );

    expect(tel).toEqual(['tel:+2349130125401', 'tel:+2347064044703']);
  });

  it('does not render a dash where a price would be', () => {
    const { container } = render(<RateBlock currency="NGN" />);
    expect(container.textContent).not.toMatch(/^—$|\s—\s/);
  });
});

describe('RoomFacts', () => {
  it('states all three occupancy limits, per room', () => {
    render(<RoomFacts room={suite} />);

    expect(screen.getByText(/Sleeps 4 · up to 2 adults and 2 children/)).toBeInTheDocument();
    expect(screen.getByText(/limits are per room/i)).toBeInTheDocument();
  });

  it('describes the beds', () => {
    render(<RoomFacts room={suite} />);
    expect(screen.getByText('1 king bed · 1 sofa bed')).toBeInTheDocument();
  });

  it('uses the category’s own size unit', () => {
    render(<RoomFacts room={suite} />);
    expect(screen.getByText('46 m²')).toBeInTheDocument();
  });

  it('omits the size row entirely when the category has none', () => {
    const { roomSize: _omitted, ...noSize } = suite;
    render(<RoomFacts room={noSize} />);

    expect(screen.queryByText('Size')).not.toBeInTheDocument();
  });

  it('lists amenities as chips', () => {
    render(<RoomFacts room={suite} />);
    expect(screen.getByText('Wi-Fi')).toBeInTheDocument();
    expect(screen.getByText('Air conditioning')).toBeInTheDocument();
  });

  it('renders no icon markup, since no icon set is installed yet', () => {
    const { container } = render(<RoomFacts room={suite} />);
    expect(container.querySelector('svg')).toBeNull();
    expect(container.innerHTML).not.toContain('mdi:');
  });
});

describe('RoomGallery', () => {
  it('leads with the primary image even when it is not first by order', () => {
    // The API derives `isPrimary` and `order` independently; a page that assumes
    // images[0].isPrimary breaks on real data.
    const { container } = render(<RoomGallery images={suite.images} roomName="Clasico Suite" />);
    const first = container.querySelector('img');

    expect(first?.getAttribute('src')).toBe('/placeholder/room.svg');
  });

  it('gives every image alternative text', () => {
    const { container } = render(<RoomGallery images={suite.images} roomName="Clasico Suite" />);

    for (const image of container.querySelectorAll('img')) {
      expect(image.getAttribute('alt')).not.toBeNull();
    }
  });

  it('falls back to the registered placeholder when the gallery is empty', () => {
    // A real state: single-room has no images at all.
    const { container } = render(<RoomGallery images={[]} roomName="Single Room" />);
    const image = container.querySelector('img');

    expect(image?.getAttribute('src')).toBe('/placeholder/room.svg');
    expect(image?.getAttribute('alt')).toMatch(/coming soon/i);
  });

  it('renders SVG placeholders as plain images, not through the optimiser', () => {
    // next/image rejects SVG unless dangerouslyAllowSVG is on, which we will not enable.
    const { container } = render(<RoomGallery images={suite.images} roomName="Clasico Suite" />);

    for (const image of container.querySelectorAll('img')) {
      expect(image.getAttribute('src')).not.toContain('/_next/image');
    }
  });

  it('ships no carousel controls, because it is a grid', () => {
    const { container } = render(<RoomGallery images={suite.images} roomName="Clasico Suite" />);
    expect(container.querySelector('button')).toBeNull();
  });
});

describe('bookingHref', () => {
  it('carries the room through to the funnel', () => {
    expect(bookingHref({ category: 'clasico-suite' })).toBe('/book?category=clasico-suite');
  });

  it('carries a full stay in a stable order', () => {
    expect(
      bookingHref({
        category: 'clasico-suite',
        checkIn: '2026-12-24',
        checkOut: '2026-12-27',
        rooms: '1',
        adults: '2',
        children: '1',
      }),
    ).toBe(
      '/book?category=clasico-suite&checkIn=2026-12-24&checkOut=2026-12-27&rooms=1&adults=2&children=1',
    );
  });

  it('drops absent params rather than inventing defaults', () => {
    // A default stay invented here would quietly become the stay a guest is quoted for.
    expect(bookingHref({ category: 'x', checkIn: undefined, adults: '' })).toBe('/book?category=x');
  });

  it('is a bare /book when nothing is known', () => {
    expect(bookingHref({})).toBe('/book');
  });
});

describe('BookingCta', () => {
  it('reads honestly when there is no rate', () => {
    render(<BookingCta params={{ category: 'x' }} hasRate={false} />);

    // "Book now" would imply a price the page has not been able to show.
    expect(screen.getByRole('link', { name: /check these dates/i })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /book now/i })).not.toBeInTheDocument();
  });

  it('says Book Now once there is a rate to book against', () => {
    render(<BookingCta params={{ category: 'x' }} hasRate />);
    expect(screen.getByRole('link', { name: /book now/i })).toBeInTheDocument();
  });

  it('promises no payment before a total is shown', () => {
    render(<BookingCta params={{ category: 'x' }} hasRate />);
    expect(screen.getByText(/no payment is taken until/i)).toBeInTheDocument();
  });
});
