import type { Metadata } from 'next';

import { PageStub } from '@/components/ui/page-stub';

/** Built in sub-phase 1.7 (§18). Phase 0 ships the shell; this is the deliberate stub. */
export const metadata: Metadata = {
  title: 'Contact',
  description: 'How to reach us, how to find us, and how to change or cancel a booking.',
};

export default function Page() {
  return (
    <PageStub
      title="Contact"
      description="How to reach us, how to find us, and how to change or cancel a booking."
    />
  );
}
