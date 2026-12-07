import 'server-only';

import type { z } from 'zod';

import { serverEnv } from '@/lib/env';
import { logError, logWarning } from '@/lib/log';

import { ApiError, ERROR_CODE, canRetry } from './errors';

/**
 * The HTTP boundary (§6.1). Server-only: the browser never talks to the hotel API, so no
 * base URL, key or internal error shape can reach the client bundle.
 *
 * Four jobs, and nothing else:
 *
 * 1. Time out, rather than hold a request open while a guest waits.
 * 2. Retry once, with jitter, and only what is safe to retry.
 * 3. Normalise the backend's error envelope into an `ApiError` carrying a stable `code`.
 * 4. **Parse every response through a schema.** When the real public endpoints arrive
 *    they will differ from our guess somewhere; a parse failure at the boundary names the
 *    field in one place, where an `any` would spread the problem through twelve
 *    components (§5).
 */

const REQUEST_ID_HEADER = 'x-request-id';

/**
 * A JSON object, or not.
 *
 * `response.json()` is typed `any`, and assigning that straight into a shaped type is an
 * assertion the linter is right to refuse: a 5xx from a proxy can return a JSON string or
 * an array, and reading `.code` off either would be `undefined` at best.
 */
const isRecord = (value: unknown): value is Readonly<Record<string, unknown>> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** Status → the code the backend would have sent, for a body that carried none. */
const STATUS_FALLBACK: Readonly<Record<number, string>> = {
  400: ERROR_CODE.MALFORMED_REQUEST,
  401: ERROR_CODE.UNAUTHENTICATED,
  403: ERROR_CODE.FORBIDDEN,
  404: ERROR_CODE.NOT_FOUND,
  409: ERROR_CODE.CONFLICT,
  422: ERROR_CODE.UNPROCESSABLE_REQUEST,
  429: ERROR_CODE.TOO_MANY_REQUESTS,
  503: ERROR_CODE.SERVICE_UNAVAILABLE,
};

const asString = (value: unknown): string | undefined =>
  typeof value === 'string' && value.length > 0 ? value : undefined;

export type RequestOptions<TSchema extends z.ZodType> = {
  /** Path below the configured base URL, e.g. `/public/room-categories`. */
  path: string;
  /** Schema the successful response must satisfy. */
  schema: TSchema;
  method?: 'GET' | 'POST';
  /** Query parameters. `undefined` values are dropped, never sent as "undefined". */
  query?: Readonly<Record<string, string | number | boolean | undefined>>;
  body?: unknown;
  /**
   * Seconds to cache a GET for. Caching the catalogue server-side is mandatory rather
   * than an optimisation: the backend's rate limit is per IP, and every visitor shares
   * this deployment's budget (§7.5).
   */
  revalidate?: number | false;
  /** Cache tags, so the backend's future revalidation webhook can invalidate precisely. */
  tags?: readonly string[];
};

function buildUrl(
  baseUrl: string,
  path: string,
  query: RequestOptions<z.ZodType>['query'],
): string {
  // `path` is ours, never guest input, but encode defensively anyway.
  const url = new URL(`${baseUrl.replace(/\/$/, '')}${path}`);

  for (const [key, value] of Object.entries(query ?? {})) {
    if (value === undefined) continue;
    url.searchParams.set(key, String(value));
  }

  return url.toString();
}

/**
 * Turn a failed response into an `ApiError`.
 *
 * A 5xx body is read for its `requestId` and then **discarded** — it can carry a stack
 * trace, and nothing from it is ever rendered (§7.3).
 */
async function toApiError(response: Response): Promise<ApiError> {
  const requestId = asString(response.headers.get(REQUEST_ID_HEADER));

  let body: unknown;
  try {
    body = await response.json();
  } catch {
    // A failure with no JSON body at all: a proxy error page, or a dropped connection.
  }

  const envelope = isRecord(body) ? body : {};

  const code =
    asString(envelope.code) ??
    STATUS_FALLBACK[response.status] ??
    (response.status >= 500 ? ERROR_CODE.INTERNAL_ERROR : ERROR_CODE.INTERNAL_ERROR);

  return new ApiError({
    code,
    // Kept for server-side logs only. Rendering it to a guest is forbidden.
    message: asString(envelope.message) ?? `Request failed with status ${response.status}`,
    status: response.status,
    requestId: requestId ?? asString(envelope.requestId),
    details: envelope.details,
  });
}

