import { fileURLToPath } from 'node:url';

import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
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
