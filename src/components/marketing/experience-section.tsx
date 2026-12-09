import { MediaImage } from '@/components/ui/media-image';

/**
 * A photograph and a piece of writing, side by side, alternating down the page.
 *
 * This is the composition the home page uses to introduce the things a guest actually
 * comes for — the two bars, the viewing lounge — one at a time, each with its own image
 * and its own paragraph, rather than flattening them into a grid of identical boxes. A
 * grid says "here is a list of amenities". This says "here is a room, and here is what
 * happens in it", which is the difference between describing a hotel and selling a stay.
 *
 * Mobile-first and literal about it: one column on a phone, image first, because a
 * reversed stack is a different order rather than a different rhythm. The alternation
 * only means anything from `md` up, where there are two columns to alternate.
 *
 * `reverse` is passed by the list rather than chosen by the section, so the component
 * stays reusable and the page owns the rhythm — the same arrangement `/rooms` uses for
 * its cards.
 *
 * ## The motion
 *
 * The section arrives as one unit (`reveal`), not as an image and a column of text moving
 * independently. That is deliberate on two counts: a composition whose halves animate
 * separately stops reading as one thought, and one animated element per section is what
 * keeps the compositor working on a handful of layers down a long page instead of dozens.
 *
 * The photograph also takes a restrained zoom under the pointer. These sections are not
 * links today, so that is decoration rather than an affordance — it is wrapped in
 * `@media (hover: hover)` in `motion.css` so a touch device never inherits a state it
 * cannot clear, and nothing is disclosed by it (§6 forbids a hover-only affordance).
 */
export function ExperienceSection({
  eyebrow,
  title,
  titleId,
  as: Heading = 'h3',
  image,
  reverse = false,
  children,
}: {
  /** Small gold label above the title — the plain name, where the title is the themed one. */
  eyebrow?: string | undefined;
  title: string;
  /** Ties the section's `aria-labelledby` to this heading. Must be unique on the page. */
  titleId: string;
  /** The heading level this sits at in the page's outline. */
  as?: 'h2' | 'h3';
  image: { src: string; alt: string };
  /** Image on the right from `md` up. Decided by the list, not by the section. */
  reverse?: boolean | undefined;
  children: React.ReactNode;
}) {
  return (
    <section
      aria-labelledby={titleId}
      className={`reveal group grid items-center gap-6 md:grid-cols-2 md:gap-10 ${
        reverse ? 'md:[&>figure]:order-2' : ''
      }`}
    >
      <figure className="relative aspect-[4/3] w-full overflow-hidden rounded-lg bg-surface-sunken">
        <MediaImage
          src={image.src}
          alt={image.alt}
          sizes="(min-width: 768px) 46vw, 100vw"
          className="hover-media"
        />
      </figure>

      <div>
        {eyebrow !== undefined && (
          <p className="text-xs font-semibold tracking-[0.2em] text-text-accent uppercase">
            {eyebrow}
          </p>
        )}

        <Heading id={titleId} className="mt-2 font-display text-2xl text-text md:text-3xl">
          {title}
        </Heading>

        <div className="mt-4 flex flex-col gap-3 text-base text-text-muted md:text-lg">
          {children}
        </div>
      </div>
    </section>
  );
}
