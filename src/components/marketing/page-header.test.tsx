// @vitest-environment jsdom

import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { MediaImage } from '@/components/ui/media-image';

import { PageHeader } from './page-header';

describe('PageHeader', () => {
  it('renders the title as the page’s h1', () => {
    render(<PageHeader title="Somewhere to sleep it off" />);

    const heading = screen.getByRole('heading', { level: 1 });
    expect(heading).toHaveTextContent('Somewhere to sleep it off');
  });

  it('renders exactly one heading, so a page cannot end up with two h1s', () => {
    const { container } = render(<PageHeader title="Rooms" eyebrow="Rooms and rates" />);
    expect(container.querySelectorAll('h1')).toHaveLength(1);
  });

  it('treats the eyebrow and description as optional', () => {
    const { container } = render(<PageHeader title="Rooms" />);

    expect(container.querySelector('p')).toBeNull();
    expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument();
  });

  it('renders the description when given one', () => {
    render(<PageHeader title="Rooms" description="Rooms for one, for two." />);
    expect(screen.getByText('Rooms for one, for two.')).toBeInTheDocument();
  });

  it('renders a readable header with no image at all', () => {
    // The tonal fallback is a designed state, not an empty band — it is what every page
    // shows until real photography exists.
    const { container } = render(<PageHeader title="About" />);

    expect(container.querySelector('img')).toBeNull();
    expect(container.querySelector('section')?.className).toContain('bg-surface-inverse');
    expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument();
  });

  it('always lays a scrim over an image, so text never sits on bare photograph', () => {
    // The whole contrast strategy: the scrim guarantees legibility, not the picture.
    // The photographs do not exist yet and so cannot be contrast-checked.
    const { container } = render(
      <PageHeader title="Rooms" image={{ src: '/placeholder/header-rooms.svg', alt: '' }} />,
    );

    const scrims = container.querySelectorAll('[aria-hidden="true"]');
    expect(scrims.length).toBeGreaterThanOrEqual(2);
  });

  it('hides the scrims from assistive technology', () => {
    const { container } = render(
      <PageHeader title="Rooms" image={{ src: '/placeholder/header-rooms.svg', alt: '' }} />,
    );

    for (const scrim of container.querySelectorAll('div[class*="bg-gradient"]')) {
      expect(scrim).toHaveAttribute('aria-hidden', 'true');
    }
  });

  it('passes the image’s alt text through rather than inventing one', () => {
    const { container } = render(
      <PageHeader title="Rooms" image={{ src: '/placeholder/header-rooms.svg', alt: 'A room' }} />,
    );

    expect(container.querySelector('img')?.getAttribute('alt')).toBe('A room');
  });

  it('accepts a decorative empty alt, since the h1 carries the meaning', () => {
    const { container } = render(
      <PageHeader title="Rooms" image={{ src: '/placeholder/header-rooms.svg', alt: '' }} />,
    );

    expect(container.querySelector('img')?.getAttribute('alt')).toBe('');
  });

  it('is shorter and smaller-typed in its compact size', () => {
    const { container: full } = render(<PageHeader title="Rooms" />);
    const { container: compact } = render(<PageHeader title="Rooms" size="compact" />);

    expect(full.querySelector('h1')?.className).toContain('text-4xl');
    expect(compact.querySelector('h1')?.className).toContain('text-2xl');
    expect(compact.querySelector('section')?.className).not.toContain('34vw');
  });

  it('renders a slot beneath the text when one is given', () => {
    render(
      <PageHeader title="Rooms">
        <p>A search form would go here</p>
      </PageHeader>,
    );

    expect(screen.getByText('A search form would go here')).toBeInTheDocument();
  });
});

describe('MediaImage', () => {
  it('serves an SVG as a plain image, never through the optimiser', () => {
    // next/image rejects SVG unless `dangerouslyAllowSVG` is enabled, and that flag
    // exists because an attacker-supplied SVG is a script.
    const { container } = render(
      <MediaImage src="/placeholder/room-1.svg" alt="A room" sizes="100vw" />,
    );

    const image = container.querySelector('img');
    expect(image?.getAttribute('src')).toBe('/placeholder/room-1.svg');
    expect(image?.getAttribute('src')).not.toContain('/_next/image');
  });

  it('routes a raster photograph through the optimiser', () => {
    // The rule is by file type, not by origin — an earlier version split on remote vs
    // local and would have served a local JPEG raw.
    const { container } = render(
      <MediaImage src="https://res.cloudinary.com/demo/a.jpg" alt="A room" sizes="100vw" />,
    );

    expect(container.querySelector('img')?.getAttribute('src')).toContain('/_next/image');
  });

  it('routes a LOCAL raster through the optimiser too', () => {
    const { container } = render(<MediaImage src="/photos/room.jpg" alt="A room" sizes="100vw" />);
    expect(container.querySelector('img')?.getAttribute('src')).toContain('/_next/image');
  });

  it('still detects an SVG behind a query string', () => {
    const { container } = render(
      <MediaImage src="/placeholder/room-1.svg?v=2" alt="A room" sizes="100vw" />,
    );

    expect(container.querySelector('img')?.getAttribute('src')).toBe('/placeholder/room-1.svg?v=2');
  });

  it('loads eagerly only when asked to', () => {
    const { container: lazy } = render(
      <MediaImage src="/placeholder/room-1.svg" alt="" sizes="100vw" />,
    );
    const { container: eager } = render(
      <MediaImage src="/placeholder/room-1.svg" alt="" sizes="100vw" priority />,
    );

    expect(lazy.querySelector('img')).toHaveAttribute('loading', 'lazy');
    expect(eager.querySelector('img')).toHaveAttribute('loading', 'eager');
  });
});
