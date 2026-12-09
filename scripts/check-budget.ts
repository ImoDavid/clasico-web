/**
 * The performance budget gate (§13).
 *
 * §2.11 makes budgets enforced in CI a non-negotiable, and §18 says a page whose budget
 * is blown is not done — "fix it there, because eight routes of deferred weight is not
 * recoverable at the end". So this runs inside `npm run build`, on every build, not as a
 * nightly audit.
 *
 * What it measures: **first-load JavaScript per route, gzipped.** That is the figure the
 * budget is written in, and it is exactly computable from the build manifest with no
 * dependency and no browser.
 *
 * What it does not measure: LCP, CLS and the Lighthouse category scores, which need a
 * real browser on a throttled profile — those are asserted by Lighthouse CI in the
 * workflow. INP is a *field* metric and is not measurable in a lab at all; Lighthouse
 * proxies it with Total Blocking Time, and the README says so rather than implying we
 * measure it.
 *
 * **How it measures, and why it changed.**
 *
 * This used to read `pagesChunkGroupBootstrapParams[route].otherChunks` from
 * `build-manifest.json`. That was wrong, and wrong in the direction that matters: under
 * Next 16 + Turbopack those entries hold only the *shared* bootstrap, identical for every
 * route, so a route's own page chunk was never counted. Every route reported the same
 * total and `+0.0 KB` of application JavaScript — including, when it was added, a route
 * carrying a 6.6 KB client component. A gate that cannot see the thing it exists to
 * catch is worse than no gate, which is the same objection this file already made about
 * a manifest shape that measures nothing.
 *
 * So it now measures the **prerendered HTML**, which is the ground truth for "what does a
 * visitor landing on this route download": every `static/…` script and stylesheet the
 * document actually references, gzipped, counted once. Routes with no prerendered HTML
 * are reported as unmeasured rather than silently passed.
 */

import { gzipSync } from 'node:zlib';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const NEXT_DIR = '.next';
const KB = 1024;

type Budget = { label: string; limitKb: number; matches: (route: string) => boolean };

/**
 * ===========================================================================
 * A deviation from §13, approved by the project owner. Recorded here and in
 * docs/design-deviations.md rather than applied quietly.
 *
 * §13 sets first-load JS at ≤100KB for marketing routes and ≤140KB for the
 * funnel. Those figures are not reachable with the stack §6.2 mandates:
 * React 19 plus the Next 16 App Router client runtime is ~130.5KB gzipped on
 * every route **before any application code exists**. Measured both ways —
 * Turbopack and the webpack builder agree within 5KB — and excluding the
 * ~39KB polyfill chunk, which carries `noModule` and is therefore never
 * fetched by a browser this site targets.
 *
 * So the budgets below are the measured floor plus a real allowance for our
 * own code. The absolute figures differ from §13; the *purpose* of §13 does
 * not, which is to fail the build when a page gets heavy. To keep that honest
 * the report also prints app-attributable JS — route total minus the floor —
 * because that is the number this team actually controls, and the one that
 * creeps.
 *
 * Note the rest of §13 is unaffected and still enforced as written: LCP, CLS
 * and the Lighthouse category scores are asserted by Lighthouse CI on a
 * throttled mobile profile, and the pages are server-rendered, so those
 * user-facing metrics are not in the same difficulty as the byte budget.
 * ===========================================================================
 *
 * **Re-measured.** The figure here was 130.5 KB, taken with the manifest-based
 * measurement this script used to use — which, as the header explains, counted only the
 * shared bootstrap. Measured properly from the prerendered HTML, a route carrying no
 * application code of its own (`/about`, a stub) is **137.5 KB**. The floor was always
 * that; the old number simply could not see 7 KB of it.
 *
 * The budgets below were approved against the old figure, so they are now tighter in
 * practice than they looked when they were agreed. `observedFloorKb` is printed on every
 * run and warns when it drifts from this constant, so a framework upgrade that adds
 * weight is visible rather than absorbed.
 */
const FRAMEWORK_FLOOR_KB = 137.5;

/**
 * The funnel is allowed more because it will carry a date picker and interactive form
 * state; the marketing routes are server-rendered and have no such excuse.
 */
