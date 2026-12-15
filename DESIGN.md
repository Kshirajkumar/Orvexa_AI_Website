# Orvexa Website — Landing Design System and Rules

> **Scope:** the public marketing website in this repository, described from the current implementation of the main landing page (`/`) and the shared chrome that now runs on every route. This document records what the design *is*, the rules that keep it consistent, and the things that must not be done to it. It does not authorise changing product claims, backend behaviour, auth, or legal wording.

Last updated: 13 December 2026.

---

## 1. Product intent and truth rules

Orvexa is a document-collection and invoice-preparation workflow for Chartered Accountants in India, in internal testing. The design exists to make that work feel calm, exact, and reviewable — never to imply more capability than exists.

The central principle:

> **AI can prepare the work. A person decides when it is ready.**

### Non-negotiable content rules

- Any sample client, invoice, amount, or figure is **labelled fictional** next to the thing itself, not only in a caption far below.
- Status language is exact: *internal testing*, *planned*, *not live* are distinct states and never blurred.
- The product **does not file returns** with any government portal. Never use "filed", "submitted", or "e-filed" to describe saving a result. Say "saved under client, year and month".
- Never claim time savings, accuracy gains, customer numbers, logos, testimonials, certifications, or a downloadable app unless each is true and approved.
- Pricing is stated plainly when known ("pricing not set yet" is acceptable and better than silence).
- Never ask visitors to upload client documents or credentials to marketing, waitlist, or research pages.
- AI extraction is described as optional, and the fields it does *not* read (GSTIN, tax splits) are stated rather than hidden.

---

## 2. Design direction

**Character:** calm, exact, a little warm. Paper, stamps, folders, ledgers — the material world of a CA's desk — rendered in ink-blue and white.

- **Quiet chrome, rich content.** Navigation, buttons, borders and labels stay neutral and restrained. Visual richness lives in exactly two places: the document scene and (future) a real product screenshot.
- **One accent.** A single blue does the emphasis work. No purple/blue hue gradients, no neon, no gradient text.
- **One idea per screenful.** Each section makes one point; repeating the same workflow in four sections is a failure.
- **Template test.** If the word "Orvexa" could be swapped for any other AI SaaS and the page still fits, the direction is too generic. Ledger vocabulary, ₹ lakh grouping, and the reviewed-stamp detail are what make it ours.

---

## 3. Tokens

Scoped to `.ox-home` (landing) and mirrored on `.ox-header` so the shared navbar renders correctly on every route.

| Token | Light | Dark | Use |
|---|---|---|---|
| Sky top | `#b9ddff` | `#041526` | Top of landing backdrop |
| Sky mid | `#e3f2ff` | `#020912` | Transitional atmosphere |
| Base | `#ffffff` | `#060d16` | Page canvas (not pure black) |
| Ink | `#04121f` | `#f1f8ff` | Headings and primary text |
| Muted | `#3f556c` | `#9db2c8` | Body and supporting copy |
| Blue (accent) | `#0a63c9` | `#8fcbff` | Emphasis, focus, active state |
| On blue | `#ffffff` | `#00101f` | Text/icons on blue fills |
| Line | `rgba(10,99,201,.17)` | `rgba(143,203,255,.19)` | Borders and dividers |
| Card | `rgba(255,255,255,.74)` | `rgba(8,19,32,.72)` | Translucent surfaces |
| Solid | `#ffffff` | `#07111d` | Opaque card/control surfaces |

**Contrast floors (measured, not guessed):** body text ≥ 4.5:1; large display text ≥ 3:1; UI borders and icons ≥ 3:1 against their surface. Blue `#0a63c9` on white is 5.77:1 and is the brand accent — do not lighten it for "softness".

**Radius scale:** controls `10px`, cards `16px`, panels `24px`, pills/avatars full. Nested radii must equal outer radius minus padding.

**Spacing grid:** 4px. Section rhythm uses `clamp(64px, 9vw, 112px)` vertical padding. No arbitrary `13px`/`27px` gaps.

---

## 4. Typography

