import type { Metadata } from 'next';

import { PageStub } from '@/components/ui/page-stub';

/** Built in phase 2 (§18). Phase 0 ships the shell; this is the deliberate stub. */
export const metadata: Metadata = {
  title: 'Find my booking',
  description:
    'Already booked? Find your reservation with its reference and the surname it was made under.',
};

export default function Page() {
  return (
    <PageStub
      title="Find my booking"
      description="Already booked? Find your reservation with its reference and the surname it was made under."
    />
  );
}
