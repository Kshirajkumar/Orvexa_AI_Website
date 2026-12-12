# Orvexa Website Design System and Migration Plan

> **Scope:** the Orvexa public marketing website in this repository. This document is based on the source bundle in [`orvexa-landing-files/`](./orvexa-landing-files/), its React/CSS modules and preview image, and the current website structure and route metadata. It describes the intended design and a safe, incremental way to integrate it; it does not authorize replacing the site's application logic or backend.

## 1. Product and design intent

Design for Chartered Accountants and accounting practices, initially in India. The experience should make document-heavy work feel clearer and more reviewable, while making the product's actual availability and limits unmistakable.

The central product principle is:

> **AI can prepare the work. A person decides when it is ready.**

Every page and visual should reinforce that principle: show source documents alongside prepared information, distinguish current testing from future plans, and never imply autonomous tax decisions, government filing, independent security certification, customer results, or a public download unless those facts have been verified and approved.

### Non-negotiable content and behavior

- Clearly label illustrative names, amounts, interface screens, and sample client data as fictional.
- Use accurate status language: working demo/internal testing, planned, and available are different states.
- Do not turn qualitative workflow descriptions into time-saving, accuracy, or financial-performance claims.
- Do not invite visitors to submit client documents or credentials to marketing, waitlist, or research forms.
- Preserve the existing consent, validation, duplicate handling, email verification, backend API, rate limiting, and error states.
- Treat `/portal`, `/reset-password`, and `/verify-email` as sensitive task flows—not marketing pages to casually reskin.

## 2. Source review and current website map

The design source bundle contains:

- `src/home/Home.tsx`, `Workflow.tsx`, `FilingScene.tsx`, `SkyBackdrop.tsx`, `CursorCompanions.tsx`, and `text.tsx`
- `src/home/home.css`
- `src/motion.tsx`, `src/ui.tsx`, `src/styles.css`, and `src/main.tsx`
- `public/social/home.png`
- `orvexa-landing.patch` (a Git patch snapshot; use it as a comparison aid, not as permission to overwrite the current working tree)

The main website is a Vite/React/TypeScript application. `src/main.tsx` owns route selection and the shared site chrome; `site-pages.json` is the metadata source of truth; `src/portal/` contains the separate client portal. Existing pages include:

| Route | Responsibility | Migration sensitivity |
|---|---|---|
| `/` | Public home / product introduction | New landing is the first visual migration |
| `/product` | Product scope, guardrails, and roadmap | Keep claims and status labels accurate |
| `/workflow-comparison` | Qualitative workflow comparison | No measured or guaranteed performance claims |
| `/get-app` | App availability and interactive demo | Must continue to say no install is available until true |
| `/waitlist` | Early-access form and confirmation | Preserve API, consent, validation, verification, and duplicate behavior |
| `/research` | Multi-step practice survey | Preserve questions, validation, consent, submission, and focus behavior |
| `/privacy`, `/terms` | Legal/policy content | Preserve approved copy and readable long-form layout |
| `/sitemap` | Human-readable site directory | Keep links and page descriptions current |
| `/portal` | Invitation-only client file portal | Keep its auth, upload, privacy, and noindex boundaries unchanged |
| `/reset-password` | Authenticated account recovery | Preserve Supabase session exchange and recovery behavior |
| `/verify-email` | One-time email confirmation | Preserve token handling and token removal from the URL |
| Unknown route | Branded 404 | Keep a useful recovery path and correct noindex behavior |

Use the current [`README.md`](./README.md), [`site-pages.json`](./site-pages.json), and [`src/main.tsx`](./src/main.tsx) as operational references. Recheck them against the live branch before implementation; this document is a migration plan, not a substitute for verifying the current checkout.

### Current redesign inventory

The website defines **12 routes** in `site-pages.json`. The new design is currently implemented on **1 of 12** (`/`); **11 defined routes remain**. The branded 404 fallback is an additional page experience, not a `site-pages.json` route, and also remains to be visually aligned. That is **13 page experiences total**, with **1 converted and 12 remaining** when the fallback is counted.