const BUDGETS: readonly Budget[] = [
  {
    label: 'booking funnel',
    limitKb: 175,
    // `/book` and anything beneath it, plus the lookup at `/booking` — both are
    // interactive, form-carrying routes. Spelled out rather than a `/book` prefix test,
    // which would catch `/booking` only by accident.
    matches: (route) => route === '/book' || route.startsWith('/book/') || route === '/booking',
  },
  /**
   * **Re-baselined 145 → 150 KB**, with the owner's approval in session and the
   * measurements in `docs/design-deviations.md`.
   *
   * Why it had to move. The 145 KB figure was agreed when the measurement above was still
   * under-reporting by ~7 KB; correcting that spent the headroom retroactively rather than
   * by anyone adding anything. Measured properly, the marketing routes were at 143.0 KB
   * and `/contact` at **144.5 KB — 0.5 KB under a gate that fails the build**. There was no
   * room left for a feature of any size.
   *
   * What was then added is the mobile navigation's behaviour — Escape, focus management,
   * `inert`, and closing on navigation and on a breakpoint change. It lives in the root
   * layout, so unlike the rooms carousel it is charged to *every* route rather than one.
   *
   * What was deliberately **not** added, and what keeps this number honest: no animation
   * library and no dialog primitive. Radix's dialog alone would have been ~15–20 KB
   * gzipped on every route and would have needed this figure near 165. The scroll
   * entrances across the whole site cost zero bytes — they are CSS scroll-driven
   * animations, not an observer — which is why 150 is enough.
   *
   * The gate still does its job at 150: it is the measured floor plus ~12 KB, so a
   * component kit or a motion library still fails the build, which is the point of §13.
   */
  { label: 'marketing', limitKb: 150, matches: () => true },
];

function budgetFor(route: string): Budget {
  // Ordered: the first match wins and the last entry is the catch-all.
  const found = BUDGETS.find((budget) => budget.matches(route));
  if (found === undefined) throw new Error(`No budget matched route ${route}`);
  return found;
}

type ChunkGroup = { otherChunks?: readonly unknown[] };

type BuildManifest = {
  polyfillFiles?: readonly unknown[];
  rootMainFiles?: readonly unknown[];
  pagesChunkGroupBootstrapParams?: Record<string, ChunkGroup>;
};

function fail(message: string): never {
  console.error(`✗ ${message}`);
  process.exit(1);
}

function readManifest(): BuildManifest {
  const path = join(NEXT_DIR, 'build-manifest.json');

  let raw: unknown;
  try {
    raw = JSON.parse(readFileSync(path, 'utf8'));
  } catch {
    fail(`${path} could not be read. Run this after \`next build\`, not instead of it.`);
  }

  if (typeof raw !== 'object' || raw === null) fail(`${path} is not an object.`);

  // No assertion needed: every field of BuildManifest is optional and read through a
  // guard below, so the narrowed `object` is already enough.
  return raw;
}

const asFileList = (value: readonly unknown[] | undefined): readonly string[] =>
  (value ?? []).filter((entry): entry is string => typeof entry === 'string');

/**
 * `/page` → `/`, `/policies/[slug]/page` → `/policies/[slug]`.
 * The manifest keys are file-ish; the budgets are written in route terms.
 */
function routeNameFor(key: string): string {
  const withoutPage = key.replace(/\/page$/, '');
  return withoutPage === '' ? '/' : withoutPage;
}

/** Gzipped size of one built asset, or 0 when it is not on disk. */
function gzippedBytes(file: string): number {
  try {
    return gzipSync(readFileSync(join(NEXT_DIR, file))).length;
  } catch {
    return 0;
  }
}

const manifest = readManifest();
const groups = manifest.pagesChunkGroupBootstrapParams;

if (groups === undefined || Object.keys(groups).length === 0) {
  fail(
    'build-manifest.json has no "pagesChunkGroupBootstrapParams". The manifest format ' +
      'changed, so nothing was measured — update scripts/check-budget.ts rather than ' +
      'removing this check.',
  );
}

/**
 * Loaded on every route, so counted against every route's first load.
 *
 * `polyfillFiles` is deliberately **excluded**. Next emits that chunk with the
 * `noModule` attribute, so every browser with ES-module support — which is every
 * browser this site targets — skips it. Counting it would add ~39KB of bytes nobody
 * downloads to every route, and a budget that measures bytes nobody fetches is a budget
 * that lies in the direction of making the site look worse than it is.
 */
const globalFiles = asFileList(manifest.rootMainFiles);

const sizeCache = new Map<string, number>();
const sizeOf = (file: string): number => {
  const cached = sizeCache.get(file);
  if (cached !== undefined) return cached;
  const bytes = gzippedBytes(file);
  sizeCache.set(file, bytes);
  return bytes;
};

/** Chunks the browser is told not to fetch. Excluded, as the note above explains. */
const polyfills = new Set(asFileList(manifest.polyfillFiles));

const APP_DIR = join(NEXT_DIR, 'server', 'app');

/**
 * The prerendered document for a route, if there is one.
 *
 * `/` is written as `index.html`; everything else mirrors its path. A dynamic segment has
 * no document of its own, so the first prerendered child stands in for it — every page
 * generated from one template loads the same chunks, which is the thing being measured.
 */
function htmlFor(route: string): string | undefined {
  const direct = route === '/' ? 'index.html' : `${route.slice(1)}.html`;
  if (existsSync(join(APP_DIR, direct))) return direct;

  if (!route.includes('[')) return undefined;

  const parent = route.slice(1, route.lastIndexOf('/'));
  const dir = join(APP_DIR, parent);
  if (!existsSync(dir)) return undefined;

  const sibling = readdirSync(dir).find((entry) => entry.endsWith('.html'));
  return sibling === undefined ? undefined : `${parent}/${sibling}`;
}

