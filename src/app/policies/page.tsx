import type { Metadata } from 'next';

import { PageStub } from '@/components/ui/page-stub';

/** Built in sub-phase 1.8 (§18). Phase 0 ships the shell; this is the deliberate stub. */
export const metadata: Metadata = {
  title: 'Policies',
  description: 'Booking terms, cancellation and refunds, house rules and privacy.',
};

export default function Page() {
  return (
    <PageStub
      title="Policies"
      description="Booking terms, cancellation and refunds, house rules and privacy."
    />
  );
}
