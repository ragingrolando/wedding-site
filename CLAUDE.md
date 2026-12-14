# Orlando & Sofia, 12 June 2027

A static wedding site on GitHub Pages, rebuilt from a Joy site the couple no
longer wanted to depend on. This file is the handover: what it is, what was
decided and why, and what is still open.

---

## The wedding

| | |
|---|---|
| Couple | Orlando Wethered & Sofia Mutinelli |
| Date | Saturday 12 June 2027 |
| Venue | Villa Zarri, Via Ronco 1, 40013 Castel Maggiore BO, Italy |
| Ceremony | 16:00, guests welcome from 15:30; celebrating until 02:00 |
| Friday Aperitivo | 11 June, 18:00, Il Caffè Della Corte Bistrot, Corte Isolani 5b, Bologna |
| Languages | English and Italian |
| Live at | `https://orlando-and-sofia.com` |

---

## How it is built

Plain HTML, CSS and JS. No build step, no framework, no dependencies. GitHub
Pages serves `main` from the repository root, so a push is a deploy and it is
live in about a minute.

The custom domain `orlando-and-sofia.com` (registered at GoDaddy) points at
Pages: four A records on `@` to GitHub's 185.199.108-111.153, and a `www`
CNAME to `ragingrolando.github.io`. The root-level `CNAME` file is what tells
Pages to answer on that domain. **Deleting it unsets the custom domain and the
site 404s until it is put back.** The old `ragingrolando.github.io/wedding-site/`
address redirects to the domain, so links sent before the move still work.

Because the site is served from the domain root and not `/wedding-site/`, every
path in the source is relative. Keep it that way. A leading slash would work on
the domain and break on the github.io fallback.

```
CNAME                 The custom domain. Do not delete. See below
index.html            37 lines. Loads fonts, then content.js, then main.js
assets/content.js    Every word and filename on the site. Edit this.
assets/main.js       Renders the page from content.js. Rarely needs touching.
assets/styles.css    All styling. Tokens at the top.
images/              Artwork. See images/README.md
apps-script/         Unused. A Google Sheet RSVP backend, for if Joy is dropped
joy-example/         The saved original Joy page. Reference only, never served
```

`content.js` defines one object, `SITE`. Every string can be `"plain"` or
`{ en: "...", it: "..." }`. A missing `it` falls back to English, which is
deliberate and used in several places.

`main.js` builds the DOM from `SITE`. Missing images remove themselves rather
than showing a broken icon, so a wrong filename degrades quietly.

### Running it locally

```
cd ~/wedding-site && python3 -m http.server 8000
```

Then `http://localhost:8000/?k=baci`.

---

## Guest links

Two things vary per guest: language, and whether they see the Friday drinks.
**Both are off by default.** No parameter and no previous visit means English,
Saturday only. The browser's own language is deliberately not consulted.

### Friday is on the password

Two passwords open the gate, both in `SITE.gate`:

| Password | Opens the site | Shows Friday |
|---|---|---|
| `baci` | yes | no |
| `espresso` | yes | yes |

The gate stores which password opened it, so the Friday card follows that
guest to every later visit: a bookmark, a retyped address, a link that lost
its query string through WhatsApp. **This is the mechanism. Prefer it over
the parameter**, which is the only thing a URL cannot do.

### Parameters

| Option | Does |
|---|---|
| `?k=baci` / `?k=espresso` | Skips the password screen, carrying that password's entitlement |
| `?lang=it` | Opens in Italian. `?lang=en` forces English |
| `?f=11` | Shows Friday. Any other value of `f` removes it |

`?f=11` is an override for one-off links, remembered like the password is. It
cannot take Friday away from someone holding `espresso`: the password is the
stronger statement.

### Ready to send

```
Saturday only, English     https://orlando-and-sofia.com/?k=baci
Saturday only, Italian     https://orlando-and-sofia.com/?k=baci&lang=it
Friday and Saturday, EN    https://orlando-and-sofia.com/?k=espresso
Friday and Saturday, IT    https://orlando-and-sofia.com/?k=espresso&lang=it
```

### The gate card is deliberately bare

Its title, blurb and password hint were removed on request. `main.js` omits
each of the three when the key is absent from `gate`, so the card closes up
rather than leaving a gap. Add any of them back as `{ en, it }` and it
reappears.

The submit button is an arrow, not a word. `gate.button` is **not printed**
any more; it is the button's `aria-label`, so a screen reader hears "Enter"
or "Entra" instead of "button". Change the word there, the glyph in
`buildGate`. A guest arriving on the bare domain now sees a name, a date, a
password box and an arrow, and nothing telling them what to type, so send the
`?k=` links rather than the bare URL.

### The password expires after 30 minutes away

`gate.idleMinutes` (30) in `content.js`; 0 turns it off. Added December 2026
because a refresh never asked again. "Away" means no tab showing the site is
visible: closed, or hidden behind another tab or app. A visible tab counts as
looking, so a slow reader is never thrown out.

`os-gate-seen` in localStorage is the last moment it was on screen, shared by
all tabs: written when the gate opens, every minute while visible, and on hide
or close. Checked on load and whenever a tab comes back into view; if
expired, the gate closes in place. The stored password is kept, so Friday
survives, but it no longer opens the gate on its own. Visitors from before
the change have no timestamp and count as expired.

