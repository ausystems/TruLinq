# TruLinq design system and build guide

Trulinq is a verified entrepreneur network from Hilo, Hawaiʻi. "Everyone here is real." Members prove their identity
and their business, a person on the review team signs off, and the profile carries the Trulinq Verified stamp and a
300 to 850 Trulinq Score. Pages: home, directory, member profiles, match, rooms, feed, verify, pricing, trust centre,
contact, privacy, terms, auth, dashboard, 404, the blog (`/blog/`) with its guides, and the featured podcast
(`/podcast/`).

The site is a Vite multi-page app with vanilla JS modules. GSAP core runs the few animations that mean something;
Three.js draws only the rubber stamp. The members globe is a 2D canvas. Run `npm run dev` (port 5180, API on 5190).
Append `?nomotion` to any URL to review a page with motion switched off.

## Principles

* **The site demonstrates trust instead of announcing it.** Real members, real dates, real records. Copy states what
  happened and what happens next; it does not keep insisting that things are real.
* **Only real people.** The roster in `src/data/members.js` is the verified members on the live Trulinq product
  (Noah Duran from its homepage) plus Ahmad Khalid. Tyler Shirakawa, Noah Duran and Ahmad Khalid are the cards the site
  leads with wherever it previews people (`FEATURED` in `src/data/editorial.js`). No fictional members, no stock photography, no invented quotes, posts, endorsements or activity.
  Samples that illustrate a process are visibly generic: redacted fields, blank silhouettes, "Your name". Quotes are
  exact excerpts of members' own bios and are labelled as such (`src/data/editorial.js`).
* **One source for every shared fact.** Prices come from `src/data/billing.js`, the site address, place and emails from
  `src/data/site.js`, statistics from `statsOf()` in `src/data/stats.js`, industries from `src/data/industries.js`.
  HTML receives them as build tokens (`{{price.yearlyPerMonth}}`, `{{stats.verified}}`, `{{email.trust}}`,
  `{{site.host}}`, `{{review.businessDays}}`, `{{reverify.months}}`, `{{year}}`); an unknown token fails the build.
  The server imports the same modules (contact routing, the app origin).
* **Nothing is sticky.** No `position: sticky`, no pinned or scroll-scrubbed sequences, no smooth-scroll library, no
  JavaScript imitation of any of these. The header scrolls away with the page. The only fixed layers are the modal
  menu and transient toasts.

## The idea: blue ink on a verification desk

The site is the desk where a person checks every application. One colour does all the work, the way one ink does on a
desk: the Trulinq blue of the stamp pad and of the reviewer's pen. The navy of a passport cover frames the moments that
are the record itself. The composition language comes from a brand board the owner chose (tiles on a table, a navy
frame around a paper sheet, a two-tone display headline, tabs dropped on the desk, margin notes in a hand, a dotted
globe with the people on it, a round badge pressed on a frame's edge), rendered in blue with the restraint of a
premium product page: few elements per viewport, very large light type, generous space, motion only as feedback.

## The visual world

* **Fields, edge to edge (since 2026-11-30, at the owner's request: no rounded sections, no card borders, the polish
  of apple.com and the finish of a Framer-built site).** Every section is a `.panel` that runs full-bleed with square
  edges and meets the next one without a seam (`--page-pad` and `--panel-gap` are 0). Tones: `.panel--paper` (white),
  `.panel--mist` (the grey field), `.panel--ice` (the flat blue-ink tint every page opens on; the menu bar sits on the
  same tint, `--bg`), `.panel--navy` (passport navy, for statements) and `.panel--blue` (the brand blue, for the
  closing call). Neighbouring sections change tone. Never a gradient field.
* **No boxes around content.** Content sits straight on its section: a card (`.card`), a member in a list
  (`.idcard`), a guide, a plan, an endorsement or a record is opened by one hairline (or the 1.5px navy rule for an
  editorial list), never outlined, filled or rounded. A coloured card is a flat square field of its own (navy, blue,
  tint). Features on the homepage are Apple's grid of square tiles with `--tile-gap` of field between them. Notes and
  short answers hang on a 2px rule at their left. The `.bezel`/`.sheet` classes remain only for their tokens; they
  draw no frame. Pictures of real things keep their shape: the member card as a printed object (hero, dashboard, sign
  in, the sample), the ID and registry papers, the slips, the phone, the seal and the disc.
* **Deep contexts re-tune the tokens.** `.panel--navy`, `.card--navy`, `.panel--blue`, `.card--blue`, `.bezel` and
  `[data-tone="deep"]` override text, line and fill tokens, so components inside them need no special rules.
  `.sheet` and `.paper` restore the light tokens for paper placed inside a deep context. Anything that must keep the
  brand blue as a fill uses the literal `#1464DC` (`.btn--primary`, chips that are on, the disc), because `--blue-ink`
  becomes a light text blue inside deep contexts.
* **Colour.** Type is navy-black `--fg`; `--fg-soft` (7.4:1) for secondary text and `--fg-mute` (5.5:1 on white,
  4.8:1 on ice) for tertiary text and placeholders. `--blue` is the brand blue for graphics, `--blue-ink` (5.4:1 with
  white) for blue text and fills. The ice ramp (`--ice-2`, `--ice`, `--ice-3`, `--ice-4`) is the brand blue at 8, 14,
  22 and 40 percent: wells, selected rows, fields at rest. `--danger` is for errors and revocations only. Never add a
  hue; reach for a token.
* **Light and dark.** The same desk with the lights down. The switch in the header (`.theme` in `partials/nav.html`,
  run by `setTheme` in `src/js/main.js`) sets `data-theme` on `<html>`; with no choice made the site follows the
  system, and `partials/head.html` decides before the first paint so nothing flashes. The night values live on
  `:root[data-theme="dark"]` in `src/styles/tokens.css`, and every colour on the site comes from a token, so the rule
  for new work is simple: never write a literal colour where a token exists. Paper objects use `--paper` (and
  `--paper-2`), fields `--well` and `--well-focus`, the blue panels and desks `--blue-desk`, and redactions,
  silhouettes and skeleton lines their own tokens. Night is layered the way day is: the table darkest, tinted panels
  next, cards and sheets a step up, paper objects above them. The navy and blue panels keep their own tokens, and
  the documents drawn on the blue and navy desks (an ID, a registry extract, the sample card) are paper in both
  themes, since the desks do not change. White type on the fixed button blue `#1464DC` holds in both themes; never
  put white type on `--blue-ink`, which turns light at night. Canvases follow along on the `themechange` event: the
  hero's ink wash re-reads its tints (and holds a luminance ceiling under small text at night, as it holds a floor by
  day), the globe draws a night sphere, the gauge's ticks and track are tokens, and the 3D stamp is lit for a dark
  desk. Switching changes every colour in one frame (`html.theme-switching`), under a circle that opens from the
  switch where view transitions exist, instantly elsewhere and with reduced motion. Check it with the pixel audit
  described under Responsive and accessibility, in both themes.