| Role | Family | Weight | Notes |
|---|---|---|---|
| Display / headings | Bricolage Grotesque | 600–700 | Track ≥ −0.02em, line-height 1.05–1.15, `text-wrap: balance` |
| Body / UI | Public Sans | 400–600 | 15–18px, line-height 1.6–1.7, ≤ 60ch measure |
| Metadata / labels | IBM Plex Mono | 500 | Uppercase only for short status labels, never body copy |

Rules:

- Never weight 800+ for headings; hierarchy comes from size, colour and spacing.
- No single-word italic or colour accent inside a headline. The rotating hero word is the only coloured keyword, and it exists to communicate scope (GST/ITR/TDS/…), not decoration.
- All monetary figures use Indian grouping (`₹3,18,240`) with `font-variant-numeric: tabular-nums` so numbers do not jitter while typing.
- Minimum readable size: 13px for metadata, 15px for body, 11px absolute floor inside illustrations.
- Use `…` not `...`, curly quotes, and non-breaking spaces in brand names and `₹` amounts.

---

## 5. Layout

- Content container: `min(1220px, 100% − clamp(32px, 7vw, 112px))`. Navbar container: `min(1260px, 100% − 24px)`.
- Landing hero: two columns above 900px, single column below; scene sits bottom-aligned so it invites scroll rather than floating in dead space.
- Breakpoints: `1100px` (mega panel stacks), `900px` (sections stack, sticky workflow visual becomes inline), `760px` (nav collapses to hamburger), `600px` (single-column cards).
- Section anchors need `scroll-margin-top: 96px` so the sticky header never covers a heading.
- No horizontal overflow at any width; verify 320px and 390px, not just "mobile".

---

## 6. Components

### 6.1 Page backdrop (shared sky)

The sky is the site's signature, not a landing-page decoration.

- One component, `SkySurface`, renders the same `SkyBackdrop` canvas and light-blue gradient the landing uses: drifting clouds in light mode, faint stars in dark, thin wind lines throughout.
- It wraps **every public page**: `/product`, `/workflow-comparison`, `/get-app`, `/waitlist`, `/research`, `/privacy`, `/terms`, `/sitemap`, `/reset-password`, `/verify-email`, the branded 404, and any future route.
- The landing (`/`) renders its own instance inside `.ox-home`; it is not wrapped, so its rendering is byte-for-byte unchanged.
- `/portal` is deliberately excluded: it is the signed-in secure shell with its own opaque app surface, own theme scope, and no marketing decoration (see §1 and §12).
- Rules that keep the illusion seamless:
  - Page heroes must not paint an opaque band; `.ox-sky-surface .product-hero / .legal-hero / .site-directory-hero` are forced transparent, including a matching `html[data-theme="dark"]` override because dark theme rules are more specific.
  - Shells that painted their own paper (e.g. `.reset-page`) become transparent inside the surface.
  - `#root::before` ambient glow is disabled when the surface is present, so there are never two competing backdrops.
  - The shared navbar stays `sticky` above the canvas; page content sits at `z-index: 1`.
  - The canvas is fixed, `pointer-events: none`, `aria-hidden`, capped at 30fps, and paused when the tab is hidden.

### 6.2 Navbar (shared by every route)

One component (`src/home/OxHeader.tsx`), one look everywhere.

- Sticky pill bar, 62px tall, 16px radius, solid surface, hairline border. No glass blur, no shine.
- Left: brand glyph + wordmark. Centre: **How it works**, then three dropdown triggers — **Product**, **For practices**, **Resources** — each with a chevron that flips when open.
- Right: theme toggle (44×44), primary "Try the demo", hamburger under 760px.
- The dropdown opens on hover (mouse) and on click/Enter (keyboard), closes on Escape, scroll, blur-out, or pointer leaving. One panel at a time.
- Panel: full-width sheet under the bar, `nav-panel-in` 0.24s slide, solid background, 16px bottom radius.
- Panel content: mono kicker badge with icon, one heading, one sentence, one bordered CTA, then **three cards**. Each card = icon tile (36px, blue-tinted), title, one-line description, arrow. Cards have a visible border at rest and lift 2px with a blue-tinted border on hover/focus.
- On mobile the panel becomes a scrollable stack with a close button; cards collapse to icon + text rows.
- Scroll progress is decorative and `aria-hidden`.

