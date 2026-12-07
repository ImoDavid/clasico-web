import { fileURLToPath } from 'node:url';

import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
      /**
       * `server-only` resolves by export condition: `react-server` selects `empty.js`,
       * everything else selects `index.js`, which *throws* on import. Vitest sets no
       * `react-server` condition, so importing any page that reaches `lib/api/adapters`
       * fails before a single assertion runs — which is why no data-fetching page is
       * covered today, and why the home page's "four unannounced facilities appear
       * nowhere" proof would have quietly disappeared the moment that page started
       * fetching its rooms.
       *
       * Aliasing to the package's own no-op is the narrowest available fix, and it
       * gives up nothing real. The guards that matter are elsewhere and all still hold:
       * `next build` fails on a client-component import, `.oxlintrc.json` bans
       * `lib/api/adapters` imports from `components/`, and `lib/api/server-only.test.ts`
       * asserts every adapter module still declares itself.
       */
      'server-only': fileURLToPath(new URL('./node_modules/server-only/empty.js', import.meta.url)),
    },
  },
  test: {
    // `globals: false`, matching clasicoadmin-ui: every helper is imported explicitly,
    // so a test file says where `expect` came from.
    globals: false,
    // Most suites here are pure logic — money, dates, schemas, content — and spinning up
    // jsdom for each of them costs more than the tests. Component suites opt in with a
    // `@vitest-environment jsdom` docblock at the top of the file.
    environment: 'node',
    setupFiles: ['./vitest.setup.ts'],
    include: ['src/**/*.test.ts', 'src/**/*.test.tsx'],
    coverage: {
      provider: 'v8',
      include: ['src/lib/**'],
      reporter: ['text', 'html'],
    },
  },
});
