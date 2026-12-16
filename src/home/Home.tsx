import { useEffect } from 'react';
import { Icon, type IconName } from '../ui';
import { SkyBackdrop } from './SkyBackdrop';
import { FilingScene } from './FilingScene';
import { OxHeader } from './OxHeader';
import { SiteFooter } from '../SiteFooter';
import { Workflow } from './Workflow';
import { Faq } from './Faq';
import { Principles } from './Principles';
import { Heading, Rotator, Typed, useSeen } from './text';
import './home.css';

const DEMO_URL = 'https://demo.getorvexa.in';

// Rotating hero words — GST leads on first paint; the rest shuffle each pass.
const heroWords = ['GST', 'ITR', 'TDS', 'Bank Statements', 'Purchase Bills', 'Sales Invoices', 'Tax Notices', 'Receipts'];

const chores = [
  { quote: 'It’s the 20th and the purchase bills still haven’t arrived.', title: 'Chasing', answer: 'Schedule the request once and the files land in one place.' },
  { quote: 'Open each photo, then type the name, date and total into a sheet.', title: 'Retyping', answer: 'AI-assisted reading prepares the fields for you to check.' },
  { quote: 'One bill is in a chat, one in email, one in somebody’s downloads.', title: 'Searching', answer: 'Documents sit by client and period, with the original kept.' }
];

const testing: [IconName, string, string][] = [
  ['folder', 'Invite-only client portal', 'Clients upload bills, notices and statements here. No chat app needed.'],
  ['calendar', 'Scheduled reminders', 'You choose when document requests go out, so follow-ups stop being manual.'],
  ['folder', 'Client folders', 'Incoming files organised by client, year and month.'],
  ['spark', 'Invoice extraction', 'Optional AI reading of supplier, invoice number, date and total on supported invoices. GSTIN and tax-split fields are not extracted yet.'],
  ['eye', 'Side-by-side review', 'Compare with the original, correct, then approve.'],
  ['file', 'Reviewed output', 'The approved result stays linked to its source document, ready to carry into your books. Export formats are on the roadmap.']
];

const planned = ['Deadline tracking', 'Tax-form generation', 'Authorised filing pathways', 'WhatsApp channel', 'Books and accounting'];

function Hero() {
  return (
    <section className="ox-hero" aria-labelledby="home-title">
      <div className="ox-wrap ox-hero-grid">
        <div>
          <h1 id="home-title" aria-label="Meet Orvexa. It handles the GST, ITR, TDS, bank statements and other client work. You handle what matters.">
            <span className="ox-meet">Meet Orvexa.</span>
            <span>It handles the <Rotator phrases={heroWords} /></span>
            <span>You handle what matters.</span>
          </h1>
          <p className="ox-lede">Built for Chartered Accountants in India. Clients upload bills, notices and statements to your invite-only portal; Orvexa lines them up by client and month for your review. It does not file returns.</p>
          <div className="ox-actions">
            <a className="ox-button" href={DEMO_URL} target="_blank" rel="noopener noreferrer">Try interactive demo</a>
            <a className="ox-button ox-quiet" href="/waitlist">Join the waitlist</a>
          </div>
          <p className="ox-fine">In internal testing with fictional data — not yet for real client documents. The demo is free, needs no account and uses 35 fictional clients. Pricing is not set yet; joining the waitlist costs nothing.</p>
        </div>
        <FilingScene />
      </div>
    </section>
  );
}

function Chore({ chore, index }: { chore: (typeof chores)[number]; index: number }) {
  const [ref, seen] = useSeen<HTMLElement>(0.5);
  return (
    <article ref={ref} className={seen ? 'ox-chore is-in' : 'ox-chore'}>
      <p className="ox-quote"><Typed start={seen} delay={index * 500} speed={24} text={chore.quote} /></p>
      <div><h3>{chore.title}</h3><p>{chore.answer}</p></div>
    </article>
  );
}