| Status | Route(s) | Count | Next treatment |
|---|---|---:|---|
| Converted | `/` | 1 | Complete; maintain the landing design and its responsive/accessibility checks. |
| Remaining: marketing | `/product`, `/workflow-comparison`, `/get-app`, `/sitemap` | 4 | Migrate in small page-specific changes; retain claims, availability, links, metadata, and demo status. |
| Remaining: forms | `/waitlist`, `/research` | 2 | Visual-only migration; preserve validation, consent, API, and submission behavior. |
| Remaining: policies | `/privacy`, `/terms` | 2 | Improve reading hierarchy and responsive typography without changing approved wording. |
| Remaining: secure flows | `/portal`, `/reset-password`, `/verify-email` | 3 | Limited visual alignment only; preserve auth, upload, privacy, analytics, and noindex boundaries. |
| Remaining: fallback | Branded 404 for unknown paths | 1 | Align typography and recovery actions; keep it non-indexable. |

**Recommended order:** finish the four marketing routes first, then waitlist/research, then legal pages, then the 404. Treat portal and authentication pages as a separate, carefully tested workstream rather than applying marketing components wholesale. Use the gates in sections 4–8 for each route.

## 3. Visual design rules

### 3.1 Brand expression

- **Mood:** calm, confident, clear, human, and technically capable. Avoid loud “AI magic” tropes, fake dashboards presented as live product, excessive glass, and dense decoration.
- **Primary visual idea:** a bright, airy sky that resolves into a clean white canvas; the dark theme becomes a near-black/navy night sky. Blue is the primary interaction and emphasis color.
- **Brand mark:** use the Orvexa `BrandGlyph` consistently. Do not mix it with the older TaxFlow-style text mark or introduce a second wordmark treatment.
- **Illustrations:** use the paper-to-reviewed-folder scene and workflow visuals as explanatory illustrations. Mark their figures as fictional/sample content wherever a person could mistake them for real records.
- **Surfaces:** subtle translucent panels, fine blue-tinted borders, restrained shadows, rounded shapes, generous whitespace, and clear content hierarchy. Use solid surfaces where contrast, forms, or data readability require them.

### 3.2 Design tokens

The new landing currently defines its own scoped tokens in `.ox-home`. Keep those tokens scoped until the whole site has deliberately migrated; do not replace root-wide theme tokens to make one page look right.

| Token | Light | Dark | Use |
|---|---|---|---|
| Sky top | `#b9ddff` | `#041526` | Top of home-page backdrop |
| Sky mid | `#e3f2ff` | `#020912` | Transitional atmosphere |
| Base | `#ffffff` | `#000000` | Main page canvas |
| Ink | `#04121f` | `#f1f8ff` | Main text and headings |
| Muted | `#3f556c` | `#9db2c8` | Supporting copy |
| Blue | `#0a63c9` | `#8fcbff` | Emphasis, focus, active controls |
| On blue | `#ffffff` | `#00101f` | Text/icons on primary blue |
| Line | `rgba(10, 99, 201, .17)` | `rgba(143, 203, 255, .19)` | Dividers and outlines |
| Card | `rgba(255, 255, 255, .74)` | `rgba(8, 19, 32, .72)` | Translucent cards |
| Solid | `#ffffff` | `#07111d` | Opaque card/control surface |

These are the landing's current reference values, not yet a shared design-token contract. Before spreading them globally, reconcile them with the existing site tokens in `src/styles.css`, especially `--accent`, `--surface`, `--line`, success/error/warning colors, and dark-mode behavior. Do not rename or repurpose shared tokens without auditing every consumer.

### 3.3 Typography

- Display/headings: **Bricolage Grotesque**, weight 600–800, tight tracking and compact line-height.
- Body and controls: **Public Sans**, weights 400–700, comfortable line-height and readable line lengths.
- Small labels/metadata: **IBM Plex Mono**, used sparingly for uppercase status labels, step numbers, and technical metadata.
- Keep paragraphs around 45–60 characters per line where practical. Do not use mono text for body copy or reduce legal/form text to decorative microcopy.
- Fonts are loaded from Google Fonts in `index.html`; retain a sensible sans-serif fallback and verify the site remains readable if the external font request fails.

### 3.4 Layout and responsive behavior