/** One attempt. Throws an `ApiError` for every failure mode. */
async function attempt<TSchema extends z.ZodType>(
  options: RequestOptions<TSchema>,
  url: string,
  timeoutMs: number,
): Promise<z.infer<TSchema>> {
  const method = options.method ?? 'GET';

  let response: Response;
  try {
    response = await fetch(url, {
      method,
      headers: {
        Accept: 'application/json',
        ...(options.body === undefined ? {} : { 'Content-Type': 'application/json' }),
      },
      ...(options.body === undefined ? {} : { body: JSON.stringify(options.body) }),
      signal: AbortSignal.timeout(timeoutMs),
      // A write is never cached. A read is cached only when asked.
      ...(method === 'GET'
        ? {
            next: {
              ...(options.revalidate === undefined ? {} : { revalidate: options.revalidate }),
              ...(options.tags === undefined ? {} : { tags: [...options.tags] }),
            },
          }
        : { cache: 'no-store' as const }),
    });
  } catch (cause) {
    const timedOut = cause instanceof Error && cause.name === 'TimeoutError';

    throw new ApiError({
      code: timedOut ? ERROR_CODE.CLIENT_TIMEOUT : ERROR_CODE.CLIENT_NETWORK,
      message: timedOut
        ? `Request to ${options.path} timed out after ${String(timeoutMs)}ms`
        : `Request to ${options.path} could not be sent`,
    });
  }

  if (!response.ok) throw await toApiError(response);

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new ApiError({
      code: ERROR_CODE.CLIENT_MALFORMED_RESPONSE,
      message: `Response from ${options.path} was not JSON`,
      status: response.status,
      requestId: asString(response.headers.get(REQUEST_ID_HEADER)),
    });
  }

  const parsed = options.schema.safeParse(payload);

  if (!parsed.success) {
    // The contract drifted. Name the fields in the log — this is the ten-minute fix §5
    // is protecting, and it is only ten minutes if the message says where to look.
    const where = parsed.error.issues
      .map((issue) => `${issue.path.join('.') || '(root)'}: ${issue.message}`)
      .join('; ');

    logError('api.contract_mismatch', {
      path: options.path,
      status: response.status,
      requestId: asString(response.headers.get(REQUEST_ID_HEADER)),
      issues: where,
    });

    throw new ApiError({
      code: ERROR_CODE.CLIENT_MALFORMED_RESPONSE,
      message: `Response from ${options.path} did not match its schema — ${where}`,
      status: response.status,
    });
  }

  return parsed.data;
}

/**
 * Perform a request, validate it, and return the typed result.
 *
 * Retries **once**, and only when `canRetry` says the identical request could succeed —
 * a timeout, a network failure, a 5xx, a 429, or `ROOM_UNAVAILABLE`. The jitter matters
 * because every visitor shares one IP budget: a synchronised retry from a burst of
 * visitors is a denial of service against our own site (§7.5).
 */
export async function requestJson<TSchema extends z.ZodType>(
  options: RequestOptions<TSchema>,
): Promise<z.infer<TSchema>> {
  const env = serverEnv();
  const url = buildUrl(env.HOTEL_API_BASE_URL, options.path, options.query);

  try {
    return await attempt(options, url, env.HOTEL_API_TIMEOUT_MS);
  } catch (error) {
    if (!canRetry(error)) throw error;

    // 150–450ms. Long enough to decorrelate, short enough that a guest does not notice.
    const backoffMs = 150 + Math.floor(Math.random() * 300);
    await new Promise((resolve) => setTimeout(resolve, backoffMs));

    logWarning('api.retry', {
      path: options.path,
      code: error instanceof ApiError ? error.code : 'unknown',
      requestId: error instanceof ApiError ? error.requestId : undefined,
    });

    return attempt(options, url, env.HOTEL_API_TIMEOUT_MS);
  }
}
