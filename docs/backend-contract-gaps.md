# Backend contract gaps

**For the backend team.** This is a first-class deliverable, not a scratch note (build
prompt §5).

The public website is built against a contract that **does not exist yet**. A grep for
`@Public()` across `clasicobackend/src` returns exactly four routes — `GET /health`,
`GET /health/readiness`, `POST /auth/login`, `/auth/refresh` and `/auth/logout`. Every
other route requires a staff access token and a role.

So this site defines the public contract itself, in `src/lib/api/contracts.ts`, puts every
call behind one adapter interface, and ships a `fixture` implementation as the default.
Nothing here touches the staff API — not in production, not in development, not through a
server-only environment variable. ADR 11 refuses to widen the staff DTOs to the public
because `ReservationResponseDto` carries `internalNotes`, `createdById`, the per-room
pricing breakdown, the allocated room numbers and the guest's email and telephone number,
and a website wired to them temporarily is a website that ships that way.

**What we need, and the shape we assumed.** Where our guess is wrong, the `http` adapter
will fail with a named field in one log line rather than an `any` spreading through the
page tree — that is deliberate, and it is why the schemas exist before the endpoints do.

---

## 1. Endpoints

We assumed these paths under the existing `/api/v1` prefix. The names are a suggestion;
the shapes are the requirement.

| Method | Path                            | Returns                                            |
| ------ | ------------------------------- | -------------------------------------------------- |
| `GET`  | `/public/room-categories`       | `{ data, meta }`, active categories only, narrowed |
| `GET`  | `/public/room-categories/:slug` | one category, or `404`                             |
| `GET`  | `/public/availability`          | the availability answer below                      |
| `POST` | `/public/bookings`              | a `pending`/`unpaid` booking plus a payment URL    |
| `GET`  | `/public/bookings/lookup`       | one booking summary, or an indistinguishable `404` |

The exact narrowed field lists are in `src/lib/api/contracts.ts`, which is the
machine-readable version of this document.

## 2. `holdExpiresAt` on booking creation — **required**

Creating a public booking must return a stored expiry for the hold it places on the rooms.

Without it the guest cannot be told how long they have, and a checkout that silently
expires is the worst version of this flow: the room is gone, the page still says it is
theirs, and the failure arrives after they have entered their details.

ADR 11 §5 already prefers this mechanism — "a short-lived `pending` hold with a stored
expiry, enforced where the room-nights are read and claimed rather than by a background
job: an expired hold is ignored by availability and released by the next write that
contends for it" — and defers the window length to the Payments ADR because it depends on
how long a Paystack checkout session lives. We have no view on the length. We need the
field, as an ISO-8601 instant.

Note the consequence of lazy expiry, which we have built for: an expired hold may still
exist as a `pending` row, so a countdown in the browser is a display convenience and the
server stays authoritative.

## 3. `authorizationUrl` returned from booking creation — **required**

The booking-creation response must carry the Paystack hosted-checkout URL to redirect to.

The browser must never construct a payment URL, and **no Paystack key, public or secret,
may exist in this codebase** (§15, §17). If the site has to build the checkout URL itself
it needs a key, and that is the wrong answer. Return the URL the backend already has.

## 4. Lookup takes reference **and** surname, evaluated together

`GET /public/bookings/lookup?reference=…&surname=…`

ADR 11 §3 is explicit, and we have built the UI to match:

- Both fields are required.
- They are evaluated **together in the write filter**, never read-then-compared.
- One **indistinguishable `404`** whichever half is wrong. Our UI renders a single
  "we couldn't find a booking with those details" message for every failure and has no
  branch that could reveal which field was wrong — a test asserts both cases render
  identical output.
- The per-IP throttle stays on it.

A reference alone is a bearer token with no expiry, printed on folios and emailed in
clear. It is not a secret and must not be sufficient on its own.

## 5. Availability must not report inventory

**No `availableRooms`, no room counts, no room numbers, nothing from `rooms`.**

The existing staff endpoint `GET /reservations/availability` returns
`availableRooms: number` per category. ADR 11 §8 forbids that publicly: "a public endpoint
that reports inventory counts hands a competitor the hotel's occupancy every morning."

`isAvailable: boolean` plus `unavailableReason` is the whole public answer. We have stated
this here so that nobody adds a count later for convenience — and our schema strips the
field even if it appears, with a test proving it.

`unavailableReason` matters and should be kept: `fully_booked` and `occupancy_exceeded`
need different answers from the UI (other dates versus a larger room), and the server's
single error code cannot distinguish them.

Also required: the server's own `nights`. We never compute it for display — an off-by-one
on a half-open interval is the classic mistake in this domain.

## 6. A property-facilities endpoint, with a visibility concept

`amenities` is a catalogue of **room features**: name, slug, description, icon, category,
`active`/`inactive`. It has no operating hours, no photographs, and no way to express
"exists but not yet announced".

Management requires the four planned facilities — the Swimming Pool, the Pool Bar, the
Pent Bar and Bukka Clasico — to exist in the backend and stay hidden from the public site.
`inactive` cannot express that: it means "withdrawn from use", and a facility deactivated
for one reason would be published for the other.