- Main landing content uses a centered fluid container capped around `1220px`; the navigation bar caps around `1260px`. Reuse the repository's existing container conventions on other pages instead of adding competing global widths.
- Give sections generous vertical spacing (`clamp()`-based in the landing), with a single clear heading and intro before dense content.
- Desktop: use two-column hero and workflow layouts, three-column chore/roadmap layouts, and three-column feature cards.
- At `1040px`, collapse the home navigation into its accessible menu.
- At `900px`, stack hero/workflow/trust/FAQ/principles layouts; replace the sticky workflow visual with inline per-step visuals; stack chores and roadmap.
- At `600px`, use one-column feature cards and simplify crowded controls. Check the actual layout at 320px and 375px widths, not just at a generic “mobile” breakpoint.
- Keep sticky elements clear of the header and keyboard focus. No horizontal overflow, clipped labels, or controls hidden behind a sticky region.

### 3.5 Components and interaction patterns

- **Header:** sticky, compact rounded translucent bar; clear wordmark; in-page navigation; accessible mobile menu; theme and animation controls; one primary waitlist action; scroll progress is decorative and must not be announced as content.
- **Buttons:** one obvious primary action, a quiet secondary action, minimum 44px target height, visible focus ring, disabled/loading state, and explicit action wording. The current landing primary button is approximately 54px tall with a 15px radius.
- **Cards:** consistent fine border, restrained shadow, readable padding, and a single main purpose. Hover effects must not be the only indication of interactivity.
- **Workflow:** four explicit steps; provide an understandable static/inline view on narrow screens. The sticky desktop display is supplementary, not the only copy of the steps.
- **FAQ:** native `<details>/<summary>` interaction is appropriate; maintain keyboard behavior and visible focus.
- **Forms:** labels remain visible; required/optional status is explicit; inline errors are connected to fields; submission and success/failure states are announced; consent and privacy links remain adjacent to the relevant control.
- **Theme:** both themes must preserve legibility, focus contrast, and meaningful status colors. Theme choice must not affect data or route behavior.

### 3.6 Motion, accessibility, and performance

- Honor `prefers-reduced-motion` by default. The `MotionProvider` may allow a user override, but an explicit system preference must not be silently ignored.
- The landing's animated sky, typed headings, paper filing scene, scroll reveals, parallax, marquee, and optional cursor companions are decorative. Keep all meaning available in static text; do not make a visitor wait for text to finish typing.
- Ensure animation-off and reduced-motion states show the complete final content. Avoid layout shifts while text animates; the typed text component reserves the full text width.
- Cursor companions are optional polish. Add them only after checking CPU/GPU use, browser support, input obstruction, and usability on low-power devices. They must not intercept pointer events or appear on touch-only devices.
- Use semantic headings and landmarks, a skip link, descriptive accessible names, keyboard-operable controls, visible focus, sufficient contrast, and meaningful alternative text. Decorative canvas/SVG layers stay hidden from assistive technology.
- Prefer transform/opacity animation, avoid continuous work while the document is hidden, and profile the canvas scenes on a representative low-end mobile device. Do not add a new animation library for these effects.

## 4. File integration map

Integrate only the landing-specific work into the main repository. The landing bundle's `src/main.tsx` and `src/styles.css` include application-wide code; neither is a safe wholesale replacement for the existing versions.

| Source in `orvexa-landing-files/` | Main-repo destination / treatment | Integration rule |
|---|---|---|
| `src/home/Home.tsx` | `src/home/Home.tsx` | Add as the `/` page; verify every internal link against the real routes |
| `src/home/Workflow.tsx` | `src/home/Workflow.tsx` | Keep as a landing-only section; verify observer behavior and mobile fallback |
| `src/home/FilingScene.tsx` | `src/home/FilingScene.tsx` | Keep sample data fictional and the static state understandable |
| `src/home/SkyBackdrop.tsx` | `src/home/SkyBackdrop.tsx` | Keep canvas decorative, bounded, and theme-aware |
| `src/home/text.tsx` | `src/home/text.tsx` | Preserve screen-reader text and reduced-motion final states |
| `src/home/home.css` | `src/home/home.css` | Import only with `Home`; retain `.ox-home` scoping; inspect `body:has(...)` rules before adopting |
| `src/motion.tsx` | `src/motion.tsx` or existing shared motion module | Reconcile with the provider/hook currently embedded in `src/main.tsx`; only one provider/context should exist |
| `src/ui.tsx` | Existing shared UI/icon module or a new `src/ui.tsx` | Reuse existing `Icon`/`BrandGlyph`; merge `IconName` members rather than duplicating definitions |
| `src/home/CursorCompanions.tsx` | Optional `src/home/CursorCompanions.tsx` | Not required for the home page's core function; defer until perf/accessibility review passes |
| `src/main.tsx` | Edit current `src/main.tsx` minimally | Add imports/provider wiring and route `/` to `Home`; preserve every other route, analytics safeguards, and metadata behavior |
| `src/styles.css` | Edit current `src/styles.css` only where needed | Keep current site-wide styles, portal styles, policy/forms, reduced motion, and dark theme; do not replace wholesale |
| `public/social/home.png` | `public/social/home.png` after review | Confirm it represents the final route, meets the repository's image dimensions/format rules, and regenerate via the existing preview script if needed |
| `orvexa-landing.patch` | Review-only input | Inspect its text changes against the checked-out files; do not blindly apply a large patch or binary section |

