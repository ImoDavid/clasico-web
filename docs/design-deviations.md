# Design deviations

**For the Hotel Manager.** The approver does not read code, so every entry says what
changed, why, and whether it can be undone.

Build prompt §3 makes a Figma file a reference and not an authority, and makes improving
on it a standing instruction rather than a liberty. This log is what makes that
reviewable: one entry per meaningful departure.

The log has three parts. The **first** records design decisions taken before any design was
shared — phase 0 was built without one, so those entries give the reasoning rather than a
departure. The **second**, from "The Accommodations & Rates Figma draft" onwards, records
genuine departures from the draft supplied for the rooms-and-rates page. The **third**,
from "The home page" onwards, records the decisions taken when the home page was rebuilt.

Judged, in order, against §3's tests: does it convert, is it faster on a mid-range Android
on mobile data, is it more accessible, is it more honest, is it more coherent, does it hold
the brand.

---

## One palette, light-dominant, with deliberate black sections

**Figma:** n/a — no file shared.
**Shipped:** Off-white page surfaces with near-black ink and gold as an accent, plus
full-black sections for the hero, calls to action and the footer. No dark mode, and no
`prefers-color-scheme` switching.

**Why:** §12.1 demands an explicit decision and warns that half-done dark mode is worse
than none. A single palette is one set of contrast pairs to verify rather than two, which
is the difference between accessibility being checked and being claimed. Light surfaces
also read better for the long-form policy pages, and are kinder to photography that does
not exist yet — the black sections are what keep the brand reading as black-and-gold
without doubling the work.

**Reversible:** yes. Every colour is a semantic token in one file
(`src/styles/tokens.css`); adding a dark set means adding a second block there, not
touching components.

---

## Gold is split into three tokens with three separate jobs

**Figma:** n/a.
**Shipped:** `--gold-400` for surfaces to sit text **on**, `--gold-500` for the focus ring
and non-text brand marks only, and `--gold-600` for gold **as text**. A component may not
pick a gold; it names a semantic token.

**Why:** this is the specific trap §12.4 names — "gold on white usually fails". Measured:
the reference gold carries only **3.38:1** against white, which clears the 3:1 floor for a
focus ring or a rule but fails the 4.5:1 floor for body text. Using one gold for both is
how gold palettes end up shipping unreadable text. The darker gold measures **4.82:1** on
white and the surface gold **7.97:1** against the ink that sits on it.

These are the same values already proven in the staff admin UI, so the two products stay
visually consistent and the contrast work was not re-derived.

**Reversible:** yes, but the split should not be collapsed — doing so reintroduces a
WCAG failure.

---

## The mobile menu is a plain disclosure, not a scripted modal

**Figma:** n/a.
**Shipped:** the navigation collapses into a native `<details>` panel on narrow
viewports. **"Book now" stays outside it**, in the header bar, at every width.

**Why:** it works before JavaScript has loaded, which on Uyo mobile data is the common
case rather than an edge case; it is keyboard-operable and announced correctly by browsers
with no code of ours; and because it is not modal it needs no focus trap and no focus
restoration, which are the two things hand-built menus get wrong. It also let us ship
phase 0 with no UI component dependency at all.

Keeping "Book now" out of the menu is a conversion decision: booking is the only revenue
path on the site, so it should never be behind a tap.

**Reversible:** yes. If a design calls for an overlay menu, the Radix dialog primitive
goes in at that point.

---

## Placeholder images are drawn panels, not stock photography

**Figma:** n/a.
**Shipped:** where a photograph is missing, a visibly provisional gold-on-black panel
reading "Placeholder", registered in `src/lib/content/media.ts` with `isPlaceholder: true`.
A production build **fails** while any of them is registered unless
`ALLOW_PLACEHOLDER_MEDIA=true` is set deliberately.

**Why:** management authorised temporary demo photographs, and the honest reading of that
is a stand-in that cannot be mistaken for the property. A stock photograph of another
hotel is a claim about this one, and the failure mode §11.2 describes — a demo photo
becoming the hotel's homepage for a year because nobody could find it again — is prevented
by the build gate, not by good intentions. The panels also weigh almost nothing, which
helps the page budget.

**Reversible:** yes, and the intention is that it is reversed. Replacing a placeholder is
one entry in one registry.

---

## First-load JavaScript budgets re-baselined to the framework floor

