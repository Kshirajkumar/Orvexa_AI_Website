# Orvexa Landing Page — Expert UI/UX, Psychology & Technical Audit

**Scope:** Main landing page only (`/`) in `Orvexa_AI_Website-main`
**Method:** Full code read (`src/home/*`, `src/main.tsx`, `src/styles.css`, `index.html`, `site-pages.json`), live render + screenshots at 1440px desktop, 768px tablet, 390px mobile, dark mode, reduced-motion (in `../audit-shots/`), production build metrics, contrast calculations from source hex values.
**Date:** 13 Dec 2026 · **Status:** Audit only — no site code was changed.

---

## Verdict in one paragraph

This is an unusually **honest** page (no fake testimonials, no fake logos, limits stated plainly) wrapped in a **generic AI-template skin** that undermines that honesty. The hero fails the 5-second test, the page is 9,292px tall on desktop (10,935px on mobile), two headline/body treatments are measurably unreadable (1.29:1 and 1.88:1 contrast), the real product is never shown, pricing and data-handling specifics — the only two things a CA actually needs before trusting you with client documents — are absent, and three competing conversion asks fight each other. An expert reviewer would not call this "bad design"; they would call it **demo-ware dressed as product, that apologises for itself afterwards**.

## What is genuinely good (keep these)

1. Honest status labelling everywhere — "working demo, not a released product", "No certification is claimed" (`Home.tsx:46,226,261`). No invented users/numbers.
2. "AI reads. Rules calculate. You approve." (`Home.tsx:28-32`) — the right principle for CAs, memorably phrased.
3. Indian localisation basics correct: ₹3,18,240 lakh grouping, `14 Oct 2026`, "organised / authorised" spellings.
4. Accessibility foundations above average: skip link, `aria-label`s on icon buttons, focus-visible rings (`home.css:30`), semantic `<details>` FAQ, `prefers-reduced-motion` honoured via `motion.tsx`, zero `<img>` CLS risk, zero console errors, no horizontal overflow at any tested width.
5. Plain, non-hype tone on the page itself — no exclamation spam, no "supercharge".

---

## CRITICAL findings

### F01 — Hero fails the 5-second test: brand + vague promise, no category
- **Where:** `src/home/Home.tsx:127-132`
- **Evidence:** H1 = "Meet Orvexa. It handles the work. You handle what matters." Subhead says the category only in passing ("collects client documents, reads the invoices").
- **Why experts flag it:** "Handles the work" fits payroll, email, or filing software. A CA scanning between calls cannot tell: GST? ITR? Audit? Bookkeeping? What is automated *today*?
- **Fix:** Category + today's job in the H1/subhead. E.g. H1: "Purchase bills in. Checked invoice details out." Subhead: "For Indian CAs in internal testing: clients upload bills to an invite-only portal; Orvexa prepares invoice dates, parties and totals for your side-by-side approval. It does not file returns."

### F02 — Present-tense promise contradicts the buried disclaimers
- **Where:** `Home.tsx:132` vs `Home.tsx:46, 226, 261`
- **Evidence:** "Orvexa collects…, reads the invoices…" (present tense) vs "Not for public use yet… internal testing", "production security hardening is still to come" — 60–70% down the page.
- **Why it hurts:** Reads as product first, retraction later. Once a CA feels misled in the hero, later honesty looks like fine print.
- **Fix:** Status in the hero fine-print itself: "…currently in internal testing with fictional data. Not yet for real client documents."

### F03 — Typewriter hero hides the payoff; screenshots literally cut the headline
- **Where:** `Home.tsx:128-130`, `text.tsx:40-54`, `home.css:59` (`.ox-ghost {visibility:hidden}`)
- **Evidence:** Line 3 finishes typing ≈2.3s in. In our 3.2s screenshot the rotator is still mid-word: "Less time retyping to|". Anyone screenshotting, sharing, printing, or bouncing in <2s sees a truncated headline.
- **Why it hurts:** Motion-first design taxes comprehension — the exact opposite of the product's promise (saving time). Screen-capture/social-share = the most common way this page will be forwarded in CA WhatsApp groups.
- **Fix:** Render H1 in full immediately. Animate colour/emphasis only. Keep typing effects below the fold if anywhere.