* **Square by default.** Sections, sheets and cards have no radius at all (`--r-panel`, `--r-sheet`, `--r-card` are
  0). What you press has a small one: fields, buttons and segmented controls `--r-field` (6), chips `--r-pill` (6),
  tags and the button's arrow square `--r-tag` (4), wells `--r-well` (4), rows `--r-record` (3), portraits
  `--r-portrait` (6). Pictures of real paper and cards take `--r-object` (8), the round of a printed card. Only
  switches (`--r-round`) and the round things (the seal, avatars, the disc, progress rings) are round.
* **Lines are structure.** `--line` inside records, `--line-2` for the edges of things you can touch, `--line-3` for
  their hover. A 1.5px navy rule opens an editorial list (quotes, the register, the dossier steps, terms in short).
* **Depth is only for objects.** `--sh-lifted` for the member card and documents in scenes, `--sh-chip` for chips
  and small controls. Sections, content and lists are flat.
* **Type.** Three voices with separate jobs. Inter is the voice (the face the live trulinqid.com uses), with its
  optical size for display: headlines and big figures semibold (600) and tight (-.034em, -.042em for the h1), the way
  Apple sets display type; text at 400, leads at 400. Geist Mono is the record: dates,
  scores, codes, references. Caveat is the reviewer's hand (`--f-hand`), used only for margin notes. Sentence case,
  no tracked uppercase labels (the seal and the disc legends are the only ring text), no eyebrows, no numbered steps.
  One word or phrase in a display line may carry the ink (`.hl`): the thing the sentence is about, not decoration.

## Signature elements

1. **The seal.** `seal({ size })` in `src/js/ui.js`, or an empty `<span class="seal seal--md"></span>` that the boot
   fills. Sizes `xs` (16), `sm` (32), `md` (64), `lg` (112), `xl`. Under 56px the compact seal drops the ring text.
   `data-manual` seals stay hidden until `stamp(el)` issues them.
   The homepage headline writes in as the page is revealed (`pageRevealed` in `src/js/main.js`): each letter rises
   out of its word 18ms after the last, leaning back into place, ending on a plain full stop. Screen readers get one sentence (`.sr-only`); the split letters are `aria-hidden`. Letters set one by one
   lose the font's kerning, so the pairs that need it carry it back as `--k` (measured from Inter 600). `html.anim`,
   set before the first paint when motion is welcome, is what lets the letters start hidden.
2. **The reviewer's notes.** `.scribble`: a few words in blue ink with a hand-drawn pen stroke
   (`.scribble__pen`, two paths with `pathLength="1"`) pointing at what they are about. Rules: one note per section
   at most, never on every page head, it states one true thing that the page also says in text (so it can be
   `aria-hidden`), and it writes itself once when first seen (`initScribbles()`; `data-manual` notes are written by
   their page, like the hero note after the stamp lands). `.scribble--inline` sits in the flow, `.scribble--label` is
   the boxed label on the blue desk. The legal pages' "In short" labels use the same hand.
3. **Tabs on the desk.** `.scatter` lays chips at small fixed angles; choosing one straightens it. Used once, for the
   feature index under "trulinq features". Everywhere else chips sit straight (`.chip-row`).
4. **The disc.** `.disc` is the round call to act, flat brand blue, its legend on a ring and one word at its heart
   ("Apply", "Play", "Follow"), pressed on the edge of the members bezel, the film's top edge and the podcast card. Its
   legend turns into place as it arrives; under the pointer only the colour deepens.