**Figma:** n/a — this is a deviation from the build prompt's §13, not from a design.
**Figures in §13:** ≤100 KB gzipped first-load JS for marketing routes, ≤140 KB for the
booking funnel.
**Shipped:** ≤145 KB marketing, ≤175 KB funnel, enforced on every build.

**Why:** the numbers in §13 are not reachable with the stack §6.2 mandates. React 19 plus
the Next.js 16 App Router client runtime is **130.5 KB gzipped on every route before a
single line of our own code exists**. Measured both ways — the Turbopack and webpack
builders agree within 5 KB — and after excluding the ~39 KB polyfill bundle, which carries
the `noModule` attribute and is therefore never downloaded by any browser this site
targets.

So the marketing budget was unreachable by 30 KB on an empty page, and the funnel's 140 KB
left about 9 KB for a date picker, a price summary and form state.

The budgets above are that measured floor plus a real allowance for our own code, so the
gate still does its job: it fails the build when a page gets heavy. To keep that honest the
report prints **app-attributable** JavaScript alongside the total — the figure this
codebase actually controls, and the one that creeps. Today every route reports `+0.0 KB`.

The rest of §13 is unchanged and still enforced: LCP, CLS and the Lighthouse scores are
asserted on a throttled mobile profile, and because the pages are server-rendered those
user-facing metrics are not in the same difficulty as the byte budget.

**Approved by:** the project owner, in session, after being shown the measurements.
**Reversible:** the numbers are two constants in `scripts/check-budget.ts`. Reaching
§13's original figures would mean changing framework, which §6.2 reserves as a decision to
be raised rather than taken.

---

## The home page is deliberately thin in phase 0

**Figma:** n/a.
**Shipped:** a hero, the six publishable facilities, and the address. No search widget, no
featured rooms, no gallery.

**Why:** §18 puts the real home page at sub-phase **1.3** and calls it "assembly, not
invention" — it is meant to reuse the room card from 1.2 and the search widget from the
funnel's entry points. Building those here would be building 1.1 and 1.2 out of order and
would invent components the later pages then have to live with.

What this page does carry is only facts management has confirmed: the hotel's own
description of itself, the six approved facility names and descriptions, the address and
the phone numbers. No rate, no check-in time, no star rating.

**Reversible:** n/a — it is scheduled work, not a decision.

---

# The "Accommodations & Rates" Figma draft

The first design input this project has had: two screens of a rooms-and-rates page. §3
makes it a reference and a starting point, **not** the source of truth, with a standing
instruction to improve on it.

Much of it is good and has been kept — the editorial hero, the prominent search as the
funnel's entry, the alternating card rhythm, a "why stay here" section, a group enquiry
band. The entries below are the departures, each with its reason.

The draft describes `/rooms`, which is sub-phase **1.2**. Sub-phase **1.1**, the room
detail page, was built first because §18 fixes that order; the draft settled the shared
vocabulary it uses.

## The live inventory calendar is removed

**Draft:** two month calendars side by side, every day showing a per-night price, with
days marked "Fully Booked" and a legend for peak-season rates.
**Shipped:** nothing of the kind. Availability will be answered for the dates a guest
actually searches — which rooms can take that stay, and when one cannot, whether the dates
are full or the room is too small, each with the fix offered.

**Why:** ADR 11 is explicit that the public surface may not report inventory — _"a public
endpoint that reports inventory counts hands a competitor the hotel's occupancy every
morning."_ A two-month day-by-day occupancy map is the most complete version of that leak
available: anyone could read the hotel's forward bookings every morning without making an
enquiry.

The per-day prices compound it. Management has supplied no rates at all, and whether rates
vary by season is listed as not yet confirmed — so every figure in that calendar would have
been invented.

**Reversible:** no, and it should not be. This is a constraint from the architecture
record, not a design preference.

## Nothing names a swimming pool

**Draft:** "Heated Lap Pool & Garden Cabanas" used both as a room name and as a headline
feature; "Wellness & Pool Access" in the hero; "Valet & Pool EV Charging" among the
features.
**Shipped:** none of these appear anywhere.

**Why:** the Swimming Pool and the Pool Bar are two of the four facilities management
instructed us to keep hidden from the public site until they are ready to announce them.
A facility that is not announced cannot appear in the page, and hiding it with styling is
not hiding it — a test asserts the four names appear in no rendered output.

**Reversible:** yes, the moment management says the word. One flag per facility.

## Invented facilities and promises are removed

