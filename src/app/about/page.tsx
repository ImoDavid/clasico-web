import type { Metadata } from 'next';

import { PageStub } from '@/components/ui/page-stub';

/** Built in sub-phase 1.5 (§18). Phase 0 ships the shell; this is the deliberate stub. */
export const metadata: Metadata = {
  title: 'About',
  description:
    'How a hotel in Uyo came to be named after a football match, and what that means for a night spent in it.',
};

export default function Page() {
  return (
    <PageStub
      title="About the hotel"
      description="How a hotel in Uyo came to be named after a football match, and what that means for a night spent in it."
    />
  );
}
