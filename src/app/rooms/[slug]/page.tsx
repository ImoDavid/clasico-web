import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';

import { BookingCta } from '@/components/rooms/booking-cta';
import { RateBlock } from '@/components/rooms/rate-block';
import { RoomFacts } from '@/components/rooms/room-facts';
import { RoomGallery } from '@/components/rooms/room-gallery';
import { JsonLdScript } from '@/components/ui/json-ld';
import { hotelApi } from '@/lib/api/adapters';
import { publicFacilities } from '@/lib/content/facilities';
import { HOTEL } from '@/lib/content/hotel';
import { MEDIA } from '@/lib/content/media';
import { publicEnv } from '@/lib/env';
import { breadcrumbJsonLd, hotelRoomJsonLd } from '@/lib/seo/structured-data';

/**
 * One room category — sub-phase 1.1 (§18).
 *
 * Statically generated per category and revalidated, as §9 specifies. Every figure on the
 * page comes from the category: no rate is typed in, no occupancy is assumed, and the
 * room-size unit is read rather than presumed to be metric.
 *
 * The page ships **no application JavaScript**. Every component is a server component,
 * including the gallery, which is a grid rather than a carousel for exactly that reason.
 */

/** Five minutes. The catalogue changes rarely, and a tag-based webhook will replace this. */
export const revalidate = 300;

/** A slug outside the catalogue is a genuine 404, not a stub. */
export const dynamicParams = true;

export async function generateStaticParams() {
  const categories = await hotelApi().getRoomCategories();
  return categories.map((category) => ({ slug: category.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const room = await hotelApi().getRoomCategory(slug);

  if (room === undefined) return {};

  const description = room.shortDescription ?? room.description;
  const primary = room.images.find((image) => image.isPrimary) ?? room.images[0];

  return {
    title: room.name,
    description,
    alternates: { canonical: `/rooms/${room.slug}` },
    openGraph: {
      title: `${room.name} — ${HOTEL.name}`,
      description,
      url: `/rooms/${room.slug}`,
      images: [primary?.url ?? MEDIA.ogDefault.src],
    },
  };
}

export default async function RoomPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const room = await hotelApi().getRoomCategory(slug);

  // `getRoomCategory` answers `undefined` rather than throwing, so the miss is a render
  // decision here instead of an error to catch.
  if (room === undefined) notFound();

  const hasRate = room.basePrice !== undefined;

  // The six publishable facilities. The four unannounced ones are filtered in this server
  // component, so they are absent from the HTML rather than hidden in it (§11.3).
  const facilities = publicFacilities().filter((facility) => facility.slug !== 'rooms');

  return (
    <article className="mx-auto max-w-(--container-page) px-4 py-8 md:px-6 md:py-12">
      <JsonLdScript
        document={hotelRoomJsonLd(
          {
            name: room.name,
            description: room.description,
            slug: room.slug,
            maxOccupancy: room.maxOccupancy,
            bedConfiguration: room.bedConfiguration,
            roomSize: room.roomSize,
            amenities: room.amenities,
            imageUrls: room.images.map((image) => image.url),
          },
          publicEnv.siteUrl,
        )}
      />
      <JsonLdScript
        document={breadcrumbJsonLd(
          [
            { name: 'Home', path: '/' },
            { name: 'Rooms', path: '/rooms' },
            { name: room.name, path: `/rooms/${room.slug}` },
          ],
          publicEnv.siteUrl,
        )}
      />

      <nav aria-label="Breadcrumb" className="text-sm text-text-muted">
        <ol className="flex flex-wrap items-center gap-2">
          <li>
            <Link href="/" className="underline-offset-4 hover:text-text-accent hover:underline">
              Home
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li>
            <Link
              href="/rooms"
              className="underline-offset-4 hover:text-text-accent hover:underline"
            >
              Rooms
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li aria-current="page" className="text-text">
            {room.name}
          </li>
        </ol>
      </nav>

      <header className="mt-4">
        <h1 className="text-3xl text-text md:text-4xl">{room.name}</h1>
        {room.shortDescription !== undefined && (
          <p className="mt-3 max-w-(--measure) text-lg text-text-muted">{room.shortDescription}</p>
        )}
      </header>

      <div className="mt-6 grid gap-8 lg:grid-cols-[1.6fr_1fr] lg:gap-10">
        <div className="flex flex-col gap-8">
          <RoomGallery images={room.images} roomName={room.name} />

          <section aria-labelledby="room-description">
            <h2 id="room-description" className="text-2xl md:text-3xl">
              About this room
            </h2>
            <p className="mt-3 max-w-(--measure) text-base text-text">{room.description}</p>
          </section>

          <RoomFacts room={room} />
        </div>

        <aside className="flex flex-col gap-5 lg:sticky lg:top-24 lg:self-start">
          <RateBlock basePrice={room.basePrice} currency={room.currency} />

          <BookingCta params={{ category: room.slug }} hasRate={hasRate} />

          {/* Where the theme lands: in what there is to do, named properly, rather than
              in ornament. No club crests — we have no licence to use them. */}
          <section
            aria-labelledby="downstairs"
            className="rounded-lg border border-border bg-surface-raised p-5"
          >
            <h2 id="downstairs" className="text-lg font-semibold text-text">
              Downstairs, whatever time you arrive
            </h2>
            <p className="mt-2 text-sm text-text-muted">
              Every one of these is open 24 hours — including after a late kick-off.
            </p>
            <ul className="mt-3 flex flex-col gap-2">
              {facilities.map((facility) => (
                <li key={facility.slug} className="text-sm text-text">
                  <span className="font-medium">{facility.themedName ?? facility.name}</span>
                  {facility.themedName !== undefined && (
                    <span className="text-text-muted"> · {facility.name}</span>
                  )}
                </li>
              ))}
            </ul>
            <p className="mt-4">
              <Link
                href="/facilities"
                className="text-sm font-medium text-text-accent underline underline-offset-4"
              >
                All facilities
              </Link>
            </p>
          </section>

          <p className="text-sm text-text-muted">
            Check-out is at 12:00 noon. Check-in time is confirmed directly with the hotel — call us
            before you travel and we will tell you when your room will be ready.
          </p>
        </aside>
      </div>
    </article>
  );
}
