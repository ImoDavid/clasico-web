/**
 * The typographic wordmark.
 *
 * The hotel has no logo and management asked for that to be left out for now (§11.1), so
 * the brand mark is type. Two requirements shape it:
 *
 * - **It has to work at 24px on a phone**, which is why the two lines are set at
 *   different sizes rather than as one long string that would wrap or shrink.
 * - **A real logo must drop in without a layout change.** The mark is therefore a fixed-
 *   height block with its own baseline, so swapping the inner markup for an `<Image>`
 *   leaves the header geometry alone.
 *
 * "EL CLASICO" is set in the display serif with wide tracking; "HOTEL AND SUITES" is the
 * sans at small size. The gold rule between them is the only ornament, and it uses the
 * non-text gold token because it carries no text (§12.1).
 */
export function Wordmark({ onInverse = false }: { onInverse?: boolean }) {
  return (
    <span className="flex flex-col justify-center leading-none">
      <span
        className={`font-display text-xl tracking-[0.14em] uppercase sm:text-2xl ${
          onInverse ? 'text-text-on-inverse' : 'text-text'
        }`}
      >
        El Clasico
      </span>
      <span className="mt-1 flex items-center gap-2">
        <span aria-hidden="true" className="h-px w-4 shrink-0 bg-border-accent" />
        <span
          className={`text-[0.625rem] font-semibold tracking-[0.2em] uppercase sm:text-xs ${
            onInverse ? 'text-text-muted-on-inverse' : 'text-text-subtle'
          }`}
        >
          Hotel and Suites
        </span>
      </span>
    </span>
  );
}
