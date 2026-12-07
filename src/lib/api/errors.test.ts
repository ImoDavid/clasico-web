import { describe, expect, it } from 'vitest';

import {
  ApiError,
  ERROR_CODE,
  canRetry,
  codeOf,
  guestMessage,
  isApiError,
  isNotFound,
  isOccupancyExceeded,
  isRateLimited,
  isRoomUnavailable,
  isStayDatesInvalid,
  supportReference,
} from './errors';

const error = (code: string, status?: number, requestId?: string) =>
  new ApiError({
    code,
    message: 'Backend prose that must never be rendered',
    ...(status === undefined ? {} : { status }),
    ...(requestId === undefined ? {} : { requestId }),
  });

describe('guest-facing copy', () => {
  it('maps every documented code to copy of our own', () => {
    // §16.3 asks for exactly this: every code maps to guest copy.
    for (const code of Object.values(ERROR_CODE)) {
      const message = guestMessage(error(code));
      expect(message.length).toBeGreaterThan(0);
    }
  });

  it('never renders the backend’s own message', () => {
    // §19.10. The prose above is deliberately recognisable so this test can prove it
    // does not leak.
    for (const code of Object.values(ERROR_CODE)) {
      expect(guestMessage(error(code))).not.toContain('Backend prose');
    }
  });

  it('degrades safely for a code it has never seen', () => {
    const message = guestMessage(error('SOME_CODE_SHIPPED_NEXT_QUARTER'));
    expect(message).toBe('Something went wrong at our end. Please try again in a moment.');
  });

  it('degrades safely for something that is not an ApiError at all', () => {
    expect(guestMessage(new TypeError('undefined is not a function'))).toContain(
      'Something went wrong',
    );
    expect(guestMessage(undefined)).toContain('Something went wrong');
    expect(guestMessage('a string')).toContain('Something went wrong');
  });

  it('offers the fix, not just the refusal, where the guest can act', () => {
    // §7.3 asks for the fix to be offered. These three are the ones a guest can solve.
    expect(guestMessage(error(ERROR_CODE.OCCUPANCY_EXCEEDED))).toMatch(
      /larger room|more than one/i,
    );
    expect(guestMessage(error(ERROR_CODE.ROOM_CATEGORY_NOT_BOOKABLE))).toMatch(/another|call/i);
    expect(guestMessage(error(ERROR_CODE.STAY_DATES_INVALID))).toMatch(/dates/i);
  });

  it('tells the guest nothing was charged when the room went', () => {
    // The single most important sentence on the site. A guest who sees this mid-funnel
    // will otherwise assume their money has gone.
    const message = guestMessage(error(ERROR_CODE.ROOM_UNAVAILABLE));
    expect(message).toMatch(/not been charged/i);
    expect(message).toMatch(/nothing has been booked/i);
  });

  it('says nothing about validation that a guest could act on', () => {
    // A VALIDATION_FAILED on the public surface is our bug, not theirs.
    expect(guestMessage(error(ERROR_CODE.VALIDATION_FAILED))).toBe(
      'Something went wrong at our end. Please try again in a moment.',
    );
  });
});

describe('predicates', () => {
  it('identify the codes they name', () => {
    expect(isRoomUnavailable(error(ERROR_CODE.ROOM_UNAVAILABLE))).toBe(true);
    expect(isOccupancyExceeded(error(ERROR_CODE.OCCUPANCY_EXCEEDED))).toBe(true);
    expect(isStayDatesInvalid(error(ERROR_CODE.STAY_DATES_INVALID))).toBe(true);
    expect(isNotFound(error(ERROR_CODE.NOT_FOUND))).toBe(true);
    expect(isRateLimited(error(ERROR_CODE.TOO_MANY_REQUESTS))).toBe(true);
  });

  it('do not fire on a different code', () => {
    expect(isRoomUnavailable(error(ERROR_CODE.CONFLICT))).toBe(false);
    expect(isNotFound(error(ERROR_CODE.FORBIDDEN))).toBe(false);
  });

  it('do not fire on a non-ApiError', () => {
    expect(isRoomUnavailable(new Error('boom'))).toBe(false);
    expect(isApiError(new Error('boom'))).toBe(false);
    expect(codeOf(new Error('boom'))).toBeUndefined();
  });
});

describe('canRetry', () => {
  it('is true for ROOM_UNAVAILABLE, the one retryable domain error', () => {
    // Nothing was written, so sending the identical request again is safe. §19.4 makes
    // treating this as a crash a rejection.
    expect(canRetry(error(ERROR_CODE.ROOM_UNAVAILABLE, 409))).toBe(true);
  });

  it('is true for transport failures and server faults', () => {
    expect(canRetry(error(ERROR_CODE.CLIENT_TIMEOUT))).toBe(true);
    expect(canRetry(error(ERROR_CODE.CLIENT_NETWORK))).toBe(true);
    expect(canRetry(error(ERROR_CODE.SERVICE_UNAVAILABLE, 503))).toBe(true);
    expect(canRetry(error(ERROR_CODE.INTERNAL_ERROR, 500))).toBe(true);
    expect(canRetry(error(ERROR_CODE.TOO_MANY_REQUESTS, 429))).toBe(true);
  });

  it('is false for every 422, which stays wrong until the request changes', () => {
    for (const code of [
      ERROR_CODE.OCCUPANCY_EXCEEDED,
      ERROR_CODE.STAY_DATES_INVALID,
      ERROR_CODE.ROOM_CATEGORY_NOT_BOOKABLE,
      ERROR_CODE.GUEST_NOT_BOOKABLE,
    ]) {
      expect(canRetry(error(code, 422))).toBe(false);
    }
  });

  it('is false for a plain 404 and for our own bad request', () => {
    expect(canRetry(error(ERROR_CODE.NOT_FOUND, 404))).toBe(false);
    expect(canRetry(error(ERROR_CODE.VALIDATION_FAILED, 400))).toBe(false);
  });

  it('is false for something that is not an ApiError', () => {
    expect(canRetry(new Error('boom'))).toBe(false);
  });
});

describe('supportReference', () => {
  it('is offered on a server fault, where the hotel would need to look it up', () => {
    expect(supportReference(error(ERROR_CODE.INTERNAL_ERROR, 500, 'req-123'))).toBe('req-123');
  });

  it('is offered when no response arrived at all', () => {
    expect(supportReference(error(ERROR_CODE.CLIENT_TIMEOUT, undefined, 'req-123'))).toBe(
      'req-123',
    );
  });

  it('is withheld on an expected outcome, which is not a fault to report', () => {
    // Quoting a support reference beside "those dates were just taken" would imply
    // something broke.
    expect(supportReference(error(ERROR_CODE.ROOM_UNAVAILABLE, 409, 'req-123'))).toBeUndefined();
    expect(supportReference(error(ERROR_CODE.OCCUPANCY_EXCEEDED, 422, 'req-123'))).toBeUndefined();
    expect(supportReference(error(ERROR_CODE.STAY_DATES_INVALID, 422, 'req-123'))).toBeUndefined();
  });

  it('is withheld when there is no request id to quote', () => {
    expect(supportReference(error(ERROR_CODE.INTERNAL_ERROR, 500))).toBeUndefined();
  });
});