### F04 — No data-handling specifics where a CA's first objection lives
- **Where:** `Home.tsx:254-262, 49, 53`
- **Evidence:** Security section states guardrails and non-certification, but never: storage country/region, encryption at rest/in transit, who can access documents, AI-provider data use/retention, retention/deletion period, export-on-exit, sub-processors. FAQ: "Check the product settings and the privacy notice before using real client documents" + "Never upload client documents to the website" — the boundary between website and product is unexplained.
- **Why it hurts:** For a CA, confidentiality is a professional duty (ICAI Code of Ethics, DPDP Act 2023 expectations), not a bullet point. "Check elsewhere" reads as evasion; the paradox ("product wants documents / never upload documents") confuses.
- **Fix:** 4-line trust strip under the hero workflow + linked detail: storage region, encryption, "documents are not used to train models" *only if true*, retention/deletion on request, "AI reading is optional, off unless you enable it". Never claim what is not implemented.

### F05 — No pricing anywhere on the landing page
- **Where:** Absence — no price, range, per-firm basis, or "not set" statement (`Home.tsx` whole file).
- **Why it hurts:** Price opacity is the #1 silent bounce reason for professional-tool buyers. CAs compare against Tally/Excel staff cost mentally; silence lets them assume enterprise pricing.
- **Fix:** One honest line: "Expected pilot pricing: ₹X/firm/month + GST. Demo is free, no card." — or if genuinely undecided: "Pricing not set — pilot partners help set it." Silence is the worst option.

### F06 — "It is filed where it belongs" implies government filing
- **Where:** `Workflow.tsx:9` vs `Home.tsx:47` ("No. Government filing is not live")
- **Why it hurts:** To a CA, "filed" means a return submitted to a portal. The step title promises the one thing the FAQ denies. Experts catch this contradiction instantly.
- **Fix:** Rename: "Saved under client › year › month".

### F07 — Extraction shown is unfit for a purchase register, and the page never says so
- **Where:** `Workflow.tsx:12` — fields shown: Supplier, Invoice no., Date, Total. Nothing else.
- **Why it hurts:** No GSTIN, taxable value, CGST/SGST/IGST split. A CA immediately asks "so what do I still type myself?" and feels the demo cherry-picked the easy 4 fields.
- **Fix:** State the exact extracted field list *and* what is deliberately not extracted. Honesty here builds more trust than the demo.

### F08 — Two text treatments are measurably unreadable
- **Where:** `home.css:158` (Principles) and `home.css:123` (Workflow steps)
- **Evidence (calculated from source hex):** Principles unfilled text = blue at 17% opacity on white = **#d5e4f6 ≈ 1.29:1 contrast** (WCAG AA needs 4.5:1, large text 3:1). Inactive workflow steps at `opacity:.38` ≈ **1.88:1**. Screenshots confirm: both sections look like ghost/faded placeholder text.
- **Why it hurts:** Fails WCAG 2.2 AA; also fails in sunlight, on cheap office monitors, and for older CA users. The "scroll to fill" effect means many visitors *never* see the filled state.
- **Fix:** Fill from a readable base (muted at ≥4.5:1) to ink — never from near-white. Inactive steps: opacity ≥0.65 or full opacity with a smaller visual de-emphasis (size/weight), not transparency on body copy.

### F09 — Anchored headings hide under the sticky header
- **Where:** `home.css:105` — `.ox-section { scroll-margin-top: 40px }` vs header ≈76px tall (62px bar + 12px padding + progress bar, `home.css:35-36,46`).
- **Evidence:** Clicking "Features / Security / FAQ" in nav lands with the section heading covered by the pill header.
- **Fix:** `scroll-margin-top: 96px` (measure actual header height). One-line fix, high visibility.

### F10 — The page is 9,292px long and tells the same story four times
- **Where:** Measured `document.scrollHeight`: 9,292px desktop, 10,935px mobile. Workflow steps forced to `min-height:62vh` each (`home.css:123`); story repeated in Chores → Workflow → Principles → Features → Roadmap-"Now" (`Home.tsx:214-264`).
- **Why it hurts:** Serial-position bloat. Scanners (most CAs) meet the same workflow 4× before reaching trust/FAQ, and the footer CTA sits ~10 viewports down. Peak-end rule: most visitors' *end* experience is abandonment mid-page, not your closing CTA.
- **Fix:** Cut one full repetition (merge Roadmap-"Now" into Features intro), cap workflow steps at natural height, move Security up (F13). Target ≤6,500px desktop.

---

## HIGH findings

