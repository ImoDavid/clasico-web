import type { Metadata } from 'next';

import { PageStub } from '@/components/ui/page-stub';

/** Built in sub-phase 1.5 (§18). Phase 0 ships the shell; this is the deliberate stub. */
export const metadata: Metadata = {
  title: 'About',
  description: 'The El Clasico story, the sports theme, and what there is to do between matches.',
};

export default function Page() {
  return (
    <PageStub
      title="About"
      description="The El Clasico story, the sports theme, and what there is to do between matches."
    />
  );
}
