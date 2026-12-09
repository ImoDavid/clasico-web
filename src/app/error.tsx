'use client';

import Link from 'next/link';
import { outlineLight, primaryDark } from '@/components/ui/button-styles';

/**
 * The error boundary.
 *
 * It renders **our** copy, never the error's own message. §19.10 makes rendering the
 * backend's `message`, `details`, `path` or `requestId` to a guest a rejection, and Next
 * redacts a server error's message in production anyway — what survives is `digest`,
 * which is a safe correlation handle and is offered the way §7.3 describes: quietly, as a
 * support reference, not as an explanation.
 *
 * The reassurance about bookings is deliberate. A guest who sees an error page mid-funnel
 * will assume they have been charged, and the one thing we can tell them truthfully is
 * that payment is confirmed by Paystack and the hotel, not by this page.
 */
export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="mx-auto max-w-(--container-page) px-4 py-16 md:px-6 md:py-24">
      <div className="max-w-(--measure)">
        <p className="text-xs font-semibold tracking-[0.18em] text-text-accent uppercase">
          Something went wrong
        </p>
        <h1 className="mt-3 text-3xl text-text md:text-4xl">We could not load that just now.</h1>
        <p className="mt-4 text-lg text-text-muted">
          This is a problem at our end, not yours. Please try again — and if you were in the middle
          of booking, nothing has been charged.
        </p>

        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <button type="button" onClick={reset} className={`${primaryDark} px-6 text-sm`}>
            Try again
          </button>
          <Link href="/contact" className={`${outlineLight} px-6 text-sm`}>
            Talk to us
          </Link>
        </div>

        {error.digest !== undefined && (
          <p className="mt-8 text-xs text-text-muted">
            If you get in touch about this, quoting{' '}
            <code className="font-mono">{error.digest}</code> will help us find it.
          </p>
        )}
      </div>
    </div>
  );
}