### 6.3 Hero

- H1 is three lines: `Meet Orvexa.` / `It handles the <rotating word>` / `You handle what matters.`
- The rotating word is the only blue headline text. **Order rule:** `GST` always leads on first paint; every following pass plays `ITR, TDS, Bank Statements, Purchase Bills, Sales Invoices, Tax Notices, Receipts` in a freshly shuffled order, never repeating the same word back-to-back.
- Typing behaviour: letters type at ~78ms, hold ~1.5s, backspace at ~36ms. Headline space is reserved with a hidden sizer of the longest word so **nothing reflows**.
- With reduced motion, the word renders statically as `GST`; assistive tech receives the full list.
- Beneath: one-sentence, plain description, then **primary = "Try the 5-minute demo"**, secondary = "Join the waitlist". Never reverse this hierarchy.
- Fine print states: internal testing, fictional data, no real client documents, demo free, pricing not set.

### 6.4 Document scene

- CSS 3D stack of sample papers that files itself **once** (~1.1s) and then stays still. Two buttons replay "As they arrive" / "Filed and reviewed".
- A "Reviewed" stamp is the signature detail and appears only on an approved result.
- Sample data tag sits adjacent to the scene.
- No endless auto-looping; reduced motion shows the filed state immediately.

### 6.5 Sections

- **Chores** — three quote cards naming real recurring pains; one line each.
- **Workflow** — four numbered steps; step copy states what is optional, what is not extracted, and that nothing is filed with a government portal.
- **Trust strip** — four short assurances directly under the workflow (private by design, AI optional, you approve, your data yours). Only claims that are true.
- **Principles** — three steps: AI reads. Rules calculate. You approve. Single-open accordion (exactly one step open at a time, APG arrow/Home/End keys with automatic activation). The open step carries a small in-code scene that follows the same fictional invoice through reading, a fixed-rule arithmetic check and the signing-CA gate, ending in the Reviewed stamp. A three-segment progress track fills to the open step. Scroll-fill gradient text was removed; headlines are solid ink/muted.
- **Features** — six cards, each with a "what it does / what it does not do" tone. Followed by a static "Planned — not built yet" line. No marquee.
- **Roadmap** — Now / Next / Later, direction not dates.
- **Security** — guardrails, plus an explicit "not an independent audit or certification".
- **FAQ** — native `<details>`, one question open at a time is *not* forced (no `name` grouping) so answers can be read together.
- **Close** — one ask (demo) + one quiet secondary. Recap status and price honesty.
- **Footer** — links, labelled "Animations: On/Off" and "Dark mode: On/Off" toggles, contact email, legal line. Wordmark ≤ 10vw.

---

## 7. Motion

| Element | Duration / easing | Rule |
|---|---|---|
| Hover / focus feedback | 180–200ms ease | Colour, border, 2px lift only |
| Panel open | 240ms `cubic-bezier(.2,.7,.2,1)` | Transform + opacity |
| Section heading reveal | 550ms, staggered 55ms | Opacity/translate only, content present in DOM |
| Hero word typing | 78ms/char, hold 1.5s, 36ms backspace | Must reserve width |
| Cursor companions | spring follow | See below |
| Theme switch | 750ms circular reveal | View Transitions API, disabled under reduced motion |

**Cursor companions (cute objects):** five shapes — page, tick, rupee, plane, hex — orbit the pointer on a ring, spread evenly (72° apart), at staggered radii (30–62px). Every ~1.8–3s the slots reshuffle: angles are dealt in random order with jitter, radii come from a shuffled pool, and each shape eases to its new slot along the shortest arc. All five must stay distributed *around* the cursor, never bunched on one side and never trailing far behind it. They do not intercept clicks, do not appear on touch-only devices, and disappear while typing in a field.

**Sky backdrop:** drifting clouds by day, faint stars by night, thin wind lines throughout. Capped at 30fps, paused when the tab is hidden.

**Hard rules:**
- `prefers-reduced-motion` is honoured everywhere; the motion toggle must show complete final states.
- Animate `transform`/`opacity` only. No `transition: all`, no animating `left`/`width`/`height`.
- No infinite loops that cannot be paused (marquees, auto-toggling scenes) next to reading content.
- Text must never be unreadable because an animation has not finished.