Until this exists, facilities are local content in `src/lib/content/facilities.ts` with
our own `visibility: 'public' | 'unannounced'`. When the module arrives it needs a
visibility concept **distinct from `active`/`inactive`**, plus hours and images.

## 7. Somewhere for a contact enquiry to go

`/contact` now carries an enquiry form. There is **no endpoint to submit it to**, so it
does not submit: it composes the message and hands it to the guest's own email client,
addressed and filled in. Nothing is stored, logged or transmitted to this server.

That is a deliberate stopgap, not a design. It costs the hotel a step — the guest has to
press send in their own mail app — and it loses anyone whose device has no mail client
configured, which on a phone is more people than you would like.

What would replace it: `POST /public/enquiries` taking `{ name, email, phone?, reason,
message }` and doing whatever the hotel wants with it (an email to the desk, a WhatsApp
alert, a row in a table). It needs the same per-IP throttle as the rest of the public
surface, and it must not accept — or store — anything beyond those five fields.

Until then, note what the form deliberately does **not** collect, because it is the same
list ADR 11 already forbids: no identity document or number, no date of birth, no postal
address, no card details.

## 8. A signed cache-invalidation webhook

The backend rate-limits 100 requests per 60 seconds **per client IP**, and because this
site calls through its own server, every visitor shares the deployment's budget. That
makes server-side caching of the catalogue mandatory rather than an optimisation.

Which means a rate or gallery change otherwise waits out a TTL. We have built the route
(`/api/revalidate`) and the `REVALIDATE_SECRET` configuration for a signed webhook; we
need something to call it. Our cache tags are `room-categories` and
`room-category:<slug>`.

---

## Defects found in the brief and the existing contract

Recorded here rather than silently patched.

### `'departed'` is not a real reservation status

§8 of the build prompt sketches `PublicBookingSummary.status` as
`'pending' | 'confirmed' | 'cancelled' | 'no_show' | 'departed'`.

No such value exists. `clasicobackend/src/modules/reservations/reservation.schema.ts`
defines `pending | confirmed | checked_in | checked_out | cancelled | no_show`. We have
followed the backend. Our schema parses `status` as an open string so that a value added
later renders through a fallback rather than blanking the page, but nothing in the UI
branches on `departed`.

### The active flag is `status`, not `isActive`

Room categories and amenities both carry `status: 'active' | 'inactive'`. §8's sketch
implies an `isActive` boolean. Worth knowing before anyone writes a public DTO from the
sketch.

### Amenity icons are Iconify names — **resolved: use Iconify**

`icon` values look like `"mdi:wifi"`.

**Decided (project owner):** add an Iconify dependency when the time is right — that is,
when a page first renders an amenity icon, which is sub-phase 1.1 at the earliest. Not
before: a dependency added ahead of the code that needs it is a defect (§16.1).

So the field stays as it is, our schema carries the string through untouched, and nothing
renders it yet. The backend needs to do nothing here.

One thing to keep in mind when it is added: Iconify's default runtime fetches icon data
from its public API at request time, which this site's CSP forbids and which would put a
third party in the render path for a room page. Use the offline route — the icon sets
installed as a package and the handful of names actually used bundled at build time.

### `GET /amenities` is admin-only — **resolved: never called**

The room-categories integration guide suggests fetching `/api/v1/amenities` once and
joining client-side. That route is `@Roles(Role.Admin)` with no route widening it, so it
is unavailable to any other staff role, let alone the public.

**Confirmed (project owner):** the public website never calls the amenities endpoint at
any point. Room categories are returned with their amenities embedded.

That is what our contract already assumes, and it is the better arrangement anyway — one
request instead of two, and no client-side join against a rate limit every visitor shares.
Two consequences for the public endpoint, which differ from the staff API and so are worth
stating:

1. **Embed `amenities` on list rows, not only on the detail route.** The staff API returns
   `amenities?[]` on `GET /room-categories/:id` and omits it from list rows. The public
   catalogue page shows amenities on each card, so `GET /public/room-categories` must
   include them too. Our schema requires the field on every category.
2. **No amenity `description` is needed.** The embedded staff shape omits it, and that is
   fine: amenities render as a labelled chip with an icon, so `name`, `slug`, `category`
   and `icon` are sufficient. This closes the question we raised — do not add
   `description` on our account.

### `slug` changes when a name changes

Category slugs are derived from the name, so renaming a category changes its public URL.
We address categories by `slug` in the URL because that is what a guest and a search
engine want, but a rename will break inbound links and any index. A redirect strategy, or
a stable slug, is worth deciding before launch.

---

## What this site will never call

Stated so it is on the record, and so nobody offers us a shortcut:

- `PATCH /reservations/:id/confirm` — staff-only, and after a payment it returns
  `422 RESERVATION_TRANSITION_INVALID`. A public booking is confirmed by the Paystack
  webhook, inside the transaction that records the payment, and **never** by the browser
  returning from checkout with a success parameter.
- `POST /payments` — front-desk only, and `paystack` as a method is explicitly refused
  there with `PAYMENT_METHOD_NOT_RECORDABLE`, because the online channel records itself.
- Any staff route, with any credential, in any environment.
- Anything that would make the system send a notification by being called.
