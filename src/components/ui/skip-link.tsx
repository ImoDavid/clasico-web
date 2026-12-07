/**
 * The skip link (§12.4).
 *
 * It must be the first focusable thing on the page, so one Tab from a fresh load reaches
 * it. It is positioned off-screen with `transform` rather than hidden with
 * `display: none` or `visibility: hidden` — either of those would make it unfocusable,
 * which defeats the entire purpose. The styles live in `globals.css` as `.skip-link`.
 *
 * Its own component because that is what makes it testable: the root layout is an async
 * server component that reads configuration, which is awkward to render in a unit test,
 * and "is there a reachable skip link" is an assertion worth having.
 */
export function SkipLink({ targetId = 'main' }: { targetId?: string }) {
  return (
    <a href={`#${targetId}`} className="skip-link">
      Skip to content
    </a>
  );
}