### F11 — CTA hierarchy is backwards, and three different asks compete
- **Where:** `Home.tsx:111, 135-136, 278-279`
- **Evidence:** Primary button = "Join the waitlist" (for an unreleased product); the actual proof — "Try the live demo" — is styled quiet/secondary. Closing section pairs waitlist against "Tell us how you work" (/research survey) at the peak-end moment.
- **Psychology:** Hick's law + peak-end. Two asks at the end halves both. Leading with the commitment ask before the proof ask inverts the trust ladder.
- **Fix:** Primary = "Try the 5-minute demo"; secondary = waitlist. Closing: ONE ask + one recap line (what it is, status, price-if-known).

### F12 — Waitlist value is undefined
- **Where:** `Home.tsx:52` — "It is free and does not guarantee beta access." No cohort size, date, or selection criteria anywhere.
- **Fix:** "Private beta: [month], ~[N] firms, chosen by practice fit. Join by [date] for first cohort." If undecided, say exactly that.

### F13 — Security answers the objection at ~70% scroll depth
- **Where:** `Home.tsx:254-264`, after Features + Roadmap.
- **Fix:** Move a 3-line security strip directly under Workflow; keep the full section later. Objections answered late are answered never (most visitors won't reach them).

### F14 — "You approve" is repeated 5× without defining the key word
- **Where:** `Home.tsx:29-31, 258-261`; `Workflow.tsx:8`
- **Evidence:** "Nothing consequential happens without your say" — "consequential" is never defined with CA examples.
- **Psychology:** Repetition without definition breeds anxiety ("…so what *does* happen without me?") and bloat.
- **Fix:** State once, define: "consequential = approving an extracted value, exporting, or sharing — never automatic."

### F15 — No Excel/Tally/export/migration answer
- **Where:** Absence. "Reviewed output" (`Home.tsx:40`) never says what format it is.
- **Why it hurts:** CAs live in Excel and Tally. A tool that can't say how data leaves it is a dead end in their mind.
- **Fix:** One line in Features/FAQ: export formats available today, or explicitly "export on roadmap; demo is view-only."

### F16 — Telegram-first design fights Indian client reality
- **Where:** `Home.tsx:35, 50`; `Workflow.tsx:6`
- **Evidence:** Clients "chat on Telegram, upload via portal, CA reviews on desktop" — a 3-system relay. Indian clients live on WhatsApp; FAQ admits WhatsApp is "not generally available" without saying why.
- **Fix:** Lead with the portal link flow (the part clients actually touch), demote Telegram to a note, and give the honest WhatsApp reason (channel approval/cost — whatever is true).

### F17 — Five absence-objections nobody answers
No platform spec (Windows-only? Mac? offline?), no support promise (hours, IST, language), no onboarding/training, no ICAI/DPDP/confidentiality-duty language, no data-ownership/exit/deletion answer. Each absence is a reason a cautious CA closes the tab. **Fix:** one compact "Good to know" strip or 4 FAQ entries — only claims that are true today.

### F18 — Five shapes orbit the visitor's cursor, forever
- **Where:** `CursorCompanions.tsx:7-13` (page, tick, rupee, plane, hex at 58–88px radius), canvas `z-index:8` over content (`styles.css:58`).
- **Evidence:** Constant spring-follow motion (`sin(time/…)`) around the exact point the user is trying to read/click. `pointer-events:none` prevents click-blocking but not visual occlusion or motion sickness.
- **Expert view:** This is the single most "AI-template gimmick" element on the page, and it's aimed at older office laptops/users. **Fix:** Delete it. If kept, desktop-fine-pointer + motion-on only, faded to <0.3 opacity — but deletion is the professional call.

### F19 — Two full-screen canvases animate forever
- **Where:** `SkyBackdrop.tsx` (30fps rAF loop, 9 sine lines × width/16 points + radial-gradient clouds every frame, `SkyBackdrop.tsx:58-69`), `CursorCompanions`, `FilingScene` tilt on every `pointermove`.
- **Why it hurts:** CPU/battery burn on low-end office hardware (the CA audience), moving cloud blobs behind body text vary its effective contrast, and a forever-moving background behind text is a known readability tax. Reduced-motion is respected (`motion.tsx`) — credit — but default-on is the problem.
- **Fix:** Static gradient + one still frame by default; animate only on explicit opt-in, pause when section is off-screen (`IntersectionObserver`), respect `document.hidden` (partially done).

### F20 — Touch targets measured below usable size
- **Where (measured in browser):** footer links **16px tall** (no padding, `home.css:204`), nav links 34px, header icon buttons 40×40px, scene toggle buttons 36px, logo 31px.
- **Standard:** WCAG 2.2 AA minimum is 24px (footer fails even that); platform guidance (Apple HIG/WCAG AAA) is 44px. On a phone in a moving auto-rickshaw of a day, 16px footer links are unusable.
- **Fix:** Footer links get padding to ≥40px tall rows; header icons 44px; scene toggles ≥44px. (Primary CTAs at 54px are correct — keep.)

### F21 — Filing-scene text renders at ~8px on phones
- **Where:** `home.css:78, 88` — scene scales with `2.05cqw`; at 390px width the base size ≈7.3px, clamped to `max(1.05em, 8px)` for sheet text.
- **Evidence:** Mobile screenshot: "Tax invoice / Sample Supplies / ₹49,560" is borderline legible; secondary lines are not.
- **Fix:** Floor the scene type at 11px even if papers must grow, or simplify the mobile scene (fewer papers, bigger type). WCAG has no px minimum, but 8px body text is an expert red flag regardless.

### F22 — Landing visitors download a portal's worth of JavaScript and CSS
- **Where (production build):** `dist/assets` — supabase chunk **218KB** modulepreloaded on `/` (`main.tsx:3` static import), main CSS **191KB** containing every page's styles (`styles.css` is 2,380 lines for all routes), React 138KB. Fonts: 3 families, 10 files, render-blocking stylesheet, no `preload` (`index.html:14-17`).
- **Why it hurts:** A CA on office broadband/4G pays ~500KB+ before the typewriter even starts — for a page whose hero needs none of Supabase. Portal code is correctly lazy (`main.tsx:13`); Supabase and all-pages CSS are not.
- **Fix:** Dynamic-import Supabase only on routes that need it; split CSS per route (or CSS modules/code-split `styles.css`); preload the 1–2 critical font files, drop unused weights (Public Sans 700 and Bricolage 500 are loaded but barely used on `/`).

### F23 — Three infinite loops with no pause/stop control
- **Where:** FilingScene auto-toggles every 2.8s/4.6s forever (`FilingScene.tsx:22-28`), hero Rotator loops forever (`text.tsx:65-75`), planned-features marquee 34s linear (`home.css:168`) — pause exists only on hover (not keyboard/touch).
- **Standard:** WCAG 2.2.2: auto-moving content >5s alongside other content needs pause/stop/hide. The scene's two toggle buttons partially serve as controls, but they *change state* rather than pause cleanly.
- **Fix:** Marquee: pause on focus-within too, or static wrap on mobile. Rotator: stop after one full cycle. Scene: stop auto-cycling after first filing; let the buttons remain the only trigger.

### F24 — The skin says "AI template" while the copy says "honest"
- **Where:** `home.css:49-54` (button shine-sweep animating `left`, hover lift + coloured glow shadow), `:36` (glass pill header with `backdrop-filter: blur(18px) saturate(1.3)`), `:11` (full-page sky gradient — visible as a hard horizontal "horizon" line in the desktop screenshot), `:163` (radial spotlight + 3D tilt cards), `:158` (gradient-clipped text).
- **Expert view:** Shine sweeps, glows, glass pill, gradient text, tilt-cards and a sky with wind lines are the canonical generated-SaaS tells. They actively contradict the page's own honest positioning and make it interchangeable with any AI wrapper startup (the "swap the name" test fails).
- **Fix:** Quiet chrome: solid buttons (one accent), hairline borders, no shine/glow/tilt. Keep colour richness in ONE place — the documents themselves (see Direction in the plan below).

### F25 — The real product is never shown
- **Where:** Hero visual is a 3D CSS illustration (`FilingScene.tsx`); no app screenshot anywhere on `/`. The comparison page link exists only in the footer (`Home.tsx:295`).
- **Fix:** One real (even demo-data) product screenshot in the Workflow section, labelled sample data. A demo *is* your best proof — demote the illustration, promote the product.

---

## MEDIUM findings

### F26 — Copy tells that signal templating
- Every headline ends with a period (`Home.tsx:216,226,245,256,268,275`) — short strings shouldn't; mixing this with sentence-case body copy is a tell.
- CTA label drift: "Join waitlist" (header) vs "Join the waitlist" (hero/close) (`Home.tsx:111,135,278`).
- Subject-less fragment: "Set when document requests go out and cut repeat follow-ups" (`Home.tsx:36`).
- "A qualified person / a person signs off" (`Home.tsx:31,259`) evades accountability — say "the signing CA/partner in your firm".
- Footer "Get the app" (`Home.tsx:295`) implies a download; the get-app page says coming soon. Relabel "(coming soon)".
- "Tell us how you work" closing CTA sends to a multi-question survey (`/research`) *before* any value is received — survey burden at peak-end.

### F27 — Planned features get the same visual weight as live ones
- **Where:** `Home.tsx:235-240` marquee — Deadline tracking, Tax-form generation, "Authorised filing pathways", WhatsApp, Books — scrolling at display size with only a 12px "planned" pill distinguishing them.
- **Fix:** Pin a clear "Planned — not available" heading above a static list, or remove the marquee (also fixes F23). Future features at hero-adjacent weight blur the built/planned boundary experts check first.

### F28 — No radius or spacing system (values invented per element)
- **Where:** `home.css` radii in use: 4, 8, 9, 10, 12, 13, 14, 15, 18, 22, 24, 30px. Buttons 15px, small buttons 12px, header 18px, cards 24px, visual 30px, tags 9px.
- Spacing off-grid values: nav padding `9px 13px`, gaps 14/22/26px, intro margin 52px. Nested-radius rule violated in places (inner radius must = outer − padding).
- **Fix:** Adopt a 3-step radius scale (controls 10, cards 16, panels 24) and a 4px spacing grid; one pass over `home.css` fixes all of it.

### F29 — Typography: heavy weights, tight tracking, inconsistent numbers
- **Where:** Headings all weight 800 (`home.css:66,107,158`), hero tracking −0.045em, principles −0.055em; a cluster of 12px meta text (`home.css:99,128,133,172,209`); amounts formatted three ways — `₹3,18,240` (no decimals, `FilingScene.tsx:7`), `₹49,560.00` (`Workflow.tsx:12`), `₹49,560` — with no `tabular-nums`, so typed amounts visibly jitter in width.
- **Fix:** Weights 500–700 max for headings (hierarchy via size/colour), tracking ≥−0.02em below 40px, one currency format (Indian grouping, no decimals in display), `font-variant-numeric: tabular-nums` on all figures.

### F30 — Hero composition leaves dead space and breaks awkwardly on mobile
- **Evidence:** Desktop screenshot — content block ends ~65% down the viewport; a quarter-screen of empty sky below the scene toggle. Mobile screenshot — the invoice stack is sliced mid-paper at the fold, reading as a rendering bug.
- **Fix:** Let the product visual rise from the bottom edge (inviting scroll) or vertically centre content *including* the toggle; on mobile, scene height/aspect chosen so it isn't guillotined at 100svh.

### F31 — Header clutter: 5 links + 2 mystery icons + CTA + hamburger
- **Where:** `Home.tsx:98-118`. The animation toggle is a spark icon (AI cliché) whose meaning is title-attribute-only; at ≤1040px (`home.css:217`) tablets lose inline nav entirely though 768px could fit compact links.
- **Fix:** 3 nav links max + CTA. Move theme/animation toggles to the footer with text labels ("Animations: On/Off", "Dark mode"). Keep hamburger breakpoint at ≤640px.

### F32 — Heading/section reveal tricks hide content from slow readers, print, and forced-colours mode
- **Where:** `text.tsx:87-98` (words translated 115% inside overflow masks until 40% visible), `home.css:158` (transparent gradient-clipped text), `home.css:206-208` (footer wordmark).
- **Evidence:** No-JS or pre-observer paint = blank headings (screen readers get `aria-label`, sighted users get nothing); gradient-clipped transparent text vanishes in Windows forced-colours mode and prints as nothing.
- **Fix:** Reveal via opacity/transform on the whole heading (content visible by default, animation enhances), `background-clip:text` only over a solid `color` fallback via `@supports`, and a print stylesheet that forces solid ink.

### F33 — Animation/performance code smells an expert spots in review
- `home.css:50` — button shine animates `left` (layout property) instead of `transform`. `home.css:93,153` — `transition:.3s ease` / `.45s ease` = implicit `transition: all`.
- `Home.tsx:163-166`, `Workflow.tsx:60-68` — `getBoundingClientRect()` on every scroll event, unthrottled (no rAF batching).
- `FilingScene.tsx:33-36` — whole-window tilt (10–16°) on every pointermove: the hero swims while the user reads or moves toward a CTA (vestibular annoyance; also expensive).
- **Fix:** list transition properties explicitly; throttle scroll handlers with rAF; remove window tilt (keep card-level hover at most).

### F34 — Meta/SEO is good in production but fragile in source
- **Credit:** Built `dist/index.html` correctly has canonical, OG/Twitter, JSON-LD (Organization + WebPage) via the build generator.
- **Issues:** Source `index.html` has none of it (dev/local previews and any pipeline that skips `generate-site-files.mjs` ship bare); `theme-color #f5f7fa` matches neither the light sky (#b9ddff) nor dark mode (browser chrome flashes light in dark mode); `og:locale en_US` for an India-only product (→ `en_IN`); description "intelligent automation for the work that takes time" is generic hype that contradicts the page's honest tone and wastes the search snippet (→ category + status + "for Chartered Accountants in India").

### F35 — Footer spends a viewport on a vanity wordmark, offers no way to reach a human
- **Where:** `home.css:206` — "Orvexa" at up to 290px (≈25% of the desktop page height in one decorative element), `aria-hidden`, pushing legal text below.
- **Absences:** No contact/support email, no entity/address, no social links — for a trust product aimed at CAs, "who do I email if something breaks?" is unanswered.
- **Fix:** Wordmark ≤10vw or remove; add one contact line ("Questions? care@… — replies within one working day" *only if true*).

### F36 — Sample-data labelling is easy to miss, and the sample is stale
- **Where:** Disclaimers only in 12px captions (`FilingScene.tsx:78`, `Workflow.tsx:91`); same `INV-0417 / Sample Supplies / ₹49,560` reused in hero scene, chat mock, fields mock and review mock — attentive visitors notice the loop.
- Dates say "October 2026 / this month" (`FilingScene.tsx:7`, `Workflow.tsx:6`) — already a past month at audit date (Dec 2026).
- **Fix:** Adjacent "Sample data" tag on each mock; vary the samples; generate dates relative to today.

### F37 — Dark mode: pure-black base, mismatched chrome
- **Where:** `home.css:14` `--base:#000000`; verified screenshot: cards/borders nearly merge into the background, theme-color stays light (F34), starfield twinkles behind text.
- **Fix:** Base `#060d16` (tinted near-black from the same ramp), borders at higher opacity in dark, theme-color swapped with theme.

### F38 — Keyboard/AT nits beneath the good foundations
- Skip link scrolls but focus never moves (`<main id="main">` has no `tabindex="-1"`, `Home.tsx:209-211`) — keyboard users land back at the top.
- Mobile menu: Esc closes (`Home.tsx:90`) but focus isn't returned to the menu button; no focus trap (acceptable for a disclosure nav, but return-focus is expected).
- FAQ `<details name="faq">` exclusive accordion: no way to link to a specific answer, and open state isn't reflected in URL.
- Nav has no `aria-current` on the active section/page.
- **Fix:** `tabIndex={-1}` on main + focus it in the skip handler; return focus on Esc; drop `name="faq"` or sync open question to hash.

### F39 — No-JS and print are blank/chaotic
- React SPA: with JS disabled `/` renders an empty root. Crawlers run JS so SEO survives, but no-JS/forums/embed previews get nothing.
- No print stylesheet: 9,292px of animated canvas screens print as dozens of confetti pages; gradient text (F32) prints invisible.
- **Fix:** Print CSS (hide canvases/header toggles/marquee, solid text); consider a static `<noscript>` hero summary. Low priority vs F01–F10.

### F40 — Brand leftovers an expert finds in 30 seconds
- `public/taxflow-ai-logo.svg` + `taxflow-ai-logo-dark.svg` shipped alongside Orvexa logos; package still named `taxflow-ai-website` (`package.json:2`); localStorage keys `taxflow_website_theme/motion` (`Home.tsx:64`, `motion.tsx:9,34`).
- **Why it matters:** Dead brand assets in `public/` are deployed and indexable; they signal a half-finished rebrand to anyone who looks (competitors, journalists, hiring candidates).
- **Fix:** Delete taxflow assets, rename package/keys (migrate storage keys once).

---

## LOW findings

- **F41** Blinking caret persists forever on the hero's last line (`keepCaret`, `Home.tsx:130`) — a permanent blinking block beside the payoff line.
- **F42** "Less time ___" rotator repeats the chores already listed directly below it (`Home.tsx:133` vs `:22-26`) — redundancy in the first viewport where every element must earn its place.
- **F43** Scroll-progress bar width misaligns with the header pill (`home.css:46` `calc(100% - 64px)` vs pill `calc(100% - 24px)`) — a 2px line visibly not matching its container.
- **F44** Icon sizes jump 14/17/18/20/24px by context with no scale rationale (`ui.tsx` callers) — pick 16/20 and keep stroke 1.7 (the stroke consistency itself is good).
- **F45** GSTIN-free sample invoice numbers (`INV-0417`) and "Ref. 0192" notice paper in the hero scene add realism noise without meaning (`FilingScene.tsx:10`).
- **F46** `prefers-color-scheme` JS theme default (`main.tsx:87`) can fight the manual toggle on first paint; `theme-init.js` mitigates flash — verify toggle-after-system-dark once in QA.

### Explicitly NOT problems (checked)
No emoji-as-icons · no purple/blue hue gradient on colours (sky is single-hue blue) · no invented testimonials/numbers · no `user-scalable=no` · no horizontal overflow at 390/768/1440 · focus rings exist and are visible · form-free landing (no fake inputs) · Lucide-style icons hand-drawn consistently (one stroke, `ui.tsx:35`).

---

## THE FIX PLAN

### Design direction (decide this first — everything follows)

- **Product:** Document-collection + invoice-preparation for solo Indian CAs, with the CA approving everything. Internal testing today.
- **Character:** Calm, exact, a little warm. (Not "clean/modern/premium" — those describe every template.)
- **World:** Paper, stamps, filing folders, ledgers. Tinted neutrals toward ink-blue paper; the one accent is stamp-blue `#0a63c9` (already your brand blue — keep it, it has contrast 5.77:1).
- **Moments (richness lives here only):** (1) the document stack itself — real-looking invoice paper with weight/shadow; (2) one real app screenshot (demo data) in Workflow. Everything else quiet.
- **Signature:** The rubber-stamp "Reviewed" — used only where a human approved something. One detail, only this product.
- **Template test:** Swap "Orvexa" for any AI SaaS name — today it still fits. After this direction: ledger-stamp + CA-vocabulary copy ("purchase register", "signing CA", "client › year › month") makes it unmistakably yours.

### Phase 0 — Quick wins (½–1 day, no redesign)

| # | Fix | Findings | Effort |
|---|-----|----------|--------|
| 1 | `scroll-margin-top: 96px` on sections | F09 | XS |
| 2 | Hero fine-print adds status: "…in internal testing with fictional data; not yet for real client documents" | F02 | XS |
| 3 | Rename step 4 "It is filed where it belongs" → "Saved under client › year › month" | F06 | XS |
| 4 | Swap CTA hierarchy: demo primary, waitlist secondary; standardise "Join the waitlist" | F11, F26 | S |
| 5 | Delete `CursorCompanions` from Home (one line) | F18 | XS |
| 6 | Principles/workflows contrast: readable base colour, inactive opacity ≥0.65 | F08 | S |
| 7 | Delete taxflow logo files from `public/` | F40 | XS |
| 8 | Footer link padding → ≥40px tall rows; header icons 44px | F20 | S |
| 9 | theme-color per theme; `og:locale en_IN`; meta description rewrite | F34 | S |
| 10 | Skip link moves focus (`tabIndex={-1}` on main) | F38 | XS |

### Phase 1 — Conversion & trust (2–4 days, copy + section surgery)

1. **New hero** (F01, F03): full text rendered instantly, category-first. Suggested:
   - H1: "Purchase bills in. Checked invoice details out."
   - Sub: "For Chartered Accountants in India — in internal testing. Clients upload bills to your invite-only portal; Orvexa prepares the invoice details for your approval. It does not file returns."
   - Primary: "Try the 5-minute demo" · Secondary: "Join the waitlist" · Fine print: status + "free demo, no account, fictional data".
2. **Trust strip under Workflow** (F04, F13, F17): storage region, encryption, retention/deletion, AI-off-by-default — only true claims; link to privacy.
3. **Pricing line** (F05) in hero fine-print or a one-line strip; **waitlist specifics** (F12): cohort, count, date, criteria.
4. **Field honesty** (F07) + **export answer** (F15) + **platform/support/ownership** (F17): four compact FAQ entries, plainly worded.
5. **Telegram demotion** (F16): portal-first narrative; one honest line on WhatsApp.
6. **Section order:** Hero → Chores → Workflow (+trust strip) → Principles (once, defined) → Features (+export line) → Security → FAQ → single-CTA close. Delete Roadmap-"Now" duplication and the marquee (F10, F27); keep Roadmap as Now/Next/Later only if shortened.
7. **Closing section:** one ask (demo), one recap line (what/status/price). Move the research survey link to footer only (F11, F26).

### Phase 2 — Visual system & motion diet (3–5 days)

1. **Quiet chrome pass** (F24): remove shine sweep, button glow/lift, glass blur header → solid card + hairline border; sky gradient → flat tinted background with the fixed-px horizon band removed; feature-card spotlight/tilt → static.
2. **Radius/spacing/type tokens** (F28, F29): radii 10/16/24; 4px grid spacing; heading weights ≤700; one currency format + `tabular-nums`; meta text ≥13px.
3. **Motion diet** (F19, F23, F33): kill cursor companions (Phase 0), window tilt, infinite rotator (stop after 1 cycle or remove — chores section already says it), marquee; scene auto-cycle stops after first filing; remaining animations: transform/opacity only, explicitly listed properties, one easing curve, ≤300ms feedback / ≤600ms entrances. Keep the motion toggle but label it in text in the footer (F31).
4. **Hero composition** (F30, F25): real demo screenshot in Workflow; illustration only in hero, cropped to rise from bottom edge; mobile scene type floored at 11px (F21).
5. **Header declutter** (F31): 3 links + CTA; toggles to footer with labels; hamburger ≤640px only; `aria-current` on active link (F38).
6. **Footer** (F35): wordmark ≤10vw, contact line, "Get the app (coming soon)" label.

### Phase 3 — Performance & hardening (2–3 days)

1. **Split the bundle** (F22): dynamic-import Supabase (landing never loads it); per-route CSS so `/` ships home.css only; preload critical fonts, drop unused weights; budget: landing JS ≤180KB gzip, CSS ≤25KB gzip.
2. **Scroll handlers** (F33): rAF-throttle Principles/Workflow observers; replace `transition: all` implicits.
3. **SEO source-of-truth** (F34): move OG/canonical/JSON-LD into `index.html` (keep generator as sync-checker, not sole source).
4. **Print + forced-colours** (F32, F39): print stylesheet; solid-text fallbacks for gradient-clipped text.
5. **Brand cleanup** (F40): rename package, migrate `taxflow_*` storage keys.
6. **QA gate:** re-run screenshots at 390/768/1440 + dark + reduced-motion; keyboard-only pass (skip link focus, menu Esc return-focus, FAQ); Lighthouse a11y/SEO ≥95, CLS <0.1; contrast spot-checks on every text role.

### What NOT to change

- The honest tone and disclaimers — they are your differentiator; make them *earlier*, not softer.
- The brand blue `#0a63c9` (5.77:1 on white — passes AA) and Bricolage/Public Sans pairing (distinctive enough; just cut weights).
- "AI reads. Rules calculate. You approve." — keep verbatim, state once, define "consequential".
- Indian formatting (₹ lakh grouping, `14 Oct 2026`) — extend it (one decimal rule) rather than replacing with US formats.

### Evidence

- Screenshots: `../audit-shots/desktop-1440-{hero,full}.png`, `mobile-390-*`, `tablet-768-*`, `desktop-dark-*`, `mobile-reduced-*` (workspace root `audit-shots/`).
- Measured: page height 9,292px (desktop) / 10,935px (mobile); zero horizontal overflow; zero console errors; contrast 1.29:1 (principles-unfilled) and 1.88:1 (inactive steps) calculated from `home.css` hex values; production bundle supabase 218KB + CSS 191KB from `vite build` output.
- Key files: `src/home/Home.tsx`, `src/home/Workflow.tsx`, `src/home/FilingScene.tsx`, `src/home/CursorCompanions.tsx`, `src/home/SkyBackdrop.tsx`, `src/home/text.tsx`, `src/home/home.css`, `src/ui.tsx`, `src/motion.tsx`, `index.html`, `site-pages.json`.

---

## Implementation status (13 Dec 2026)

All findings F01–F46 addressed on the landing page, except: per-route CSS split of the shared 191KB `styles.css` (deferred — all-routes stylesheet; landing JS/Supabase split done), real product screenshot in Workflow (demo screenshot still to be supplied), and portal-page storage keys outside landing scope.

Hero rotator per owner request: **GST first**, then shuffled passes of ITR / TDS / Bank Statements / Purchase Bills / Sales Invoices / Tax Notices / Receipts — blue typewriter, hold, backspace, retype; width reserved for the longest word so the headline never reflows; reduced-motion shows "GST" statically.

Verified: `tsc` clean, production build clean, no duplicate OG tags, `og:locale en_IN`, Supabase chunk (224KB) no longer preloaded on `/`, zero console errors, zero horizontal overflow, footer/header targets measured 40–44px. After-screenshots: `../audit-shots-after/`.
