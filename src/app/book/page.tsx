import type { Metadata } from 'next';

import { PageStub } from '@/components/ui/page-stub';

/**
 * Step 1 of the funnel — search and choose — is **phase 2** (§18).
 *
 * This stub exists now because every "Book now" and "check these dates" call to action
 * from sub-phase 1.1 onwards points here carrying its search params, and §18 is explicit
 * that those params are the contract between the two phases: they must be built properly
 * from the start rather than retrofitted.
 *
 * So the stub reads them and shows what it received. That makes a wrong link visible
 * during phase 1's manual review, when it is still cheap to fix, instead of in phase 2
 * when the funnel is being built on top of it.
 */
export const metadata: Metadata = {
  title: 'Book a room',
  description: 'Choose your dates and your room.',
  // The funnel is never indexed (§9).
  robots: { index: false, follow: false },
};

/**
 * The params the funnel travels on (§10.1). State lives in the URL, nowhere else.
 *
 * `category` joins the stay params because a guest arriving from a room page has already
 * chosen the room — the funnel should open on it rather than make them pick it twice.
 */
const FUNNEL_PARAMS = ['category', 'checkIn', 'checkOut', 'rooms', 'adults', 'children'] as const;

export default async function BookPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;

  const received = FUNNEL_PARAMS.map((name) => {
    const value = params[name];
    return { name, value: Array.isArray(value) ? value.join(', ') : value };
  }).filter((entry) => entry.value !== undefined);

  return (
    <>
      <PageStub
        title="Book a room"
        description="Online booking is being built. Until it is ready, we take bookings by phone — and we will confirm the rate and availability with you on the call."
      />

      {received.length > 0 && (
        <div className="mx-auto max-w-(--container-page) px-4 pb-12 md:px-6">
          <div className="max-w-(--measure) rounded-lg border border-border bg-surface-sunken p-5">
            <h2 className="text-base font-semibold text-text">
              Search details carried in this link
            </h2>
            <p className="mt-1 text-sm text-text-muted">
              Shown while the funnel is being built, so a wrong link is caught during review.
            </p>
            <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
              {received.map((entry) => (
                <div key={entry.name} className="col-span-2 grid grid-cols-subgrid">
                  <dt className="font-mono text-text-muted">{entry.name}</dt>
                  <dd className="font-medium text-text">{entry.value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      )}
    </>
  );
}
