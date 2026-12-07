/**
 * The error taxonomy (§7.3).
 *
 * Three rules, each of which §19 makes a rejection if broken:
 *
 * 1. **Branch on `code`, never on `message`.** Codes are stable; the prose is
 *    reworded without notice.
 * 2. **Never render the backend's `message`, `details`, `path` or `requestId` to a
 *    guest.** Guest-facing copy is written here, in one place. The `requestId` is logged
 *    server-side for correlation and shown to a guest only as a quiet support reference
 *    on a hard failure.
 * 3. **`409 ROOM_UNAVAILABLE` is not a crash.** It is the normal outcome of two people
 *    booking the last room at once, nothing was written, and retrying is safe.
 */

/**
 * Codes the public surface can meet.
 *
 * The infrastructure codes come from the backend's `ErrorCode` enum; the domain codes
 * from each module's errors file. The `CLIENT_*` codes are ours — they describe failures
 * that happen before a response exists, so they never collide with a backend value.
 */
export const ERROR_CODE = {
  // Infrastructure
  VALIDATION_FAILED: 'VALIDATION_FAILED',
  MALFORMED_REQUEST: 'MALFORMED_REQUEST',
  INVALID_IDENTIFIER: 'INVALID_IDENTIFIER',
  UNAUTHENTICATED: 'UNAUTHENTICATED',
  FORBIDDEN: 'FORBIDDEN',
  NOT_FOUND: 'NOT_FOUND',
  CONFLICT: 'CONFLICT',
  UNPROCESSABLE_REQUEST: 'UNPROCESSABLE_REQUEST',
  TOO_MANY_REQUESTS: 'TOO_MANY_REQUESTS',
  SERVICE_UNAVAILABLE: 'SERVICE_UNAVAILABLE',
  INTERNAL_ERROR: 'INTERNAL_ERROR',

  // Reservations domain
  ROOM_UNAVAILABLE: 'ROOM_UNAVAILABLE',
  STAY_DATES_INVALID: 'STAY_DATES_INVALID',
  OCCUPANCY_EXCEEDED: 'OCCUPANCY_EXCEEDED',
  ROOM_CATEGORY_NOT_BOOKABLE: 'ROOM_CATEGORY_NOT_BOOKABLE',
  GUEST_NOT_BOOKABLE: 'GUEST_NOT_BOOKABLE',
  RESERVATION_TRANSITION_INVALID: 'RESERVATION_TRANSITION_INVALID',

  // Ours, for failures with no response
  CLIENT_TIMEOUT: 'CLIENT_TIMEOUT',
  CLIENT_NETWORK: 'CLIENT_NETWORK',
  CLIENT_MALFORMED_RESPONSE: 'CLIENT_MALFORMED_RESPONSE',
} as const;

export type ErrorCode = (typeof ERROR_CODE)[keyof typeof ERROR_CODE];

/**
 * A normalised API failure.
 *
 * `status` is `undefined` when no response arrived at all. `details` is kept because a
 * server component may want to *log* it or read a known field from it — but rendering it
 * is forbidden, which is why there is no helper here that turns it into copy.
 */
export class ApiError extends Error {
  readonly code: string;
  readonly status: number | undefined;
  readonly requestId: string | undefined;
  readonly details: unknown;

  constructor(init: {
    code: string;
    /** The backend's prose, for server-side logs only. Never rendered. */
    message: string;
    status?: number | undefined;
    requestId?: string | undefined;
    details?: unknown;
  }) {
    super(init.message);
    this.name = 'ApiError';
    this.code = init.code;
    this.status = init.status;
    this.requestId = init.requestId;
    this.details = init.details;
  }
}

export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError;
}

/** The `code` of whatever this is, or `undefined` if it is not an `ApiError`. */
export function codeOf(error: unknown): string | undefined {
  return isApiError(error) ? error.code : undefined;
}

const is = (code: ErrorCode) => (error: unknown) => codeOf(error) === code;

/**
 * The one that matters most. Somebody took the last room between the availability check
 * and the submission. **Nothing was written** — no partial booking, no stranded rooms —
 * so the recovery is a fresh availability result with the guest's details preserved, not
 * an error page (§10.5).
 */
export const isRoomUnavailable = is(ERROR_CODE.ROOM_UNAVAILABLE);
export const isOccupancyExceeded = is(ERROR_CODE.OCCUPANCY_EXCEEDED);
export const isStayDatesInvalid = is(ERROR_CODE.STAY_DATES_INVALID);
export const isCategoryNotBookable = is(ERROR_CODE.ROOM_CATEGORY_NOT_BOOKABLE);
export const isNotFound = is(ERROR_CODE.NOT_FOUND);
export const isRateLimited = is(ERROR_CODE.TOO_MANY_REQUESTS);

