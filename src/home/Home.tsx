import React, { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { BrandGlyph, Icon, type IconName } from '../ui';
import { useMotionPreference } from '../motion';
import { CursorCompanions } from './CursorCompanions';
import { SkyBackdrop } from './SkyBackdrop';
import { FilingScene } from './FilingScene';
import { Workflow } from './Workflow';
import { Heading, Rotator, Typed, useSeen } from './text';
import './home.css';

const DEMO_URL = 'https://demo.getorvexa.in';

const links = [
  ['How it works', '#how-it-works'],
  ['Features', '#features'],
  ['Security', '#security'],
  ['FAQ', '#faq'],
  ['Product', '/product']
];

const chores = [
  { quote: 'It’s the 20th and the purchase bills still haven’t arrived.', title: 'Chasing', answer: 'Schedule the request once and the files land in one place.' },
  { quote: 'Open each photo, then type the name, date and total into a sheet.', title: 'Retyping', answer: 'AI-assisted reading prepares the fields for you to check.' },
  { quote: 'One bill is in a chat, one in email, one in somebody’s downloads.', title: 'Searching', answer: 'Documents sit by client and period, with the original kept.' }
];

const principles = [
  { line: 'AI reads.', text: 'It can help pull details off a document when you switch it on. Reading is not the same as applying a tax rule.' },
  { line: 'Rules calculate.', text: 'For future filing work, figures come from fixed rules you can review, never from an AI guess.' },
  { line: 'You approve.', text: 'A qualified person checks the original against the result. Nothing consequential happens without your say.' }
];

const testing: [IconName, string, string][] = [
  ['message', 'Telegram client chat', 'Ordinary chat on Telegram. Files go through the secure client portal.'],
  ['calendar', 'Scheduled reminders', 'Set when document requests go out and cut repeat follow-ups.'],
  ['folder', 'Client folders', 'Incoming files organised by client, year and month.'],
  ['spark', 'Invoice extraction', 'Optional AI reading of dates, parties and amounts on supported invoices.'],
  ['eye', 'Side-by-side review', 'Compare with the original, correct, then approve.'],
  ['file', 'Reviewed output', 'The approved result stays linked to its source document.']
];

const planned = ['Deadline tracking', 'Tax-form generation', 'Authorised filing pathways', 'WhatsApp channel', 'Books and accounting'];

const faqs: [string, React.ReactNode][] = [
  ['Is Orvexa available now?', 'Not for public use yet. The desktop product is a working demo in internal testing. Security and quality work comes before any wider beta.'],
  ['Does it file returns with a government portal?', 'No. Government filing is not live. It is a future plan that depends on authorised channels and your explicit approval.'],
  ['Does AI make tax decisions or calculate the return?', 'No. AI-assisted document reading is kept separate from tax calculation, which needs validated rules and review.'],
  ['Can I turn AI document reading off?', <>AI extraction is designed to be optional. Check the product settings and the <a href="/privacy">privacy notice</a> before using real client documents.</>],
  ['Which chat apps work today?', 'Telegram handles ordinary chat in internal testing, and files are uploaded through the invited-client portal. WhatsApp is not generally available.'],
  ['Which countries are supported?', 'India comes first. Other countries are on the roadmap and have no filing coverage today.'],
  ['What does joining the waitlist do?', 'We record the details you give and your consent so we can contact you about early access. It is free and does not guarantee beta access.'],
  ['Is Orvexa independently security certified?', 'No certification is claimed. Never upload client documents to the website or waitlist pages.']
];

function useTheme() {
  const [theme, setTheme] = useState<'light' | 'dark'>(() => (document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light'));
  const { enabled } = useMotionPreference();

  const toggle = (event: React.MouseEvent) => {
    const next = theme === 'light' ? 'dark' : 'light';
    const apply = () => {
      document.documentElement.dataset.theme = next;
      try { localStorage.setItem('taxflow_website_theme', next); } catch { /* still applies for this view */ }
      flushSync(() => setTheme(next));
    };
    const root = document.documentElement;
    if (!enabled || !('startViewTransition' in document)) { apply(); return; }
    // The new sky opens outwards from the button that was pressed.
    root.style.setProperty('--from-x', `${event.clientX}px`);
    root.style.setProperty('--from-y', `${event.clientY}px`);
    root.classList.add('ox-theming');
    document.startViewTransition(apply).finished.finally(() => root.classList.remove('ox-theming'));
  };

  return { theme, toggle };
}

function Header() {
  const [open, setOpen] = useState(false);
  const { theme, toggle } = useTheme();
  const { enabled, toggleEnabled } = useMotionPreference();
  const barRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const update = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      if (barRef.current) barRef.current.style.transform = `scaleX(${max > 0 ? window.scrollY / max : 0})`;
    };
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') setOpen(false); };
    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('keydown', onKey);
    return () => { window.removeEventListener('scroll', update); window.removeEventListener('keydown', onKey); };
  }, []);

  return (
    <header className="ox-header">
      <div className="ox-bar">
        <a className="ox-logo" href="/" aria-label="Orvexa home"><BrandGlyph /> Orvexa</a>
        <nav id="ox-nav" className={open ? 'is-open' : ''} aria-label="Main">
          {links.map(([label, href]) => <a key={label} href={href} onClick={() => setOpen(false)}>{label}</a>)}
        </nav>
        <div className="ox-controls">
          <button type="button" className="ox-icon-button" onClick={toggleEnabled} aria-pressed={enabled} aria-label="Animations" title={enabled ? 'Turn animations off' : 'Turn animations on'}>
            <Icon name="spark" size={18} />
          </button>
          <button type="button" className="ox-icon-button" onClick={toggle} aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`} title={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}>
            <Icon name={theme === 'light' ? 'moon' : 'sun'} size={18} />
          </button>
          <a className="ox-button ox-small" href="/waitlist">Join waitlist</a>
          <button type="button" className="ox-icon-button ox-menu" onClick={() => setOpen((value) => !value)} aria-expanded={open} aria-controls="ox-nav" aria-label="Menu">
            <Icon name={open ? 'x' : 'menu'} size={20} />
          </button>
        </div>
      </div>
      <span className="ox-progress" ref={barRef} aria-hidden="true" />
    </header>
  );
}

function Hero() {
  return (
    <section className="ox-hero" aria-labelledby="home-title">
      <div className="ox-wrap ox-hero-grid">
        <div>
          <h1 id="home-title" aria-label="Meet Orvexa. It handles the work. You handle what matters.">
            <span className="ox-meet"><Typed text="Meet Orvexa." delay={150} /></span>
            <span><Typed text="It handles the work." delay={700} /></span>
            <span className="ox-blue"><Typed text="You handle what matters." delay={1500} keepCaret /></span>
          </h1>
          <p className="ox-lede">Built for Chartered Accountants in India. Orvexa collects client documents, reads the invoices and lines everything up for your review.</p>
          <p className="ox-less">Less time <Rotator phrases={['chasing bills.', 'retyping totals.', 'digging through chats.', 'renaming files.']} /></p>
          <div className="ox-actions">
            <a className="ox-button" href="/waitlist">Join the waitlist</a>
            <a className="ox-button ox-quiet" href={DEMO_URL} target="_blank" rel="noopener noreferrer">Try the live demo</a>
          </div>
          <p className="ox-fine">Free to join, no payment details. The demo needs no account and uses 35 fictional clients.</p>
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

/** Each line fills with blue as it moves up the screen. */
function Principles() {
  const ref = useRef<HTMLDivElement>(null);
  const { enabled } = useMotionPreference();

  useEffect(() => {
    const lines = [...(ref.current?.querySelectorAll<HTMLElement>('h3') ?? [])];
    const update = () => lines.forEach((line) => {
      const progress = enabled ? (window.innerHeight * 0.92 - line.getBoundingClientRect().top) / (window.innerHeight * 0.42) : 1;
      line.style.setProperty('--fill', `${Math.max(0, Math.min(1, progress)) * 100}%`);
    });
    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => { window.removeEventListener('scroll', update); window.removeEventListener('resize', update); };
  }, [enabled]);

  return (
    <section className="ox-section ox-principles" aria-label="How responsibility is split">
      <div className="ox-wrap" ref={ref}>
        {principles.map((item) => (
          <div className="ox-principle" key={item.line}><h3>{item.line}</h3><p>{item.text}</p></div>
        ))}
      </div>
    </section>
  );
}

function spotlight(event: React.PointerEvent<HTMLElement>) {
  const card = event.currentTarget;
  const box = card.getBoundingClientRect();
  const x = event.clientX - box.left;
  const y = event.clientY - box.top;
  card.style.setProperty('--x', `${x}px`);
  card.style.setProperty('--y', `${y}px`);
  card.style.setProperty('--ry', `${(x / box.width - 0.5) * 8}deg`);
  card.style.setProperty('--rx', `${(0.5 - y / box.height) * 8}deg`);
}
function unspotlight(event: React.PointerEvent<HTMLElement>) {
  event.currentTarget.style.setProperty('--rx', '0deg');
  event.currentTarget.style.setProperty('--ry', '0deg');
}

export function Home() {
  // Deep links such as /#faq arrive before React has drawn the section.
  useEffect(() => {
    if (window.location.hash.length > 1) document.getElementById(window.location.hash.slice(1))?.scrollIntoView({ behavior: 'instant' });
  }, []);

  return (
    <div className="ox-home">
      <CursorCompanions />
      <SkyBackdrop />
      <a className="ox-skip" href="#main">Skip to content</a>
      <Header />
      <main id="main">
        <Hero />

        <section className="ox-section">
          <div className="ox-wrap">
            <header className="ox-intro"><Heading>Three chores that come back every month.</Heading><p>None of them is accounting. All of them eat time before the accounting can start.</p></header>
            <div className="ox-chores">{chores.map((chore, i) => <Chore chore={chore} index={i} key={chore.title} />)}</div>
          </div>
        </section>

        <Workflow />
        <Principles />

        <section className="ox-section" id="features">
          <div className="ox-wrap">
            <header className="ox-intro"><Heading>What works today, and what doesn’t yet.</Heading><p>Orvexa is a working demo, not a released product. These six are in internal testing.</p></header>
            <div className="ox-features">
              {testing.map(([icon, title, text]) => (
                <article key={title} onPointerMove={spotlight} onPointerLeave={unspotlight}>
                  <Icon name={icon} size={24} /><h3>{title}</h3><p>{text}</p>
                </article>
              ))}
            </div>
          </div>
          <div className="ox-marquee">
            <p className="sr-only">Planned, not built yet: {planned.join(', ')}.</p>
            <div aria-hidden="true">
              {[0, 1].map((copy) => <span key={copy}>{planned.map((item) => <b key={item}>{item}<small>planned</small></b>)}</span>)}
            </div>
          </div>
        </section>

        <section className="ox-section" id="status">
          <div className="ox-wrap">
            <header className="ox-intro"><Heading>Where Orvexa is heading.</Heading><p>The roadmap shows direction, not release dates.</p></header>
            <ol className="ox-road">
              <li className="is-now"><h3>Now</h3><p>Working demo in internal testing: client portal, reminders, folders, extraction and review.</p></li>
              <li><h3>Next</h3><p>Security and quality checks, then a private beta with accounting professionals.</p></li>
              <li><h3>Later</h3><p>Deadline tracking, form generation, validated exports, more integrations and countries.</p></li>
            </ol>
          </div>
        </section>

        <section className="ox-section" id="security">
          <div className="ox-wrap ox-trust">
            <header className="ox-intro"><Heading>Check the work. Don’t take our word for it.</Heading><p>These are product guardrails we design to. They are not an independent security audit or certification.</p></header>
            <dl>
              <div><dt><Icon name="eye" /> The source stays visible</dt><dd>Every extracted value can be checked against the original document.</dd></div>
              <div><dt><Icon name="shield" /> A person signs off</dt><dd>AI preparation never replaces your approval on consequential work.</dd></div>
              <div><dt><Icon name="calculator" /> Reading is not calculating</dt><dd>Tax calculations and filing rules need their own validation.</dd></div>
              <div><dt><Icon name="lock" /> Limits stated up front</dt><dd>Government filing is not live, and production security hardening is still to come.</dd></div>
            </dl>
          </div>
        </section>

        <section className="ox-section" id="faq">
          <div className="ox-wrap ox-faq">
            <header className="ox-intro"><Heading>Straight answers.</Heading></header>
            <div>{faqs.map(([question, answer]) => <details key={question} name="faq"><summary>{question}</summary><p>{answer}</p></details>)}</div>
          </div>
        </section>

        <section className="ox-section ox-close">
          <div className="ox-wrap">
            <Heading>Give the busywork to Orvexa.</Heading>
            <p>Join the waitlist and help shape it before the private beta.</p>
            <div className="ox-actions">
              <a className="ox-button" href="/waitlist">Join the waitlist</a>
              <a className="ox-button ox-quiet" href="/research">Tell us how you work</a>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}

function Footer() {
  const [ref, seen] = useSeen<HTMLParagraphElement>(0.4);
  return (
    <footer className="ox-footer">
      <div className="ox-wrap">
        <nav aria-label="Footer">
          {[['Product', '/product'], ['Compare workflows', '/workflow-comparison'], ['Get the app', '/get-app'], ['Waitlist', '/waitlist'], ['Privacy', '/privacy'], ['Terms', '/terms'], ['All pages', '/sitemap']].map(([label, href]) => <a key={href} href={href}>{label}</a>)}
        </nav>
        <p ref={ref} className={seen ? 'ox-wordmark is-in' : 'ox-wordmark'} aria-hidden="true">
          {[...'Orvexa'].map((letter, i) => <span key={i} style={{ transitionDelay: `${i * 90}ms` }}>{letter}</span>)}
        </p>
        <p className="ox-legal">© {new Date().getFullYear()} Orvexa. Names, files and figures on this page are illustrative.</p>
      </div>
    </footer>
  );
}
