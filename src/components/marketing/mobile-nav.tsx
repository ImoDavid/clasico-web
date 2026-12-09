'use client';

import { useCallback, useEffect, useRef } from 'react';

import { CloseIcon, MenuIcon } from '@/components/ui/icons';

/**
 * The mobile navigation: a full-screen overlay that still works with JavaScript off.
 *
 * ## The element is still a `<details>`, and that is the whole design
 *
 * `docs/design-deviations.md` recorded the original dropdown as "a plain disclosure, not a
 * scripted modal", because it works while the bundle is still downloading — on Uyo mobile
 * data the common case, not an edge case. That reasoning did not stop being true when the
 * design became an overlay, so the mechanism is unchanged: `<details>` holds the state,
 * CSS makes it full-screen, and **the menu opens and every link works before this file has
 * loaded**. The log also said that an overlay menu was the moment to install Radix. It is
 * not, and the budget is the argument: Radix's dialog is ~15–20 KB gzipped on every route,
 * against 0.5 KB of headroom on `/contact`. Everything Radix would provide here is either
 * native to `<details>` or one of the five effects below.
 *
 * ## What this adds, and nothing more
 *
 * Five things CSS and `<details>` cannot do between them:
 *
 * 1. **Escape closes it.** `<details>` has no Escape behaviour of its own.
 * 2. **Focus moves in and comes back.** Into the first link on open; back to the trigger on
 *    close, but only when focus is still inside the panel — if the reader has tabbed away
 *    or clicked elsewhere, yanking focus back would be the rude kind of focus management.
 * 3. **The background goes `inert`.** This is the one that matters: the panel covers the
 *    page visually, but without `inert` the links behind it stay tabbable and clickable.
 * 4. **A link closes it.** App Router navigation is client-side, so the `open` attribute
 *    would otherwise survive the navigation and the next page would open behind the menu.
 * 5. **Crossing into desktop width closes it.** `md:hidden` would hide the panel while
 *    `open` stayed set — and the `:has()` scroll lock keyed off `[open]` would leave the
 *    page unscrollable with nothing on screen to explain why. Rotating a phone into
 *    landscape is enough to hit this.
 *
 * Scroll locking is deliberately **not** here. It is one `:has()` rule in `motion.css`,
 * which means there is no saved scroll position to restore and no way to leave the page
 * stuck if this component unmounts at an awkward moment.
 *
 * The links arrive as server-rendered `children` — the same arrangement as
 * `room-carousel.tsx` — so no navigation data is serialised into the client bundle and
 * `site-header.tsx` stays a server component.
 */

/** Matches `md:` in the markup. Both must change together. */
const DESKTOP = '(min-width: 48rem)';

