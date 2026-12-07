import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import { PageStub } from '@/components/ui/page-stub';

/**
 * The individual policy pages are **sub-phase 1.8** (§18).
 *
 * The slugs are fixed now because the footer links to them, and a link that 404s is worse
 * than a stub. Anything outside this list is a genuine 404 rather than a stub, so a typo
 * in a link shows up as one.
 */
const POLICY_PAGES = {
  'booking-terms': {
    title: 'Booking terms',
    description: 'How a booking is made, paid for and confirmed.',
  },
  cancellation: {
    title: 'Cancellation and refunds',
    description: 'How to cancel, and what happens to the money when you do.',
  },
  'house-rules': {
    title: 'House rules',
    description: 'What we ask of guests while they are with us.',
  },
  privacy: {
    title: 'Privacy',
    description: 'What we collect when you book, and what we do with it.',
  },
} as const;

type PolicySlug = keyof typeof POLICY_PAGES;

const isPolicySlug = (value: string): value is PolicySlug =>
  Object.prototype.hasOwnProperty.call(POLICY_PAGES, value);

export function generateStaticParams() {
  return Object.keys(POLICY_PAGES).map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  if (!isPolicySlug(slug)) return {};

  const page = POLICY_PAGES[slug];
  return { title: page.title, description: page.description };
}

export default async function PolicyPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!isPolicySlug(slug)) notFound();

  const page = POLICY_PAGES[slug];

  return <PageStub title={page.title} description={page.description} />;
}