**A `?k=` link still walks straight in**, every time it is tapped. The timeout
only bites on a bare address, a bookmark, or a reopened tab.

### It hides a card, it does not keep a secret

Both passwords are written in `assets/content.js`, which anyone can open in a
browser. `?f=11` is guessable in one try because it is the date. A curious
Saturday guest, or one forwarded the wrong link, will see the Friday details.

Orlando's position: *"it doesn't really need to be that secure."* If that ever
changes, the drinks details cannot live on this site at all.

---

## Design

Everything is derived from the watercolour of Villa Zarri with San Luca above
it. The palette was sampled from the painting; the arch motif is the Bologna
portico that runs through it.

### Tokens (top of `styles.css`)

```
--paper      #f7f4ec   NOT a ground any more. Button text, fields, hover fills
--tone-1..4  four warm section grounds, cycled, as RGB TRIPLETS. See The section grounds
--wall-fade  .5  how much of the wall is veiled. 0 = full strength, 1 = gone
--wt-*       the five font weights. See Type weight
--card       #e9e3d1
--card-orange #f7c99b  hotel tiles and the bank card (asked for "brighter orange")
--ink        #1d3320   the pen line, verbatim from the painting
--portico    #c05b3c   the arches
--verdigris  #136d5f   darkened from the study's #20A98D for contrast
--ochre      #d2aa2e
--display    Fraunces      variable: opsz, SOFT, WONK
--body       Newsreader
--util       Instrument Sans
--arch       an inline SVG of one portico bay, tiled as a mask
```

`--ink-52` and `--ink-72` have been raised twice: `.56`/`.72` to `.70`/`.78`
after a WCAG audit, then to **`.74`/`.82`** to pay for the wall texture, which
darkens the ground. Since the wall was faded to half strength the grounds are
lighter and nothing on the page is under 5.2:1. **Do not lower them**; that
headroom is what lets the wall come back up.

### Type weight

Raised on request because the page read thin. Every `font-weight` in
`styles.css` is one of five tokens, so heavier or lighter is a change in one
place:

| Token | Was | Now | Used for |
|---|---|---|---|
| `--wt-body` | 400 | 460 | Newsreader body copy, form fields |
| `--wt-body-strong` | 500/600 | 600 | Hero date line, venue names |
| `--wt-display` | 400 | 520 | Fraunces headings, names, ampersand |
| `--wt-util` | 500 | 600 | Instrument Sans nav, subtitles, footer |
| `--wt-util-strong` | 600 | 650 | Buttons, small caps labels |

`index.html` loads all three faces at `400..700`. It loaded `400..600` and
Instrument Sans as three static cuts, so anything heavier than 600 silently
fell back to 600. **Going past 700 means widening that URL too.**

### The arch is the signature

A run of arches marks every change of ground (`section.alt::before`), sits
above When and Where, and above the RSVP section. Each event card in When and
Where is drawn as a bay of the portico: a hairline arch, the date inscribed in
the head, an impost where it springs, and two piers that fade out at the foot
rather than closing. A bay you cannot walk through is a tombstone.

The arch head is a separate element, not a `border-radius` on the card. A
percentage radius keys off the card's height, so two cards of different lengths
would stand under two different arches.

### When and Where

Each card reads top to bottom: the date in the arch, the event name, three
labelled facts (Time, Where, Dress code), the note, the links.

**The date is the headline.** It is the largest type on the card (Fraunces,
27-34px), with the weekday in small rust caps above it. It used to be 11px
caps under a 30px event name, which made the one fact a guest must remember
the hardest to see. The event name is second, at 20-23px. Content has
`weekday` and `date` per event, not one `day` string, so the two can be set
differently.

**Three text colours and no more**: `--ink` for content, `--ink-72` for
everything secondary (labels and the note, which were two different greys),
`--portico-deep` as the one accent (weekday and links). No italics in the
section. Add a fourth colour and it is a regression.

**A short rust hairline divides each group**: name, facts, note, links. Each
sits 16px below what precedes it (the row gap) and 18px above what follows
(padding), measured identical on both cards. The links used to carry an extra
24px of padding on top of the row gap, which read as something missing.

**The two cards share rows.** `.event`, `.event-bay` and `.event-facts` are
nested subgrids, so the facts line up across the pair even when one event
name wraps. The note and links share one `.event-foot` block that sits at the
**top** of its row: aligning the links across the pair instead left a hole
above Saturday's links the height of Friday's note. A card with no note
renders no note element at all. The subgrid block **must sit below the base
`.event-bay` rule**, which sets `display:flex` at the same specificity; it was
placed above it once and did nothing, the same mistake as the dead dancer
rule. Browsers without subgrid get unaligned but correct cards.

**Widened 25% on request, keeping the shape.** `.events` max-width 780 to
960px, `.events-solo` 380 to 475px, and the arch height's `vw` term and cap
scaled by the same 1.25: `clamp(84px,12.5vw,145px)`. Measured width/height
ratio is unchanged on desktop (3.12 for two cards, 3.28 for one) and on
phones, where the 84px floor was left alone because the cards get no wider.
Tablets (768-820) shift a little, 3.9-4.2 to 3.4 with two cards and 4.5 to
4.6-5.0 with one, because there the card width is set by the screen, not
the max-width. The old shape varied there too. Labels sit 8px above their
values. Every label after the first has 12px more above it (28px from the
value before), so each fact reads as its own group; the first gets none
because it sits under a divider whose spacing matches the others.

