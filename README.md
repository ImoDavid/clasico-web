# clasico-web

The public marketing and booking website for **El Clasico Hotel and Suites**, No. 14 Dove
School Road, Osongoma Estate, Uyo, Akwa Ibom State.

The site has two jobs, in this order: take a booking, and make the hotel look like
somewhere worth staying. There is no third job — no blog, no loyalty programme, no guest
accounts, no dashboard.

**Status: home, rooms and room detail are built.** The shell is typed, tested, budgeted
and accessible, and it deploys. `/`, `/rooms` and `/rooms/[slug]` are real pages; the
remaining marketing pages and the booking funnel are still deliberate stubs, so the whole
information architecture can be reviewed by walking the site.

Application JavaScript is two components: the rooms carousel on the home page, and the
mobile navigation's behaviour in the shell — 1.1 KB, charged to every route because the
header is in the root layout. Both are enhancements over markup that already works without
them. Everything else is server-rendered, and the site's motion is CSS: the scroll
entrances cost no JavaScript at all.

## Running it

Node 24 is required (`.nvmrc` matches the backend's).

```bash
nvm use
npm install
cp .env.example .env.local
npm run dev            # http://localhost:3001
```

Port 3001 is deliberate: the backend runs on 3000.

```bash
npm run check           # typecheck → lint → format:check → test → build. CI runs this.
npm run test:watch
npm run content:pending # regenerate docs/content-pending.md after a content change
```

## Architecture, in a paragraph

The browser talks only to Next.js, and Next.js talks to the hotel API. Next is a
backend-for-frontend, not a client: the backend's CORS allowlist denies by default and
must not be opened to the world, no API base URL or error shape reaches the client bundle,
catalogue responses are cached and narrowed once server-side instead of once per visitor,
and the one place money is discussed is server-only code in a single directory. Pages are
Server Components by default; a client component is a deliberate, justified exception.
Funnel state lives in the URL, so there is no client state library.

**The backend has no public surface yet.** Every call goes through one adapter interface
(`src/lib/api/adapters/`) with two implementations — `fixture` and `http` — chosen by
`HOTEL_API_ADAPTER`. The fixture adapter is the default and the only one that works today.
Every HTTP response is validated by a Zod schema at the boundary, so when the real
endpoints arrive a mismatch is a named field in one log line rather than an `any` spreading
through the page tree. See [docs/backend-contract-gaps.md](docs/backend-contract-gaps.md).

### The rules that matter

Four conventions break naive clients of this API, and all four are enforced in one place
each:

- **Money is an integer number of kobo.** `src/lib/domain/money.ts` is the only module
  that divides by 100. The currency is read from the payload; `₦` is never hard-coded.
- **Stay dates are `YYYY-MM-DD` calendar strings in `Africa/Lagos`.**
  `src/lib/domain/stay-dates.ts` is the only module doing calendar arithmetic, and nothing
  anywhere passes an API date string to `new Date()` — a test enforces that by scanning
  the source. `createdAt` and `holdExpiresAt` _are_ instants and are fine.
- **A stay is the half-open interval `[checkIn, checkOut)`.** 24th → 27th is three nights.
  `nights` is never computed for display; the server's figure is used.
- **Branch on the error `code`, never the `message`.** `src/lib/api/errors.ts` maps each
  code to guest-facing copy of our own. The backend's `message`, `details`, `path` and
  `requestId` are never rendered to a guest.

And one that is easy to get wrong: **a booking is confirmed by the Paystack webhook, never
by the browser returning from checkout with a success parameter.** An availability result
is not a hold, and `409 ROOM_UNAVAILABLE` is a normal outcome, not a crash.

## Configuration

Every variable is documented in [.env.example](.env.example). Read in exactly one module,
`src/lib/env.ts`, parsed once and validated at server startup via `src/instrumentation.ts`
so a misconfiguration fails at boot rather than inside a guest's first booking.

No secret belongs in a `NEXT_PUBLIC_*` variable. There is no Paystack key here, public or
secret — the backend owns that integration and returns an `authorizationUrl` to redirect
to.

### Fixture scenarios

The fixture adapter serves one of seven datasets, selected by `HOTEL_FIXTURE_SCENARIO`.
There is no browser-automation suite in this project — visual and interaction testing is a
manual pass — so these exist to make that pass cheap: every state is reachable from a URL
rather than by completing the five steps before it.

```bash
HOTEL_FIXTURE_SCENARIO=unpriced npm run dev
```

**Set it for the build, not the server, when checking a production build.** Marketing
routes are statically generated, so the scenario is baked in at build time — setting it on
`next start` changes nothing that has already been rendered:

```bash
HOTEL_FIXTURE_SCENARIO=unpriced npm run build && HOTEL_FIXTURE_SCENARIO=unpriced npm start
```

In `npm run dev` the variable applies per request, so the first form is all you need.

| Scenario            | What you see                                                                             |
| ------------------- | ---------------------------------------------------------------------------------------- |
| `default`           | A normal, bookable catalogue                                                             |
| `unpriced`          | Categories with no confirmed rate — the "rates are confirmed with the hotel" degradation |
| `empty`             | No categories at all                                                                     |
| `fully-booked`      | Every category unavailable for the requested dates                                       |
| `occupancy-blocked` | Categories that exist but cannot hold the requested party                                |
| `hold-lapsed`       | A booking whose payment hold has already expired                                         |
| `payment-pending`   | A booking still awaiting the Paystack webhook                                            |

A banner on every page says the data is not the hotel's. It disappears on its own when
`HOTEL_API_ADAPTER` becomes `http`.

## Content that does not exist yet

Most of the hotel's content is not confirmed. The failure mode this repository guards
against is a beautiful site full of invented facts nobody can find later, so:

- **No rate is ever typed into a component.** Every price renders from data, and an
  unpriced catalogue degrades to an honest "rates are confirmed with the hotel".
- **No check-in time appears anywhere.** The backend carries
  `HOTEL_CHECK_IN_TIME = '12:00'` and this site never reads it: management has not
  established a check-in time, and publishing that value would make it the hotel's policy.
  Check-out at 12:00 noon _is_ confirmed and is published.
- **The four unannounced facilities** — Swimming Pool, Pool Bar, Pent Bar, Bukka Clasico —
  are filtered out in the server component, so they appear in no HTML, no sitemap and no
  structured data. A test asserts that by name.
- **Placeholder images are registered** with `isPlaceholder: true`, and a production build
  fails while one is reachable unless `ALLOW_PLACEHOLDER_MEDIA=true` is set deliberately.
- **Unconfirmed policy wording** is gated behind `SHOW_UNCONFIRMED_POLICY_COPY`, off in
  production, so it is absent from the HTML rather than hidden in it.

The full list for management is [docs/content-pending.md](docs/content-pending.md), which
is generated from the code and must not be hand-edited.

## Testing

Vitest and Testing Library, against the fixture adapter. **There is no Playwright,
Cypress or other browser automation, and none is to be added** — visual, layout,
interaction and device testing is done by hand in a real browser by the project owner.

What the suite covers is the logic that costs money and the structure a DOM can prove:
kobo rounding, the half-open stay interval and Lagos midnight, all three occupancy limits,
every schema accepting a good payload and rejecting a plausible-but-wrong one, every error
code mapping to guest copy, the facility-visibility filter, the placeholder build gate, and
the accessible structure of the shell.

What it cannot cover — real contrast, real focus visibility, real touch targets, real
behaviour on a throttled mid-range Android, and whether the thing looks good — is the
manual pass. Say plainly in a PR which of the two you have done.

## Performance budgets

Enforced on every build, not audited later. `scripts/check-budget.ts` measures first-load
JavaScript per route (gzipped) from the prerendered HTML — what a visitor landing on that
route actually downloads — and fails the build when a route goes over. Lighthouse CI
asserts LCP, CLS and the category scores on a throttled mobile profile.

The byte budgets differ from the build prompt's §13 figures, with the owner's approval and
measurements, because React plus the Next App Router runtime is ~130.5 KB gzipped before
any of our code exists. The reasoning is in
[docs/design-deviations.md](docs/design-deviations.md). The report prints
app-attributable JS alongside the total, which is the number this codebase controls.

**The measured framework floor is 137.5 KB, not the 130.5 KB first recorded.** The earlier
figure came from a manifest-based measurement that counted only the shared bootstrap and
reported every route as identical; it could not see a route's own chunks.

**The marketing ceiling is 150 KB, re-baselined from 145 KB** with the owner's approval and
the measurements recorded in [docs/design-deviations.md](docs/design-deviations.md). The
correction above had already spent the headroom retroactively: `/contact` measured 144.5 KB
against a 145 KB gate that fails the build, so there was no room for a feature of any size.
Today the heaviest route is `/contact` at 145.5 KB. The figure stays meaningful because it
is the floor plus ~12 KB — a component kit or a motion library still fails the build.

**INP is not measured.** It is a field metric and cannot be measured in a lab; Lighthouse
proxies it with Total Blocking Time, and that is what CI asserts.

## Dependencies

Install nothing that is not demonstrably necessary. A dependency added for a feature that
is not built yet is a defect.

**Production:**

| Package                      | Why                                                                                               |
| ---------------------------- | ------------------------------------------------------------------------------------------------- |
| `next`, `react`, `react-dom` | The framework and its runtime                                                                     |
| `zod`                        | Validates every API response at the boundary — the one dependency that earns its place unarguably |
| `server-only`                | Makes a client-component import of `src/lib/api/` a build error instead of a runtime leak         |

That is the whole list. Deliberately **not** installed: a state library, a data-fetching
library (Server Components and `fetch` caching cover it), a component kit, a date library
(`Intl` plus ~60 lines; a `Date`-based library is actively dangerous with these calendar
dates), an icon set (the shell uses four inline SVGs; **Iconify** is the chosen set for
when one is needed, since the backend's amenity icons are Iconify names — added at
sub-phase 1.1 at the earliest, and using its offline route rather than its request-time
API, which this site's CSP forbids), an animation library, an analytics
or tag-manager script, and any browser-automation framework.

Radix UI is still not installed. The mobile navigation is a full-screen overlay built on a
native `<details>` disclosure — so it opens and every link works before JavaScript loads —
with ~1.1 KB of our own code adding Escape, focus management and an `inert` background.
Radix's dialog would have been ~15–20 KB gzipped on **every** route for behaviour the
platform now provides; the reasoning is in the deviations log. It goes in with the first
real dialog or accordion that genuinely needs one.

**Motion is CSS, not a library.** `src/styles/motion.css` holds the whole system — six
patterns plus the navigation's — and scroll entrances use CSS scroll-driven animations
(`animation-timeline: view()`) rather than an `IntersectionObserver`, which is why
`/about`, `/facilities` and `/rooms/[slug]` still ship no application JavaScript. Firefox
has not shipped scroll timelines, so those sections render plainly there; the hidden start
state is inside an `@supports` guard precisely so that degrades to static rather than
blank. `src/styles/motion.test.ts` fails the build if a component animates outside the
system, or if a pattern is not switched off under `prefers-reduced-motion`.

## Documents

| Document                                                       | For whom                                                                   |
| -------------------------------------------------------------- | -------------------------------------------------------------------------- |
| [docs/backend-contract-gaps.md](docs/backend-contract-gaps.md) | The backend team — endpoints and fields this site needs, and defects found |
| [docs/content-pending.md](docs/content-pending.md)             | Management — every fact and asset still outstanding. Generated             |
| [docs/design-deviations.md](docs/design-deviations.md)         | The Hotel Manager — design decisions and departures, with reasoning        |
| [AGENTS.md](AGENTS.md)                                         | The next person or agent working here                                      |

The domain authority, in order, lives in the backend repository: ADR 11
(`docs/adr/0011-public-guest-booking-surface.md`), the frontend integration guides, and
the Master Requirements record.
