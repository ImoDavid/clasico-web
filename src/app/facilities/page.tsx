import type { Metadata } from 'next';

import { PageStub } from '@/components/ui/page-stub';

/** Built in sub-phase 1.4 (§18). Phase 0 ships the shell; this is the deliberate stub. */
export const metadata: Metadata = {
  title: 'Facilities',
  description:
    'Two bars named for two stadiums, a lounge built around the match, and a table waiting when there is nothing on. All of it open around the clock.',
};

export default function Page() {
  return (
    <PageStub
      title="Facilities"
      description="Two bars named for two stadiums, a lounge built around the match, and a table waiting when there is nothing on. All of it open around the clock."
    />
  );
}