---

## 8. Accessibility contract

- Semantic landmarks, one `<h1>`, ordered headings, skip link that actually moves focus (`tabindex="-1"` target).
- Visible `:focus-visible` ring (3px blue, 3px offset) on every interactive element; never `outline: none` without replacement.
- Minimum 44×44px targets for primary controls; 40px floor for footer links; no 16px-tall link rows.
- Icon-only buttons carry `aria-label`; decorative canvas/SVG carry `aria-hidden`.
- Popovers expose `aria-expanded` / `aria-controls`; Escape closes and returns focus.
- Contrast: see §3 floors. Never rely on colour alone to convey state.
- Forms: visible labels, inline errors, `aria-live` for async status, correct `type`/`autocomplete`, no paste blocking.
- Print and forced-colours modes must render solid, readable text (no ghost gradient text).

---

## 9. Performance budget

- Landing JS ≤ 180KB gzip; CSS ≤ 40KB gzip.
- Supabase must never be preloaded on marketing routes (loads lazily on reset-password/portal only).
- Fonts: max 4 weight files preloaded; no render-blocking font chain longer than one stylesheet.
- No CLS from images (explicit dimensions), fonts (size-adjusted fallbacks), or animated text (reserved width).
- Third-party embeds (demo iframe) must not steal focus and scroll the host page; guard involuntary scrolls.
- Canvas work pauses when hidden; scroll handlers are `requestAnimationFrame`-throttled.

---

## 10. Do / Don't

### Do

- State limits before benefits when the limit is material (no filing, no certification, no download).
- Put the demo before the waitlist; proof before commitment.
- Use ₹ Indian grouping, `14 Oct 2026` dates, "organised/authorised" spellings.
- Label every sample figure as fictional, right next to it.
- Keep one accent blue and let documents carry the richness.
- Keep the navbar identical on every route — same links, same panel, same behaviour.
- Test at 320px, 390px, 768px, 1440px, in light, dark, reduced-motion, keyboard-only.

### Don't

- Don't use gradient text, glow shadows, glassmorphism headers, shine sweeps, tilt-on-hover cards, or orbiting-cursor gimmicks *as content* — the cursor companions are the single allowed flourish and they stay decorative.
- Don't animate the hero headline for more than the rotating word; the rest must be readable instantly.
- Don't repeat the same workflow in four sections.
- Don't hide pricing, data-handling, or support answers behind silence.
- Don't use emoji as icons, ALL-CAPS body labels, or numbered markers where content is not a sequence.
- Don't ship a second nav, a second footer, or a second brand mark.
- Don't claim certifications, integrations, channels, or capabilities that are not live.
- Don't let a demo embed move the visitor's scroll position on load.
- Don't remove the axis of honesty to make a page look more complete.

---

## 11. Quality gates

Before any landing or chrome change ships:

- [ ] `npm run check-types` and `npm run build` pass.
- [ ] `npm run check:seo` validates every route.
- [ ] Navbar present and identical on `/`, `/product`, `/workflow-comparison`, `/get-app`, `/waitlist`, `/research`, `/privacy`, `/terms`, `/sitemap`, and the 404; no `.site-header` remnants.
- [ ] Dropdown opens by hover and keyboard, closes on Escape, and works on mobile.
- [ ] Cursor companions form a ring around the pointer (all sides), reshuffle without jumping, and vanish on touch input.
- [ ] Screenshots at 390px and 1440px in light and dark match the rules above.
- [ ] Contrast spot-check on every text role; focus visible on every control.
- [ ] Zero console errors; no horizontal scrollbar; no layout shift on load.
- [ ] Claims re-read against §1 before publishing.

---

## 12. Change control

- Keep product claims, legal copy, auth, portal, and analytics behaviour out of visual pull requests.
- Treat `/portal`, `/reset-password`, and `/verify-email` as sensitive flows: shared chrome only, no marketing decoration.
- Update this document whenever tokens, the navbar contract, section order, motion rules, or performance budgets change.
- Roll back rather than "fix forward" if a change breaks navigation, accessibility, or a claim's accuracy.