export function MobileNav({ children }: { children: React.ReactNode }) {
  const detailsRef = useRef<HTMLDetailsElement>(null);

  const close = useCallback(() => {
    const details = detailsRef.current;
    if (details === null) return;

    // Returning focus is conditional: see the doc comment above.
    const summary = details.querySelector('summary');
    const panel = details.querySelector('[data-nav-panel]');
    const focusInside = panel !== null && panel.contains(document.activeElement);

    details.open = false;
    if (focusInside && summary instanceof HTMLElement) summary.focus();
  }, []);

  /**
   * Everything except this menu and its ancestors is made `inert` while it is open.
   *
   * ## Why it walks the whole ancestor chain
   *
   * The obvious implementation — inert every child of `<body>` except the header — leaves a
   * hole, and it is the kind that no screenshot shows. The header also holds the wordmark
   * link and the header's own "Book now", and both sit *underneath* the open panel: covered
   * visually, still in the tab order. Tabbing past the overlay's last link would move focus
   * onto a button nobody can see, which is the precise failure `inert` exists to prevent.
   *
   * So this inerts the siblings at **every level** from the disclosure up to `<body>`: the
   * wordmark and the header "Book now" at the inner level, then the fixture banner, the
   * skip link, `<main>` and the footer at the outer one. Expressed as a walk rather than a
   * list of selectors, so it keeps holding when the shell gains an element — a future
   * announcement bar needs no change here.
   *
   * It is its own inverse: the DOM shape does not change while the menu is open, so calling
   * it with `false` clears exactly what the `true` call set.
   *
   * ## The attribute, not the property
   *
   * `element.inert = true` would be the tidier line and is equivalent in every browser.
   * The attribute is used instead because it is *observable*: it shows up in DevTools when
   * someone is working out why a button will not click, it can be asserted in a test, and
   * it is matchable as `[inert]` in CSS. The property form is also silently a no-op under
   * jsdom, which does not implement `inert` at all — so `mobile-nav.test.tsx` would have
   * been asserting an expando it had set on itself rather than anything about the DOM.
   */
  const setBackgroundInert = useCallback((inert: boolean) => {
    let node: HTMLElement | null = detailsRef.current;

    while (node !== null && node !== document.body) {
      const parent: HTMLElement | null = node.parentElement;
      if (parent === null) break;

      for (const sibling of parent.children) {
        if (sibling === node || !(sibling instanceof HTMLElement)) continue;
        if (inert) sibling.setAttribute('inert', '');
        else sibling.removeAttribute('inert');
      }

      node = parent;
    }
  }, []);

  const onToggle = useCallback(() => {
    const details = detailsRef.current;
    if (details === null) return;

    setBackgroundInert(details.open);

    if (!details.open) return;

    // The first link, not the panel: a reader arriving by keyboard should land on
    // something actionable rather than on a container they have to tab out of.
    const first = details.querySelector<HTMLElement>('[data-nav-panel] a');
    first?.focus();
  }, [setBackgroundInert]);

  useEffect(() => {
    const details = detailsRef.current;
    if (details === null) return undefined;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && details.open) close();
    };

    /**
     * One delegated listener for "a link was followed", rather than a handler per link.
     *
     * Delegation is the point: the links are server-rendered `children` this component
     * never sees, so it cannot attach anything to them individually — and should not have
     * to. `closest('a')` also catches a click that lands on an icon *inside* a link.
     *
     * A native listener rather than an `onClick` prop on the `<details>`: a click handler
     * on a non-interactive element is a genuine accessibility smell and `jsx-a11y` is
     * right to reject it. Here the interactive elements are the links themselves and this
     * is delegation on their container, which is a different thing — but expressing it as
     * JSX would make the two indistinguishable to the linter and to the next reader.
     */
    const onClick = (event: MouseEvent) => {
      if (!(event.target instanceof Element)) return;
      if (event.target.closest('a') !== null) close();
    };

    const desktop = window.matchMedia(DESKTOP);
    const onBreakpoint = () => {
      if (desktop.matches && details.open) close();
    };

    document.addEventListener('keydown', onKeyDown);
    details.addEventListener('click', onClick);
    desktop.addEventListener('change', onBreakpoint);

    return () => {
      document.removeEventListener('keydown', onKeyDown);
      details.removeEventListener('click', onClick);
      desktop.removeEventListener('change', onBreakpoint);
      // If this ever unmounts while open — a route that drops the header, a hot reload —
      // the page must not be left with an inert body.
      setBackgroundInert(false);
    };
  }, [close, setBackgroundInert]);

  return (
    <details ref={detailsRef} id="site-nav" onToggle={onToggle} className="md:hidden">
      {/*
        One control, two states. It does not move when the menu opens — the panel slides
        over the page beneath it while the glyph crosses from hamburger to X exactly where
        the reader's thumb already is. A close button that appears somewhere else is a
        second thing to find.

        `relative z-10` keeps it above the panel, which is its own next sibling.
      */}
      <summary className="tap-target relative z-10 -mr-2 flex list-none items-center justify-center rounded-md text-text marker:content-none">
        <MenuIcon className="nav-icon-open text-2xl" />
        <CloseIcon className="nav-icon-close text-2xl text-text-on-inverse" />

        {/*
          The accessible name changes with the state, and does it in CSS: `display: none`
          takes an element out of the accessibility tree, so exactly one of these is ever
          announced. `<summary>` also announces expanded/collapsed natively — this is the
          belt to that braces, and it costs nothing.
        */}
        <span className="nav-icon-open sr-only">Open navigation</span>
        <span className="nav-icon-close sr-only">Close navigation</span>
      </summary>

      {children}
    </details>
  );
}

/**
 * The overlay itself, exported separately so it stays a **server** component.
 *
 * `MobileNav` is the ~1 KB of behaviour; this is the markup, and keeping them apart is
 * what stops the links, the wordmark and the booking call to action from being serialised
 * into the client bundle.
 *
 * `h-dvh` rather than `h-screen`: `vh` on a phone is the viewport *without* the browser's
 * own chrome subtracted, so `h-screen` puts the booking call to action behind the address
 * bar on iOS. `overscroll-contain` stops a swipe at the end of the menu from scrolling the
 * page behind it, and `overflow-y-auto` is what makes the menu usable in landscape, where
 * the whole composition does not fit.
 *
 * `data-nav-panel` is the hook `MobileNav` uses to find the first link and to decide
 * whether focus is still inside — an attribute rather than a class, so restyling cannot
 * silently break the focus management.
 */
export function MobileNavPanel({ children }: { children: React.ReactNode }) {
  return (
    <div
      data-nav-panel
      className="nav-panel fixed inset-0 z-0 h-dvh overflow-y-auto overscroll-contain bg-surface-inverse"
    >
      {children}
    </div>
  );
}
