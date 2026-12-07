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
/**
 * jsdom implements neither `IntersectionObserver` nor `Element.scrollTo`, and the rooms
 * carousel uses both: the observer to track which slide the reader is on, `scrollTo` to
 * move the rail when a control is pressed.
 *
 * Unlike the Radix gaps above, these are polyfilled because the code that needs them
 * exists today. Both stubs are inert — the observer never fires, so a test asserting on
 * the active slide must drive it itself rather than relying on scroll behaviour jsdom
 * does not have.
 */
if (typeof window !== 'undefined' && window.IntersectionObserver === undefined) {
  class InertIntersectionObserver implements IntersectionObserver {
    readonly root = null;
    readonly rootMargin = '';
    readonly scrollMargin = '';
    readonly thresholds: readonly number[] = [];
    observe = () => {};
    unobserve = () => {};
    disconnect = () => {};
    takeRecords = (): IntersectionObserverEntry[] => [];
  }

  Object.defineProperty(window, 'IntersectionObserver', {
    writable: true,
    value: InertIntersectionObserver,
  });
}

if (typeof Element !== 'undefined' && Element.prototype.scrollTo === undefined) {
  Element.prototype.scrollTo = () => {};
}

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
