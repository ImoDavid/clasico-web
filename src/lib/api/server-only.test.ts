import { readFileSync, readdirSync } from 'node:fs';
import { extname, join, relative } from 'node:path';

import { describe, expect, it } from 'vitest';

/**
 * **Every module that reaches the hotel API declares itself server-only.**
 *
 * `import 'server-only'` is what turns a client-component import of this directory into a
 * build error rather than a runtime leak of the API base URL. The declaration is load
 * bearing, and until now nothing asserted it was still there.
 *
 * This test exists specifically to pay for the `server-only` alias in `vitest.config.ts`.
 * That alias makes the package resolve to its own no-op under Vitest, which is what lets
 * a test render a page that fetches data — but it also means a *missing* declaration can
 * no longer announce itself by blowing up a suite. So the invariant is asserted directly
 * instead of being a side effect of an import throwing.
 *
 * Note the scope. `contracts.ts` and `errors.ts` deliberately do **not** carry the
 * declaration: components import `PublicRoomCategory` and the error-code helpers from
 * them, which is correct and intended. AGENTS.md states the rule as covering all of
 * `lib/api/`, which overstates it; what is actually true, and what matters, is that
 * anything which can *talk to* the API is server-only.
 */

const API = join(process.cwd(), 'src', 'lib', 'api');

/** Modules that can reach the network or choose an adapter. */
const MUST_DECLARE = ['client.ts', 'adapters/index.ts', 'adapters/fixture.ts', 'adapters/http.ts'];

/**
 * Modules that are deliberately importable from a component, each for a stated reason.
 * These are types and pure functions; neither can carry a secret or open a socket.
 */
const MAY_NOT_DECLARE = new Map<string, string>([
  [
    'contracts.ts',
    'Zod schemas and the types inferred from them. Components import PublicRoomCategory and friends as types; nothing here performs I/O.',
  ],
  [
    'errors.ts',
    'ApiError plus pure code-to-copy mapping. A component branches on an error code, so this must stay importable.',
  ],
]);

function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) return sourceFiles(full);
    return ['.ts', '.tsx'].includes(extname(entry.name)) ? [full] : [];
  });
}

const DECLARATION = /^import ['"]server-only['"];/m;

describe('the server-only declaration', () => {
  it('is present on every module that can reach the API', () => {
    for (const key of MUST_DECLARE) {
      const source = readFileSync(join(API, key), 'utf8');

      expect(
        DECLARATION.test(source),
        `src/lib/api/${key} must start with import 'server-only' — it is what makes a client-component import a build error rather than a runtime leak.`,
      ).toBe(true);
    }
  });

  it('accounts for every non-test module under lib/api', () => {
    // So that a new module added here cannot slip past both lists unnoticed.
    const modules = sourceFiles(API)
      .map((file) => relative(API, file).split('\\').join('/'))
      .filter((key) => !key.endsWith('.test.ts') && !key.endsWith('.test.tsx'));

    const accounted = new Set([...MUST_DECLARE, ...MAY_NOT_DECLARE.keys()]);
    const unaccounted = modules.filter((key) => !accounted.has(key));

    expect(
      unaccounted,
      [
        '',
        'New modules under src/lib/api/ that neither list mentions:',
        ...unaccounted.map((entry) => `  - ${entry}`),
        '',
        'Decide which it is: if it can reach the network or hold configuration, add it to',
        'MUST_DECLARE and give it an import of server-only. If it is types or pure',
        'functions a component may import, add it to MAY_NOT_DECLARE with the reason.',
        '',
      ].join('\n'),
    ).toEqual([]);
  });

  it('keeps the importable modules importable', () => {
    for (const [key, reason] of MAY_NOT_DECLARE) {
      const source = readFileSync(join(API, key), 'utf8');

      expect(
        DECLARATION.test(source),
        `src/lib/api/${key} is documented as component-importable (${reason}) but now declares itself server-only. Either the comment or the import is wrong.`,
      ).toBe(false);
    }
  });
});