/** Every built asset the document references. */
function assetsIn(html: string): readonly string[] {
  const source = readFileSync(join(APP_DIR, html), 'utf8');
  const found = source.matchAll(/static\/[A-Za-z0-9_/.-]*\.(?:js|css)/g);
  return [...new Set([...found].map((match) => match[0]))];
}

const measured = Object.entries(groups)
  .map(([key]) => {
    const route = routeNameFor(key);
    const html = htmlFor(route);

    // A Set because a shared chunk appears in both the global list and the document's
    // own references. "First load" is what a visitor landing here downloads — each byte
    // counted once.
    const files = new Set([...globalFiles, ...(html === undefined ? [] : assetsIn(html))]);

    let jsBytes = 0;
    let cssBytes = 0;

    for (const file of files) {
      if (polyfills.has(file)) continue;
      if (file.endsWith('.js')) jsBytes += sizeOf(file);
      else if (file.endsWith('.css')) cssBytes += sizeOf(file);
    }

    return { route, jsBytes, cssBytes, measured: html !== undefined, budget: budgetFor(route) };
  })
  .sort((a, b) => b.jsBytes - a.jsBytes);

const unmeasured = measured.filter((entry) => !entry.measured);

const failures = measured.filter((entry) => entry.jsBytes / KB > entry.budget.limitKb);

const routeWidth = Math.max(...measured.map((entry) => entry.route.length), 8);
const pad = (value: string, width: number) => value.padEnd(width, ' ');

console.log('\nFirst-load JavaScript, gzipped:\n');
console.log(
  `    ${pad('route', routeWidth)}  ${pad('total', 10)}  ${pad('app', 9)}  ${pad('css', 9)}  budget`,
);

for (const entry of measured) {
  const totalKb = entry.jsBytes / KB;
  const over = totalKb > entry.budget.limitKb;

  // What our own code adds on top of the framework. The number that creeps, and the
  // one a reviewer should look at first.
  const appKb = Math.max(0, totalKb - FRAMEWORK_FLOOR_KB);

  console.log(
    `  ${over ? '✗' : '✓'} ${pad(entry.route, routeWidth)}  ` +
      `${pad(`${totalKb.toFixed(1)} KB`, 10)}  ` +
      `${pad(`+${appKb.toFixed(1)} KB`, 9)}  ` +
      `${pad(`${(entry.cssBytes / KB).toFixed(1)} KB`, 9)}  ` +
      `${String(entry.budget.limitKb)} KB (${entry.budget.label})`,
  );
}

/**
 * The lightest route we actually wrote.
 *
 * Next's own `/_not-found` and `/_global-error` are excluded: they are framework-
 * generated, they load a different chunk set (no stylesheet, for one), and they would
 * drag the observed floor below anything a real page could reach.
 */
const observedFloorKb =
  Math.min(
    ...measured
      .filter((entry) => entry.measured && !entry.route.startsWith('/_'))
      .map((entry) => entry.jsBytes),
  ) / KB;

console.log(
  `\n  Framework floor: ${FRAMEWORK_FLOOR_KB.toFixed(1)} KB declared, ` +
    `${observedFloorKb.toFixed(1)} KB observed (lightest route).` +
    '\n  "app" is what this codebase adds on top of it. See the note in this script for' +
    '\n  why the budgets differ from the build prompt’s §13 figures.',
);

if (Math.abs(observedFloorKb - FRAMEWORK_FLOOR_KB) > 2) {
  console.warn(
    [
      '',
      `⚠ The observed floor (${observedFloorKb.toFixed(1)} KB) has drifted from the declared`,
      `  ${FRAMEWORK_FLOOR_KB.toFixed(1)} KB by more than 2 KB. Usually a framework upgrade.`,
      '  Re-baseline FRAMEWORK_FLOOR_KB deliberately — and check whether the budgets, which',
      '  were agreed as "the floor plus an allowance", still leave the allowance they meant to.',
    ].join('\n'),
  );
}

if (unmeasured.length > 0) {
  console.warn(
    [
      '',
      `⚠ ${String(unmeasured.length)} route(s) have no prerendered HTML and were measured`,
      '  from the shared bootstrap alone, so their own code is not counted:',
      ...unmeasured.map((entry) => `    - ${entry.route}`),
      '',
    ].join('\n'),
  );
}

if (failures.length > 0) {
  console.error(
    [
      '',
      `✗ ${String(failures.length)} route(s) over budget.`,
      '',
      '  Server Components are the default; a client component is a deliberate,',
      '  justified exception (§13). Look for a new "use client" boundary, or a',
      '  library imported for one function.',
      '',
    ].join('\n'),
  );
  process.exit(1);
}

console.log(`\n✓ All ${String(measured.length)} route(s) within budget.\n`);
