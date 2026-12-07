'use client';

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';

/**
 * Nothing to subscribe to — the question is only "has this hydrated yet", and
 * `useSyncExternalStore` answers it by returning the server snapshot during the server
 * render and the client one afterwards. That is a derived value rather than an effect
 * setting state on mount, which would schedule a second render of the whole rail.
 */
const noopSubscribe = () => () => {};

/**
 * The home page's rooms rail, and **the only application JavaScript on this site**.
 *
 * ## It is an enhancement, not a requirement
 *
 * The rail itself is a plain `<ul>` with CSS scroll-snap: it swipes on a phone and
 * scrolls on a trackpad with no script at all, and the slides are server-rendered and
 * arrive here as `children`, so no room data is serialised into the client bundle. With
 * JavaScript off, still loading, or broken, every room is present and every link works.
 * §12.5: *"A page that needs JavaScript to show its text is broken, not elevated."*
 *
 * What the script adds is navigation for people who are not swiping: previous/next
 * buttons and a dot per room. Those appear on mount, which is why the control bar
 * reserves its height from the first paint — appearing controls that push the page down
 * would spend the CLS budget (≤0.05) on decoration.
 *
 * ## Why it is a list and not an ARIA "carousel"
 *
 * `aria-roledescription="carousel"` describes rotating content and brings a contract with
 * it — live regions, pause controls, slide counters. This is a horizontal list that the
 * reader scrolls at their own pace, so it is marked up as the list it is. A screen reader
 * announces "list, 4 items" and the arrow keys work on the links inside, which is more
 * useful than a carousel role we would only half-implement.
 *
 * **No autoplay**, deliberately. Moving content under someone who is reading it is a
 * WCAG 2.2.2 obligation we would then have to discharge, and it serves the hotel nothing.
 */
export function RoomCarousel({
  label,
  slideLabels,
  children,
}: {
  /** Names the rail for a screen reader, e.g. "Our rooms". */
  label: string;
  /** One per slide, in order. Used for the dots' accessible names. */
  slideLabels: readonly string[];
  children: React.ReactNode;
}) {
  const railRef = useRef<HTMLUListElement>(null);
  const [active, setActive] = useState(0);
  // Controls render only once the script is running, so a reader without it is never
  // offered a button that does nothing.
  const enhanced = useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );

  useEffect(() => {
    const rail = railRef.current;
    if (rail === null) return undefined;

    // Which slide is currently nearest the rail's leading edge. Driven by the scroll
    // position itself rather than by our own paging, so a swipe and a button press stay
    // in agreement about where the reader is.
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const index = [...rail.children].indexOf(entry.target);
          if (index >= 0) setActive(index);
        }
      },
      { root: rail, threshold: 0.6 },
    );

    for (const slide of rail.children) observer.observe(slide);
    return () => {
      observer.disconnect();
    };
    // The rail's contents are server-rendered and fixed for the life of the page, so the
    // observer is attached once. If a future caller ever swaps slides in, this needs a
    // dependency that actually identifies them — `children` is a new array every render
    // and would re-attach the observer on each one.
  }, []);

  const scrollTo = useCallback((index: number) => {
    const rail = railRef.current;
    const slide = rail?.children[index];
    if (rail === undefined || rail === null || !(slide instanceof HTMLElement)) return;

    // `prefers-reduced-motion` removes the animation rather than shortening it (§12.5).
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    rail.scrollTo({
      left: slide.offsetLeft - rail.offsetLeft,
      behavior: reduced ? 'auto' : 'smooth',
    });
  }, []);

  const count = slideLabels.length;

  return (
    <div>
      <ul
        ref={railRef}
        aria-label={label}
        className="-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-smooth px-4 pb-2 md:-mx-6 md:gap-6 md:px-6"
      >
        {children}
      </ul>

      {/* Height reserved from the first paint, so enabling the controls shifts nothing. */}
      <div className="mt-4 flex min-h-11 items-center gap-3">
        {enhanced && count > 1 && (
          <>
            <button
              type="button"
              onClick={() => scrollTo(Math.max(0, active - 1))}
              disabled={active === 0}
              aria-label="Previous room"
              className="tap-target inline-flex items-center justify-center rounded-md border border-border-strong px-3 text-text transition-colors duration-150 hover:bg-surface-sunken disabled:opacity-40"
            >
              <ChevronIcon direction="left" />
            </button>

            <button
              type="button"
              onClick={() => scrollTo(Math.min(count - 1, active + 1))}
              disabled={active === count - 1}
              aria-label="Next room"
              className="tap-target inline-flex items-center justify-center rounded-md border border-border-strong px-3 text-text transition-colors duration-150 hover:bg-surface-sunken disabled:opacity-40"
            >
              <ChevronIcon direction="right" />
            </button>

            <ul className="ml-1 flex items-center gap-1">
              {slideLabels.map((slideLabel, index) => (
                <li key={slideLabel}>
                  <button
                    type="button"
                    onClick={() => scrollTo(index)}
                    aria-label={`Show the ${slideLabel}`}
                    aria-current={index === active ? 'true' : undefined}
                    className="tap-target inline-flex items-center justify-center px-1"
                  >
                    <span
                      className={`block h-2 w-2 rounded-full transition-colors duration-150 ${
                        index === active ? 'bg-surface-inverse' : 'bg-border-strong'
                      }`}
                    />
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </div>
  );
}

function ChevronIcon({ direction }: { direction: 'left' | 'right' }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="1em"
      height="1em"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d={direction === 'left' ? 'M15 18L9 12l6-6' : 'M9 18l6-6-6-6'} />
    </svg>
  );
}
