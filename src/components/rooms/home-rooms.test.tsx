// @vitest-environment jsdom

import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import type { PublicRoomCategory } from '@/lib/api/contracts';
import { MEDIA } from '@/lib/content/media';

import { CardRate } from './card-rate';
import { RoomCarousel } from './room-carousel';
import { RoomSlide } from './room-slide';

/**
 * The home page's room presentation: the rate vocabulary it shares with the catalogue,
 * the card, and the rail they sit in.
 *
 * The page-level assertions — that the whole card is one link, that no Book Now appears
 * on the home page — live in `src/app/page.test.tsx`, because they are claims about the
 * composed page. What is here is the behaviour of the parts in isolation.
 */

const room: PublicRoomCategory = {
  id: 'r1',
  slug: 'clasico-suite',
  name: 'Clasico Suite',
  shortDescription: 'A suite with a separate sitting room.',
  description: 'A suite with a king bed and a separate sitting room.',
  currency: 'NGN',
  maxOccupancy: 4,
  maxAdults: 2,
  maxChildren: 2,
  bedConfiguration: [{ bedType: 'king', quantity: 1 }],
  roomSize: { value: 46, unit: 'sqm' },
  amenities: [],
  images: [],
};

describe('CardRate', () => {
  it('says the same thing in both layouts when there is no rate', () => {
    // The whole reason this component was extracted: the catalogue and the home page must
    // not drift into describing the same absence of a rate in two different ways.
    const block = render(<CardRate currency="NGN" variant="block" />);
    const blockText = block.container.textContent ?? '';
    block.unmount();

    const eyebrow = render(<CardRate currency="NGN" variant="eyebrow" />);
    const eyebrowText = eyebrow.container.textContent ?? '';

    expect(blockText).toContain('Rate confirmed with the hotel');
    expect(eyebrowText).toContain('Rate confirmed with the hotel');
  });

  it('shows no figure and no currency mark when there is no rate', () => {
    const { container } = render(<CardRate currency="NGN" variant="eyebrow" />);
    const text = container.textContent ?? '';

    expect(text).not.toContain('₦');
    expect(text).not.toMatch(/\d/);
  });

  it('formats a rate from data, in the currency the payload carried', () => {
    const { container } = render(
      <CardRate basePrice={4_500_000} currency="NGN" variant="eyebrow" />,
    );
    const text = container.textContent ?? '';

    expect(text).toContain('₦45,000.00');
    expect(text).toContain('per night');
  });
});

describe('RoomSlide', () => {
  it('is a single link to the room, with the image first', () => {
    const { container } = render(<RoomSlide room={room} />);

    const links = container.querySelectorAll('a');
    expect(links).toHaveLength(1);
    expect(links[0]).toHaveAttribute('href', '/rooms/clasico-suite');

    // The stretched pseudo-element is what makes the whole card clickable without a
    // second interactive element. If this class goes, the card stops being clickable
    // outside the room name and nobody would notice from the markup alone.
    expect(links[0]?.className).toContain('after:absolute');
  });

  it('falls back to the registered placeholder when the gallery is empty', () => {
    const { container } = render(<RoomSlide room={room} />);
    expect(container.querySelector('img')).toHaveAttribute('src', MEDIA.roomGeneric.src);
  });

  it('states who the room sleeps, from the category rather than from copy', () => {
    render(<RoomSlide room={room} />);
    expect(screen.getByText(/Sleeps 4/)).toBeInTheDocument();
  });

  it('quotes no rate when the category has none', () => {
    const { container } = render(<RoomSlide room={room} />);
    expect(container.textContent ?? '').not.toContain('₦');
  });
});

describe('RoomCarousel', () => {
  const slides = [
    <li key="a">
      <RoomSlide room={room} />
    </li>,
    <li key="b">
      <RoomSlide room={{ ...room, id: 'r2', slug: 'classic-double', name: 'Classic Double' }} />
    </li>,
  ];

  it('renders every slide, so the rail works before the script does', () => {
    render(
      <RoomCarousel label="Our rooms" slideLabels={['Clasico Suite', 'Classic Double']}>
        {slides}
      </RoomCarousel>,
    );

    expect(screen.getByRole('link', { name: 'Clasico Suite' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Classic Double' })).toBeInTheDocument();
  });

  it('names the rail for a screen reader', () => {
    render(
      <RoomCarousel label="Our rooms" slideLabels={['Clasico Suite', 'Classic Double']}>
        {slides}
      </RoomCarousel>,
    );

    expect(screen.getByRole('list', { name: 'Our rooms' })).toBeInTheDocument();
  });

  it('gives every control a real accessible name once the script runs', () => {
    render(
      <RoomCarousel label="Our rooms" slideLabels={['Clasico Suite', 'Classic Double']}>
        {slides}
      </RoomCarousel>,
    );

    expect(screen.getByRole('button', { name: 'Previous room' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Next room' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Show the Clasico Suite' })).toBeInTheDocument();
  });

  it('disables the controls at each end rather than wrapping silently', () => {
    render(
      <RoomCarousel label="Our rooms" slideLabels={['Clasico Suite', 'Classic Double']}>
        {slides}
      </RoomCarousel>,
    );

    // The observer is inert under jsdom, so the active slide stays at 0 — which is
    // exactly the state this asserts.
    expect(screen.getByRole('button', { name: 'Previous room' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Next room' })).not.toBeDisabled();
  });

  it('offers no controls for a single slide', () => {
    render(
      <RoomCarousel label="Our rooms" slideLabels={['Clasico Suite']}>
        {[slides[0]]}
      </RoomCarousel>,
    );

    expect(screen.queryByRole('button', { name: 'Next room' })).toBeNull();
  });
});