/**
 * Whether sending the identical request again could succeed.
 *
 * `ROOM_UNAVAILABLE` is the only retryable *domain* error, and it is retryable precisely
 * because the write was refused rather than half-applied. A `422` means the request is
 * wrong and will stay wrong until something about it changes.
 */
export function canRetry(error: unknown): boolean {
  if (isRoomUnavailable(error)) return true;
  if (isRateLimited(error)) return true;

  if (!isApiError(error)) return false;

  if (
    error.code === ERROR_CODE.CLIENT_TIMEOUT ||
    error.code === ERROR_CODE.CLIENT_NETWORK ||
    error.code === ERROR_CODE.SERVICE_UNAVAILABLE
  ) {
    return true;
  }

  return error.status !== undefined && error.status >= 500;
}

/**
 * The copy a guest actually reads.
 *
 * Written from the guest's point of view, and every entry that can be acted on says what
 * to do next — §7.3 asks for the fix to be offered, not just the refusal reported. The
 * generic fallback is used for anything unrecognised, so a code shipped by the backend
 * after this build degrades to a sentence rather than a blank page.
 */
const GENERIC_MESSAGE = 'Something went wrong at our end. Please try again in a moment.';

const GUEST_MESSAGES: Readonly<Record<string, string>> = {
  [ERROR_CODE.ROOM_UNAVAILABLE]:
    'Those dates were just taken. Nothing has been booked and you have not been charged — here is what is still available.',
  [ERROR_CODE.OCCUPANCY_EXCEEDED]:
    'That room does not sleep your whole party. Try a larger room, or book more than one.',
  [ERROR_CODE.STAY_DATES_INVALID]: 'Please check your arrival and departure dates.',
  [ERROR_CODE.ROOM_CATEGORY_NOT_BOOKABLE]:
    'That room is no longer being booked online. Please choose another, or call us.',
  [ERROR_CODE.GUEST_NOT_BOOKABLE]:
    'We could not use those details to make a booking. Please call us and we will take it over the phone.',
  [ERROR_CODE.NOT_FOUND]: 'We could not find what you were looking for.',
  [ERROR_CODE.TOO_MANY_REQUESTS]:
    'That was a lot of requests at once. Please wait a moment and try again.',
  [ERROR_CODE.CLIENT_TIMEOUT]:
    'That took too long to answer. Please check your connection and try again.',
  [ERROR_CODE.CLIENT_NETWORK]: 'We could not reach the hotel’s system. Please try again.',

  // Deliberately generic. A VALIDATION_FAILED on the public surface is OUR bug — we
  // built a request the API refused — so the guest gets no detail they could act on,
  // and §16.3 expects it logged loudly instead.
  [ERROR_CODE.VALIDATION_FAILED]: GENERIC_MESSAGE,
  [ERROR_CODE.MALFORMED_REQUEST]: GENERIC_MESSAGE,
  [ERROR_CODE.INVALID_IDENTIFIER]: GENERIC_MESSAGE,
  [ERROR_CODE.CLIENT_MALFORMED_RESPONSE]: GENERIC_MESSAGE,
  [ERROR_CODE.UNAUTHENTICATED]: GENERIC_MESSAGE,
  [ERROR_CODE.FORBIDDEN]: GENERIC_MESSAGE,
  [ERROR_CODE.CONFLICT]: GENERIC_MESSAGE,
  [ERROR_CODE.UNPROCESSABLE_REQUEST]: GENERIC_MESSAGE,
  [ERROR_CODE.RESERVATION_TRANSITION_INVALID]: GENERIC_MESSAGE,
  [ERROR_CODE.SERVICE_UNAVAILABLE]:
    'The hotel’s system is briefly unavailable. Please try again in a moment.',
  [ERROR_CODE.INTERNAL_ERROR]: GENERIC_MESSAGE,
};

/** Guest-facing copy for any error, recognised or not. Never the backend's own prose. */
export function guestMessage(error: unknown): string {
  const code = codeOf(error);
  if (code === undefined) return GENERIC_MESSAGE;
  return GUEST_MESSAGES[code] ?? GENERIC_MESSAGE;
}

/**
 * Whether to offer the guest the backend's `requestId` as a support reference.
 *
 * Only for failures the hotel would need to look up — never for an expected outcome like
 * `ROOM_UNAVAILABLE`, where quoting a reference would imply something broke.
 */
export function supportReference(error: unknown): string | undefined {
  if (!isApiError(error)) return undefined;
  if (error.requestId === undefined) return undefined;
  if (isRoomUnavailable(error) || isOccupancyExceeded(error) || isStayDatesInvalid(error)) {
    return undefined;
  }
  return error.status === undefined || error.status >= 500 ? error.requestId : undefined;
}