**Saturday's time is two lines**, "Ceremony at 16:00" / "Celebrations continue
with food and drinks until 02:00." (reworded on request, November 2026, because
"From 16:00" did not say what started then),
written as one string with `\n`; the `dd` has `white-space:pre-line`. The
calendar file runs 16:00 to 02:00 on the 13th. Side by side, Friday's
one-line time leaves a gap under it, because the cards share rows so
"Where" stays level across the pair.

**The dancer row closes the section** (`dancer-strip-inline`, 512px, cut
20% from 640 on request). It used to
close the Order of Events; that whole section (timeline, nav link
"Schedule", its content and CSS) was removed on request in November 2026,
and the row moved here. Recover it from `69c1a7b` if it is ever wanted.

**Friday has no dress code** (removed on request, November 2026). An event
without `dress` renders no Dress code row and gets `.no-dress`, which moves
its foot up into the empty third row so the card has no hole.

**Friday is booked** (December 2026): "Friday Aperitivo" / "Aperitivo tra
amici", 18:00, Il Caffè Della Corte Bistrot, Corte Isolani 5b. The calendar
file runs 18:00 to 21:00; the end is still a placeholder. An event's `map`
URL overrides the Directions link's map search (Friday uses
`maps.app.goo.gl/g8FaECdXDun8t8ye6`). `tbc: true` still hides Directions
for a venue not yet booked.

**"Directions" is "Come arrivare" in Italian** (was "Indicazioni"), and
Saturday's second line reads "Celebrations will continue until 02:00." /
"I festeggiamenti continueranno fino alle 2:00." ("with food and drinks" /
"con cibo e drink" cut on request, December 2026).

### Bologna folds away

The heading is **"Living Like a Local" / "Vivere da Bolognese"**, with
"Spending time in Bologna" / "Passare del tempo a Bologna" as the line
under it (`title` and `kicker`, swapped on request December 2026).

Below the Via Saragozza painting and the intro, the two long lists sit in
two accordions, **closed on arrival**: "Things to Do" / "Cosa fare" (16
places) and "Our Favourite Food & Drinks Spots" (16 restaurants). That takes
the section from 3,054px to 1,180px on desktop and from 5,170px to 1,260px
on a phone.

They are native `<details>`, so keyboard and screen readers work with no
script, and they share the Q&A's rules (same divider, same chevron), with a
larger heading and full width because the places run two columns.
Headings are `bologna.placesTitle` and `bologna.foodTitle` in `content.js`.
`fold()` in `buildBologna` wraps each list; add a third list by adding a
third `fold()`. **The row tints rust on hover and its chevron is heavier
(2.5px, 12px) than the Q&A's**, because these were not obvious enough that
they open (November 2026). A "Show / Hide" pill was tried first and
rejected. The summary runs 16px past the column each side (negative margin,
matching padding) so the tint has room without moving the title. Open one by default with `open: ""` in its attributes.

`.subhead`, the old centred food heading, went with this. Its lesson stays
true everywhere: `p` carries `max-width:var(--measure)`, so centring the text
inside a `p` is not centring the `p`; give it `margin-inline:auto`.

### Places to Stay: the wedding discount

Hotel Porta San Mamolo was removed and Hotel Roma now links to its own
site, `hotelroma.biz`, not Joy (December 2026). The Italian nav label is
"Hotel" (Italian plural takes no s), not "Dormire".

