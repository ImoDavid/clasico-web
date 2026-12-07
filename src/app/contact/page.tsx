import type { Metadata } from 'next';

import { PageStub } from '@/components/ui/page-stub';

/** Built in sub-phase 1.7 (§18). Phase 0 ships the shell; this is the deliberate stub. */
export const metadata: Metadata = {
  title: 'Contact',
  description:
    'Two numbers that reach a person, an address on Dove School Road, and the quickest way to change a booking once it is made.',
};

export default function Page() {
  return (
    <PageStub
      title="Talk to us"
      description="Two numbers that reach a person, an address on Dove School Road, and the quickest way to change a booking once it is made."
    />
  );
}