**Draft:** "Gigabit Fibre Infrastructure", "Private Cinema & Media Suite", "Valet & Pool EV
Charging", "Best Rate Guarantee", "Bespoke Concierge 24/7", "Priority Booking Enabled",
"Twelve curated luxury rooms and master suites".
**Shipped:** none of them. The pages name the six facilities the hotel actually has, and
make no commercial promise management has not made.

**Why:** these are facts about a business, and the hotel would be held to them. "Best Rate
Guarantee" is a commercial and arguably legal commitment. "Twelve rooms" is both an
invented number and a statement about inventory, and room categories and counts are still
pending from management.

**Reversible:** yes — each becomes true the moment management confirms it.

## The newsletter signup is removed

**Draft:** an email capture field in the footer.
**Shipped:** nothing. The footer offers the telephone, the address and the policies.

**Why:** it collects personal data with no consent mechanism, no privacy basis stated and
nowhere for the data to go. Nigeria's NDPA is a live obligation and "we added it because
the template had one" is not a defence. It is also outside the two jobs this site has.

**Reversible:** yes, once there is a consent mechanism, a destination for the addresses and
an instruction from management.

## Stock resort photography is replaced by visible placeholders

**Draft:** palm trees and a lit infinity pool at dusk.
**Shipped:** the provisional placeholder panels, and layouts built to hold up without
strong imagery.

**Why:** those are photographs of somewhere else, and published on this site they would be
a claim about this hotel. One of them is a pool. §11.2's test is that when real
photography arrives the design should get _better_, not finally become possible.

**Reversible:** yes, and intended to be. Replacing a placeholder is one entry in one
registry.

## The identity is put back

**Draft:** "Sanctuary by refinement", "restorative tranquility and effortless elegance" —
a generic minimal-luxury template that could be any hotel anywhere.
**Shipped:** the same restraint and the same black-and-gold palette, but the hotel's own
character carried in the copy: the bars named as what they are, the facilities framed
around arriving late after a match, the games treated as a real reason to stay.

**Why:** §3.6 names this exact failure — "a sports-themed hotel in Uyo with a black and
gold palette, not a generic minimal-luxury template… lean into the theme with craft, not
with club crests you have no licence to use." The hotel's own description of itself leads
with the Real Madrid–Barcelona rivalry. A draft that mentions none of it is describing a
different business.

No club crests, names or marks are used anywhere — the hotel has no licence for them.

**Reversible:** yes; it is copy and structure, not a rebuild.

## The room gallery is a grid, not a carousel

**Draft:** a wide hero image per room.
**Shipped:** a primary image with the remaining photographs beneath it — a scroll-snap row
on a phone, a grid on wider screens.

**Why:** a carousel hides most of what it holds, needs JavaScript, a keyboard contract and
focus management, and would show fewer photographs at once than a grid does. Avoiding it
keeps the whole room page server-rendered: **the page ships no application JavaScript at
all**, which the budget report confirms at +0.0 KB.

**Reversible:** yes, if a room ever has enough photographs to justify one.

## The rate has a designed "no rate" state

**Draft:** every room shows a price.
**Shipped:** rooms show a price when there is one. When there is not — which is every room
today — the page says the rate is confirmed directly with the hotel and offers both
telephone numbers as one tap.

**Why:** management has supplied no rates. A dash reads as a broken page and an invented
figure is worse: §11.5 calls a plausible-looking placeholder rate "the worst possible
placeholder". The call-to-action changes wording to match, because "Book now" implies a
price the page has not been able to show.

**Reversible:** n/a — the priced state is already built and takes over the moment real
rates arrive.

## The search bar is a form, not a filter

**Draft:** a bar across the page with Check In, Check Out, Guests ("2 Guests, Double") and
Sort By ("Recommended"), filtering the list below it.
**Shipped:** the same bar, as a plain form that takes you to the booking search. The
catalogue below it always shows every room.

**Why:** filtering the catalogue by party size would mislead. A room's occupancy limit is
per room, not per party — so a family of four, looking at a hotel whose largest room sleeps
four, would be told "no rooms match" when two rooms would house them comfortably. They
would conclude the hotel is too small and leave. Instead every room says plainly who it
sleeps, and the party size is carried into the booking search, which knows about
availability and about booking more than one room.

"Sort by: Recommended" was dropped with it. A recommended order is an editorial claim about
which room a guest should take, and nobody has made that claim.

**Reversible:** yes, if management wants a particular ordering — but it should be a
decision, not a default.

## The date fields are the phone's own date picker

**Draft:** a bespoke calendar.
**Shipped:** native date inputs.

