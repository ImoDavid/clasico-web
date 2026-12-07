import type { Metadata } from 'next';

import { PageStub } from '@/components/ui/page-stub';

/** Built in sub-phase 1.4 (§18). Phase 0 ships the shell; this is the deliberate stub. */
export const metadata: Metadata = {
  title: 'Facilities',
  description:
    'The bars, the football viewing lounge, snooker and table tennis — all open 24 hours.',
};

export default function Page() {
  return (
    <PageStub
      title="Facilities"
      description="The bars, the football viewing lounge, snooker and table tennis — all open 24 hours."
    />
  );
}
