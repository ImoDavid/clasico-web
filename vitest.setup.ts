import '@testing-library/jest-dom/vitest';

import { afterEach } from 'vitest';
import { cleanup } from '@testing-library/react';

afterEach(() => {
  cleanup();
});

/**
 * jsdom implements no media queries at all, so anything reading
 * `prefers-reduced-motion` (§12.5) throws rather than returning a default.
 *
 * Deliberately not polyfilled here: `setPointerCapture`/`scrollIntoView`, which Radix
 * needs under jsdom. No Radix primitive is installed yet (§16.1), and a polyfill for an
 * absent dependency is the same defect as the dependency itself. Add them with the
 * first primitive.
 */
if (typeof window !== 'undefined' && window.matchMedia === undefined) {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: (query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
    }),
  });
}
