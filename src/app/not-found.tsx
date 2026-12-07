import Link from 'next/link';

import { PhoneIcon } from '@/components/ui/icons';
import { HOTEL } from '@/lib/content/hotel';

export default function NotFound() {
  return (
    <div className="mx-auto max-w-(--container-page) px-4 py-16 md:px-6 md:py-24">
      <div className="max-w-(--measure)">
        <p className="text-xs font-semibold tracking-[0.18em] text-text-accent uppercase">
          Page not found
        </p>
        <h1 className="mt-3 text-3xl text-text md:text-4xl">We could not find that page.</h1>
        <p className="mt-4 text-lg text-text-muted">
          It may have moved, or the link may be wrong. Nothing has gone wrong with any booking you
          have made.
        </p>

        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Link
            href="/"
            className="tap-target inline-flex items-center justify-center rounded-md bg-surface-inverse px-6 text-sm font-semibold text-text-on-inverse transition-colors duration-150 hover:bg-neutral-800"
          >
            Back to the home page
          </Link>
          <a
            href={`tel:${HOTEL.phones[0].tel}`}
            className="tap-target inline-flex items-center justify-center gap-2 rounded-md border border-border-strong px-6 text-sm font-semibold text-text transition-colors duration-150 hover:bg-surface-sunken"
          >
            <PhoneIcon />
            {HOTEL.phones[0].display}
          </a>
        </div>
      </div>
    </div>
  );
}