Before moving code, compare all source changes to the current branch. Resolve naming differences, CSS collisions, route links, exports, and current in-progress edits first. Preserve the existing repo's client portal, waitlist and research API integration, metadata generator, Vercel monitoring, and security boundaries.

## 5. Route-by-route redesign plan

The new home page is a visual and content direction for the site, not a replacement for every route's purpose. Reuse its tokens and components selectively while retaining the existing shared header/footer and specialized page behavior until each page passes its own gate.

| Route/page | Design treatment | Behavior/content that must remain |
|---|---|---|
| `/` Home | Integrate the sky/white or night-sky design, hero with paper filing scene, recurring chores, four-step workflow, principles, feature/status distinction, roadmap, trust, FAQ, and waitlist close. | Keep working links, honest availability, fictional sample labels, metadata, analytics redaction, and a crawlable non-animated copy of all key messages. |
| `/product` | Recompose existing product details using the new heading, spacing, card, status-label, and trust patterns. Use a concise hero, scannable feature sections, explicit current/testing/planned labels, and clear human-review guardrails. | Preserve source product scope, roadmap, accurate availability, disclaimer language, anchors, and metadata. No invented capabilities. |
| `/workflow-comparison` | Use a readable two-state/step comparison with neutral framing and blue emphasis for the Orvexa direction. Stack columns into sequential cards on mobile. | Preserve “qualitative, not measured” caveat and the existing step meanings. Avoid implying every workflow or capability is universally available. |
| `/get-app` | Use the same visual shell and typography; clearly separate “interactive demo” from “installable app”; give the demo a labeled, responsive frame and prominent external-open option. | No fake download. Keep “coming soon” status, fictional demo-data label, iframe title/referrer policy, and waitlist route. |
| `/waitlist` | Apply tokens to the two-column introduction/form layout; make card and success state visually consistent with the new landing. | Do not rewrite form logic. Test valid/invalid submissions, consent, honeypot, API unavailable preview mode, duplicate email, verification-required state, email-prefill redaction, optional survey prompt, cancellation, and errors. |
| `/research` | Use a focused survey shell, readable progress indicator, fieldsets, choice cards, and clear step actions. On mobile, make the form the primary content and keep the progress state visible. | Keep all current survey fields/payload, consent, validation, email verification, duplicate/error handling, explicit start, focus/scroll management, and privacy notice. Never log client data. |
| `/privacy`, `/terms` | Apply the design typography, container, heading hierarchy, dividers, and link treatment to long-form text. Optimize line length and mobile reading. | Preserve approved legal wording and update it only through the normal legal review process. Keep update dates and product disclosures accurate. |
| `/sitemap` | Present a calm directory using consistent section headings, entry cards, and clear descriptions. | Derive the page list from `site-pages.json`; maintain noindex for portal/auth-only paths as configured. |
| `/portal` | Keep a separate, utilitarian secure-task visual system; borrow only accessible colors, type, and control conventions if they can be applied without affecting the portal. | Preserve invitation-only access, auth/session checks, upload validation, API behavior, privacy protections, analytics exclusion, and `noindex, nofollow`. Do not add marketing cursor/canvas effects. |
| `/reset-password` | Minimal token/theme alignment only; prioritize legibility and a calm recovery panel. | Preserve Supabase recovery session exchange, expiry/error states, password rules, sign-out, and desktop handoff. No change to auth semantics without separate testing. |
| `/verify-email` | Align the confirmation card with shared status/feedback patterns. | Preserve one-time token handling, token removal from URL/history, explicit confirmation, retry/error state, and noindex. |
| 404 | Apply the updated wordmark, typography, and primary/secondary recovery actions. | Confirm unknown paths stay branded, useful, and non-indexable. |