5. **Portraits.** `portrait(member)` shows the member's own photo, or a monogram in one of four fixed tones. Photos are
   square crops made by `scripts/build-portraits.mjs` from a master in `assets/portraits/<slug>.jpg` into four WebP
   sizes in `public/portraits/`; the member's `photo` is then `/portraits/<slug>`.
   Placeholders (`placeholder: true`) render a blank silhouette, never initials.
6. **The member card.** `idCard(member)`: portrait with the seal on it, name, role and business, industry and place,
   grade, score bar and score.
7. **Records.** `.ledger` rows (label, leader, value); `.register` and `.matrix` tables; `.timeline` for dated
   events; `.redact` bars for private data that exists but is never shown.
8. **The globe.** The homepage globe is an orthographic 2D canvas: a paper sphere, a faint graticule, the land as an
   even grid of blue dots (`src/data/land.js`, generated by `scripts/gen-land.mjs` from Natural Earth) and each group
   of members as monograms where they work. It draws once and again only while someone turns it.
9. **The 3D rubber stamp.** `createStamp(canvas, host, options)` in `src/js/stamp3d.js`, rendered only while pressing.
   On the pricing page it stands over the plan itself, a "Verified Business" slip lying on the desk whose price follows
   the billing toggle, placed so its seal sits under the landing spot; it presses as the page arrives and on a click.
   On the homepage it presses twice: in the hero onto a real member's card, and under "Earn the stamp", where a
   smaller one, sized so its face matches the printed seal, comes down onto the sample card once the application
   reaches the third check. It squares up, presses, and the seal is printed with a ring of ink as the card takes the
   weight and its status turns from "In review" to "Trulinq Verified"; then it lifts away. On the podcast page it presses
   the seal onto the featured podcast's record, a slip on the desk with its sound drawn in ink, to say the team picked it;
   the slip and the press are the same as the pricing plan's (`slipStamp()` in `src/js/slip-stamp.js`). Its stage (`.how__press`)
   is placed by script so the landing spot sits on the seal. `lift` raises it above its rest height so it can arrive
   and leave, `softShadow` gives it a navy blur on paper. Without WebGL the seal is simply stamped.
10. **The loader.** The same one trulinqid.com plays, matched to its timings: on deep navy, a soft blue glow that
    breathes, the mark fading and growing in from 75% over 1s, "Welcome to" rising at 0.6s and "Trulinq." (blue full
    stop) at 0.9s, then at 2.4s the whole panel fades out over 0.7s onto the page. Like the original it plays once per
    browser tab, on whichever page is opened first (`sessionStorage` `tq-intro`), never with reduced motion,
    `?nomotion` or `?nointro`. It is timed entirely in CSS in `partials/head.html`, which decides before the first
    paint (`html.has-intro`; never name a page state after a component class, `.intro` would hide the whole
    document); the lettering is outlined paths (Inter and Inter Tight, as on the original), so it never waits for a
    font. `runIntro()` in `src/js/main.js` reads the CSS animation's own clock to resolve `pageRevealed` as the fade
    starts and `introDone` when it is gone. Everything that plays "the first time it is seen" waits for `introDone`.
    The glow breathes only for these three seconds.
11. **The feature scenes.** Each feature under "trulinq features" acts out its scene when it is chosen in the feature
    index (or focused), never under the pointer: a new post drops onto the feed, an offer and a need are tied with a
    "Mutual fit" knot, every room's voices are stamped, a vouch is rewritten and signed, a stamp is struck out and
    greys, the year of a stamp comes round again. At rest every card is complete; the scene is a bonus, never the
    content.