**Why:** on a phone this _is_ the platform picker — thumb-sized, already translated,
already accessible, and familiar. It also produces exactly the date format the booking
system expects, so nothing is parsed or reformatted between the guest and the hotel. §4
warns specifically against shipping a heavyweight desktop calendar to a phone.

A richer range picker, showing nights and prices together, belongs in the booking flow
where the prices are actually known.

**Reversible:** yes.

## Guests are counted properly

**Draft:** one control reading "2 Guests, Double".
**Shipped:** three: rooms, adults per room, children per room — with a note that children
are free but still count towards how many a room sleeps.

**Why:** the draft's control mixed up how many people are coming with what bed they want,
and they are different questions. Rooms have three separate limits — total, adults,
children — and a booking that ignores them is refused at the end, after the guest has
filled everything in.

**Reversible:** yes, though the three figures are what the booking system needs.

## The room count is not published

**Draft:** "Displaying N options" above the list, and "twelve curated rooms" in the hero.
**Shipped:** neither.

**Why:** the same reason the availability calendar went. How much the hotel has is
commercial information, and management has not confirmed the categories or their counts in
any case.

**Reversible:** yes for a simple "showing all rooms" line, if it is ever useful.

## Two states the draft did not have

**Shipped, and new:** a catalogue with no rooms in it says so and offers the telephone,
rather than rendering an empty page. And while no rates are published, the page says that
once, near the top, with both numbers — rather than repeating a caveat on every card.

**Why:** both are the real state of things today. Management has confirmed neither the
room list nor the rates, and a page that silently shows nothing looks broken rather than
honest.

**Reversible:** n/a — they disappear on their own when the content arrives.

## The corporate band says what is actually true

**Draft:** "Tailored Team & Corporate Delegations", with a "Contact Trade Concierge"
button.
**Shipped:** "Booking for a group?" — call us, and we will sort it out directly.

**Why:** there is no trade concierge and no group booking flow. What there is, is a
telephone and someone who will take several rooms at once, which is genuinely quicker than
booking them one by one. The band keeps its place in the page and tells the truth.

**Reversible:** yes, when a group flow exists.

# The home page

Rebuilt on the owner's instruction, against two hotel websites supplied as quality
benchmarks. The brief was that the site should sell the experience of staying here rather
than list rooms and facilities, so the page was rebuilt as something to read top to bottom
rather than a stack of identical cards.

No design file was supplied for this page. These are the decisions taken in its absence.

## The date search moved into the opening image, and onto the home page only

**Draft:** n/a.
**Shipped:** the "Check your dates" panel now sits inside the opening photograph as a pale
card, rather than below it. It has been removed from the rooms page, which previously
carried a second copy.

**Why:** it is the one thing on the site that earns money, and on a phone it was starting
roughly 350 pixels down the page. Inside the hero it is the first thing a guest can act on.
Making it a pale card on a dark photograph, rather than another dark panel, is what stops it
competing with the headline.

Taking it off the rooms page is the same argument in reverse. Someone who has reached that
page has already started looking; asking them for dates again is the same question twice, and
it pushed the rooms themselves — the reason the page exists — below the fold. "Book now" in
the top bar is still on every page.

**Reversible:** yes, either part, independently.

## "Where we are" and "Good to know" are gone from the home page

**Draft:** n/a.
**Shipped:** both sections removed outright, not hidden.

**Why:** the owner's instruction, and the home page reads better without them. Nothing was
lost: the address, both telephone numbers, the email address and the check-out time are in
the footer of **every** page, which is where people look for them. The full policy wording
has its own page.

**Reversible:** yes.

## A room card on the home page is one link, and has no "Book now" of its own

**Draft:** n/a — the reference site shows a price, a room name, and a single booking button
beneath all three cards rather than one per card.
**Shipped:** the whole card is clickable and goes to the room. The booking call to action is
made once, at the foot of the page.

**Why:** the home page is earlier in the decision than the rooms page is. Its job is to get
somebody to **look** at a room, not to pick dates for a room they have not seen. Four "Book
now" buttons down a row of cards asks for the sale four times before anyone has been given a
reason to say yes, and it makes the page read as a form rather than an introduction.

Both reference sites do it this way, which is worth knowing: neither puts a booking button
inside a room card.

A detail that matters for anyone using a screen reader: the card is one link, not a card-
shaped block of clickable text. The room's name is the link and it covers the card
invisibly, so the whole surface works with a mouse while a screen reader still announces
one clear destination.