export function Home() {
  // Deep links such as /#faq arrive before React has drawn the section.
  useEffect(() => {
    if (window.location.hash.length > 1) document.getElementById(window.location.hash.slice(1))?.scrollIntoView({ behavior: 'instant' });
  }, []);

  return (
    <div className="ox-home">
      <SkyBackdrop />
      <a className="ox-skip" href="#main" onClick={(event) => { event.preventDefault(); document.getElementById('main')?.focus({ preventScroll: false }); }}>Skip to content</a>
      <OxHeader />
      <main id="main" tabIndex={-1}>
        <Hero />

        <section className="ox-section">
          <div className="ox-wrap">
            <header className="ox-intro"><Heading>Three chores that come back every month</Heading><p>None of them is accounting. All of them eat time before the accounting can start.</p></header>
            <div className="ox-chores">{chores.map((chore, i) => <Chore chore={chore} index={i} key={chore.title} />)}</div>
          </div>
        </section>

        <Workflow />

        <section className="ox-trust-strip" aria-label="Your documents, handled carefully">
          <div className="ox-wrap ox-trust-strip-grid">
            <p><Icon name="lock" size={18} /> <span><strong>Private by design.</strong> Documents live in your firm’s workspace, organised by client — never on this website.</span></p>
            <p><Icon name="eye" size={18} /> <span><strong>AI reading is optional.</strong> Off unless you switch it on; the original always stays visible.</span></p>
            <p><Icon name="check" size={18} /> <span><strong>You approve.</strong> Nothing consequential happens automatically — read the <a href="/privacy">privacy notice</a>.</span></p>
            <p><Icon name="folder" size={18} /> <span><strong>Your data stays yours.</strong> No certification is claimed yet, and limits are stated up front below.</span></p>
          </div>
        </section>

        <Principles />

        <section className="ox-section" id="features">
          <div className="ox-wrap">
            <header className="ox-intro"><Heading>What works today, and what doesn’t yet</Heading><p>Orvexa is a working demo, not a released product. These six are in internal testing.</p></header>
            <div className="ox-features">
              {testing.map(([icon, title, text]) => (
                <article key={title}>
                  <Icon name={icon} size={20} /><h3>{title}</h3><p>{text}</p>
                </article>
              ))}
            </div>
            <p className="ox-planned-note"><Icon name="info" size={18} /><span><strong>Planned — not built yet:</strong> {planned.join(' · ')}.</span></p>
          </div>
        </section>

        <section className="ox-section" id="status">
          <div className="ox-wrap">
            <header className="ox-intro"><Heading>Where Orvexa is heading</Heading><p>The roadmap shows direction, not release dates.</p></header>
            <ol className="ox-road">
              <li className="is-now"><h3>Now</h3><p>Security and quality hardening ahead of a private beta.</p></li>
              <li><h3>Next</h3><p>Private beta with a small cohort of accounting firms, chosen from the waitlist.</p></li>
              <li><h3>Later</h3><p>Deadline tracking, form generation, validated exports, more integrations and countries.</p></li>
            </ol>
          </div>
        </section>

        <section className="ox-section" id="security">
          <div className="ox-wrap ox-trust">
            <header className="ox-intro"><Heading>Check the work — don’t take our word for it</Heading><p>These are product guardrails we design to. They are not an independent security audit or certification.</p></header>
            <dl>
              <div><dt><Icon name="eye" /> The source stays visible</dt><dd>Every extracted value can be checked against the original document.</dd></div>
              <div><dt><Icon name="shield" /> The signing CA signs off</dt><dd>Approving a value, exporting or sharing never happens automatically — AI preparation never replaces your approval.</dd></div>
              <div><dt><Icon name="calculator" /> Reading is not calculating</dt><dd>Tax calculations and filing rules need their own validation.</dd></div>
              <div><dt><Icon name="lock" /> Limits stated up front</dt><dd>Government filing is not live, and production security hardening is still to come.</dd></div>
            </dl>
          </div>
        </section>

        <Faq />

        <section className="ox-section ox-close">
          <div className="ox-wrap">
            <Heading>Give the busywork to Orvexa</Heading>
            <p>See the working demo first — fictional data, no account. Joining the waitlist is free and never asks for payment details.</p>
            <div className="ox-actions">
              <a className="ox-button" href={DEMO_URL} target="_blank" rel="noopener noreferrer">Try interactive demo</a>
              <a className="ox-button ox-quiet" href="/waitlist">Join the waitlist</a>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
