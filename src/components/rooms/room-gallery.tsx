import type { PublicImage } from '@/lib/api/contracts';
import { HOTEL } from '@/lib/content/hotel';
import { MEDIA } from '@/lib/content/media';

import { MediaImage } from '@/components/ui/media-image';

/**
 * The room gallery.
 *
 * **Deliberately not a carousel.** A room has three or four photographs, and a carousel
 * would cost a client component, a focus-management problem, a keyboard contract and a
 * set of controls — to show the same images a grid shows at once, with fewer of them
 * visible at a time. The grid keeps this page entirely server-rendered: the room detail
 * route ships no application JavaScript at all.
 *
 * On a phone the secondary images are a scroll-snap row, which is the gesture a thumb
 * already expects and costs nothing but CSS. From `sm` up they become a grid.
 *
 * The primary image is `isPrimary`, falling back to the lowest `order` — the API derives
 * those two independently and they need not agree, so a page that assumes
 * `images[0].isPrimary` breaks on real data.
 */
export function RoomGallery({
  images,
  roomName,
}: {
  images: readonly PublicImage[];
  roomName: string;
}) {
  if (images.length === 0) {
    const fallback = MEDIA.roomGeneric;

    return (
      <div className="relative aspect-[3/2] w-full overflow-hidden rounded-lg border border-border bg-surface-sunken">
        <MediaImage src={fallback.src} alt={fallback.alt} sizes="100vw" priority />
      </div>
    );
  }

  const ordered = [...images].sort((a, b) => a.order - b.order);
  const primary = ordered.find((image) => image.isPrimary) ?? ordered[0];
  const rest = ordered.filter((image) => image !== primary);

  return (
    <div className="flex flex-col gap-3">
      {primary !== undefined && (
        <div className="relative aspect-[3/2] w-full overflow-hidden rounded-lg border border-border bg-surface-sunken">
          <MediaImage
            src={primary.url}
            // The backend's own altText where it has one. A room photograph is content,
            // not decoration, so it does not get alt="".
            alt={primary.altText ?? `The ${roomName} at ${HOTEL.name}`}
            sizes="(min-width: 1024px) 60vw, 100vw"
            priority
          />
        </div>
      )}

      {rest.length > 0 && (
        <ul className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-1 sm:mx-0 sm:grid sm:grid-cols-3 sm:overflow-visible sm:px-0">
          {rest.map((image) => (
            <li
              key={image.url + String(image.order)}
              className="group w-[70%] shrink-0 snap-start sm:w-auto"
            >
              <div className="relative aspect-[4/3] w-full overflow-hidden rounded-md border border-border bg-surface-sunken">
                <MediaImage
                  src={image.url}
                  alt={image.altText ?? ''}
                  sizes="(min-width: 640px) 20vw, 70vw"
                  className="hover-media"
                />
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