**Reversible:** yes. The rooms page is untouched and still has a "Book Now" on every card,
where it belongs.

## The home page is told as a sequence, not a grid

**Draft:** n/a.
**Shipped:** the page now runs: the opening image and the date search; the hotel introduced
with a photograph beside the text; a full-width photograph on its own; the rooms; then the
Santiago Bernabeau Bar, the Nou Camp Bar and the viewing lounge, **each with its own
photograph and its own paragraph**; then snooker and table tennis as a pair; then one
invitation to book.

**Why:** the facilities used to be six identical boxes in a grid, which reads as a list of
amenities. The two bars have names, and the viewing lounge is the reason a lot of people will
book — giving each of them a section with a photograph says "here is a room, and here is what
happens in it" instead. Snooker and table tennis stay as a pair, because two more full
sections would have been padding.

Every section now has a different shape from the one above it. That is what stops a page
looking template-made.

**Reversible:** yes.

## The copy was rewritten across the site, and nothing was invented to do it

**Draft:** n/a.
**Shipped:** new writing on the home page, the rooms page, and the short descriptions on the
About, Facilities, Contact, Policies and booking-lookup pages.

**Why:** the previous copy was accurate but flat — it described a business rather than a
stay. The new writing leans on the things that are actually true and actually distinctive:
the two bars named after the two stadiums, the viewing lounge, that everything runs
twenty-four hours, the games, and the fact that a late kick-off is the point rather than an
inconvenience.

**What it deliberately does not say**, because management has not confirmed it: anything
about food or a restaurant, a swimming pool, breakfast, airport transfers, how far the hotel
is from anywhere, how many rooms there are, a star rating, a check-in time, or any rate.
Several of those are facilities management has specifically asked us to keep off the site
until they are ready.

Management's own description of each facility is printed **word for word** underneath our
introduction to it. Those are management's words to approve and were not rewritten.

**Reversible:** yes — it is copy.

## The home page now needs eight photographs

**Draft:** n/a.
**Shipped:** the page is built around photography that does not exist yet, so every image
slot currently holds a visibly provisional panel.

**Why:** a hotel website sells a stay with pictures, and this one has none. Rather than
design around the absence, the page is built for the photographs it should have, with the
missing ones listed so they can be commissioned. The slots are: the opening image, an upright
interior shot beside the introduction, one wide shot of the property, one each for the two
bars and the viewing lounge, and one each for snooker and table tennis.

**The full list, with a note on what each shot needs, is in `docs/content-pending.md`** —
that file is generated from the site itself, so it cannot fall out of date.

One request on the viewing-lounge photograph in particular: no club crests or broadcast
logos should be readable in it. The hotel has no licence to use them.

**Reversible:** n/a — these are assets to supply, not a decision.

## The rooms carousel is the only JavaScript on the site

**Draft:** n/a.
**Shipped:** the rooms sit in a rail that can be swiped on a phone and scrolled anywhere
else, with arrow buttons and dots for people who are not swiping.

**Why:** the owner asked for a carousel with controls over a plain scrolling row. It is built
so that the arrows and dots are an **addition**: with the script not yet loaded — which on a
congested connection is the first few seconds for everybody — the rail still scrolls, every
room is on the page, and every link works. Nothing is hidden behind the script.

It costs 6.5 KB, which is the first application JavaScript this website has ever carried, and
it brings the home page to 144 KB against an agreed ceiling of 145 KB. See the entry below.

**Reversible:** yes. Removing the controls returns the page to no JavaScript at all.

## The page-weight gate was under-reporting, and has been corrected

**Draft:** n/a — this concerns the automatic check that stops the site getting slow, not a
design.
**Shipped:** the check now measures what a visitor actually downloads. It previously measured
a shared portion only and reported every page as identical.

**Why:** this was found while measuring the cost of the carousel. The check reported the home
page as carrying no page-specific code at all, which could not be true — the carousel is
plainly there. Measured properly, every page is about 7 KB heavier than the check had been
reporting, and the home page is now at **144 KB against the 145 KB ceiling** that was agreed
in an earlier entry.

That ceiling was agreed on the strength of the old, understated measurement. It is worth
knowing that it is now nearly spent: the next feature that needs JavaScript on the home page
will not fit without a decision. Nothing is over budget today, and no number was quietly
raised to make it pass.

**Reversible:** the measurement is a correction, not a preference, and should stand. What is
open is the ceiling itself, which is the owner's to re-set now that it can be measured
honestly.

