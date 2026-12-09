# Conventions for this repository

Written the way `clasicobackend/AGENTS.md` is, so the next person or agent inherits these
rather than re-deriving them. Read [README.md](README.md) first for what the project is
and how to run it.

The authority on the domain is the backend repository, in this order: ADR 11
(`docs/adr/0011-public-guest-booking-surface.md`), the frontend integration guides, then
the Master Requirements record. Where they and your instinct disagree, they win. Where
they are silent, surface the question in the relevant `docs/` file rather than inventing
the answer.

## 1. Where code goes

Flat and obvious. No speculative layers — no `domain/`, `infrastructure/`, `use-cases/`.
A feature is its route, its components and its server functions.

```
src/
  app/          routes, layouts, boundaries, sitemap, robots
  lib/
    api/        the public contract: client, schemas, errors, adapters. SERVER-ONLY
    domain/     money, stay dates, occupancy, policy
    content/    hotel facts, facilities, media registry
  components/
    ui/         primitives — tokens only, no data
    marketing/  page furniture
    booking/    the funnel's parts (phase 2)
  styles/       tokens.css is the single source of visual truth
scripts/        build gates and generators, run directly by Node
docs/           the three deliverables
```

Four structural rules, three of them enforced by tooling:

- **`lib/domain/money.ts` is the only module that divides by 100.** A naira figure
  produced anywhere else is a bug.
- **`lib/domain/stay-dates.ts` is the only module that does calendar arithmetic.** Nothing
  else constructs a `Date` from an API date string, ever. `no-date-parsing.test.ts`
  enforces this by scanning the source against an allowlist; adding to that allowlist is a
  visible, reviewable act, which is the point.
- **Nothing under `components/` imports from `lib/api/adapters/`.** Data arrives as props
  from a server component, or via a server action. oxlint enforces it.
- **Every file under `lib/api/` starts with `import 'server-only'`**, so a client-component
  import fails the build instead of leaking at runtime.

## 2. Promote a component on its second use

A component built for one page stays local to that page until a second page actually asks
for it. Not in anticipation. Each page in phase 1 should need fewer new components than the
one before; that only shows up if they are built in sequence.

## 3. Dependencies

> Install nothing that is not demonstrably necessary.

Before adding anything: can the platform, the framework or an existing dependency do it?
Is it needed by code that exists _today_? Record every production dependency and its
one-line justification in the README. **A dependency added for a feature that is not built
yet is a defect.**

Never add Playwright, Cypress, Selenium or any browser-automation framework. Visual and
interaction testing is the project owner's manual pass, and that is a deliberate decision,
not an omission.

## 4. The API boundary

- Define the public contract here, in `lib/api/contracts.ts`, as Zod schemas with the types
  inferred from them. Keep each shape as narrow as ADR 11 allows: a field you accept is a
  field that will be sent.
- `.optional()`, never `.nullable()` — the backend omits absent keys rather than nulling
  them, and `exactOptionalPropertyTypes` is on, so write
  `...(x === undefined ? {} : { x })` and never `{ x: undefined }`.
- **Open vocabularies parse as `z.string().min(1)` on responses** (`status`,
  `paymentStatus`, `unavailableReason`, `bedType`, amenity `category`), so a value the
  backend ships after this build renders through a fallback instead of blanking the page.
  The `as const` tuples are for **requests**, where an unknown value is a certain `400`.
- Money is `z.number().int()`. Stay dates are a `YYYY-MM-DD` regex. Instants are
  `z.iso.datetime()`. The two date kinds are never interchangeable: **if the field names a
  day it is a date string; if it names a moment it is a timestamp.**
- Never send a price, a rate, a total or a `nights` count. The backend owns all four and
  rejects each with a `400`.
- Branch on the error `code`, never the `message`. Never render the backend's `message`,
  `details`, `path` or `requestId` to a guest.
- Record anything the backend does not provide in `docs/backend-contract-gaps.md` before
  working around it.

## 5. What the public surface may never do

From ADR 11, and not negotiable here:

- Never call a staff route, hold a staff token, or call `POST /payments` or
  `PATCH /reservations/:id/confirm` — in any environment, including development.
- Never confirm a booking in the browser. A success parameter on a return URL is a
  client-supplied claim about money; confirmation comes from the Paystack webhook.
- Never collect an identity document or number, a date of birth, an address, a card number
  or a password. ID is checked in person at check-in.
- Never offer self-service cancellation, a deposit, a part payment or a "pay later".
- Never publish inventory: no room counts, no "only 2 left", no physical room numbers.
- Never publish a check-in time, including by reading the backend's constant.
- Never let an unannounced facility reach the HTML, the sitemap or the structured data.
  Hidden with CSS is not hidden.
- Never reveal which half of a booking lookup was wrong.

## 6. Mobile-first, literally

