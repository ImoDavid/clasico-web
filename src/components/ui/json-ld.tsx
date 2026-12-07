import { type JsonLd, serialiseJsonLd } from '@/lib/seo/structured-data';

/**
 * Embeds a JSON-LD document.
 *
 * The payload goes in as an ordinary text child rather than through
 * `dangerouslySetInnerHTML`, which the linter bans. That works because
 * `serialiseJsonLd` escapes `<`, `>` and `&` to `\uXXXX` — so the string contains nothing
 * React would re-escape, and nothing that could close the `<script>` early.
 */
export function JsonLdScript({ document }: { document: JsonLd }) {
  return <script type="application/ld+json">{serialiseJsonLd(document)}</script>;
}
