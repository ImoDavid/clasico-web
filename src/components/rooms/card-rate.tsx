import { formatMoney } from '@/lib/domain/money';

/**
 * The compact rate, for a room card.
 *
 * Extracted from `room-card.tsx` when the home page's carousel slide became its second
 * use — the repo's rule is to promote on the second use, not in anticipation of one.
 *
 * Deliberately a different component from the detail page's `RateBlock`: a card has room
 * for a figure and a short caveat, not for a telephone number and an explanation. What
 * the three share is the rule — **no rate means no number, never a dash and never an
 * invented figure** (§11.5, §19.12) — and what the two *variants here* share is the
 * wording, which is the thing that would otherwise drift between the catalogue and the
 * home page.
 *
 * The phrases live in constants precisely so that drift is impossible: a test asserts
 * both variants say the same words for the same input.
 */

/** The words. One source, so the two layouts cannot disagree about what they say. */
export const RATE_PENDING_LABEL = 'Rate confirmed with the hotel';
export const RATE_PENDING_DETAIL = 'Call us and we will price your dates';
export const RATE_FROM_LABEL = 'From';
export const RATE_PER_NIGHT_LABEL = 'per night';

export type CardRateProps = {
  basePrice?: number | undefined;
  /** Read from the payload. Never a hard-coded `₦` — see `lib/domain/money.ts`. */
  currency: string;
  /**
   * `block` stacks the figure over its caveat, for the horizontal catalogue card.
   * `eyebrow` is a single small-caps line that sits above a room name, for the home
   * page's carousel slide.
   */
  variant?: 'block' | 'eyebrow';
};

export function CardRate({ basePrice, currency, variant = 'block' }: CardRateProps) {
  if (variant === 'eyebrow') {
    return (
      <p className="text-xs tracking-[0.14em] text-text-muted uppercase">
        {basePrice === undefined ? (
          RATE_PENDING_LABEL
        ) : (
          <>
            {RATE_FROM_LABEL}{' '}
            <span className="font-semibold text-text">{formatMoney(basePrice, currency)}</span>{' '}
            {RATE_PER_NIGHT_LABEL}
          </>
        )}
      </p>
    );
  }

  if (basePrice === undefined) {
    return (
      <p className="text-sm font-medium text-text">
        {RATE_PENDING_LABEL}
        <span className="mt-0.5 block text-xs font-normal text-text-muted">
          {RATE_PENDING_DETAIL}
        </span>
      </p>
    );
  }

  return (
    <p className="flex flex-wrap items-baseline gap-1.5">
      <span className="text-xs tracking-[0.14em] text-text-muted uppercase">{RATE_FROM_LABEL}</span>
      <span className="font-display text-2xl text-text">{formatMoney(basePrice, currency)}</span>
      <span className="text-sm text-text-muted">{RATE_PER_NIGHT_LABEL}</span>
    </p>
  );
}