**The section has no intro paragraph.** The Joy line ("book … using the
wedding code ORLANDO-SOFIA") was removed on request, November 2026, so the
code appears nowhere on the site. The tiles still link to Joy pages.
`buildStay` skips the paragraph when `stay.intro` is absent.

Hotel Touring Bologna gives wedding guests a small discount if they mention
the wedding when booking (agreed with the hotel, November 2026). It is
**deliberately quiet**: one small grey line under the hotel name, in its
usual place in the list. It was first built full width, first in the list,
with a label and a rust rule; Orlando said that was too big and highlighted.
Add `perk` to another hotel and it gets the same line. `.hotels a` has
`height:100%` so tiles sharing a row stay level when one carries a perk.
The tile still links to the hotel's Joy page.

### Small touches

- **Links inside paragraphs** are written `[text](https://…)` in any string
  that goes through `paras()`; it builds a real link, opened in a new tab,
  and never parses HTML. Used for the venue address in the Q&A, which opens
  Google Maps (`maps.app.goo.gl/GZpm3Zizqw6Ng2wM8`).
- **Hotel tiles and the bank card are `--card-orange`** (247,201,155) with
  a terracotta hairline border (`rgba(192,91,60,.28)`). Hotel hover goes one
  shade deeper in the same hue (`#f3bb88`, border at .6), option A of three
  shown in November 2026. It replaced a khaki `--line` border and a hover to
  pale cream with a teal border, which clashed. The km figures are
  `--ink-72` on these cards, 4.9:1 on the hover shade; `--ink-52` would fail.
- **A dancer after "Dancing is indoors."** in the Q&A. Any FAQ item can take
  `icon: "file.png"`; `buildFaq` appends it inline to the answer's last
  paragraph (`.inline-dancer`, 2.4em high, so it scales with the text).
- **Uber is a taxi app chip** beside BTaxi and IT Taxi, added on request.
  The Q&A's line that only Uber Black runs there, at a premium, was cut on
  request (November 2026); it now just says Uber is available.

### The Q&A comes last

Moved below the RSVP section and its photo strip on request (November
2026), so the page ends: Bologna, RSVP, photos, Q&A, footer. Its nav entry
carries `afterRsvp: true` and sits last in `SITE.nav`, so the nav link order
still matches the page. `render()` places nav sections, then RSVP, then any
`afterRsvp` sections, alternating `.alt` across all of them, so an arch run
now marks RSVP to Q&A. Neighbours by tone: RSVP (1) to Q&A (3), the
tightest pair at dE 3.08, which existed before as Stay/Q&A.

### The nav is a scroller, not a menu

**The RSVP button and the language toggle share one height**,
`--topbar-ctl`: 40px, or 36px under 560px (asked for, December 2026). The
toggle was also made bigger: 12px labels and 21px icons on desktop. On a
phone it is deliberately tight (7px padding, 8px bar gap): at 390px the name,
RSVP and toggle have about 350px and use 342px, measured with fallback
fonts, so check on a real phone after touching it. At 320px the toggle
wraps under the name, as it always did.

There is no burger. The nav is a flex row with `overflow-x:auto` and a mask
that fades its last stretch when there is more to scroll to. `main.js` toggles
`.fade-start` / `.fade-end` so nothing is dimmed at either end.

Below **1200px** it drops to its own full-width row, and its gap and label size
taper with the viewport. That number is set by Italian, not English: eight
Italian labels need 684px and the inline bar offers 584 at 1100px, so at the
old 1080px breakpoint "Bologna" sat behind the fade on any laptop. Every label
is now fully visible down to 768px in both languages; below that it scrolls,
which is the intent on a phone. **Check Italian at 1100 and 768 before
touching this block.** English fits in less and will not show the problem.

### The photo strip

Fifteen of Orlando and Sofia's photos at the foot of the RSVP section, from
`SITE.carousel`. That section reads: dancers, heading, deadline, button,
photos. Each print is a Polaroid: white mount, deeper at the foot, 3px
corners, soft shadow, turned a few degrees and lapping over the one before
it. Nothing in it is a link.

**It is endless in both directions.** `loopStrip()` in `main.js` moves the
track by transform and wraps its offset into one list's width; the track
holds the list twice, so at the wrap point the copy sits exactly where the
original started. It drifts left at 28px/s (was 16, sped up on request), drags with a mouse, swipes on
touch, and a released swipe coasts and slows. It used to be a CSS animation
plus native scrolling, and native scrolling stops dead at the edges: a guest
swiping on a phone hit a wall. `.strip` is `overflow:hidden` and
`touch-action:pan-y`, so vertical swipes still scroll the page. Measured:
ten full-width drags each way and eight swipes never showed a blank edge.

The drift pauses while a mouse is over the row and while dragging, and
never runs under `prefers-reduced-motion` (dragging still loops). It does no
work while the row is off screen.

**A print grows to 1.2x on hover, easing out** (`scale` .35s `ease-out`; it was `ease-in`, changed on request because the slow start felt sluggish). It
uses the separate `scale` property so it stacks on the inline tilt from
`cellStyle()` rather than replacing it. Only inside `@media (hover:hover)`:
on a phone a tap would leave a print stuck large. `.strip-track` has 56px
top and 80px bottom padding so the enlarged print and its shadow fit inside
`.strip`'s clip; `.strip` takes 20px off its top margin and has -40px
bottom margin, so the row sits exactly where it did at 36/40. At 40px the
hover shadow was cut off in a hard line.

**Every tilt, lift and overlap is keyed off the index in the original image
list** (`cellStyle(i)`), never `nth-child` or `Math.random`, or the two
halves of the track disagree and the wrap visibly jumps. The three cycles
are 8, 7 and 5 long, so the pattern repeats only every 280 photos.

The photos are `images/story-1.webp` … `story-16.webp` (story-15 deleted on request; the gap in the numbering is deliberate), 600×600 WebP at
quality 0.8, 20-117KB each, about 0.9MB for all sixteen. Orlando uploads
1200px JPEGs (5-9MB originals are too big for GitHub's web uploader, so he
shrinks them in Preview first); Claude crops each square **at a chosen focal
point, not the centre**, so nobody loses a head, converts it, and deletes the
uploaded JPEG. Uploads arrive named after his own folder (story-2.jpeg and
so on), which clash with the WebP numbering: **look at an upload before
assuming it replaces the same-numbered photo.** In the second batch none
did; they became 9-16.

**Each print turns over** (added November 2026). Tap or click it and the
card spins round to a handwritten caption on its back; tap again to turn it
back. Captions are `carousel.captions` in `content.js`, keyed by filename,
written by Orlando; a photo with no caption does not turn. Structure:
`.strip-cell` (tilt, lift, shadow, hover scale, `perspective`) holds
`.strip-card` (the part that rotates) holding `.strip-front` (mount and
photo) and `.strip-back`. The mount moved from the cell to the front face,
because a background on the cell itself would z-fight the back face.
A turned card gets `z-index:30` so the print lapping over it cannot hide
the caption.

Taps are told from drags in `loopStrip`: released within 500ms and moved
under 8px. The row captures the pointer, so the print is found with
`elementFromPoint`, not `e.target`. Captioned prints in the first pass are
`role=button` with `aria-pressed` and turn with Enter or Space. A hint line,
"Tap a photo to turn it over", sits under the row **on touch screens only**;
the "Click…" version for mice was removed on request. The caption font is **Caveat 500**, added to
the Google Fonts URL in `index.html` for this alone; it falls back to the
system `cursive`. **The drift stops while any print is turned over**, so the
caption holds still to be read (asked for, November 2026). A real drag
(8px or more) turns every print face up again, which restarts the drift;
otherwise a turned print dragged out of sight would leave the row stuck.
Scrolling the row fully off screen also turns every print face up
(the IntersectionObserver in `loopStrip`), asked for November 2026.

**`carousel.onTop` lists prints drawn above both neighbours** (z-index 20,
instead of 10-12 and lapped by the next). Holds `story-1.webp`, the New York
gallery photo, asked for December 2026. Hover (40) and turned (30) still
beat it.

**`carousel.big` lists prints made 18% larger** (`.strip-cell.big`): image
width and mount padding times 1.18, in the layout, so neighbours make room.
Not the `scale` property, which hover already uses. Holds `story-1.webp`,
which was also moved to 4th in `images` (December 2026). At 1440 it measures
213px against 175-181; its hover shadow still fits inside the clip.

A missing file drops out; if every file is missing the strip removes itself
after four seconds rather than leaving an empty band.

`buildStrip` and `loopStrip` live at their own scope, not inside a section
builder. Move the `buildStrip(SITE.carousel)` call to relocate the strip.

**`.dancer-strip-rsvp` was dead for the life of the file.** It sat above
`.dancer-strip` with the same specificity, so the base rule won and the RSVP
dancers rendered at the base 820px, never the 700 that rule asked for. It now
sits below `.dancer-strip`, beside `.dancer-strip-inline`, where it applies.
**Keep it there.** Any new `.dancer-strip-*` variant goes below the base rule
too, or it will silently do nothing.

### The section grounds

**Four warm tones, cycled 1-3-2-4 so no two neighbouring sections share one.**
Not nine. They are the colour UNDER the wall texture, not what you see.

```
--tone-1:255 255 255  palest   when, stay, rsvp
--tone-2:253 248 235  apricot  dress, gifts
--tone-3:247 244 244  sand     faq
--tone-4:249 237 228  clay     transport, bologna
```

**They are triplets, not hex**, because the wall is faded with a veil of the
section's own colour at an alpha, and `rgb(var(--band) / .5)` needs the bare
channels. Use `rgb(var(--band))` wherever you need the colour itself.

**They are much paler than they render.** The terracotta wall does most of the
colouring, so `--tone-1` is pure white and still renders a faint peach. Judge
them rendered, not as values. Asked for as "a very faint colour", each a
slightly different shade of the Bologna orange.

Assigned by `#id`, not `nth-child`, so reordering the nav cannot silently
reshuffle the palette. `.alt` is still what `main.js` alternates and what
draws the arch run; it no longer carries a colour. The arch run therefore
still lands exactly on every change of ground.

| | rendered ground | was (wall at full strength) | `--ink-52` |
|---|---|---|---|
| tone 1 | (251,241,231) | (243,216,186) | 5.59 |
| tone 2 | (249,235,214) | (241,210,171) | 5.44 |
| tone 3 | (244,232,222) | (235,208,184) | 5.36 |
| tone 4 | (246,225,208) | (241,205,176) | 5.22 |

Section boundaries measure dE 3.08 to 7.46. The tightest pair is tone 1 and
tone 3 (Stay/Q&A; When/Order was the other until the Order of Events was
removed), because tone 1 is already white and cannot go lighter. To separate them further, deepen tone 3, never lift tone 1.

#### Why four and not nine

One per section was asked for, built, and does not work. Two limits collide:

1. **The ink sets a floor.** The deepest ground `--ink-52` at `.74` can carry
   is about HSL lightness `.87`.
2. **The wall compresses what is left.** It composites as a `.2835`-alpha
   layer of grey 180, pulling every ground towards grey.

What survives is a range spanning **1.16 in contrast**, which is three or four
visible steps. Nine needs eight steps of 1.019 each, far below the 1.069 that
read as a change in the old two-band design.

Forcing nine means pushing hue instead of lightness, and **at these low
saturations a small hue shift reads as a different hue, not a different
orange**. The nine-tone attempt scored well on paper and rendered a green FAQ
section, a pink RSVP and a khaki Bologna. Look at it before rebuilding it.

#### Measure separation as dE, not contrast ratio

Contrast ratio scores two grounds of equal lightness and different hue as
**1.00** while the eye plainly sees two colours. It is the wrong tool for
this and it is what sent the first two attempts wrong.

Use CIE dE against this calibration: **the old `--paper`/`--wash` pair, which
read as two grounds, scores dE 2.96.** The four tones here are 4.67 apart at
worst, and the worst section boundary on the page measures **3.08**.

### The wall texture

Every section is the same photographed wall over a different ground colour.
`--band` is that colour and the only thing that differs between an `.alt` band
and a normal one, so a new band variant only has to set it.

```css
body,section,.gate{
  background-color:rgb(var(--band));
  background-image:
    linear-gradient(rgb(var(--band) / var(--wall-fade)),rgb(var(--band) / var(--wall-fade))),
    url("../images/concrete-wall.webp");
}
#faq    { --band:var(--tone-3) }   /* and so on, see The section grounds */
```

**`--wall-fade` is the strength knob.** It lays a veil of the section's own
colour over the wall, so `.5` shows half the wall and keeps each ground's own
hue. It was asked for "more transparent" and went from no veil to `.5`, which
halves the texture (luminance sd 5-6 down to 2.6-3.8). Lowering it also
deepens every ground towards terracotta, so re-measure the ink if it goes
below `.3`. A triplet and an alpha, not `color-mix()`, so it works on phones
older than iOS 16.2.

`body` and `.gate` share the one rule, so the wall runs behind the hero,
the footer and the password screen too, and is continuous everywhere. Sections
paint their own `--band` over it; the hero and footer are transparent and show
the body's.

**`--paper` is not a page ground any more.** It is the old neutral cream, hue
44, against a page that now runs 27-33. Three places were still painting it
flat and each read as a cool patch on a warm page:

| | was | now |
|---|---|---|
| `body` | `--band:var(--paper)` | `--band:var(--tone-1)` |
| `.gate` | `background:var(--paper)`, no texture | tone-1 plus the wall |
| `.topbar` | hardcoded `rgba(247,244,236,.93)` | `rgba(250,238,226,.93)`, hue 31 |

They all now measure (243,219,190)-(243,220,192) against the first section's
(243,219,190). `--paper` survives only for things that want a light chip:
button text, form fields, hover fills. **If the palette moves again, grep for
`--paper` and for hardcoded `247,244,236` before assuming it followed.**

`url()` in `assets/styles.css` resolves against the stylesheet, so the path is
`../images/`, not `images/`.

#### The image is a transparent mask, not a picture

**`concrete-wall.webp` is a flat TERRACOTTA (223,143,73, hue 28) whose entire
image lives in its ALPHA channel**, averaging 61 of 255. That is why it needs
no blend mode: it composites straight over `--band`, the transparent parts
being the ground colour and the opaque parts the wall.

**Do not add `background-blend-mode`.** There is nothing to blend. The RGB is a
featureless terracotta rectangle, so any blend mode throws the texture away
and tints the band with flat orange.

#### The wall's own colour is the main lever on the palette

It shipped as neutral grey (180,180,180), and grey is a bleach: at `.2835`
alpha it cut every ground's chroma by about a quarter and held the page pale.
Tinting the wall terracotta instead was **nearly free warmth**. On the same
band colour:

| wall | ground | hue | chroma | `--ink-52` |
|---|---|---|---|---|
| neutral grey 180 | (224,216,197) | 42 | 27 | 4.862 |
| terracotta 223,143,73 | (232,212,186) | 34 | 46 | 4.823 |

Chroma up 70%, contrast down 0.04. Deepening the *bands* to chase the same
warmth costs ten times as much contrast and fails the floor. **If the page
should be warmer or cooler, retint the wall before touching the tones.**

Its hue is 28 deliberately. The search wanted 22, which delivers identical
chroma and sits in the zone that read as pink in the rejected builds. 28 is
free insurance.

#### What was done to Orlando's original

The file he supplied was `images/concrete-wall-2.png`, 597x545, 292KB. Recover
it with `git show dce74ab:images/concrete-wall-2.png > orig.png`. Two changes:

1. **Cropped 50px off each side**, to 497x545. The left and right edges of the
   photograph averaged alpha 74 against 65 in the middle, about 14% denser, so
   tiling put two dense strips together and drew a darker vertical line every
   597px. At a 50px crop the edges are within 2.7 of the centre. Verified on
   the rendered page: the column-to-column step at the tile seams scores
   **z = 0.02 and 0.22**, i.e. indistinguishable from ordinary variation.
2. **Re-encoded PNG to WebP at quality 80**, 292KB to 182KB. Safe because
   **lossy WebP stores alpha losslessly**: measured RMSE against the source
   alpha is exactly 0 at every quality from 70 to 95. Only the RGB is lossy,
   and after alpha weighting that error lands as **1.1 levels of 255**.

To retint or restrength it, re-encode from the ORIGINAL, not from the shipped
file, so tints do not compound: `git show dce74ab:images/concrete-wall-2.png`.
Crop 50px off each side, then for each pixel take its grey `g` and write
`RGB = tint * g/180`, which keeps the wall's own light and dark variation
instead of flattening it. Keep the alpha untouched and check its mean is still
**61.26**. Export with `canvas.toDataURL('image/webp', 0.8)`. That needs
Chromium, which the repo deliberately does not carry, so there is no tool
checked in for it.

#### The texture was paid for out of the ink

It darkens the ground from (247,244,236) to (228,226,220), and the `--wash`
band from (239,234,222) to (222,219,210). At the old ink values that put
`--ink-52` at **4.49 on the wash band, which fails WCAG's 4.5 outright**.

So `--ink-52` went `.70` to `.74` and `--ink-72` went `.78` to `.82`, keeping
the same step between the two tiers. That buys more than it spends:

| | flat, no texture | textured |
|---|---|---|
| paper band | (247,244,236) h44 | (228,226,220) h45 |
| wash band | (239,234,222) h42 | (222,219,210) h45 |
| worst `--ink-52` | 4.779 | **4.926** |
| worst `--ink-72` | 6.044 | 6.144 |
| band separation | 1.092 | 1.069 |

**Contrast is better with the wall than without it**, because the ink went up
further than the ground came down. Band separation costs 2%, against the 61%
the rejected generated plaster cost. **Do not lower the ink values.**

#### Two rejected attempts, and what they taught

A generated SVG plaster was built twice and rejected twice: the first read
pink, the second read as bad grain. `tools/plaster.js` generated it; recover it
with `git show c323a99:tools/plaster.js`. Worth keeping:

- **Two grounds of different hue next to each other is what reads as wrong.**
  The pink build put a hue-25 ground directly above a hue-42 one, and it read
  pink although neither colour was pink alone. If the wall ever looks off,
  measure both bands' hue before changing anything.
- **Standard deviation does not measure grain size.** Use the lag-1
  autocorrelation, or amplify a screenshot's contrast and look at it. At these
  amplitudes the structure is invisible in any screenshot that has been
  downscaled at all.
- **A partly-opaque layer pulls the two grounds together**, because whatever is
  underneath contributes less. It cost the generated plaster 61% of its band
  separation. This wall is lighter-handed and costs 2%.

#### Measuring it

Three things will wreck the measurement, and all three have:

- `html{scroll-behavior:smooth}` means a `scrollIntoView` is still moving when
  the first screenshot fires. Force `scroll-behavior:auto`.
- The scroll-reveal animation changes the pixels between shots. Pin
  `.reveal{opacity:1;transform:none}`.
- Take the baseline **twice, once at each end**. If the two do not match
  exactly, everything between them is meaningless.

### The ampersand

Only two on the page get the Fraunces italic "et": the nav wordmark and the
hero. Everywhere else it is the plain character. This took four attempts:

- Different faces, because `.amp` never set `font-family` and inherited
- Different **`opsz`**, which was the real culprit. Fraunces redraws the italic
  ampersand along the optical-size axis: solid and compact at 21, thin and
  spidery by 56. It is now pinned to 21.
- It grew the nav row by 7px, because it is set larger and carries a descender.
  It has `line-height: 0` so it cannot vote on line height.

### The hero

The "We're getting married" / "Ci sposiamo" line above the names was removed
on request, along with its CSS. The page's meta description still says
"getting married"; that is link-preview text, not on the page.

**The dancing couple** (`dancing-bride-groom.png`, `.hero-couple`, 78-104px
wide) sits centred above the names, added on request November 2026. It is
the same drawing as the 30px one in the nav bar. Because of it, `motifs`
no longer starts with the couple, so When and Where gets the jumping pair.

`heroTextBelow: true` in `content.js`. The painting holds the first screen on
its own; the names arrive on scroll, using the same reveal every section uses.
**No pinning and no scroll hijacking.** Set to `false` to put the names back
above the painting.

The image is fitted to viewport height, not width, because its paper labels
run to all four edges and filling a wide screen sideways would crop them.

This does not work on a phone and cannot: a portrait image on a 390 × 844
screen cannot fill it without cropping. It degrades to painting-then-names.

---

## Images

| File | Used | What |
|---|---|---|
| `wedding-hero-with-text.jpeg` | hero | 1845 × 2505. Paper labels are part of the JPEG |
| `wedding-san-luca-banner-wide.jpg` | footer | 2048 × 528, edge to edge |
| `hero-extended-with-text.jpg` | **no** | The print version for the invitation, canvas extended for bleed. Kept deliberately |
| `dancing-row.png` | twice | Under the RSVP button, and the footer |
| `dancing-*.png` (4 more) | motifs | Cycled beside section headings |
| `dancing-bride-groom.png` | nav, hero + motif | 30px beside the names in the top bar; above the hero names |
| `via-saragozza.webp` | Bologna | 2100 × 2082, beside the intro |
| `concrete-wall.webp` | everywhere | 497 × 545, 178KB. A terracotta whose image is all in its alpha. See The wall texture |
| `moka-pot.png` / `tea-cup.png` | language toggle | IT and EN |

Keep the hero and the banner large: they are the only two shown big. Compress
before committing. The hero arrived at 4.8MB and was re-encoded at the same
dimensions to 1.0MB with nothing visible lost:

```
sips -s formatOptions 80 file.jpeg --out file.jpeg
```

More in `images/README.md`.

---

## Content decisions

### The copy is Joy's, verbatim

Orlando asked for the exact original wording: *"I want you to copy it
exactly."* It was reverse-engineered out of `joy-example/joy-example.html`.
The copy is Joy's, with one exception: **nine typos Joy carried have been
corrected**, on Orlando's word. Line numbers are `assets/content.js`:

| | Was | Now | Line |
|---|---|---|---|
| 1 | "Summer **Chich** & Colourful" | Chic | 207 |
| 2 | "Apps to download on your **smarpthone**" | smartphone | 443 |
| 3 | "resources you are investing **to be celebrate** in Bologna" | to celebrate | 336 |
| 4 | "benvenuti dalle **15;30**" | 15:30 | 182 |
| 5 | "dovrebbe **rinferscarsi**" | rinfrescarsi | 299 |
| 6 | "il regalo **di per sè**" | di per sé | 340 |
| 7 | "a hot **italian** summer day" | Italian | 207 |
| 8 | "don't wear **T-shirt**, trainers" | T-shirts | 207 |
| 9 | "...or blue jeans" (no full stop) | full stop added | 207 |

Rows 8 and 9 are now moot: the whole "no T-shirts, trainers or blue jeans"
sentence was deleted on request in November 2026, in both languages.
The "tie or not ... heels" sentence before it went the same way.

Everything else is verbatim, apart from content changes Orlando has asked
for since (November 2026): the schedule retimed (arrival 15:30, ceremony
16:00-17:00, aperitivo 17:00), the shuttle block removed, the taxi intro
rewritten, the RSVP deadline moved to 30 April 2027, "We mean this" cut
from the gift list, and the Monzo details added under "Honey Mooney". The dress code appeared three times and all read "Chic"; the subtitle under
the Dress Code heading was cut as a repeat (November 2026), leaving the
Saturday card and the paragraph.

### The Italian is now complete

Joy never had Italian for the Friday drinks note, four of the seven
running-order names, the shuttle paragraph, the Places to Stay intro, or the
whole Bologna section, and six section headings carried English in their `it`
slot. Those were all translated on request. Nothing falls back to English any
more except by choice.

Left in English deliberately: proper nouns (hotels, restaurants, street
names) and the words Italian uses unchanged (Password, Aperitivo, Gelato,
Dress Code, IBAN, BIC, RSVP, Email).

**Centred is two things.** The old `.subhead` (since removed, see Bologna
folds away) had `text-align:center` and still sat 282px left of the column:
`p` carries `max-width:var(--measure)`, so the box was narrower than its
parent. Centring text inside a box is not centring the box.

**`t()` is not applied everywhere.** Place names, restaurant names and notes,
event times and addresses were once rendered as raw strings, so making one
bilingual printed `[object Object]`. They now go through `t()`. If you make
any other plain string bilingual, check `main.js` runs it through `t()` first.
The translations are mine, not a native speaker's. Worth Sofia reading once.

### The restaurant links are mostly Google Maps

Joy rendered them as `<button>` with no `href` and attached URLs in script, so
**13 of 16 died** when the page was saved. Three Instagram links survived and
are kept verbatim (Cremeria Santo Stefano, Spaccio Belfiore, Casa Minghetti).
The rest fall back to a Google Maps search for the name plus ", Bologna,
Italy", which cannot rot. Paste a real URL into `content.js` to override.

### RSVP still goes to Joy

`rsvp.mode: "link"` points at `withjoy.com/orlando-and-sofia/rsvp`, keeping
Joy's guest list, meal choices and +1 logic. `apps-script/` holds a Google
Sheet backend for `mode: "form"` if that changes; the form fields are styled
for paper and ready, just unused.

---

## Working practices

- **GitHub `main` is the master copy, by Orlando's decision.** It is the only
  copy that matters: Pages publishes it and every Claude session pushes to
  it. Orlando edits remotely through Claude sessions or the GitHub web editor,
  not from a laptop clone. If a laptop clone still exists it is a backup at
  most; never treat it as current, and never push from it without pulling
  first.
- History, in case a laptop clone comes back into use: it was once branched
  off a feature branch, which silently pushed his files where Pages could not
  see them. If something he pushed "isn't showing", check which branch it
  landed on first. He had `core.mergeoptions --no-edit` and `core.editor nano`
  set, so `git pull` does not open pico at him.
- **Hand edits in the GitHub web editor can blank the site.** `content.js` is
  one JavaScript object, so a stray quote or missing comma stops everything
  rendering. If the site goes blank after a web edit, restore the previous
  version from the file's History on GitHub first, then fix the edit.
- **Renaming an image breaks the site** unless `content.js` is updated in the
  same commit. This has happened twice.
- Claude works on a per-session `claude/...` branch and pushes there first,
  then fast-forwards `main` **straight away, without asking**. Orlando's
  standing instruction: *"all changes, deploy immediately always."* **Pushing
  `main` is the deploy**, so that second push is the one that changes the live
  site.
  Session branches so far: `claude/recreate-wedding-site-rw52wx`,
  `claude/wedding-site-handover-dmugik`, `claude/gracious-clarke-whxa9i`.

### Verifying a change

There is no test suite. The checks that have caught real bugs:

- `scrollWidth <= clientWidth` at 1440 / 1200 / 1100 / 820 / 768 / 390 / 320,
  both languages, and with both `?k=baci` and `?k=espresso` (one card or two)
- No failed requests, no page errors
- Screenshot the section you changed and actually look at it

Google Fonts is unreachable from the Claude container, so Fraunces has to be
fetched with curl and served through a Playwright route, or everything falls
back to Georgia and typography changes cannot be judged.

---

## Still open

1. **Three hotels' km are estimates.** Hotel Roma (7.4, links to its own site), Hotel Corona d'Oro
   (7.2) and Residence San Luca (8.5, Via Filippo Turati 106; replaced
   Saragozza Apartments, November 2026, and links to its own site, not Joy)
   were placed by their neighbours, not measured. The
   Corona d'Oro link is a Joy "stays" search pinned to 11-13 June in GBP.
2. **The teal.** `--verdigris` is the only cool colour on the page and the
   choice most likely to be wrong. Never resolved.
3. Never started, and would need confirming first: splitting the long Bologna
   section, an "Our Story" section.
4. Nothing outstanding on the artwork. **The Via Saragozza painting is
   Orlando's.** He commissioned it; it is signed *Ramesh Jhawar* because
   Jhawar painted it to commission. Publishing it is his to decide and he
   has decided. Do not raise this again, and do not replace or crop the
   image on rights grounds.
