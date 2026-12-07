// @vitest-environment jsdom

import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import type { PublicRoomCategory } from '@/lib/api/contracts';

import { RoomCard } from './room-card';
import { StaySearchForm } from './stay-search-form';

const room: PublicRoomCategory = {
  id: '6740000000000000000000a1',
  slug: 'classic-double',
  name: 'Classic Double',
  shortDescription: 'A double room with the essentials done properly.',
  description: 'A comfortable double room with air conditioning and a private bathroom.',
  basePrice: 4_500_000,
  currency: 'NGN',
  maxOccupancy: 2,
  maxAdults: 2,
  maxChildren: 1,
  bedConfiguration: [{ bedType: 'double', quantity: 1 }],
  roomSize: { value: 22, unit: 'sqm' },
  amenities: [{ name: 'Wi-Fi', slug: 'wi-fi', category: 'technology' }],
  images: [
    { url: '/placeholder/room.svg', altText: 'The Classic Double', isPrimary: true, order: 0 },
  ],
};

const unpriced: PublicRoomCategory = (() => {
  const { basePrice: _omitted, ...rest } = room;
  return rest;
})();

describe('RoomCard', () => {
  it('links the room name to its own page', () => {
    render(<RoomCard room={room} />);
    expect(screen.getByRole('link', { name: 'Classic Double' })).toHaveAttribute(
      'href',
      '/rooms/classic-double',
    );
  });

  it('carries the room into the funnel from a prominent Book Now', () => {
    render(<RoomCard room={room} />);
    expect(screen.getByRole('link', { name: /book now/i })).toHaveAttribute(
      'href',
      '/book?category=classic-double',
    );
  });

  it('does not wrap the whole card in one link', () => {
    // Two destinations, and a card-sized link target is miserable to skip past with a
    // screen reader.
    const { container } = render(<RoomCard room={room} />);
    expect(container.querySelectorAll('a')).toHaveLength(2);
  });

  it('states the three occupancy limits and the beds, read from the category', () => {
    render(<RoomCard room={room} />);
    expect(screen.getByText(/Sleeps 2 · up to 2 adults and 1 child/)).toBeInTheDocument();
    expect(screen.getByText('1 double bed')).toBeInTheDocument();
    expect(screen.getByText('22 m²')).toBeInTheDocument();
  });

  it('renders the rate through the money formatter', () => {
    render(<RoomCard room={room} />);
    expect(screen.getByText('₦45,000.00')).toBeInTheDocument();
  });

  it('shows no figure at all when there is no rate', () => {
    // §19.12: no invented rate, and a dash reads as a broken page.
    const { container } = render(<RoomCard room={unpriced} />);
    const text = container.textContent ?? '';

    expect(text).toContain('Rate confirmed with the hotel');
    expect(text).not.toContain('₦');
    expect(text).not.toMatch(/per night/i);
    expect(text).not.toMatch(/\d[\d,]*\.\d{2}/);
  });

  it('falls back to the placeholder when the room has no photograph', () => {
    const { container } = render(<RoomCard room={{ ...room, images: [] }} />);
    expect(container.querySelector('img')?.getAttribute('src')).toBe('/placeholder/room.svg');
  });

  it('gives its image alternative text', () => {
    const { container } = render(<RoomCard room={room} />);
    expect(container.querySelector('img')?.getAttribute('alt')).toBe('The Classic Double');
  });

  it('alternates the image side only from md up', () => {
    const { container } = render(<RoomCard room={room} reverse />);
    const article = container.querySelector('article');

    // The reversal is a md: utility — a reversed stack on a phone is just a different
    // order, not a different rhythm.
    expect(article?.className).toContain('md:flex-row-reverse');
  });

  it('uses a heading, so the catalogue has a navigable structure', () => {
    render(<RoomCard room={room} />);
    expect(screen.getByRole('heading', { name: 'Classic Double' })).toBeInTheDocument();
  });
});

describe('StaySearchForm', () => {
  it('is a GET form that navigates to the funnel, so it works without JavaScript', () => {
    const { container } = render(<StaySearchForm />);
    const form = container.querySelector('form');

    expect(form).toHaveAttribute('action', '/book');
    expect(form).toHaveAttribute('method', 'get');
  });

  it('names its fields exactly as the funnel reads them', () => {
    // The form and the funnel cannot drift apart if the names are the contract (§10.1).
    const { container } = render(<StaySearchForm />);
    const names = [...container.querySelectorAll('input')].map((input) => input.name);

    expect(names).toEqual(['checkIn', 'checkOut', 'rooms', 'adults', 'children']);
  });

  it('uses native date inputs, whose value is already the wire format', () => {
    const { container } = render(<StaySearchForm />);

    for (const id of ['checkIn', 'checkOut']) {
      expect(container.querySelector(`#${id}`)).toHaveAttribute('type', 'date');
    }
  });

  it('floors arrival at the hotel’s today, not the visitor’s', () => {
    const { container } = render(<StaySearchForm />);
    const min = container.querySelector('#checkIn')?.getAttribute('min') ?? '';

    expect(min).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it('cannot offer a departure before the day after arrival', () => {
    const { container } = render(<StaySearchForm />);
    const checkIn = container.querySelector('#checkIn')?.getAttribute('min') ?? '';
    const checkOut = container.querySelector('#checkOut')?.getAttribute('min') ?? '';

    expect(checkOut > checkIn).toBe(true);
  });

  it('separates adults from children rather than conflating guests and beds', () => {
    render(<StaySearchForm />);

    expect(screen.getByLabelText('Adults per room')).toBeInTheDocument();
    expect(screen.getByLabelText('Children per room')).toBeInTheDocument();
    expect(screen.getByLabelText('Rooms')).toBeInTheDocument();
  });

  it('ties every control to a real label', () => {
    const { container } = render(<StaySearchForm />);

    for (const input of container.querySelectorAll('input')) {
      const label = container.querySelector(`label[for="${input.id}"]`);
      expect(label, `${input.name} has no label`).not.toBeNull();
    }
  });

  it('announces the children hint as part of the field', () => {
    const { container } = render(<StaySearchForm />);
    const input = container.querySelector('#children');
    const describedBy = input?.getAttribute('aria-describedby') ?? '';

    expect(container.querySelector(`#${describedBy}`)?.textContent).toMatch(/counted/i);
  });

  it('summons a numeric keyboard for the counts', () => {
    const { container } = render(<StaySearchForm />);

    for (const id of ['rooms', 'adults', 'children']) {
      expect(container.querySelector(`#${id}`)).toHaveAttribute('inputmode', 'numeric');
    }
  });

  it('bounds the counts to what the API will accept', () => {
    const { container } = render(<StaySearchForm />);

    expect(container.querySelector('#rooms')).toHaveAttribute('max', '10');
    expect(container.querySelector('#adults')).toHaveAttribute('min', '1');
    expect(container.querySelector('#children')).toHaveAttribute('min', '0');
  });

  it('promises no charge before a total is shown', () => {
    const { container } = render(<StaySearchForm />);
    expect(within(container).getByText(/nothing is charged until/i)).toBeInTheDocument();
  });

  it('quotes no rate of its own', () => {
    const { container } = render(<StaySearchForm />);
    expect(container.textContent).not.toContain('₦');
  });
});