## 6. Incremental implementation and release plan

Each phase is a separately reviewable change. Stop and fix a failed gate before moving to the next phase.

### Phase 0 — Baseline and integration inventory

1. Work on a dedicated branch and capture the deployed commit/build identifier. Keep unrelated workspace edits intact.
2. Run the existing build, type-check, SEO check, and current tests before changing code. Save the exact command output and resolve pre-existing failures separately.
3. Capture current screenshots for every route listed above at desktop and mobile widths; note current route status, canonical URL, indexability, and primary calls to action.
4. Record the current behaviors of waitlist, research, portal, password recovery, email verification, route generation, and analytics redaction.
5. Compare the patch and source folder to the checked-out repo. Confirm whether each file is new, changed, duplicated, or stale before staging it.

**Gate:** baseline build is understood; each route and non-visual behavior has a test/check owner; no unexpected working-tree edits are overwritten.

### Phase 1 — Design-system foundation (no route behavior changes)

1. Add this document and agree on the scoped home tokens and content/claim rules.
2. Integrate the home-only components and CSS under `src/home/`; import its stylesheet only from `Home.tsx`.
3. Reconcile shared `Icon`, `BrandGlyph`, theme state, and motion context once. Avoid duplicate providers and competing theme initialization.
4. Keep route-level CSS scoped. Replace `body:has(.ox-home)` coupling with an explicit root/page class if it causes compatibility or style leakage; otherwise test it in all supported browsers.
5. Do not yet recolor or rewrite portal, auth, forms, or policy pages.

**Gate:** type-check and build pass; existing page screenshots and interactions are unchanged outside the home route; both theme states and reduced-motion mode work.

### Phase 2 — Home page preview and production launch

1. Route `/` to the new `Home` component using the existing path normalizer. Keep the existing metadata lookup, title/description, canonical generation, sitemap, robots, and 404 behavior.
2. Verify home navigation/anchors (`#how-it-works`, `#features`, `#security`, `#faq`), route links (`/product`, `/waitlist`, `/research`), keyboard menu operation, skip link, and mobile menu.
3. Review every product claim and status against current product reality. Confirm the date shown in status/roadmap copy is current or remove/replace the stale date.
4. Build a preview deployment; test it with internal reviewers and representative accounting professionals before promotion. Do not use a production traffic-splitting system unless one is already supported and owned.
5. Promote the preview as a normal release only after acceptance. Keep the previous Vercel deployment available for instant rollback; do not leave a duplicate indexable “old home” route in production.

**Gate:** no route regressions; no missing content with animations disabled; no material SEO, accessibility, performance, or product-accuracy regressions; rollback deployment is identified.

### Phase 3 — Shared site chrome

1. Bring shared header/footer, navigation labels, button variants, focus styles, and theme tokens into alignment.
2. Choose one shared header/footer implementation or explicitly document why the home page uses a distinct version. Avoid two subtly different navigation systems with inconsistent routes or controls.
3. Confirm mobile menu and mega-menu behavior, Escape/blur handling, sticky offsets, scroll progress, focus order, reduced motion, and dark-mode contrast.
4. Keep portal/auth pages on their tested shell unless the shared component is proven safe for those routes.

**Gate:** all routes have valid navigation, no dead anchors, controls work by keyboard/touch, and shared chrome does not obscure focused content.

### Phase 4 — Low-risk marketing pages

Redesign `/product`, then `/workflow-comparison`, `/get-app`, and `/sitemap` in separate small changes. For each page:

1. Reuse the approved tokens, heading/spacing scale, card patterns, and status language.
2. Preserve page-specific facts, disclaimers, anchors, links, metadata and social-image intent.
3. Check all internal/external links and mobile stacking.
4. Capture before/after screenshots and run the route's content and SEO checks.

**Gate:** page-specific acceptance checklist passes; no unsupported claims; images and metadata describe the redesigned page.

### Phase 5 — Conversion and research flows

Redesign `/waitlist` and `/research` as presentation-only work first. Keep request payloads and APIs stable. Test each server-backed path in a configured environment and each explicit preview-mode path without backend configuration. Verify error messages, validation focus, consent copy, duplicate handling, verification, email prefill cleanup, redirects, survey dismissal, and screen-reader announcements.

