import Image from 'next/image';

/**
 * Every image on the site goes through here.
 *
 * Promoted out of `components/rooms/` on its third use — the gallery, the room card and
 * the page header all need it — per this repo's rule of promoting on the second real use.
 *
 * **The routing rule is by file type, not by origin.** Next's image optimiser refuses SVG
 * unless `dangerouslyAllowSVG` is enabled, and that flag exists because an
 * attacker-supplied SVG is a script; we will not turn it on for the sake of our own
 * placeholder art. So:
 *
 * - **SVG → a plain `<img>`.** Our drawn placeholders. They are vector and about a
 *   kilobyte each; there is nothing for an optimiser to do.
 * - **Everything else → `next/image`**, whether it is a Cloudinary photograph or a file
 *   dropped into `public/`.
 *
 * That second clause is the important one. An earlier version of this component split on
 * *origin* — remote through the optimiser, local raw — which was indistinguishable from
 * correct while every local file was SVG, and would have silently served a full-size
 * unoptimised JPEG the moment somebody added one.
 *
 * Both paths fill their container, so **the caller owns the aspect ratio**. That is what
 * keeps a grid of cards on a straight line and keeps CLS at zero while images load.
 */
export function MediaImage({
  src,
  alt,
  sizes,
  priority = false,
  className = '',
}: {
  src: string;
  /** Meaningful text, or `''` when a caption already says it. */
  alt: string;
  sizes: string;
  priority?: boolean;
  className?: string;
}) {
  const isVector = src.toLowerCase().split('?')[0]?.endsWith('.svg') ?? false;

  if (isVector) {
    return (
      // A plain <img> on purpose — see the note above. `nextjs/no-img-element` is switched
      // off for this file alone in .oxlintrc.json, with the reasoning recorded there.
      <img
        src={src}
        alt={alt}
        loading={priority ? 'eager' : 'lazy'}
        decoding="async"
        className={`absolute inset-0 h-full w-full object-cover ${className}`}
      />
    );
  }

  return (
    <Image
      src={src}
      alt={alt}
      fill
      sizes={sizes}
      priority={priority}
      className={`object-cover ${className}`}
    />
  );
}
