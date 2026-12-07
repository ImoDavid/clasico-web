/**
 * The content gate (§11.2).
 *
 * The hotel has no photography. Management authorised temporary stand-ins, and the
 * failure this guards against is one of them quietly becoming the hotel's public face
 * because nobody could find it again.
 *
 * So: a **production** build fails when a placeholder image is registered and
 * `ALLOW_PLACEHOLDER_MEDIA` is not explicitly `true`. The override exists because we
 * genuinely do need to deploy previews with stand-ins until real photography arrives —
 * what must not happen is deploying them *without having said so*.
 *
 * Run as part of `npm run build`. Reads the registry rather than scanning the filesystem,
 * because what matters is whether a placeholder can *render*, not whether a file exists.
 */

import { placeholderMedia } from '../src/lib/content/media.ts';

const isProduction = process.env.NODE_ENV === 'production';
const allowed = process.env.ALLOW_PLACEHOLDER_MEDIA === 'true';
const placeholders = placeholderMedia();

if (placeholders.length === 0) {
  console.log('✓ placeholder media: none registered');
  process.exit(0);
}

const listing = placeholders
  .map((media) => `    - ${media.id} (${media.src})\n      renders on: ${media.usedOn}`)
  .join('\n');

if (isProduction && !allowed) {
  console.error(
    [
      '',
      `✗ ${String(placeholders.length)} placeholder image(s) would ship in a production build:`,
      listing,
      '',
      '  Replace them with real photography, or set ALLOW_PLACEHOLDER_MEDIA=true to',
      '  deploy with stand-ins deliberately. See docs/content-pending.md.',
      '',
    ].join('\n'),
  );
  process.exit(1);
}

console.log(
  [
    `⚠ ${String(placeholders.length)} placeholder image(s) registered:`,
    listing,
    allowed && isProduction
      ? '  Shipping anyway: ALLOW_PLACEHOLDER_MEDIA=true.'
      : '  Not a production build.',
  ].join('\n'),
);
