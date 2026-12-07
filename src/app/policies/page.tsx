import type { Metadata } from 'next';

import { PageStub } from '@/components/ui/page-stub';

/** Built in sub-phase 1.8 (§18). Phase 0 ships the shell; this is the deliberate stub. */
export const metadata: Metadata = {
  title: 'Policies',
  description:
    'What you are agreeing to when you book — payment, check-out, children, identification and the house rules — set out plainly, with nothing buried.',
};

export default function Page() {
  return (
    <PageStub
      title="The things worth knowing"
      description="What you are agreeing to when you book — payment, check-out, children, identification and the house rules — set out plainly, with nothing buried."
    />
  );
}
