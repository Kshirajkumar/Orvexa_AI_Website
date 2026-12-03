# Taxflow.AI Website

An independent React, TypeScript, and Vite marketing website for Taxflow.AI.

## Run locally

```bash
npm install
npm run dev
```

Vite prints the local URL (normally `http://127.0.0.1:5174`). Pages are `/`, `/product`, `/workflow-comparison`, `/get-app`, `/waitlist`, `/research`, `/portal`, `/privacy`, `/terms`, and `/sitemap`. Unknown paths show the branded 404 page.

## Product and workflow pages

- `/workflow-comparison` describes common manual document-work steps alongside TaxFlow's intended workflow. It is qualitative—not a measured time-saving claim—and marks internal testing, human review, and roadmap status.
- `/get-app` explains the product's availability. The install call to action clearly says the app is coming soon and links to the waitlist; it does not imply a download is available.
- `/portal` is the invited-client file upload portal. Portal access is granted by the practice from the desktop app; the portal does not permit public account creation.
- `/privacy` and `/terms` describe the marketing site, waitlist, and client portal data flows. They do not claim an independent security certification or replace a signed service agreement.

## Connect the existing Supabase project

The website uses the same Supabase project as the TaxFlow app. The marketing waitlist uses its own `public.website_waitlist` table. The separate `/portal` page uses Supabase Auth for invited clients and sends file bytes to the Taxflow backend; it does not read Supabase Storage directly from the browser.

1. In the existing TaxFlow Supabase project, open **SQL Editor → New query**.
2. Run the complete migration in [`supabase/website_waitlist.sql`](./supabase/website_waitlist.sql). It creates the waitlist table and indexes and validates consent and submitted fields. The backend-only RPC prevents browser clients from bypassing API protections. The migration is safe to re-run. It removes the former `firm` and `team_size` columns and their stored values; export anything you need to keep before running it.
3. Run [`supabase/validation_survey.sql`](./supabase/validation_survey.sql) to create the product research survey table. Only the server role can insert responses; browser clients cannot read or write survey records. After a successful waitlist submission, an optional invitation links to `/research`; its 8-second redirect can be cancelled with **Ignore**. The survey opens only after the visitor selects its start button.
4. Run [`supabase/website_email_outbox.sql`](./supabase/website_email_outbox.sql) after both tables exist. It stores the complete waitlist, verification, and survey email templates in private tables, updates those templates when re-run, and grants queue processing only to the backend server role. Waitlist confirmation and survey thank-you emails are queued only after the email owner confirms a one-time link; tokens are hashed, queued links are encrypted, and unconfirmed survey responses are held pending for up to 24 hours. Existing queued or sent messages are not resent.
5. Apply `Orvexa_AI/services/backend/db/create_api_rate_limits.sql` in the same project so the backend can enforce distributed public-submission limits.
6. In **Project Settings → API Keys**, copy that project's **Project URL** and **Publishable key**. Do not use the secret key.
7. Copy `.env.example` to `.env.local` and set:

   ```dotenv
   SUPABASE_URL=the-existing-project-url
   SUPABASE_PUBLISHABLE_KEY=the-existing-project-publishable-key
   ```

8. Deploy the backend from `Orvexa_AI/services/backend` and configure its Supabase URL and server-only secret key, `CLIENT_PORTAL_URL` with the exact HTTPS website origin, plus `RESEND_API_KEY` and `RESEND_FROM_EMAIL`. Use a sender address on a verified Resend domain in production; never set the secret key or Resend credentials in Vercel or the website's `.env.local`. The worker retries delivery and uses Resend idempotency keys to avoid duplicate sends during recovery.
9. Restart the local Vite server. Without the public Supabase settings, the forms clearly label submissions as browser-only preview data; they do not claim they were sent.

## Configure the client portal

1. Follow the root [`BACKEND_GUIDE.md`](../BACKEND_GUIDE.md) client-portal deployment steps. Apply `services/backend/db/client_portal.sql` and `services/backend/db/client_portal_invites.sql` after the base schema and private storage-bucket migration, and make sure `services/backend/db/create_api_rate_limits.sql` has been applied.
2. On the backend, set `CLIENT_PORTAL_URL` to the exact website origin (HTTPS in production) and set `SUPABASE_STORAGE_BUCKET` to the private intake bucket. The backend must use `SUPABASE_SECRET_KEY`; never copy it into this website.
3. On the website, set `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` to the existing project's public values. The website uses `https://api.getorvexa.in` as its primary API origin and transparently uses the existing Render API as a fallback for replay-safe requests.
4. No Supabase Auth email provider or email redirect is required for portal enrollment. Create a portal invitation from the desktop app or create a Telegram account-link invitation; send the private link only to the client whose email is recorded on that client record.
5. Verify the bucket is private and test an invitation, a small supported file upload, desktop sync, access revocation, and rejection of an oversized or unsupported file before production use.