# The facilities page

## Every facility gets a section, and the page says the same things differently

**Draft:** n/a — no design was supplied.
**Shipped:** all six published facilities, each with a photograph, an introduction of ours
and management's own description printed word for word beneath it. The two bars and the
viewing lounge get a section each; snooker and table tennis share a pair; the rooms are at
the foot of the page with a link through to them.

**Why:** the home page picks three facilities and teases them. This page is where somebody
has gone looking for the full answer, so it gives the full answer — including the rooms,
which the home page leaves to its own section.

The writing is a **different set of sentences** from the home page's, not the same
paragraphs repeated. Somebody who read the front page and then clicked through here should
be told more, not told it again. A test checks that: it fails if the short version and the
long version of any facility ever appear on the same page.

**Reversible:** yes.

## The page leads with the opening hours, because that is the unusual thing

**Draft:** n/a.
**Shipped:** the page is titled "Nothing here closes" and opens by saying that every
facility runs twenty-four hours.

**Why:** it is the only operational fact management has confirmed, and it happens to be the
most useful thing the hotel can say about itself. Most hotels shut the bar; this one does
not, and for a guest choosing where to watch a late game that is the deciding detail.

No other time appears anywhere on the page — no opening time, no closing time, no days of
the week, no capacity and no price, because none of those has been confirmed. A test fails
the build if a clock time or a day of the week ever appears in this page's text.

**Reversible:** yes, and it will need revisiting if the hours ever change.

## Four facilities are, again, provably absent

**Draft:** n/a.
**Shipped:** nothing on this page refers to the Swimming Pool, the Pool Bar, the Pent Bar
or Bukka Clasico.

**Why:** this is the page most likely to leak them, because listing what the hotel has is
its entire purpose. The filtering happens on the server before anything is drawn, so they
are not on the page to be hidden.

Checked four separate ways — by name, by web address, by description, and by searching for
fragments of the words — and separately across **every** page the site produces. That last
check is one of the conditions the build plan sets for finishing this stage of the work,
and it now passes for the whole site rather than one page at a time.

**Reversible:** yes, the moment management says a facility may be announced. One flag each.

# The about page

## The one page with no photograph on it

**Draft:** n/a — no design was supplied.
**Shipped:** `/about` carries no pictures at all, not even behind its title. The heading
sits on a plain black panel instead.

**Why:** the build plan describes this page as the one that proves the typography works,
and a page about words should be made of words. It also means this is the one page that
asks you for no photographs — everything on it can be finished today, and nothing on it
will look unfinished while we wait for a camera.

**Reversible:** yes, if you would rather it had a picture at the top like the others.

## The swimming pool is mentioned, once, as your plan

**Draft:** n/a.
**Shipped:** your own description of the hotel is quoted in full on this page, including
the line about plans to introduce a swimming pool in the future. Nothing else on the site
refers to it.

**Why:** the rule we have worked to all along is that the four unannounced facilities stay
off the site entirely. The pool is the single exception, and a narrow one: it may appear
as part of your own statement of where the hotel is going, in a story, and nowhere else.
It may not be a facility, a heading, a list, a link or a picture, because any of those
would read as something a guest can use on arrival.

What keeps it on the right side of that line is your own wording. "Plans to introduce a
swimming pool in the future" is already a plan, already in the future tense, and it is
printed word for word. **The Pool Bar is a separate facility and has no exception; it does
not appear anywhere.**

A short note of ours underneath, saying the pool is not here yet, was removed at your
request. Worth knowing what that leaves: a guest skim-reading the quoted paragraph could
take the line as a current facility rather than an ambition. If a booking ever arrives
asking about the pool, that is the sentence to look at again.

This is held by tests rather than by good intentions. The word appears exactly once on the
page and nowhere else on the site; if a second mention is ever added, or if the tense of
that sentence changes, the build fails.

**Reversible:** immediately, in either direction. The day the pool opens it becomes a
facility like any other; until then this is as far as it goes.

## No club badges, and no written disclaimer either

**Draft:** n/a.
**Shipped:** the site uses no club badge, crest, shirt or other mark belonging to Real
Madrid or Barcelona. A short written notice saying the hotel is not affiliated with either
club was drafted for this page and then removed at your request.

**Why:** the practice is the part that matters, and it is unchanged — the hotel has no
licence for those marks, so none is used, and a test fails the build if an image, filename
or description on this page ever refers to a crest or badge. The hotel is named after a
fixture, which it is perfectly entitled to be, in the way a bar may be named after a song.

