import Link from 'next/link';

import { HOTEL } from '@/lib/content/hotel';

import { PhoneIcon } from './icons';

/**
 * A deliberate stub for a route that exists but has not been built yet.
 *
 * Phase 0 ships the shell; the eight marketing pages are phase 1, one per sub-phase, and
 * the funnel is phase 2 (§18). Every route in the information architecture exists from
 * the start so that the header, the footer, the skip link and the focus order can be
 * reviewed on a real phone by walking the site — and so each page has a file for phase 1
 * to replace rather than create.
 *
 * It says plainly that the page is being built, and gives the one route that always
 * works: the telephone. It invents no content, which is the point.
 */
export function PageStub({ title, description }: { title: string; description: string }) {
  return (
    <div className="mx-auto max-w-(--container-page) px-4 py-12 md:px-6 md:py-20">
      <div className="max-w-(--measure)">
        <p className="text-xs font-semibold tracking-[0.18em] text-text-accent uppercase">
          Being built
        </p>
        <h1 className="mt-3 text-3xl text-text md:text-4xl">{title}</h1>
        <p className="mt-4 text-lg text-text-muted">{description}</p>

        <p className="mt-6 text-base text-text-muted">
          This page is not finished yet. In the meantime we are happy to answer anything by phone —
          including availability, rates and what time your room will be ready.
        </p>

        <ul className="mt-6 flex flex-col gap-2">
          {HOTEL.phones.map((phone) => (
            <li key={phone.tel}>
              <a
                href={`tel:${phone.tel}`}
                className="tap-target inline-flex items-center gap-2 rounded-md bg-surface-inverse px-4 text-sm font-semibold text-text-on-inverse transition-colors duration-150 hover:bg-neutral-800"
              >
                <PhoneIcon />
                {phone.display}
              </a>
            </li>
          ))}
        </ul>

        <p className="mt-8">
          <Link href="/" className="text-sm font-medium text-text-accent underline">
            Back to the home page
          </Link>
        </p>
      </div>
    </div>
  );
}
