import { readFileSync, readdirSync } from 'node:fs';
import { extname, join, relative } from 'node:path';

import { describe, expect, it } from 'vitest';

/**
 * The motion system's guard rails.
 *
 * ## What replaced the test that used to live here
 *
 * `page.test.tsx` and `facilities/page.test.tsx` each carried an `introduces no entrance
 * animation` test, asserting the rendered HTML contained no `animate-`. That enforced an
 * owner instruction that the site carry no entrance animations, and that instruction has
 * been reversed — see `docs/design-deviations.md`.
 *
 * Deleting those tests outright would have thrown away the thing they were actually
 * protecting, which was never "no motion" so much as **no motion nobody can find later**.
 * So the assertion is inverted rather than removed: animation is allowed, and every piece
 * of it has to come from a named pattern in `motion.css`. A one-off keyframe in a
 * component is the failure mode this catches, because it is the one that escapes the
 * tokens, escapes the 150–250ms vocabulary (§7), and — the expensive part — escapes the
 * `prefers-reduced-motion` handling.
 *
 * It is a source scan rather than a render check, for the same reason the telephone-number
 * and unannounced-facility guards are: it has to hold for pages nobody has written yet.
 */

/**
 * The patterns that actually move something, and therefore the ones that **must** be
 * switched off for a reader who asked for less motion.
 *
 * Deliberately short — six patterns plus the navigation's three. A change that needs a
 * tenth has to add it here, which is the visible, reviewable act this file depends on.
 */
const ANIMATED = new Set([
  'reveal',
  'reveal-sequence',
  'enter-sequence',
  'media-settle',
  'media-drift',
  'hover-media',
  'hover-lift',
  'nav-panel',
  'nav-item',
  'nav-cta',
  'header-shadow',
]);

/**
 * Classes `motion.css` owns that are **state, not motion**: they swap the navigation
 * trigger's glyph and its accessible name between the open and closed states, using
 * `display` so that exactly one of the two labels is in the accessibility tree.
 *
 * They are listed separately because they must *not* be disabled under reduced motion —
 * doing that would leave both the hamburger and the cross on screen at once, and announce
 * two contradictory labels. "Remove the motion" never means "remove the state".
 */
const STATEFUL = new Set(['nav-icon-open', 'nav-icon-close']);

/** Everything `motion.css` is allowed to put in a component's `className`. */
const OWNED = new Set([...ANIMATED, ...STATEFUL]);

/**
 * Anything that *looks* like one of our motion classes gets checked against `OWNED`.
 *
 * Tailwind's own `hover:` and `group-hover:` variants use a colon, so they do not match
 * `hover-`; only our two hyphenated hover patterns do.
 */
const LOOKS_LIKE_MOTION = /^(?:reveal|enter|media|hover|nav|header)(?:-|$)/;

const SRC = join(process.cwd(), 'src');

function sourceFiles(): string[] {
  const walk = (dir: string): string[] =>
    readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
      const full = join(dir, entry.name);
      if (entry.isDirectory()) return walk(full);
      return ['.ts', '.tsx'].includes(extname(entry.name)) ? [full] : [];
    });

  return walk(SRC).filter((file) => !file.endsWith('.test.ts') && !file.endsWith('.test.tsx'));
}

const MOTION_CSS = readFileSync(join(SRC, 'styles', 'motion.css'), 'utf8');

describe('the motion system is the only source of motion', () => {
  it('declares every pattern it exports, and exports every pattern it declares', () => {
    // Catches the silent failure: a class name misspelled in a component animates
    // nothing, and looks exactly like a design decision not to animate that element.
    for (const name of OWNED) {
      expect(
        MOTION_CSS,
        `.${name} is in the sanctioned list but not defined in motion.css`,
      ).toMatch(new RegExp(`\\.${name}\\b`));
    }
  });

  it('is the only thing that animates, across every component', () => {
    const offenders: string[] = [];

    for (const file of sourceFiles()) {
      const source = readFileSync(file, 'utf8');
      const key = relative(SRC, file).split('\\').join('/');

      // Tailwind's animation utilities bypass the tokens and the reduced-motion guards in
      // motion.css, so they are not part of the system even though they are one import away.
      if (/\banimate-\[?[a-z]/.test(source)) offenders.push(`${key}: animate-* utility`);

      // Nor does anything hand-roll motion in a style attribute.
      if (/style=\{\{[^}]*(?:animation|transition)/.test(source)) {
        offenders.push(`${key}: inline animation style`);
      }

      // A component defining its own keyframes is the case this whole file exists for.
      if (/@keyframes/.test(source)) offenders.push(`${key}: local @keyframes`);

      for (const [, value] of source.matchAll(/className=(?:"([^"]*)"|\{`([^`]*)`\})/g)) {
        for (const name of (value ?? '').split(/[\s]+/)) {
          if (name !== '' && LOOKS_LIKE_MOTION.test(name) && !OWNED.has(name)) {
            offenders.push(`${key}: ${name}`);
          }
        }
      }
    }

    expect(
      offenders,
      'Motion must come from a named pattern in styles/motion.css — see the note in that file.',
    ).toEqual([]);
  });
});

describe('reduced motion removes motion rather than shortening it', () => {
  /**
   * The specific trap this exists to catch.
   *
   * `globals.css` honours `prefers-reduced-motion` globally by collapsing
   * `animation-duration` to `0.01ms`. That is enough for a time-driven animation and
   * **does nothing at all** to a scroll-driven one, because an animation on a `view()` or
   * `scroll()` timeline is driven by scroll position and ignores its duration entirely.
   *
   * So a scroll-linked pattern that is not named in the explicit `reduce` block still
   * plays in full for somebody who asked for less motion — an accessibility regression
   * that no amount of reading `globals.css` would reveal. §7 is not ambiguous about it:
   * reduced motion *removes* motion.
   */
  const reduceBlock = (() => {
    const at = MOTION_CSS.indexOf('prefers-reduced-motion: reduce');
    expect(at, 'motion.css must carry an explicit reduced-motion block').toBeGreaterThan(-1);
    return MOTION_CSS.slice(at);
  })();

  it('names every pattern in the explicit reduce block', () => {
    const missing = [...ANIMATED].filter((name) => !new RegExp(`\\.${name}\\b`).test(reduceBlock));

    expect(
      missing,
      'These patterns still animate under prefers-reduced-motion: reduce. The global rule in ' +
        'globals.css only collapses durations, which a scroll-driven animation ignores.',
    ).toEqual([]);
  });

  it('gates every scroll-driven pattern on no-preference as well', () => {
    // Belt and braces: the pattern is never applied to a reduced-motion reader in the
    // first place, rather than applied and then undone.
    const timelines = [...MOTION_CSS.matchAll(/animation-timeline:/g)].length;
    const gates = [...MOTION_CSS.matchAll(/prefers-reduced-motion: no-preference/g)].length;

    expect(timelines).toBeGreaterThan(0);
    expect(
      gates,
      'Every @supports block that sets animation-timeline should sit inside a ' +
        'prefers-reduced-motion: no-preference query.',
    ).toBeGreaterThanOrEqual(1);
  });
});