Portal invitation links are one-time and expire after 30 days; the invitation table stores only token hashes. Invite URLs are redacted from the app's Telegram message history, and the token is removed from browser history before it is sent to the backend. Any messaging provider used to share an invitation may retain the link, so treat it as a bearer credential and share it only with the intended client. Clients create accounts only when an invitation and the exact client email match; returning clients use their password. Portal uploads are stored in private Supabase Storage and copied by the existing desktop sync into the configured local vault. Hosting, API, and storage providers process data to operate the service. The portal uses HTTPS in production and does not send uploaded files through Telegram. This setup is not an independent security audit or a guarantee against all security incidents.

For Vercel, use the names `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` without the `VITE_` prefix, and set their type to **Config** when asked. Vite's build configuration explicitly passes only these two named public values to the browser; it does not expose other `SUPABASE_*` variables. The Supabase URL and publishable key are public browser configuration—not secrets—so they will be present in the deployed JavaScript. Never use `SUPABASE_SECRET_KEY` here. Remove any old `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, or `SUPABASE_ANON_KEY` entries from Vercel after adding the replacement variables.

The form requires a name, email, country, and consent. The role is fixed to CA (Chartered Accountant); country is limited to India, the United States, the United Arab Emirates, Singapore, and the United Kingdom. Waitlist and survey submissions are sent to the backend API, which validates fields, applies shared IP/email rate limits, and uses its server-only Supabase key. Duplicate waitlist submissions are reported without creating another row. Email delivery is queued by database triggers and sent by the server-side backend worker; a database insert is not reported as an email delivery guarantee.

Waitlist entries can be managed from the existing project's Supabase dashboard or SQL Editor by an authorized administrator. Do not grant public `SELECT` access or place the service-role key in frontend code.

## Deploy with Vercel

Import this website repository into Vercel and configure:

- **Framework preset:** Vite
- **Root directory:** `./` (the repository root)
- **Build command:** `npm run build`
- **Output directory:** `dist`
- **Environment variables:** `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY`. The API primary and fallback origins are fixed in the client and do not depend on a Vercel `API_URL` override. Retry-safe reads and explicitly replay-safe waitlist/research submissions have a 10-second per-attempt timeout, make up to three primary attempts with 1- and 2.5-second backoff after transient network failures or HTTP 502/503/504, then try the existing Render origin up to twice with a 1-second backoff. Other mutations are not automatically replayed, avoiding duplicate uploads or one-time invitation actions. Retries are bounded; if both hosts remain unavailable, the request returns an error instead of waiting indefinitely.

The Supabase URL and publishable key are public browser configuration values, not secrets. Vite explicitly embeds only these named values in the site; `SUPABASE_SECRET_KEY` is never passed through. Never set `SUPABASE_SECRET_KEY` in the website project. If `/portal` displays “Secure sign-in is not available,” the site was built without valid `SUPABASE_URL` or `SUPABASE_PUBLISHABLE_KEY`; correct the Vercel variables and redeploy because source changes cannot supply those project-specific values. Delete any previous `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, or `SUPABASE_ANON_KEY` entries.

The site includes Vercel Web Analytics and Speed Insights. In the Vercel project dashboard, enable both **Analytics** and **Speed Insights**, then deploy to start collecting page-view and Web Vitals data. The integrations are mounted once on public website pages, redact waitlist email query parameters, and are intentionally excluded from the invitation-only `/portal`.

Vercel serves route-specific HTML for every page and the branded `public/404.html` for unknown paths. `site-pages.json` is the source of truth for page descriptions, summaries, topics, canonical URLs, indexability, and screenshot names. The build generates `public/sitemap.xml`, `public/robots.txt`, and `public/llms.txt`, plus unique per-route HTML containing Open Graph/Twitter tags and Schema.org JSON-LD. The invitation-only `/portal` remains excluded from the XML sitemap and marked `noindex, nofollow`.

The PNGs in `public/social/` are actual 1200×630 browser screenshots of their corresponding pages—not designed substitute cards. The production build uses these checked-in files so Vercel does not need a browser. To refresh screenshots after changing page visuals, install Chromium once with `npx playwright install chromium`, then run:

```bash
npm run capture:previews
npm run check:seo
```

Inspect the updated screenshots before committing them. The canonical site origin is configured in `site-pages.json`; update it there if the production domain changes.

## Build

```bash
npm run build
npm run preview
npm run check:seo
```

## Accessibility and product accuracy

The theme toggle supports light and dark mode, remembers the selection in this browser, and otherwise follows the operating-system preference. Scroll and ambient animations respect `prefers-reduced-motion`.

The product page distinguishes the PRD's vision and roadmap from the current working demo. Workflow comparisons are qualitative and do not claim measured time savings or accuracy results. No customer logos, security certifications, or product capabilities beyond the PRD are asserted.

**Before launch:** consider CAPTCHA as additional abuse protection, configure a retention process for submitted personal data, and test the production waitlist with the deployed domain. Never expose `SUPABASE_SECRET_KEY` in any `VITE_*` setting.

Search metadata, structured data, sitemap entries, the human-readable `/sitemap` directory, and `llms.txt` describe the actual pages and product status. These help crawlers understand the site but cannot guarantee search rankings, AI citations, or product recommendations.
