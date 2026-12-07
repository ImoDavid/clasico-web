/**
 * Publishable policy text, and what is still unconfirmed (§11.5).
 *
 * Management's requirements record is explicit: *"Do not publish room rates, check-in
 * time, refund rules or rescheduling terms until the missing details are confirmed."*
 * ADR 11 narrows the outstanding list to the check-in time and the refund timeframe plus
 * who absorbs the gateway charge, and adds that unapproved wording must not reach a guest.
 *
 * So every statement carries `confirmed`. Unconfirmed statements render only when
 * `SHOW_UNCONFIRMED_POLICY_COPY` is on, which is `false` in production. `pending` says
 * what management still owes, and `scripts/generate-content-pending.ts` reads it so
 * `docs/content-pending.md` cannot drift out of date.
 *
 * Nothing here is rewritten for style: this is management's meaning to approve, and §3
 * permits laying it out beautifully but not changing what it says.
 */

export type PolicyStatement = {
  /** Stable id — the anchor and the key the pending-content report groups by. */
  id: string;
  title: string;
  /** Guest-facing wording. Approved as it stands when `confirmed` is true. */
  body: string;
  confirmed: boolean;
  /** What management still owes before this may be published as final. */
  pending?: string;
};

/**
 * The check-in wording, and the single sharpest trap on this site (§11.4).
 *
 * The backend carries `HOTEL_CHECK_IN_TIME = '12:00'`. **It is never read here and must
 * never reach a page.** Today it is shown only to staff who know the property; publishing
 * it would make it the hotel's policy, and management has not established one. ADR 11
 * requires written confirmation before any guest-facing page renders a time, and names
 * this as the honest interim wording.
 */
export const CHECK_IN: PolicyStatement = {
  id: 'check-in',
  title: 'Check-in',
  body: 'Check-in time is confirmed directly with the hotel. Please contact us before you travel and we will confirm when your room will be ready.',
  confirmed: true,
  pending:
    'Management has not established a check-in time. ADR 11 requires it in writing before any page renders one, and the requirements record asks management to supply the time or explicitly approve this interim wording.',
};

/** Check-out is the one time of day management has confirmed. */
export const CHECK_OUT: PolicyStatement = {
  id: 'check-out',
  title: 'Check-out',
  body: 'Check-out is at 12:00 noon.',
  confirmed: true,
};

/**
 * Check-out as a machine-readable time, for structured data.
 *
 * The same confirmed fact as `CHECK_OUT.body`, in the only other form anything needs it.
 * It lives here rather than in `lib/seo/` so that a time of day is never typed into a
 * component or a document builder.
 *
 * **There is deliberately no `CHECK_IN_TIME` twin, and there must never be one.** The
 * asymmetry is the point: the backend's `HOTEL_CHECK_IN_TIME = '12:00'` is not this
 * site's to publish, management has established no check-in time, and a `Hotel` document
 * carrying `checkoutTime` and no `checkinTime` is both valid and honest. Anyone reading
 * this file to "complete the pair" should stop here.
 */
export const CHECK_OUT_TIME = '12:00';

export const PAYMENT: PolicyStatement = {
  id: 'payment',
  title: 'Payment',
  body: 'The full amount is paid online when you book, and your reservation is confirmed once that payment succeeds. There is no deposit, no part payment and no balance to settle on arrival.',
  confirmed: true,
};

export const CANCELLATION_ROUTE: PolicyStatement = {
  id: 'cancellation-route',
  title: 'Changing or cancelling a booking',
  body: 'Cancellations and date changes are arranged with the hotel directly — please call us and quote your booking reference. There is no way to cancel a booking on this website.',
  confirmed: true,
};

export const IDENTIFICATION: PolicyStatement = {
  id: 'identification',
  title: 'Identification',
  body: 'Please bring a valid means of identification — a NIN, a driver’s licence or similar — to present at check-in. We never ask for an identity document on this website.',
  confirmed: true,
};

export const CHILDREN: PolicyStatement = {
  id: 'children',
  title: 'Children',
  body: 'Children are welcome and stay at no extra charge. They do count towards a room’s occupancy, so please include them when you tell us the size of your party.',
  confirmed: true,
};

export const HOUSE_RULES: PolicyStatement = {
  id: 'house-rules',
  title: 'House rules',
  body: 'No smoking in designated non-smoking areas. The use of hard drugs within the premises is prohibited. Fighting and gang activities are prohibited within the premises.',
  confirmed: true,
};

/**
 * The refund terms. **Drafted, not final.**
 *
 * Management's recorded wording is that all cancellations must be confirmed no later than
 * 48 hours before the reservation date, and that a cancellation earlier than that returns
 * 70% with 30% forfeited. The requirements record then lists five things that must be
 * clarified before this is published — including the case under 48 hours, which the
 * recorded rule does not cover at all.
 */
export const CANCELLATION_TERMS: PolicyStatement = {
  id: 'cancellation-terms',
  title: 'Cancellation and refunds',
  body: 'A cancellation must be confirmed no later than 48 hours before your reservation date. Where a cancellation is made earlier than 48 hours before the reserved date, 70% of the amount paid is refunded and 30% is forfeited.',
  confirmed: false,
  pending:
    'Outstanding: whether a cancellation exactly 48 hours before arrival qualifies for the 70% refund; what happens under 48 hours; the refund processing timeframe; and whether the payment-gateway charge is deducted or absorbed by the hotel. ADR 11 lists the last two as publication blockers.',
};

export const RESCHEDULING_TERMS: PolicyStatement = {
  id: 'rescheduling-terms',
  title: 'Rescheduling and no-shows',
  body: 'A booking may be moved to a free date on payment of 70% of the rate. Please arrange this with the hotel directly.',
  confirmed: false,
  pending:
    'Outstanding: what "pay 70% of the rate" means in money — an additional 70% of the room rate, or 70% of the original payment credited to the new date — and whether a guest who does not arrive without notice may reschedule on the same terms, and by when.',
};

/** Every statement, in no particular order. Pages pick what they need. */
export const POLICY_STATEMENTS: readonly PolicyStatement[] = [
  PAYMENT,
  CANCELLATION_ROUTE,
  CANCELLATION_TERMS,
  RESCHEDULING_TERMS,
  CHECK_IN,
  CHECK_OUT,
  IDENTIFICATION,
  CHILDREN,
  HOUSE_RULES,
];

/**
 * The statements a page may render.
 *
 * `showUnconfirmed` comes from `SHOW_UNCONFIRMED_POLICY_COPY` and is `false` in
 * production, so unapproved wording is absent from the HTML rather than hidden in it.
 */
export function publishableStatements(showUnconfirmed: boolean): readonly PolicyStatement[] {
  return showUnconfirmed
    ? POLICY_STATEMENTS
    : POLICY_STATEMENTS.filter((statement) => statement.confirmed);
}

/** Statements whose wording management still owes. Feeds `docs/content-pending.md`. */
export function unconfirmedStatements(): readonly PolicyStatement[] {
  return POLICY_STATEMENTS.filter((statement) => !statement.confirmed || statement.pending);
}
