// @vitest-environment jsdom

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { SiteHeader } from './site-header';

/**
 * The mobile navigation's behaviour.
 *
 * This project has no Playwright, Cypress or other browser automation, and none is to be
 * added — visual and interaction testing is the owner's manual pass, deliberately (§16.2).
 * That makes this file the *only* automated proof of the five things `mobile-nav.tsx` adds
 * on top of a `<details>` element, and they are exactly the five that are easy to break
 * without noticing and invisible in a screenshot: Escape, focus entry, focus restoration,
 * closing on navigation, and releasing the background.
 *
 * What it cannot prove is in the manual pass: that the overlay looks right, that the
 * animation reads as intended, that the glyph swap lands on the same pixel, and that
 * `prefers-reduced-motion` removes the motion. jsdom has no layout and no CSS cascade, so
 * everything CSS-driven here — the full-screen panel, the scroll lock, the hamburger/cross
 * swap — is asserted as *markup* at most, never as appearance.
 *
 * One jsdom caveat worth stating plainly: **jsdom does not implement `inert` at all** — not
 * the property and not the behaviour. So "the background is inert" is asserted here as the
 * attribute being present on the right elements, never as focus actually being refused.
 * The attribute is what a real browser acts on, which is why `mobile-nav.tsx` sets the
 * attribute rather than the property; that is the honest limit of this test rather than a
 * gap in it, and the keyboard walk in a real browser remains part of the manual pass.
 */

/** Opens the menu the way a visitor does, and returns the trigger. */
async function open(user: ReturnType<typeof userEvent.setup>) {
  const trigger = screen.getByText('Open navigation').closest('summary');
  if (!(trigger instanceof HTMLElement)) throw new Error('no navigation trigger');

  await user.click(trigger);
  return trigger;
}

const disclosure = (container: HTMLElement) => container.querySelector('details');

describe('the mobile navigation', () => {
  it('starts closed', () => {
    const { container } = render(<SiteHeader />);
    expect(disclosure(container)?.open).toBe(false);
  });

  it('opens on the trigger and closes on Escape', async () => {
    const user = userEvent.setup();
    const { container } = render(<SiteHeader />);

    await open(user);
    expect(disclosure(container)?.open).toBe(true);

    // `<details>` has no Escape behaviour of its own — this is entirely ours, and it is
    // the thing a reader will reach for first.
    await user.keyboard('{Escape}');
    expect(disclosure(container)?.open).toBe(false);
  });

  it('moves focus to the first link, then restores it to the trigger', async () => {
    const user = userEvent.setup();
    render(<SiteHeader />);

    const trigger = await open(user);

    // Landing on a link rather than on the panel: a keyboard reader should arrive at
    // something actionable, not at a container they have to tab out of.
    const rooms = screen.getAllByRole('link', { name: 'Rooms' });
    expect(rooms.some((link) => link === document.activeElement)).toBe(true);

    await user.keyboard('{Escape}');
    expect(document.activeElement).toBe(trigger);
  });

  it('closes when a navigation link is followed', async () => {
    // App Router navigation is client-side, so without this the `open` attribute survives
    // the navigation and the next page renders behind an open menu.
    const user = userEvent.setup();
    const { container } = render(<SiteHeader />);

    await open(user);

    const panel = container.querySelector('[data-nav-panel]');
    const link = panel?.querySelector('a');
    if (!(link instanceof HTMLElement)) throw new Error('no link in the overlay');

    await user.click(link);
    expect(disclosure(container)?.open).toBe(false);
  });

  it('closes when the booking call to action inside it is followed', async () => {
    const user = userEvent.setup();
    const { container } = render(<SiteHeader />);

    await open(user);

    const panel = container.querySelector('[data-nav-panel]');
    const book = [...(panel?.querySelectorAll('a') ?? [])].find((a) =>
      /book now/i.test(a.textContent ?? ''),
    );
    if (book === undefined) throw new Error('no booking call to action in the overlay');

    await user.click(book);
    expect(disclosure(container)?.open).toBe(false);
  });

  it('makes the rest of the page inert while open, and releases it on close', async () => {
    const user = userEvent.setup();

    // The component inerts the siblings at every level between the disclosure and
    // `<body>`, so the test has to render into a body with siblings to mean anything.
    const main = document.createElement('main');
    const footer = document.createElement('footer');
    document.body.append(main, footer);

    render(<SiteHeader />);

    await open(user);
    expect(main.hasAttribute('inert')).toBe(true);
    expect(footer.hasAttribute('inert')).toBe(true);

    await user.keyboard('{Escape}');
    expect(main.hasAttribute('inert')).toBe(false);
    expect(footer.hasAttribute('inert')).toBe(false);

    main.remove();
    footer.remove();
  });

  it('inerts the header’s own wordmark and Book now, which sit under the panel', async () => {
    // The leak this guards against is invisible in a screenshot. The overlay covers the
    // header, but the wordmark link and the header's own "Book now" are still in the tab
    // order — so tabbing past the overlay's last link used to move focus onto a button
    // nobody can see. Inerting only the children of `<body>` does not catch this, because
    // both of those live *inside* the header alongside the menu.
    const user = userEvent.setup();
    const { container } = render(<SiteHeader />);

    await open(user);

    const home = screen.getByRole('link', { name: /el clasico hotel and suites, home/i });
    expect(home.closest('[inert]')).not.toBeNull();

    const disclosureEl = disclosure(container);
    const headerBook = screen
      .getAllByRole('link', { name: /book now/i })
      .find((link) => disclosureEl?.contains(link) === false);
    expect(headerBook?.closest('[inert]')).not.toBeNull();

    // And the menu itself is of course still live.
    const panelLink = disclosureEl?.querySelector('[data-nav-panel] a');
    expect(panelLink?.closest('[inert]')).toBeNull();

    await user.keyboard('{Escape}');
    expect(home.closest('[inert]')).toBeNull();
  });

  it('never inerts the element holding the navigation itself', async () => {
    // The bug this guards against is total: inert the header and the menu you just opened
    // stops responding, including its own close button.
    const user = userEvent.setup();
    const { container } = render(<SiteHeader />);

    await open(user);

    const header = container.querySelector('header');
    expect(header?.hasAttribute('inert')).toBe(false);
  });
});