12. **The ink wash.** Under the homepage hero, the brand's blue tints move like ink through wet paper: a slow mesh
    gradient in `src/js/wash.js` (one WebGL triangle, a softmax of gaussian points, bent by two long waves and turned
    around one spot), after the kind of mesh gradient that swirls, but quieter and in the tokens' own colours, read
    at runtime: paper, `--ice-2`, `--ice`, `--ice-3`, `--ice-4` and `--sky` let 30 percent into paper. The palest
    paper sits under the headline and the copy, the 40 percent tint pools behind the stamp and the member's card and
    turns around them; stacked, the tints follow the card below the copy. Small blue text keeps 4.5:1 whatever
    drifts under it (the layout keeps the deep tints away, and a feathered floor in the shader catches the rest; the
    reviewer's note counts as small below 24px). Rendered at no more than 720px on its long side and scaled up,
    dithered by one step, at most 30 frames a second, paused off screen, still for reduced motion, and gone for forced
    colours or more contrast, where the panel's own gradient stays, as it does without WebGL.
13. **The film.** "The short version." sits between the audience line and "One stamp. Zero doubt.": the explainer the
    user supplied, in a frame the shape of the film (16:9, and a 4:5 cut on phones, where the presenter stays in frame
    throughout), its own first frame as the poster, and the disc pressed on its top edge beside the title so it is in
    view whenever the film is. Nothing is fetched until play is pressed (`preload="none"`, no source set); the cut is
    chosen for the screen then, the ring turns while the first frames arrive, and the poster crossfades into the film,
    which starts on that same frame, with its native controls. At the end the poster returns. A phone turned mid-film
    switches cut at the same second. Media lives in `src/media/` so Vite fingerprints it: H.264 High with the index
    at the front, 5.2 MB for 16:9 and 3.1 MB for 4:5, WebP posters of 17 to 41 KB, lazy and faded in over the
    poster's own average colour. The presenter is not named anywhere, since the film does not say who they are.
14. **The app, coming soon.** The mobile section from trulinqid.com, on a navy panel between the features and the
    quotes: its copy, its two points, its concept note, and an iPhone drawn in CSS from one width (`--pw`; a titanium
    band, black glass, keys, the island) whose paper screen is set in em, so it keeps its proportions at any size. Like
    the original it walks through Home, Discover, Rooms and Profile every 4.2 seconds while on screen (the stamp
    presses onto the profile, the score counts up, rows stagger in); a tap on a tab takes over, reduced motion holds it
    still. Unlike the original, nothing on it is invented: the profile, the members and their scores, the dates and
    the rooms come from the roster and the room list (`FEATURED.app` in `src/data/editorial.js`), with the members'
    own photos or monograms, and no counts or messages nobody wrote.
15. **The closing call.** Every page that asks for the sign-up ends the same way, just above the footer: a blue sheet
    with the big seal pressed half off its edge (rotated, cropped by the sheet; in the bottom corner on narrow
    screens), a large white line and one sentence written for that page, then the same actions and proof everywhere:
    Get verified, Request an invitation (membership is invite only, so the two always travel together), the real
    members who already carry the stamp (faces and first names of `FEATURED.world`, and how many more, read from the
    members when the call comes near; the build's verified count until then), and three facts that answer the last
    doubts: the price, that the ID is never public, and the review time. The markup is `partials/cta-seal.html` and
    `partials/cta-actions.html` (which includes `partials/cta-proof.html`) inside a `section.panel.panel--blue.cta`;
    the style is `.cta` in `components.css`. Pages that are themselves the sign-up (auth, verify, the dashboard) and
    the 404 do not have one; the invitation page ends on its own version (Already have a code?).
16. **One guide, no animals.** The only character is the guide (see "The guide and his stickers" under Motion), a sticker-style person, never a member and never an animal.
17. **The guides' objects.** Each guide has the thing it is about lying on the desk, drawn in HTML from the same
    vocabulary as the scenes (paper, redaction bars, ticks, silhouettes, the seal): a registry extract, a browser with
    its address read from the right, a profile under a lens, an invoice whose bank details changed, a company and the
    people with control under it, an ID beside the face that should match it. They are sized in em, so the container
    sets the scale (container units on the cards and the guide head), papers are `--paper` so they dim at night, and
    they live in `partials/art/<slug>.html`, used by the guide's head, its card and its share image.

## Conversion

Every page earns the next step honestly. One primary action, everywhere, under one label: Get verified (to
`/verify/`), in the header, the hero, at the point a page has made its case, and in the closing call. Membership is
invite only, so wherever Get verified is the main ask, Request an invitation (`/invite/`) is beside it, and the menu
says it in words (No code yet? Request an invitation). The facts that remove doubt sit next to the action they are
about: the price (from the billing configuration), that the ID is never public, that nothing is charged when you
apply (card payments are not connected), that a person reviews it, what to have ready. Proof is only ever real: the
members themselves, their real counts, exact excerpts of their own words. Forms ask for the least they need; passwords
can be shown before they are sent. Never: fake urgency or scarcity, invented numbers or testimonials, popups, sticky
bars, countdowns, dark patterns.

Since 2026-12-09 the path to joining is its own design:

- **Every section that makes a case ends on its own next step**, so nobody has to scroll to the bottom to act. Home:
  the hero carries both buttons; One stamp, zero doubt closes on a ruled row (Both checks, one application); each of
  the three steps says what to have ready (`.how__ready`); the score says that verification is 45 of its 100 points;
  the app says who it is for; the quotes close on Yours could be next. Pricing: a line under each plan's button says
  what it needs or costs to press it (`.plan__note`), the receipt and the comparison each end on Get verified. Trust:
  the anatomy carries the button. Every guide ends on `guide__next` (built in `src/build/blog.js`): the seal, Rather
  not run every check yourself?, Get verified and Browse the directory. The closing rows share one shape (a rule, a
  line of text on the left, the two actions on the right, stacked on phones) and arrive on view.
- **The invitation page** (`/invite/`, `src/js/pages/invite.js`): the request is a paper slip on a gold desk with the
  postage stamp from the contact letter (`partials/post-stamp.html`), in the first view, with three steps and their
  honest times beside it. It posts to the same `/contact` endpoint as the contact form. When email delivery is not
  configured the page says the request was saved and offers to send the same text by email as well; it never claims
  a reply is on its way. Below: the members who can share a code, and four questions next to a gold ticket whose stub
  tears off as it arrives. `/contact/?topic=invite` redirects here before the first paint.
- **The application** (`/verify/`): step one offers both ways in side by side (I have a code, I need a code). On
  phones the form comes before the checklist, under a one-line progress bar. A visitor who is not signed in makes
  the account on the last step, in place (email and password, the password never stored in the tab); the server
  still decides everything (invitation code, password rules, who is verified).
- **The review time is always hedged**: Most reviews finish within {{review.businessDays}} business days, or most or
  usually inside a sentence. Never an absolute promise (not Reviewed in 2 business days), anywhere: tapes, discs,
  proof lines, step lists.

## Search

Every page writes only its `<title>` (30 to 60 characters, the searched phrase first, ` · Trulinq` at the end when it
fits) and its meta description (120 to 160). Everything else a search engine or a link preview reads is built from
those, the page's address and `src/data`: `src/build/seo.js` adds the Open Graph and X cards, the robots defaults
(`max-image-preview:large`) and one JSON-LD graph per page (Trulinq as an Organization with its logo, contacts and
the live product as `sameAs`; the WebSite; the page with its breadcrumb trail; and what the page is about: a guide as
a BlogPosting with its sources as citations, a member's profile as a ProfilePage and Person with exactly the fields the
page shows, the plans as a Service with Offers, the film as a VideoObject, the directory's members as an ItemList).
Pages marked noindex (auth, dashboard, the generic profile, 404) lose their canonical link and get no graph. Nothing in
structured data says more than the page shows; there is no FAQPage markup, since Google no longer shows it.

`npm run gen` (before every build and dev start) writes the member pages, then `scripts/gen-seo.mjs` writes the
sitemap (each page's lastmod is the date of the last commit that changed it, a guide's its own `modified`), robots.txt
(everything crawlable but the API; the account pages stay crawlable so their noindex can be read), the guides' RSS feed
(`/blog/feed.xml`) and `llms.txt`. Words are in the HTML before any script runs: the legal pages are written from
`src/data/legal.js` and each member page carries its bio and record (`src/js/html.js` makes the same markup for the
build and the browser). `npm run check:seo`, after a build, runs the whole checklist on `dist/`: lengths, canonical,
cards, structured data, one h1, heading order, alt text, links and anchors, duplicates and em dashes.

**The guides.** One entry in `src/data/blog.js` (title, `seoTitle`, description, dek, dates, keywords, related guides)
feeds the index, the guide's head, byline, breadcrumb and related cards, its structured data, the sitemap, the feed and
`llms.txt`. The words live in `blog/<slug>/index.html` between `<!--guide-body-->` and `<!--/guide-body-->`; the build
reads them for the contents list (every `h2` with an `id`), the reading time and the citations (the links in
`ol.guide__sources`). A guide opens with the short answer, cites a primary source for every figure and rule (the agency,
registry, court or study that published it), names no invented people and shows no invented numbers, uses no em
dashes, and ends with its sources and the "About this guide" note, which says how it was made: researched and drafted
with AI, checked claim by claim against the sources, with the date they were last reviewed and where to send a
correction (Google asks for this, and the EU AI Act's Article 50 asks AI-assisted text on public-interest topics to
say so). When a fact is re-checked or changed, move `modified`. Its share image is the site's share card with the
guide's title and object (1200 by 630, `public/blog/<slug>/og.png`).

## Components (`src/styles/components.css`)

Buttons `.btn`: a label and, when it goes somewhere, a small disc carrying the arrow (`.btn__icon`) that inverts on
hover. Roles `--primary` (acts), `--ink` (commits), `--tint` (offers), `--ghost` (quiet), `--white` and `--ghost-light`
for blue panels, `--danger`; sizes 38/48/56px; `.is-busy` shows progress and disables. Text links are underlined
(`.link`, `.prose a`) or carry a chevron (`.arrow-link`). Tags `.tag`, filter `.chip`s with `aria-pressed` (on is
blue), `.segmented` (buttons or radios), fields (`.field`, `.field__label`, `.field__hint`, `.field__err`, `.input`,
`.select`, `.check`, `.switch`, `fieldset.field`), `.form-error` and `.form-note`, `.dialog`, `.toast`, `.acc`
accordions (a disc with a plus that turns blue when open), `.empty`, `.skeleton`, the score gauge (`gaugeHTML()`,
`factorsHTML()`, `runGauge()` in `src/js/gauge.js`), posts (`postHTML()`), endorsements (`.vouch-card`), `.phead`
page heads, the footer bezel and the menu.

## Forms

Labels always sit above fields; placeholders are examples, never labels. Errors appear on submit or on a server
answer, say what to do, move focus to the first problem, are announced through `aria-describedby` and disappear as
soon as the field is edited (`setInvalid()` and `clearOnEdit()` in `src/js/main.js`). A failed submission never clears
what was typed. Sensitive fields explain why they are needed. The verification application is kept in the tab's
session storage until it is submitted (never the ID document itself).

## Motion

Since 2026-12-02 the site moves like an Awwwards Site of the Day, inside the owner's rules: nothing is pinned, scrubbed
or tied to the scroll position, nothing follows the pointer, the header scrolls away, and every moment plays once, on
view, on one family of curves taken from recent winners (`--ease-x` .22/1/.36/1 for entrances and hovers, `--ease-pop`
for stickers and buttons, `--ease-io` for wipes). Start states live in CSS under `html.anim` (set before the first
paint) with safety timers, and scripts only add classes, so nothing flashes and nothing can stay hidden. With reduced
motion (or `?nomotion`) `html.anim` is never set and everything is simply in place.

The shared layer, `src/js/wow.js` and `src/styles/wow.css`, gives every page:
- **Headlines** rise word by word behind masks, a line at a time (.78s, 90ms between lines), in one ink: no accent
  word is ever set in another colour. The observer watches the headline, never the moving words.
- **Numbers** marked `data-countup` count up as they arrive.
- **Nothing moves on hover** (the owner's rule since the ATS build): buttons, links, rows and stickers change colour
  or underline only; a press gives a little. Words, never icons: no arrows, ticks, burgers, crosses, suns or moons
  ("Menu", "Close", "Light / Dark", "Yes / No", "Open / Close"). A confirmed line carries the seal in miniature (`.tick`).
- **Signature moves** (`CHOREO` in `src/js/wow.js`): every section arrives its own way, once, and no move repeats on a
  page: a document scanned behind a sky line (`scan`), papers dealt onto the desk (`deal`), a ledger written in from
  the left (`ledger`), a receipt printing in steps (`print`, `print-rows`), letters unfolding (`fold`, `unfold`), a
  phone turning to face you (`turn`), chips dropped onto the board (`drop`), cards rising from a deck (`stack`),
  columns standing up (`pillars`), cards turned over (`flip`), redaction lifting (`redact`), a form handed across
  (`drawer`) and digits rolling like a date stamp (`roll`). The globe spins round to Hilo as it arrives. Start states
  apply only under `.mv`, which the script sets, in the last style layer; when a move is done (`.mv-done`) the element
  is exactly as its page styles it. `refreshMoves()` serves lists a page draws after its data arrives.
- **The Motion switch** (footer, and the menu on phones) stops every loop at once and is remembered on the device;
  loops also rest off screen. With it off the next page opens like reduced motion.
- **The hand-over** (since 2026-12-09): following an internal link slides the desk's three sheets up one after
  another (ice, cream, navy, each tilted a little and settling flat). The navy sheet carries a card for where you are
  going: the seal is pressed, the destination's name rises through a mask (a member's name, a room, a guide's title,
  or the page's own name from `PLACES` in `src/js/wow.js`) with its address underneath in mono (`trulinq/pricing`),
  and the guide pops up from the bottom edge holding the stamp. The browser moves on at 560ms. On arrival,
  `partials/nav.html` writes the same card before the first paint, so the sheets lift away in the opposite order and
  the page's own entrances start as the last one leaves. It never waits for data or images, a 3s safety lifts it
  regardless, and it is skipped for links that open a new tab, download a file, stay on the same page or leave
  the site, for clicks with a modifier key, and whenever motion is reduced or switched off. Nothing heavy may start
  while the sheets cover the screen: WebGL start-up (a context and its shaders, which also stalls the browser's own
  frames) waits for `handOverDone()` from `src/js/wow.js`, so the 3D stamps (`src/js/stamp3d.js`) and the homepage
  ink (`heroWash` in `src/js/pages/home.js`) begin the moment the last sheet (ice) stops, 1.04s into the lift; on a
  direct visit it resolves at once. The page has then been on screen a while, so its stamp presses without the usual
  half-second pause (`arrivedByHandOver()`): the slip or card is set down as the sheets clear and the seal lands about
  0.6s later. Measured on the Mac's own graphics chip (2026-12-09): on all 47 pages the sheets start lifting 0.18 to
  0.23s after arrival, no long task starts while they move, and the hand-over plays at about 59 frames a second; the
  only dropped frames are at the moment the browser swaps documents.
- **Every block arrives** (`initFlow` in `src/js/main.js`, since 2026-12-09): after the signature moves, headline rises
  and entrances have claimed their elements, every remaining block below the first view (paragraphs, lists, tables,
  pictures, small headings, button rows, whole cards) rises 22px and fades in as it comes on screen, in reading
  order, with siblings stepping 70ms apart (capped at three steps). It takes the outermost block that holds nothing
  already animated, so nothing moves twice. Heroes, forms, table header rows, stickers, the walkthrough desk, the
  stamp stage, the globe and the score simulator are left alone. Turning Motion off part way down a page shows every
  waiting block at once.
- **The head of an inner page arrives in order** (`initHead` in `src/js/main.js`, since 2026-12-09): when a page comes
  in under cover (the loader, or the hand-over's sheets: `html.has-intro` or `html.wipe-in`), the line under its
  headline, its buttons and whatever else the head holds rise one after another, 90ms apart, starting as the sheets
  clear and the headline's words rise. The blocks are marked at the very start of `boot()`, before the page asks for
  its data, while the cover is still down, so nothing is ever seen to hide. A page opened directly keeps its head
  still. The homepage's hero keeps its own choreography; forms, stickers, stamps and anything with a signature move
  are skipped. Blocks just below a head that show in the first view rise the same way (`initFlow` treats a covered
  page as fresh).
- **The menu** is a full-screen navy sheet whose links rise one after another, with the guide waving.
- **The closing call** on every page: the seal comes down, its ink rings spread, the guide cheers, and the buttons
  and the three facts rise in after it.
- **The footer** signs off with the wordmark across the full width, rising letter by letter, the guide peeking over it
  and the seal pressed on its corner.
- **Tape banners** (from the Promote.fun board): a blue tape and a navy one crossing at a seam, running opposite ways,
  pausing on hover, with true lines only, a slash between them, hidden from screen readers. Why a marquee here: it is
  the evidence tape across a checked file, the one Promote.fun gesture the owner asked to borrow, used only at seams.

The guide and his stickers: an original sticker-style character (curly hair, round gold glasses, the brand-blue hoodie,
an ID lanyard) made with Figma AI on 2026-12-02 and cut out by `~/Skybound Clients/Trulinq/avatar-art/cutout.cjs` into
`public/stickers/`. Each pose lands with an overshoot and then floats (the one kind of loop allowed besides the hero
wash and the tapes); a tap gives it a wiggle; speech bubbles are decoration. He never covers text or controls
(`stkclear.cjs` checks him and his bubbles against every line of text on every page from 320 to 2560px wide,
`covered.py` checks controls); where a width leaves no free corner his bubble is hidden rather than moved onto words,
and under 360px he says nothing at all. He is never presented as a member. A pose shows once per page: where a page already peeks
over an edge (privacy, terms, 404) the footer's peeking guide stays away. Since 2026-12-09 he also turns up further down
six pages, each time in a section's empty top-right corner on wide screens and under its heading on phones (`.sec-stk`):
reading the score ruler with the magnifier ("Every point has a reason."), at the laptop in the Protection Studio ("It
never leaves your device."), shrugging beside the terms in short ("The short version."), with the magnifier under the
price comparison ("Every line, side by side."), over the Match people list ("Everyone here is checked.") and with the
thumbs-up and ID beside a member's endorsements ("One per person, always public.").

Page moments include the hero's checks ticking in before the 3D stamp presses and sends a ripple through the ink wash,
hand-drawn underlines writing themselves under each industry, the film scanned in, "Zero doubt." filling from
an outline while the documents are scanned and their redactions drawn on, the feature index (six names beside one stage
that moves on by itself, with a pause button), the score's "Try it" switches, quotes reading themselves in, the
directory's faces being dealt, the trust seal turning in, and the 404's digits dropping with the guide peeking over the
zero.

## Responsive and accessibility

**Every screen, one design.** Sizes are written in px and served in rem (`postcss.config.mjs`; hairlines under 2px,
SVG text and media query breakpoints stay in px), and the root size grows on large monitors, by width and by height,
whichever allows less (`html` in `base.css`): 16px up to a large laptop, about 1.08 at 1920 by 1080, 1.25 at 2560 by
1440, 1.3 on a 34 inch ultrawide, 1.5 on a 4K screen at full scale. So a 27, 34 or 40 inch monitor shows the same
composition as a laptop, larger, instead of a small column in the middle of the glass. Below that the conversion is
exact and nothing moves. A large tablet held upright gives the hero the height it needs rather than the whole screen; a
phone on its side sizes the hero title to the height it has; on the narrowest phones the header button sheds its disc
and then moves into the menu, so the logo never shrinks; the directory's row of faces sizes to the width.

**Readable in both themes.** Every visible piece of text, on every page, in both themes, must hold WCAG AA against
the pixels actually behind it (4.5:1, or 3:1 for large text): measured by photographing the page with and without
its text and comparing each glyph with what lies under it, so gradients, canvases and photos count. The hero's text
is also checked over ten minutes of the wash's motion. Logotype text (the seal's ring) is exempt, as WCAG allows.

Check every page at 280 (a folded phone's cover), 320, 360, 390, 430, 540 (one screen of a dual-screen phone), 768,
820, 884 (an unfolded phone), 1024 upright, 1114 (both screens), 1280, 1440, 1920, 2560, 3440 and 3840px wide, and
phones on their side (667 by 375, 844 by 390): no horizontal overflow, no clipped text, no orphaned headings, no
readable text under 11px. On touch screens every control offers at least 44px to hit: one block at the end of
`src/styles/utilities.css` (`@media (pointer: coarse)`, the last layer, so it holds over page styles) grows small
buttons, switches, chips and list links to 44px and gives lone text links their reach through padding that a negative
margin takes back out of the layout; a mouse never sees it (`taps.cjs` in the QA kit measures the real hit area of
every control on 37 pages). Phones get their own compositions, not a
squeezed desktop: the hero headline re-breaks for the width, the small feature tiles pair up, margin notes that would
crowd a small screen are left out, and the header becomes a menu dialog below 1024px (a navy cover around a paper
sheet) with a focus trap, Escape to close and its own close button. Headings follow the document outline; every
section is labelled; decorative graphics are hidden from assistive technology; the globe and portraits carry text
alternatives; focus is always visible.

## Page skeleton

```html
<!doctype html>
<html lang="en" class="no-js">
<head>
  <!--@include(partials/head.html)-->
  <title>Page · Trulinq</title>
  <meta name="description" content="…">
  <script type="module" src="/src/js/pages/PAGE.js"></script>
</head>
<body>
  <!--@include(partials/nav.html)-->
  <main id="main" class="page">
    <section class="panel panel--ice xhero" aria-labelledby="…"> … </section>
  </main>
  <!--@include(partials/footer.html)-->
</body>
</html>
```

`src/js/pages/PAGE.js`:
```js
import '../../styles/main.css';
import '../../styles/pages/PAGE.css';
import { boot } from '../main.js';
boot(async () => { /* build the page from data */ }, () => { /* optional: its one meaningful moment */ });
```
Each page stylesheet wraps its rules in `@layer pages { … }` and gives every section an `__inner` with
`max-width: var(--max); margin: 0 auto; padding: var(--sect-y) var(--gutter);`.

## Deploying

`main` deploys to Vercel automatically (https://tru-linq.vercel.app). `npm run deploy` publishes the GitHub Pages copy
(https://ausystems.github.io/TruLinq/) with `BASE_PATH=/TruLinq/`. Internal links go through `href()` in JavaScript and
are written root-relative in HTML; the build rewrites them for the base path. QA in a hidden browser pane can drive
GSAP with `window.__gsap.globalTimeline` and `ticker.tick()`.

Section signatures added on 2026-12-03, so no section is only a heading and a list: Match ties an offer and a need
with a thread and presses the seal on the knot, and marks its three lines with the same pieces drawn small (two slips and the seal, never numbers); Rooms and Feed say they are
empty honestly, with the guide shrugging in the room and pointing at the spot the first post will take; Get verified
lays a redacted passport on the reviewer's navy desk under the magnifier; Pricing prints what the price pays for as a
paper receipt with a torn foot and the seal; Contact's letter carries a perforated postage stamp printed with the
seal, and the guide points at the email addresses; the podcast's "why" ends on a full-width sound wave in sky and gold
that rises left to right; the blog's "how we write these" has the guide stamping a page; the trust report and the
pricing questions each get a guide pose of their own. Poses never repeat on a page.

New pages carried over from trulinqid.com on 2026-12-04, each with its own signature: Protection Studio (/protect/)
holds a contract to the light, a band passes down it once and leaves the owner's name woven across it, and the studio
under it watermarks the reader's own file in the browser (no upload code on the page; the centre mark is the plain
logo, never the Verified seal); the identity check demo (/identity-demo/) is four tabs on the reviewer's desk, each
laying its paper down, reading it with a light and ticking what passed, ending with the seal pressed on the card; the
score samples (/score-demo/) lay the six grades out as a ruler in proportion to their ranges (AAA in foil gold) with
three placeholder profiles pinned on it, then draw the five factors to scale as pillars on one baseline; a live profile
(/profile-sample/) reads Tyler Shirakawa's record as the page loads and explains each part beside it. Signed-in pages
(Your network, Messages, Notifications) are flat lists with faces and the seal; with no database they say so and show
nobody. The review desk (/admin/) presses the seal when an application is approved, the one place a stamp is issued.
New move: strike (what a thing doesn’t do is crossed out, line after line, in the words’ own ink so they keep full contrast).

The invitation page (/invite/, 2026-12-09) has its own two objects: the request slip (white day paper in both themes,
the postage stamp on its corner, the guide waving from its top edge) and the gold invitation ticket beside the
questions (eight code squares and a stub that tears away as it comes on screen).

## Colour (since 2026-12-02)

The owner asked for "a little bit, some colours" and found the pale backgrounds bland, so two warm notes from the
passport office joined the blues, each with a job:
- **Registry cream** (`--cream` #FBF4E6, `.panel--cream`): sections about documents and letters (the audience line,
  how it works, the quotes, legal pages, guides, the pricing slip). At night it becomes a warm desk (#17140F).
- **Foil gold** (`--gold` #F4B740, `.panel--gold` or `data-tone="gold"`): the evidence tape crossing the blue one, the
  guide's speech bubbles (white paper on gold fields), and one bold field on a page at most (the homepage map, the
  Match and Contact heads, the trust "in short", the podcast's follow card). Gold fields keep navy ink and day-paper
  objects in both themes.
Sections take turns in colour down every page (tint, cream, navy, gold, white, blue) so no two neighbours match, and
the film stands across the change from the tint to passport navy, running on into "One stamp. Zero doubt.".

## Checklist decisions (final-audit, 2026-12-02)

- Type: Inter for display and text (the faces trulinqid.com uses), Caveat only for the reviewer's handwritten notes,
  Geist Mono only for registry data; three weights in use (400, 500, 600).
- Kept on purpose: the tape marquees (reason above); the app phone, labelled as a concept because the owner asked for
  the app section; the intro loader, which copies trulinqid.com's own; the phone's metal frame shading, which is the
  object's material, not a decorative gradient; the feature index and the phone screens moving on by themselves while
  on screen, both pausable (pause button, Motion switch).
- Not used, by the owner's rules: smooth scroll, scroll-linked depth and a header that hides on scroll (the Framer
  defaults), because nothing on TruLinq is pinned, scrubbed or sticky.

## Speed

Measured on 2026-12-09 with `vitals.cjs` in the QA kit (a phone, the processor slowed four times, a slow 4G line, an
empty cache): on the homepage the first and largest paint is the hero's lead at about 0.9s, no layout shift, about
200ms of blocking work (the 3D stamp and the wash starting up); inner pages paint their lead at 0.7 to 0.8s with no
blocking work worth counting; member, trust and Match pages finish their largest paint (a seal or a photo) by 1.8s.
Two rules keep it there. Anything that appears late in the first view must not become the page's largest paint: an
unpressed seal is painted at a thousandth of opacity from the start (at zero the browser counted the seal's press,
rotated and enlarged, as the main content arriving 4.4s in). And the 3D stamp's library is its own file, loaded only
by pages that press a stamp.