**Gate:** API contract and database behavior are unchanged; no success-shaped fallback for failed submissions; no PII is exposed in analytics URLs or logs; form state is keyboard and screen-reader usable.

### Phase 6 — Long-form trust and sensitive pages

1. Redesign `/privacy` and `/terms` for readable hierarchy without changing approved wording.
2. Make only minimal, separately reviewed styling changes to `/portal`, `/reset-password`, and `/verify-email`.
3. Verify invitation-only and `noindex` behavior; keep analytics off the portal; retest upload and authentication flows after any shared CSS change.
4. Re-run security/privacy review for any change that touches credentials, tokens, file uploads, email links, backend/API requests, or access control.

**Gate:** legal sign-off where required; portal/auth end-to-end flows pass; route privacy, indexing, and analytics boundaries remain intact.

### Phase 7 — Cleanup and closeout

1. Regenerate social previews with the repository script and inspect each generated image. Do not keep a screenshot from an older design.
2. Run `npm run build`, `npm run check:types`, `npm run check:seo`, and the available tests. Run full route smoke tests against the production preview.
3. Compare production screenshots and web vitals to the baseline. Fix regressions before rollout; do not accept blank screens or hidden content in reduced-motion mode.
4. Update `README.md`, `site-pages.json`, SEO/social metadata, `public/404.html`, and generated sitemap/robots/LLM output only when their source values actually changed.
5. After release and rollback window, archive or remove `orvexa-landing-files/` only if it is confirmed to be a temporary source snapshot and its useful changes are safely represented in the main project. Never delete it as part of the initial integration.

**Gate:** clean production build; all route and behavior checks recorded; deployment and rollback owners know the release status.

## 7. Quality and release acceptance checklist

### Functional and routing

- [ ] Every route in `site-pages.json` loads directly, including trailing-slash normalization and browser refresh.
- [ ] Home anchors work on direct hash navigation and after React renders.
- [ ] Header, footer, CTA, policy, waitlist, survey, portal, auth, and 404 links resolve correctly.
- [ ] Waitlist/research interactions and portal/auth tasks behave exactly as before the visual migration.

### Accessibility and responsive UI

- [ ] Keyboard-only pass: skip link, nav/menu, theme/motion controls, forms, FAQ, survey, and dialogs/status actions.
- [ ] Focus is visible and never hidden behind sticky chrome; error focus lands on the error summary or first actionable error.
- [ ] Reduced-motion/system preference and animation-off mode show complete content without requiring animation.
- [ ] Layout checked at 320px, 375px, tablet, and desktop widths; no horizontal overflow or overlapping controls.
- [ ] Text contrast and status colors work in light and dark themes; icons have accessible names only when meaningful.

### SEO, privacy, product truth

- [ ] Unique route titles/descriptions, canonical URLs, robots metadata, structured data, sitemap, and social images match the route.
- [ ] `/portal`, `/reset-password`, and `/verify-email` remain non-indexable as configured; portal remains excluded from analytics.
- [ ] Waitlist/research email query values and verification tokens are not sent as analytics event URLs.
- [ ] Product status, roadmap dates, supported channels, installation availability, and security statements are fact-checked.
- [ ] Samples remain fictional and explicitly identified; no real client or customer information appears in screenshots.

### Performance and reliability

- [ ] Build and type-check pass; no console errors or unhandled promise rejections on representative routes.
- [ ] Canvas and scroll effects stop or throttle when hidden and do not cause visible jank on mobile.
- [ ] Compare Core Web Vitals (especially LCP, INP, CLS) against baseline; investigate any release regression rather than relying on a single Lighthouse score.
- [ ] Check the page with external fonts unavailable and with JavaScript/motion unavailable where practical; core content and calls to action remain understandable.
- [ ] Confirm Vercel preview and production environment variables and deployment settings remain unchanged unless separately approved.

## 8. Rollback and change control

- Release the homepage and each later route group in separate PRs/deployments so the last known-good deployment is an immediate rollback target.
- Roll back the deployment for a broken route, failed form/API behavior, accessibility blocker, misleading content, portal/auth regression, or material performance/SEO issue. Do not “fix forward” a production outage by deleting legacy source or weakening validation.
- Do not change database schemas, API payloads, consent semantics, security controls, or authentication behavior as part of a visual redesign. Treat any necessary behavior change as a separately specified and tested project.
- Keep this document current when the approved token values, route list, source paths, or migration status changes.
