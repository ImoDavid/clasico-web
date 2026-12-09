import { MediaImage } from '@/components/ui/media-image';

/**
 * The page header every main page opens with.
 *
 * One component, used everywhere — adding it to About, Contact, Facilities or Policies as
 * those pages are built is a single element with three props, not a structure to recreate.
 * Height, typography, alignment and the scrim are fixed here precisely so they cannot
 * drift page to page.
 *
 * **The legibility comes from the scrim, not from the photograph.** A two-stop gradient
 * sits over a solid dark base, heaviest at the bottom where the text is. That is a
 * deliberate choice rather than a stylistic one: the hotel has no photographs yet, so the
 * images that will eventually sit here cannot be contrast-checked, and a header that only
 * reads well over a dark picture is a header that fails the first time somebody supplies
 * a bright one. The text keeps its 4.5:1 regardless of what lands behind it.
 *
 * Content is bottom-left on the page grid rather than centred. Centred hero type is the
 * generic-template look the brief warns against; bottom-left reads editorial and lines the
 * title up with the content beneath it.
 *
 * ## The entrance, and the one thing it deliberately does not animate
 *
 * This header used to fade up on first paint; that was removed on an instruction that the
 * site carry no entrance animations, and it has now been reinstated on the owner's
 * instruction reversing it. Both decisions are in `docs/design-deviations.md`.
 *
 * What came back is not what was removed. The **text** rises and fades in sequence
 * (`enter-sequence`, one beat per element). The **image** only settles from 1.04 to 1 —
 * `media-settle`, scale with no opacity change at all — and that split is a measurement,
 * not a preference. The hero image is almost always the largest-contentful-paint element,
 * Chrome does not count an element at `opacity: 0` as painted, and Lighthouse CI fails
 * this project above 2000ms LCP on a throttled 4× CPU profile. Fading the photograph in
 * would therefore charge the site's most-watched metric for a flourish; scaling it reads
 * as the same reveal and costs the metric nothing.
 *
 * Still no parallax and no scroll effects here: this is the top of the page, so there is
 * nothing to scroll-trigger, and a hero that moves while you read it is the effect the
 * brief warns against.
 */
export type PageHeaderProps = {
  /** Becomes the page's single `<h1>`. The page must not render another. */
  title: string;
  /** Small gold label above the title. */
  eyebrow?: string;
  /** One short paragraph. Capped at `--measure` so it never runs the full width. */
  description?: string;
  /**
   * Omit for the tonal fallback — which is a designed state, not an empty band. A
   * placeholder is registered in `lib/content/media.ts`, so the build gate still knows
   * about it.
   */
  image?: { src: string; alt: string };
  /** `compact` roughly halves the height, for task pages where content matters more. */
  size?: 'full' | 'compact';
  /** Optional slot beneath the text — a breadcrumb, a search form, a call to action. */
  children?: React.ReactNode;
};

export function PageHeader({
  title,
  eyebrow,
  description,
  image,
  size = 'full',
  children,
}: PageHeaderProps) {
  // clamp() rather than breakpoints, so the header scales continuously between a 390px
  // phone and a wide desktop instead of jumping at two arbitrary widths.
  const height =
    size === 'compact' ? 'min-h-[clamp(9rem,18vw,14rem)]' : 'min-h-[clamp(18rem,34vw,28rem)]';

  return (
    <section className={`relative isolate w-full overflow-hidden bg-surface-inverse ${height}`}>
      {image !== undefined && (
        <div className="media-settle absolute inset-0 -z-10">
          <MediaImage src={image.src} alt={image.alt} sizes="100vw" priority />
        </div>
      )}

      {/*
        The scrim. Two layers, both pointer-transparent:
        - a flat wash that guarantees a floor of darkness over any image;
        - a gradient that deepens towards the bottom, where the text sits.
        Together they hold the title at 4.5:1 over anything, including a white photograph.
      */}
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-neutral-950/45" />
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-gradient-to-t from-neutral-950 via-neutral-950/70 to-neutral-950/25"
      />

      {/*
        `enter-sequence` staggers its immediate children, so the eyebrow, the title, the
        description and whatever is in the slot arrive one beat apart in document order —
        which is why nothing here is wrapped in an extra div. Add a wrapper and the
        sequence collapses into one step.
      */}
      <div
        className={`enter-sequence mx-auto flex h-full max-w-(--container-page) flex-col justify-end px-4 md:px-6 ${
          size === 'compact' ? 'py-6 md:py-8' : 'py-10 md:py-14'
        } ${height}`}
      >
        {eyebrow !== undefined && (
          <p className="text-xs font-semibold tracking-[0.2em] text-text-accent-on-inverse uppercase">
            {eyebrow}
          </p>
        )}

        <h1
          className={`mt-3 text-text-on-inverse ${
            size === 'compact' ? 'text-2xl md:text-3xl' : 'text-4xl md:text-5xl'
          }`}
        >
          {title}
        </h1>

        {description !== undefined && (
          <p className="mt-4 max-w-(--measure) text-lg text-text-muted-on-inverse">{description}</p>
        )}

        {children !== undefined && <div className="mt-6">{children}</div>}
      </div>
    </section>
  );
}
