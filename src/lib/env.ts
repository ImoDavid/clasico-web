import { z } from 'zod';

/**
 * The only module in this repository that reads `process.env` (build prompt §17).
 *
 * Everything server-side goes through `serverEnv()`, which parses once and throws a
 * readable, aggregated error naming every variable at fault. `src/instrumentation.ts`
 * calls it at server startup so a misconfigured deployment fails at boot rather than on
 * a guest's first booking.
 *
 * `publicEnv` is separate and holds only `NEXT_PUBLIC_*`. The split is the point: §15
 * forbids a secret in `NEXT_PUBLIC_*`, and the hotel API's base URL is server-only, so
 * the two sets must not be reachable through one object that a client component could
 * import by accident.
 */

/**
 * `'true'`/`'false'` and nothing else. No implicit coercion, mirroring the backend's
 * `includeUnavailable` handling: a typo'd `TRUE` or an empty string is a configuration
 * error, and silently reading it as `false` is how a content gate gets disabled without
 * anyone noticing.
 */
const booleanFlag = (fallback: 'true' | 'false') =>
  z
    .enum(['true', 'false'])
    .default(fallback)
    .transform((value) => value === 'true');

const positiveInteger = (fallback: number) =>
  z
    .string()
    .regex(/^\d+$/, 'must be a whole number of milliseconds')
    .default(String(fallback))
    .transform(Number)
    .refine((value) => value > 0, 'must be greater than zero');

const serverEnvSchema = z
  .object({
    /**
     * Server-only, and already includes `/api/v1` — the backend hard-codes that prefix,
     * so the client must not append it a second time.
     *
     * The protocol constraint is not decoration: a bare `localhost:3000` parses as a URL
     * whose protocol is `"localhost:"`, which then fails at fetch time instead of here.
     */
    HOTEL_API_BASE_URL: z.url({
      protocol: /^https?$/,
      error: 'must be an absolute http(s) URL, for example http://localhost:3000/api/v1',
    }),

    HOTEL_API_TIMEOUT_MS: positiveInteger(8000),

    /** 'fixture' until the backend's public controllers exist (§5). */
    HOTEL_API_ADAPTER: z.enum(['fixture', 'http']).default('fixture'),

    /**
     * Which fixture dataset the fixture adapter serves. The one addition to §17's list,
     * justified by §16.3: every funnel state must be reachable from a documented switch
     * rather than only by completing the five steps before it.
     */
    HOTEL_FIXTURE_SCENARIO: z
      .enum([
        'default',
        'unpriced',
        'empty',
        'fully-booked',
        'occupancy-blocked',
        'hold-lapsed',
        'payment-pending',
      ])
      .default('default'),

    /** Signed cache invalidation from the backend (§8). Empty until that webhook exists. */
    REVALIDATE_SECRET: z.string().default(''),

    /** Content gates (§11). Both must be set deliberately to ship real content. */
    ALLOW_PLACEHOLDER_MEDIA: booleanFlag('false'),
    SHOW_UNCONFIRMED_POLICY_COPY: booleanFlag('false'),
  })
  .superRefine((env, ctx) => {
    // A non-default fixture scenario against the real API means someone expected
    // fixture behaviour from live data. Refuse rather than quietly serve the real thing.
    if (env.HOTEL_API_ADAPTER === 'http' && env.HOTEL_FIXTURE_SCENARIO !== 'default') {
      ctx.addIssue({
        code: 'custom',
        path: ['HOTEL_FIXTURE_SCENARIO'],
        message:
          "must be 'default' when HOTEL_API_ADAPTER is 'http' — fixture scenarios only apply to the fixture adapter",
      });
    }

    // A short secret is worse than none: it reads as configured while being guessable.
    if (env.REVALIDATE_SECRET !== '' && env.REVALIDATE_SECRET.length < 32) {
      ctx.addIssue({
        code: 'custom',
        path: ['REVALIDATE_SECRET'],
        message: 'must be at least 32 characters when set, or left empty',
      });
    }
  });

export type ServerEnv = z.infer<typeof serverEnvSchema>;

let cached: ServerEnv | undefined;

/**
 * Parsed server configuration. Memoised, because this is read on every request path and
 * the values cannot change while the process lives.
 */
export function serverEnv(): ServerEnv {
  if (cached !== undefined) return cached;

  if (typeof window !== 'undefined') {
    throw new Error(
      'serverEnv() was called in the browser. Server configuration must never reach the client bundle (§15).',
    );
  }

  const result = serverEnvSchema.safeParse(process.env);

  if (!result.success) {
    const problems = result.error.issues
      .map((issue) => `  ${issue.path.join('.') || '(root)'}: ${issue.message}`)
      .join('\n');

    throw new Error(
      `Invalid server environment. Fix .env and restart.\n${problems}\n\nSee .env.example for every variable and what it is for.`,
    );
  }

  cached = result.data;
  return cached;
}

/** Test seam: forget the memoised parse so a test can vary `process.env`. */
export function resetServerEnv(): void {
  cached = undefined;
}

/**
 * Public configuration, safe in the client bundle.
 *
 * Read off `process.env` by its literal name rather than through a loop, because Next
 * inlines `NEXT_PUBLIC_*` at build time by static textual substitution — a computed key
 * would be `undefined` in the browser.
 */
export const publicEnv = {
  siteUrl: process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3001',
} as const;
