import Link from 'next/link';

import { PhoneIcon } from './icons';
import { primaryDark } from './button-styles';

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

        <p className="mt-6">
          <Link href="/contact" className={`${primaryDark} px-4 text-sm`}>
            <PhoneIcon />
            Talk to us
          </Link>
        </p>

        <p className="mt-8">
          <Link href="/" className="text-sm font-medium text-text-accent underline">
            Back to the home page
          </Link>
        </p>
      </div>
    </div>
  );
}