The written notice was belt-and-braces on top of that. It is a judgement call whether a
marketing page is the right place for it; it can be reinstated here, or moved to the
policies page, whenever you want it.

**Reversible:** yes — it is a paragraph.

# Contact, and where the phone numbers live

## The numbers now appear in two places, not on every page

**Draft:** n/a.
**Shipped:** both telephone numbers are displayed openly on the contact page and in the
footer of every page. Everywhere else that used to print them — the "rates are being
confirmed" notice, the empty room list, the group-booking panel, the room page's
no-rate state, and the error pages — now says "Talk to us" and links to the contact page.

**Why:** your instruction, ahead of the floating WhatsApp button that will become the
quick route from any page.

Worth knowing what it costs: reaching a person is now two taps from most pages rather
than one, and on a phone that matters more than it sounds. The footer still carries both
numbers on every page, so nobody is more than a scroll away, and the moment the WhatsApp
button exists the quick route is back.

**The WhatsApp button is not built.** It needs the number that will send and receive on
WhatsApp, and management has not confirmed which one that is. Guessing would put the
wrong number on every page of the site.

**Reversible:** yes, per page, one line each.

## The contact form sends through your own email app

**Draft:** n/a.
**Shipped:** a form asking for a name, an optional phone number, what the message is
about, and the message. Pressing the button opens the guest's email app with everything
filled in and addressed to the hotel; they press send there.

**Why:** there is nowhere on the hotel's system for a message to be delivered to yet. The
alternatives were to send guests' details to a third-party form company's database, or to
collect them on a page that has no privacy notice and no consent mechanism — and Nigeria's
data protection law makes the second of those a real exposure rather than a technicality.
This way **nothing is stored and nothing reaches this website's server at all.**

It is a stopgap and it should be replaced. It costs the guest a step, and it does not work
for somebody whose phone has no email app set up — which is why both numbers, the email
address and the address itself sit above the form in plain view, and why a visitor without
JavaScript is told so directly.

The request for a proper enquiry destination is written up for the backend team.

**Reversible:** yes — when there is somewhere to send to, the fields stay exactly as they
are and only the button changes.

## The map slot is built and left empty

**Draft:** n/a.
**Shipped:** a reserved panel under "Finding us" saying a map will sit there once the
listing is confirmed, with the exact address immediately above it.

**Why:** we do not have your Google listing, and dropping a pin at roughly the right place
is worse than no pin — a guest who follows it to the wrong street blames the hotel, not
the map. Leaving the space reserved and labelled means the gap is visible to whoever can
close it, and the page will not need redesigning when it does.

**Reversible:** n/a — it fills itself in the day the listing arrives.

## Two lines removed from the date search

**Draft:** n/a.
**Shipped:** "Up to 30 nights. Nothing is charged until you have seen the total." and
"Free, but counted" under the children field are both gone, along with the equivalent
line on the room pages.

**Why:** your instruction. Both were promises about payment and charging that are better
made once, in the booking flow, where they can be stated precisely — rather than on a
search box that does not take money.

**Reversible:** yes.

# The mobile menu, and the site's motion

Both on your instruction, and both reverse an earlier decision of yours recorded further
up this log. Those earlier entries are left in place rather than edited: the reasoning for
them was good at the time, and knowing why something was once decided the other way is
worth more than a tidy document.

## The mobile menu is now a full-screen panel

**Draft:** n/a — no design was supplied.
**Previously:** a small panel, about 224 pixels wide, that dropped down under the menu
button with the four links in it.
**Shipped:** the menu fills the screen. It is the hotel's black, the links are at display
size with a gold hairline between them, and a gold **Book now** sits at the foot of it.

**Why:** the old panel was the shape of a menu in an office system, not of a hotel. It was
also the one part of the site that did not look designed, which on a phone is the part
most people see first.

**What has not changed underneath**, and this is the part worth knowing: it is still the
same simple, built-in web element it always was. So the menu still opens and every link
still works **before the page's code has finished downloading** — which on Uyo mobile data
is the normal first few seconds, not an edge case. The earlier entry chose that element for
exactly this reason and the reason still holds; only its appearance changed.

The menu button does not move when the menu opens. It turns from three lines into a cross
in the same spot, so the way out is already under your thumb. Pressing Escape closes it,
the page behind cannot be scrolled or tapped while it is open, and choosing a link closes
it on the way.