Write the base styles for a 360–430px viewport and add complexity upward with `min-width`.
Never the reverse; a `max-width` query as the base is a rejection.

- 44×44px minimum touch targets, 8px minimum gap. Use the `tap-target` class.
- The right keyboard every time: `type="email"`, `type="tel"`, `inputmode`, and
  `autocomplete` on every name, email, tel and country field.
- No horizontal scroll at any viewport, including at 200% zoom.
- No hover-only affordance.
- Test on a throttled profile (Slow 4G, 4× CPU) as the default, not as an audit.

## 7. Styling

`styles/tokens.css` is the single source of visual truth. A hard-coded hex, a magic spacing
value or a one-off font size in a component is a defect.

- Components name **semantic** tokens (`--surface`, `--text-muted`, `--accent`), never a
  ramp step.
- **Gold is three tokens with three jobs** and they are not interchangeable: surface fill,
  focus-ring-and-marks, and gold-as-text. The middle one measures 3.38:1 on white and must
  never carry text. Collapsing the split reintroduces a WCAG failure.
- One palette, light-dominant. No dark mode; see the deviations log.
- Motion is 150–250ms, `transform` and `opacity` only, and
  `prefers-reduced-motion: reduce` removes it rather than shortening it.
- **`styles/motion.css` is the only place motion is defined.** Components name a pattern
  (`reveal`, `enter-sequence`, `media-settle`, `media-drift`, `hover-media`, `hover-lift`);
  they do not write `@keyframes`, a Tailwind `animate-*` utility, or an inline transition.
  `styles/motion.test.ts` fails the build on all three. Adding a seventh pattern means
  adding it to that test's list, which is the reviewable act the guard depends on.
  The one documented exception to the 150–250ms rule is `media-settle` at 900ms: a quarter
  of a second of scale on a full-bleed photograph reads as a glitch, not a settle.
- **A scroll-driven animation ignores its duration**, so the global reduced-motion rule in
  `globals.css` does _not_ disable one. Every `animation-timeline` pattern is gated on
  `prefers-reduced-motion: no-preference` **and** named in the explicit `reduce` block.
  This is the easiest accessibility regression in the codebase to introduce by accident.
- **Never animate the LCP element's opacity.** Chrome does not count an element at
  `opacity: 0` as painted, and Lighthouse CI fails above 2000ms LCP. The hero image scales
  and never fades; its text is what fades.
- Never `outline: none` without an equal or better replacement. The global
  `:focus-visible` rule is that replacement; do not override it per component.

## 8. Accessibility floors are floors

WCAG 2.2 AA minimum. 4.5:1 body text, 3:1 large text and UI boundaries. One `<h1>` per
page, headings in order, real `<label>`s, errors tied by `aria-describedby` and never
signalled by colour alone, `lang="en-NG"`, a reachable skip link, full keyboard
operability.

Automated checks catch perhaps half of this. Keyboard-test the funnel by hand before
calling it done.

## 9. Content

- **Never type a rate into a component.** Every price renders from data; an unpriced
  catalogue degrades to "rates are confirmed with the hotel".
- Policy strings live in `lib/domain/policy.ts` with a `confirmed` flag. Unconfirmed
  wording is gated off in production.
- Every image the site owns goes through `lib/content/media.ts` with `isPlaceholder`.
- Brand facts — the hotel name, the facility names, the address, the phone numbers — are
  management's and are not rewritten. "Santiago Bernabeau" is their spelling; it is flagged
  for confirmation, not corrected.
- After changing any content registry, run `npm run content:pending` and commit the result.
  CI fails if it is stale.

## 10. Commands

```
npm run dev / build / start
npm run typecheck | lint | lint:fix | format | format:check
npm run test | test:watch | test:cov
npm run budget            # first-load JS per route
npm run content:pending   # regenerate the pending-content report
npm run check             # the whole sequence, exactly as CI runs it
```

**Never claim a check passed without running it.**

## 11. Commits

Conventional commits, scoped: `feat(booking):`, `fix(domain):`, `docs:`, `chore:`. Say in
the body _why_, not what the diff already shows.

## 12. Common mistakes in this codebase

1. `new Date(someApiDateString)`. Use `lib/domain/stay-dates.ts`.
2. Computing `nights` and displaying your figure instead of the server's.
3. Treating `409 ROOM_UNAVAILABLE` as a crash. It is a normal Tuesday: nothing was
   written, retrying is safe, and the guest needs fresh options and a calm message.
4. Treating an availability result as a hold. It is not one.
5. Dividing by 100 outside `money.ts`, or hard-coding `₦`.
6. Adding a `"use client"` boundary without checking the budget afterwards.
7. Reading `process.env` outside `lib/env.ts`.
8. Rendering `FACILITIES` instead of `publicFacilities()`.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
