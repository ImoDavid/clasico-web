/**
 * The four button recipes this site actually has.
 *
 * ## Why this is a module of strings and not a `<Button>` component
 *
 * Every one of these is worn by a `next/link` `<Link>`, a `<button type="submit">` or a
 * bare `<a>` to a telephone or mail scheme, depending on where it sits. A component would
 * have to either take a polymorphic `as` prop — the abstraction §16.1 warns about — or be
 * duplicated per element type. Exported class strings compose with all three, add no
 * runtime, add no bytes to the client bundle, and keep every button a plain
 * server-rendered element.
 *
 * (That sentence deliberately spells out the two URL schemes rather than writing one: the
 * `/contact`-only telephone rule in `app/contact/page.test.tsx` is enforced by a source
 * scan, and a literal scheme prefix in a comment trips it. The guard is right to be that
 * blunt — it has to hold for files nobody has written yet.)
 *
 * ## Why they are shared now
 *
 * §16.2 says to promote a component on its *second* use. These recipes were at eighteen,
 * spread over ten files — and they had drifted. The reason this file exists is that every
 * one of them wrote `duration-150` with the browser's **default** easing curve, while
 * `tokens.css` defines `--ease-entrance` as the brand's entrance curve. The easing was
 * documented truth and not shipped truth, and fixing that in eighteen places by hand is
 * how it comes apart again.
 *
 * ## What these deliberately do NOT set: size
 *
 * No padding and no font size. The call sites genuinely disagree — `px-4` on a stub,
 * `px-5` in a card, `px-6` in a call-to-action band, `text-sm` against `text-base` — and
 * some of that is real hierarchy rather than drift. Normalising it would be a visual
 * redesign of ten pages smuggled in under an animation change, and the owner reviews
 * visuals by hand. So each caller keeps its own `px-*` and `text-*`, and what is shared
 * here is the behaviour: colour, hover, press, transition, and the 44×44 floor.
 *
 * ## What the motion is
 *
 * Colour or opacity on hover, as before, now on the brand curve. Plus `active:scale-[0.98]`
 * — a press that answers immediately, which is the one piece of feedback a touch device
 * cannot get from hover, and the thing that makes a tap feel connected on a slow
 * connection where the navigation itself takes a moment. It is 2% of travel on a transform,
 * so it cannot reflow anything and it cannot be mistaken for a bounce. Reduced motion drops
 * it to nothing rather than shortening it (§7).
 */

/** Geometry, type weight, the press, and the transition contract. Size is the caller's. */
const base =
  'tap-target ease-entrance inline-flex items-center justify-center gap-2 rounded-md ' +
  'font-semibold transition-[color,background-color,opacity,transform] duration-150 ' +
  'active:scale-[0.98] motion-reduce:active:scale-100';

/** Near-black on a light surface. The site's default call to action. */
export const primaryDark = `${base} bg-surface-inverse text-text-on-inverse hover:bg-neutral-800`;

/**
 * Gold. Reserved for the single most important action on a page — "Check availability",
 * "Book now" at the foot of the home page, the navigation overlay's booking call to action.
 *
 * It fades rather than darkening because `--surface-accent` is the one gold that may carry
 * text (7.97:1 against the ink on it), and shifting it to another step of the ramp would
 * break the three-way gold split §7 protects.
 */
export const primaryGold = `${base} bg-surface-accent text-text-on-accent hover:opacity-90`;

/** Outlined, for the secondary action beside a primary one on a light surface. */
export const outlineLight = `${base} border border-border-strong text-text hover:bg-surface-sunken`;

/** Outlined, for a secondary action inside a black band. */
export const outlineInverse = `${base} border border-border-inverse text-text-on-inverse hover:bg-neutral-800`;