That earlier entry also said that if a full-screen menu was ever wanted, a ready-made
component library would be installed at that point. **It was not**, and the reason is the
page-weight ceiling two entries below: that library would have added roughly 15–20 KB to
every page of the site, and the menu needed about 1 KB of our own code instead. Nothing
was given up to save it — the keyboard behaviour below is the full set.

**Reversible:** yes, though it would be a step backwards.

## Book now is now in two places on a phone

**Draft:** n/a.
**Shipped:** "Book now" stays in the top bar at every screen size, **and** appears again
as the main button inside the open menu.

**Why:** your instruction, and the two serve different people. The one in the bar is for
somebody who has not opened anything — booking should never be behind a tap, which is the
rule the earlier entry set and it is unchanged. The one in the menu is for somebody who
has opened it and is looking at their options; a full-screen menu with no way to book from
it reads like something was forgotten.

A test fails the build if the one in the top bar is ever removed, so the rule cannot be
lost by accident later.

**Reversible:** yes, either one independently.

## The site now moves, deliberately

**Draft:** n/a.
**Previously:** nothing on the site animated. An opening fade on the picture behind each
page title was built and then removed, on your instruction that the site carry no entrance
animations.
**Shipped:** sections now rise and fade in gently as you scroll to them; the words over the
opening photograph arrive one after another; photographs lift very slightly when you point
at them; and buttons give a small press when tapped.

**Why:** your instruction, reversing the earlier one. The aim you set was that the site
should feel like a well-made hotel rather than a brochure, and restrained movement is a
large part of how the hospitality sites you benchmarked achieve that.

**Four things it deliberately does not do**, because they are the ways this normally goes
wrong:

- **Nothing moves for long.** Each movement lasts a quarter of a second or less.
- **Nothing makes you wait to read.** A section finishes appearing well before it reaches
  the middle of the screen, so text is never faded while you are trying to read it.
- **Nothing scrolls the page for you.** There is no parallax and no hijacking of your
  scrolling; the page moves exactly as far as you move it.
- **The opening photograph does not fade.** It eases in very slightly larger and settles.
  That is a deliberate swap: a photograph that fades from nothing counts as "not yet
  loaded" by Google's speed measurement, and the opening picture is the one that
  measurement watches. Easing its size costs the score nothing and looks the same. The
  automatic speed check would have failed otherwise.

**If somebody has asked their phone or computer to reduce motion** — an accessibility
setting people with motion sensitivity use — every one of these is switched off entirely,
not merely made faster. There is a test that fails the build if a new animation is ever
added without that.

**One honest limitation:** the scroll-triggered part uses a newer web feature that Firefox
has not yet shipped. On Firefox the sections simply appear, with no movement. Nothing is
missing or broken — it is the same approach the room carousel already takes, where the
extra polish arrives only where the browser supports it. Most visitors on a phone use
Chrome, which does.

**Reversible:** yes. It is one stylesheet; removing it returns the site to stillness.

## The page-weight ceiling moved from 145 KB to 150 KB

**Draft:** n/a — this concerns the automatic check that stops the site getting slow.
**Previously:** 145 KB per page, agreed in an earlier entry.
**Shipped:** 150 KB, and every page measured and passing.

**Why:** the earlier entry on correcting that check noted the ceiling was "nearly spent"
and that the next feature needing code on the home page "will not fit without a decision".
This is that decision, and the figures are worth seeing, because the headroom had already
gone before anything was added:

| Page        | Before   | Now      |
| ----------- | -------- | -------- |
| /contact    | 144.5 KB | 145.5 KB |
| home        | 144.0 KB | 145.0 KB |
| /rooms      | 143.0 KB | 144.1 KB |
| /about      | 143.0 KB | 144.1 KB |
| /facilities | 143.0 KB | 144.1 KB |

The contact page had **half a kilobyte** of room under the old ceiling, and it got there by
the measurement being corrected rather than by anyone adding a feature. The menu's
behaviour costs **1.1 KB on every page** — it is in the bar at the top, so unlike the room
carousel it is charged to all of them.

What keeps this number honest is what was _not_ installed: no animation library and no
component library. All the scrolling movement across the whole site costs **zero** extra
code, because it is done in the stylesheet rather than in a program. The whole motion
system is 0.8 KB of styling. At 150 KB the check still does its job — it is the unavoidable
floor plus about 12 KB — so anything genuinely heavy still stops the build.

**Approved by:** the project owner, in session, after being shown the measurements above.
**Reversible:** it is one number in one file.
