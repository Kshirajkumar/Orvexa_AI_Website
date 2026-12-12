import React, { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { isSupabaseConfigured, supabase } from './lib/supabase';
import { apiFetch } from './lib/apiFetch';
import siteMetadata from '../site-pages.json';
import './styles.css';
import { BrandGlyph, Icon } from './ui';
import { MotionProvider, useMotionPreference } from './motion';
import { Home } from './home/Home';

const Analytics = lazy(() => import('@vercel/analytics/react').then((module) => ({ default: module.Analytics })));
const SpeedInsights = lazy(() => import('@vercel/speed-insights/react').then((module) => ({ default: module.SpeedInsights })));
const ClientPortalPage = lazy(() => import('./portal/ClientPortalPage').then((module) => ({ default: module.ClientPortalPage })));

function useReveal() {
  const { enabled } = useMotionPreference();

  useEffect(() => {
    const elements = document.querySelectorAll<HTMLElement>('[data-reveal]');
    if (!enabled || !('IntersectionObserver' in window)) {
      elements.forEach((element) => element.classList.add('is-visible'));
      return;
    }

    elements.forEach((element) => element.classList.remove('is-visible'));
    const observer = new IntersectionObserver(
      (entries) => entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      }),
      { threshold: 0.1, rootMargin: '0px 0px -24px 0px' }
    );
    elements.forEach((element) => observer.observe(element));
    return () => observer.disconnect();
  }, [enabled]);
}

function HeaderScrollProgress() {
  const progressRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const progress = progressRef.current;
    if (!progress) return;

    let frame = 0;
    const updateProgress = () => {
      frame = 0;
      const scrollableHeight = document.documentElement.scrollHeight - window.innerHeight;
      const fraction = scrollableHeight > 0 ? window.scrollY / scrollableHeight : 0;
      progress.style.transform = `scaleX(${Math.max(0, Math.min(1, fraction))})`;
    };
    const scheduleUpdate = () => {
      if (!frame) frame = window.requestAnimationFrame(updateProgress);
    };
    const resizeObserver = new ResizeObserver(scheduleUpdate);

    resizeObserver.observe(document.body);
    window.addEventListener('scroll', scheduleUpdate, { passive: true });
    window.addEventListener('resize', scheduleUpdate);
    updateProgress();

    return () => {
      resizeObserver.disconnect();
      window.removeEventListener('scroll', scheduleUpdate);
      window.removeEventListener('resize', scheduleUpdate);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <div className="header-scroll-progress" aria-hidden="true">
      <span ref={progressRef} />
    </div>
  );
}

function useTheme() {
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    try {
      const saved = localStorage.getItem('taxflow_website_theme');
      if (saved === 'light' || saved === 'dark') return saved;
    } catch {
      // Fall back to the system preference when browser storage is unavailable.
    }
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  });

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem('taxflow_website_theme', theme);
    } catch {
      // The current theme still applies for this page view.
    }
  }, [theme]);

  return { theme, toggleTheme: () => setTheme((current) => current === 'light' ? 'dark' : 'light') };
}

function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();
  return (
    <button
      className="theme-toggle"
      type="button"
      onClick={toggleTheme}
      aria-pressed={theme === 'dark'}
      aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
      title={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
    >
      <span className="theme-icon theme-icon-sun"><Icon name="sun" size={15} /></span>
      <span className="theme-icon theme-icon-moon"><Icon name="moon" size={14} /></span>
      <span className="theme-toggle-thumb" />
    </button>
  );
}

function MotionToggle() {
  const { enabled, toggleEnabled } = useMotionPreference();
  return (
    <button
      className="motion-toggle"
      type="button"
      onClick={toggleEnabled}
      aria-pressed={enabled}
      aria-label={`${enabled ? 'Disable' : 'Enable'} website animations`}
      title={`${enabled ? 'Turn off' : 'Turn on'} website animations`}
    >
      <span className="motion-toggle-track">
        <span className="motion-toggle-thumb">
          <Icon name="spark" size={10} />
        </span>
      </span>
    </button>
  );
}

function Header({ productPage = false }: { productPage?: boolean }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeMenu, setActiveMenu] = useState<'product' | 'practice' | 'resources' | null>(null);
  const { enabled } = useMotionPreference();
  const prefix = productPage ? '/#' : '#';
  const closeMenu = () => {
    setMenuOpen(false);
    setActiveMenu(null);
  };
  const megaMenus = {
    product: {
      label: 'THE ORVEXA WORKSPACE',
      title: 'Less admin. More room for the work.',
      description: 'A clear view of client documents, review, and the next step in every workflow.',
      cta: 'Explore the product',
      ctaHref: '/product',
      links: [
        { title: 'How it works', description: 'See a reviewable workflow, step by step.', href: `${prefix}how-it-works` },
        { title: 'Product features', description: 'What Orvexa is being designed to do.', href: '/product' },
        { title: 'Get the app', description: 'Explore the interactive product demo.', href: '/get-app' }
      ]
    },
    practice: {
      label: 'MADE FOR PRACTICE',
      title: 'Built around the work you already do.',
      description: 'Bring document-heavy tasks into one calmer, more visible process.',
      cta: 'Compare workflows',
      ctaHref: '/workflow-comparison',
      links: [
        { title: 'Client documents', description: 'Collect and organise files by client and period.', href: `${prefix}how-it-works` },
        { title: 'Review and approvals', description: 'Keep source documents close to every check.', href: '/product' },
        { title: 'Workflow comparison', description: 'See the product direction alongside a manual process.', href: '/workflow-comparison' }
      ]
    },
    resources: {
      label: 'HELP & UPDATES',
      title: 'A little more about Orvexa.',
      description: 'Find product context, answers, and ways to follow along.',
      cta: 'Join the waitlist',
      ctaHref: '/waitlist',
      links: [
        { title: 'Security', description: 'How privacy and professional control shape the product.', href: `${prefix}security` },
        { title: 'FAQs', description: 'Straight answers about the product and early access.', href: `${prefix}faq` },
        { title: 'Research & updates', description: 'Help shape the product and follow its progress.', href: '/research' }
      ]
    }
  };

  useEffect(() => {
    if (!activeMenu) return;
    const closeOnScroll = () => setActiveMenu(null);
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setActiveMenu(null);
    };
    window.addEventListener('scroll', closeOnScroll, { passive: true });
    window.addEventListener('keydown', closeOnEscape);
    return () => {
      window.removeEventListener('scroll', closeOnScroll);
      window.removeEventListener('keydown', closeOnEscape);
    };
  }, [activeMenu]);

  const renderMenuButton = (menu: keyof typeof megaMenus, label: string) => (
    <button
      className={`nav-menu-trigger${activeMenu === menu ? ' is-active' : ''}`}
      type="button"
      aria-expanded={activeMenu === menu}
      aria-controls="nav-mega-panel"
      onPointerEnter={(event) => {
        if (event.pointerType === 'mouse') setActiveMenu(menu);
      }}
      onClick={(event) => setActiveMenu((current) => current === menu && event.detail === 0 ? null : menu)}
    >
      {label}<span className="nav-chevron" aria-hidden="true" />
    </button>
  );

  useEffect(() => {
    const buttons = [...document.querySelectorAll<HTMLElement>(
      'a[href="/waitlist"].button, a[href="/waitlist"].btn, a[href="/waitlist"].nav-cta'
    )];
    if (!buttons.length) return;

    buttons.forEach((button) => button.classList.add('waitlist-magnetic'));

    const resetButtons = () => buttons.forEach((button) => {
      button.style.translate = '0 0';
    });
    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse' || !enabled) return;

      buttons.forEach((button) => {
        const bounds = button.getBoundingClientRect();
        const offsetX = event.clientX - (bounds.left + bounds.width / 2);
        const offsetY = event.clientY - (bounds.top + bounds.height / 2);
        const distance = Math.hypot(offsetX, offsetY);
        const radius = 132;

        if (distance >= radius) {
          button.style.translate = '0 0';
          return;
        }

        const strength = (1 - distance / radius) * 0.12;
        button.style.translate = `${Math.max(-9, Math.min(9, offsetX * strength))}px ${Math.max(-7, Math.min(7, offsetY * strength))}px`;
      });
    };
    const onWindowPointerOut = (event: PointerEvent) => {
      if (!event.relatedTarget) resetButtons();
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerout', onWindowPointerOut);
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerout', onWindowPointerOut);
      buttons.forEach((button) => {
        button.classList.remove('waitlist-magnetic');
        button.style.removeProperty('translate');
      });
    };
  }, [enabled]);

  return (
    <header
      className="site-header"
      onBlurCapture={(event) => {
        const nextTarget = event.relatedTarget;
        if (!(nextTarget instanceof Node) || !event.currentTarget.contains(nextTarget)) setActiveMenu(null);
      }}
    >
      <a href="/" className="wordmark" aria-label="Orvexa home">
        <BrandGlyph />
        <span>Orvexa</span>
      </a>
      <button
        className="mobile-menu-button"
        type="button"
        aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
        aria-expanded={menuOpen}
        onClick={() => setMenuOpen((open) => !open)}
      >
        <Icon name={menuOpen ? 'x' : 'menu'} />
      </button>
      <nav className={`main-nav${menuOpen ? ' nav-open' : ''}`} aria-label="Main navigation">
        <div className="nav-links">
          <a href={`${prefix}how-it-works`} onClick={closeMenu}>How it works</a>
          {renderMenuButton('product', 'Product')}
          {renderMenuButton('practice', 'For practices')}
          {renderMenuButton('resources', 'Resources')}
        </div>
        <div className="nav-actions">
          <MotionToggle />
          <ThemeToggle />
          <a className="nav-cta" href="/waitlist" onClick={closeMenu}>
            Join the waitlist <span className="arrow" aria-hidden="true">→</span>
          </a>
        </div>
      </nav>
      <div
        className="nav-mega-panel"
        id="nav-mega-panel"
        role="region"
        aria-label={activeMenu ? `${megaMenus[activeMenu].label} menu` : 'Navigation menu'}
        hidden={!activeMenu}
        onPointerLeave={(event) => {
          if (event.pointerType === 'mouse') {
            const nextTarget = event.relatedTarget;
            if (!(nextTarget instanceof Node) || !event.currentTarget.parentElement?.contains(nextTarget)) setActiveMenu(null);
          }
        }}
      >
        {activeMenu && (
          <div className="nav-mega-inner">
            <section className="nav-mega-intro">
              <span className="nav-mega-kicker">{megaMenus[activeMenu].label}</span>
              <h2>{megaMenus[activeMenu].title}</h2>
              <p>{megaMenus[activeMenu].description}</p>
              <a className="nav-mega-cta" href={megaMenus[activeMenu].ctaHref} onClick={closeMenu}>
                {megaMenus[activeMenu].cta}<Icon name="arrow" size={16} />
              </a>
            </section>
            <nav className="nav-mega-links" aria-label={`${megaMenus[activeMenu].label} links`}>
              {megaMenus[activeMenu].links.map((link) => (
                <a href={link.href} onClick={closeMenu} key={link.title}>
                  <span><strong>{link.title}</strong><small>{link.description}</small></span>
                  <Icon name="arrow" size={16} />
                </a>
              ))}
            </nav>
            <button className="nav-mega-close" type="button" onClick={() => setActiveMenu(null)} aria-label="Close menu">
              <Icon name="x" size={16} />
            </button>
          </div>
        )}
      </div>
      <HeaderScrollProgress />
    </header>
  );
}

function DashboardPreview() {
  return (
      <div className="preview-shell" aria-label="Illustration of the Orvexa review workspace">
      <div className="preview-topbar">
        <div className="preview-brand"><span className="mini-mark">t.</span><span>Practice workspace</span></div>
        <span className="preview-period">AUG 2026 <span className="period-dot" /></span>
      </div>
      <div className="preview-body">
        <div className="preview-greeting">
          <div><span className="eyebrow">MONDAY, 24 AUGUST</span><h3>Good morning, Ananya.</h3><p>Here’s the work that needs your attention.</p></div>
          <div className="avatar-stack"><span>AK</span><span>RS</span><span>+3</span></div>
        </div>
        <div className="preview-stats">
          <div className="stat-card"><span>CLIENTS</span><strong>128</strong><small><i className="stat-dot green" /> All clients</small></div>
          <div className="stat-card"><span>TO REVIEW</span><strong>06</strong><small><i className="stat-dot amber" /> 2 need a closer look</small></div>
          <div className="stat-card"><span>UP NEXT</span><strong>12</strong><small><i className="stat-dot blue" /> This month</small></div>
        </div>
        <div className="preview-work-card">
          <div className="work-card-head"><div><span className="eyebrow">REVIEW QUEUE</span><h4>Ready for your eyes</h4></div><span className="queue-count">02 ITEMS</span></div>
          <div className="review-row">
            <span className="file-icon gst-icon">G</span>
            <div className="review-row-copy"><strong>Iyer &amp; Sons · GSTR-3B</strong><span>12 invoices checked · 1 field flagged</span></div>
            <span className="review-status">Needs review</span>
            <span className="row-arrow"><Icon name="arrow" size={15} /></span>
          </div>
          <div className="review-row">
            <span className="file-icon invoice-icon">↗</span>
            <div className="review-row-copy"><strong>Mehta Studio · Purchase invoice</strong><span>Source linked · Awaiting approval</span></div>
            <span className="review-status review-status-soft">Review ready</span>
            <span className="row-arrow"><Icon name="arrow" size={15} /></span>
          </div>
        </div>
        <div className="preview-agent-card">
          <span className="agent-icon"><Icon name="spark" size={17} /></span>
          <div><strong>A useful detail, surfaced.</strong><p>One invoice total doesn’t match its line items. Review it before it enters your filing draft.</p></div>
          <span className="agent-live"><i /> LIVE</span>
        </div>
      </div>
      <div className="preview-note"><span className="preview-note-icon"><Icon name="shield" size={14} /></span>Illustrative product preview · interface shown for concept only</div>
      <div className="float-note note-review"><span className="note-check"><Icon name="check" size={14} /></span><span><strong>Human approval</strong><small>Always in control</small></span></div>
      <div className="float-note note-source"><span className="note-spark"><Icon name="spark" size={15} /></span><span><strong>Source-linked</strong><small>Originals stay in view</small></span></div>
    </div>
  );
}

function WaitlistForm({ initialEmail = '' }: { initialEmail?: string }) {
  const { enabled } = useMotionPreference();
  const [state, setState] = useState<'idle' | 'submitting' | 'success' | 'error'>('idle');
  const [message, setMessage] = useState('');
  const [successEmail, setSuccessEmail] = useState('');
  const [alreadyJoined, setAlreadyJoined] = useState(false);
  const [verificationRequired, setVerificationRequired] = useState(false);
  const [consentChecked, setConsentChecked] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<'name' | 'email' | 'country' | 'consent', string>>>({});
  const [validationAttempt, setValidationAttempt] = useState(0);
  const [researchCountdown, setResearchCountdown] = useState<number | null>(null);
  const [researchDismissed, setResearchDismissed] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const errorSummaryRef = useRef<HTMLDivElement>(null);
  const researchRedirectTimer = useRef<number | null>(null);
  useEffect(() => {
    if (state !== 'success' || !successEmail || researchDismissed || verificationRequired) return;

    let remaining = 8;
    setResearchCountdown(remaining);
    const timer = window.setInterval(() => {
      remaining -= 1;
      setResearchCountdown(remaining);
      if (remaining === 0) {
        window.clearInterval(timer);
        researchRedirectTimer.current = null;
        window.location.assign(`/research?email=${encodeURIComponent(successEmail)}`);
      }
    }, 1000);
    researchRedirectTimer.current = timer;

    return () => {
      window.clearInterval(timer);
      if (researchRedirectTimer.current === timer) researchRedirectTimer.current = null;
    };
  }, [state, successEmail, researchDismissed, verificationRequired]);

  useEffect(() => {
    if (!validationAttempt) return;
    const form = formRef.current;
    if (!form) return;

    const errorSummary = errorSummaryRef.current;
    const reduceMotion = !enabled;
    if (errorSummary) {
      errorSummary.focus({ preventScroll: true });
      const summaryTop = errorSummary.getBoundingClientRect().top;
      const card = form.closest<HTMLElement>('.waitlist-card, .waitlist-standalone-card');
      const cardTop = card?.getBoundingClientRect().top ?? summaryTop;
      const safeTop = (document.querySelector('header')?.getBoundingClientRect().bottom ?? 0) + 16 + summaryTop - cardTop;
      if (summaryTop < safeTop || summaryTop > window.innerHeight) {
        const root = document.documentElement;
        const previousScrollBehavior = root.style.scrollBehavior;
        root.style.scrollBehavior = 'auto';
        window.scrollTo(0, Math.max(0, window.scrollY + summaryTop - safeTop));
        root.style.scrollBehavior = previousScrollBehavior;
      }
    }
    if (reduceMotion) return;

    form.querySelectorAll<HTMLElement>('.is-invalid').forEach((field) => {
      field.animate(
        [{ transform: 'translateX(0)' }, { transform: 'translateX(-4px)' }, { transform: 'translateX(4px)' }, { transform: 'translateX(0)' }],
        { duration: 260, easing: 'ease-in-out' }
      );
    });
  }, [enabled, validationAttempt]);

  function dismissResearchPrompt() {
    if (researchRedirectTimer.current !== null) {
      window.clearInterval(researchRedirectTimer.current);
      researchRedirectTimer.current = null;
    }
    setResearchCountdown(null);
    setResearchDismissed(true);
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const name = form.querySelector<HTMLInputElement>('[name="name"]');
    const emailInput = form.querySelector<HTMLInputElement>('[name="email"]');
    const country = form.querySelector<HTMLSelectElement>('[name="country"]');
    const consent = form.querySelector<HTMLInputElement>('[name="consent"]');
    const errors: typeof fieldErrors = {};

    if (!name?.value.trim()) errors.name = 'Enter your name to continue.';
    if (!emailInput?.value.trim()) errors.email = 'Enter your email address.';
    else if (!emailInput.validity.valid) errors.email = 'Enter a valid email address.';
    if (!country?.value) errors.country = 'Select your country to continue.';
    if (!consent?.checked) errors.consent = 'Consent is required to join the waitlist.';
    setFieldErrors(errors);

    if (Object.values(errors).some(Boolean)) {
      setState('idle');
      setValidationAttempt((attempt) => attempt + 1);
      return;
    }

    setState('submitting');
    setMessage('');
    setAlreadyJoined(false);
    setVerificationRequired(false);

    const data = Object.fromEntries(new FormData(form).entries());
    if (data.website) {
      setState('success');
      setSuccessEmail('');
      setMessage('Thanks. If you are a real visitor, your request can be submitted using the form.');
      form.reset();
      setConsentChecked(false);
      return;
    }
    const email = String(data.email).trim().toLowerCase();
    try {
      if (isSupabaseConfigured) {
        const response = await apiFetch('/api/v1/public/website/waitlist', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: String(data.name).trim(),
            email,
            country: String(data.country).trim(),
            consent: data.consent === 'true'
          })
        }, { allowReplay: true });
        const result = await response.json() as {
          alreadyJoined?: unknown;
          verificationRequired?: unknown;
          message?: unknown;
        };
        if (!response.ok) {
          throw new Error(typeof result.message === 'string' ? result.message : 'The waitlist service could not accept your request. Please try again.');
        }
        const duplicate = result?.alreadyJoined === true;
        const needsVerification = result?.verificationRequired === true;
        setAlreadyJoined(duplicate);
        setVerificationRequired(needsVerification);
        setMessage(needsVerification
          ? `We sent a one-time confirmation link to ${email}. Confirm your address to finish joining the waitlist.`
          : duplicate
          ? 'This email address is already on our waitlist. No need to join again.'
          : 'Your details have been sent securely. We’ll be in touch when there’s news to share.');
      } else {
        const saved = JSON.parse(localStorage.getItem('taxflow_waitlist_demo') || '[]') as Array<Record<string, FormDataEntryValue>>;
        const duplicate = saved.some((entry) => String(entry.email).trim().toLowerCase() === email);
        if (!duplicate) {
          saved.push({ ...data, email, savedAt: new Date().toISOString() });
          localStorage.setItem('taxflow_waitlist_demo', JSON.stringify(saved));
        }
        setAlreadyJoined(duplicate);
        setMessage(duplicate
          ? 'This email address is already on this browser’s preview list.'
      : 'Thanks for your interest. This preview saved your request in this browser only; it has not been sent to Orvexa.');
        setVerificationRequired(false);
      }
      setSuccessEmail(email);
      setState('success');
      form.reset();
      setConsentChecked(false);
    } catch (error) {
      setState('error');
      console.error('Waitlist submission failed:', error);
      setMessage(error instanceof Error ? error.message : 'Something went wrong. Please try again.');
    }
  }

  if (state === 'success') {
    return (
      <div className="waitlist-success-panel">
        <div className="celebration-confetti" aria-hidden="true">
          {Array.from({ length: 16 }, (_, index) => <i key={index} style={{ '--particle-index': index } as React.CSSProperties} />)}
        </div>
        <div className="waitlist-success-message" role="status" aria-live="polite">
          <div className="success-emblem" aria-hidden="true">
            <span className="success-emblem-ring" />
            <span className="success-emblem-core"><Icon name="check" size={28} /></span>
          </div>
          <span className="eyebrow"><span className="status-dot-live" /> {verificationRequired ? 'CONFIRM YOUR EMAIL' : alreadyJoined ? 'ALREADY ON THE WAITLIST' : 'EARLY ACCESS REQUEST RECEIVED'}</span>
          <h3>{verificationRequired ? 'One quick confirmation.' : alreadyJoined ? 'You’re already on the list.' : 'You’re on the list.'}</h3>
          <p>{message}</p>
          <div className="success-next-step"><span><Icon name={verificationRequired ? 'mail' : alreadyJoined ? 'check' : 'mail'} size={17} /></span><p><strong>{verificationRequired ? 'Check your inbox' : alreadyJoined ? 'You’re all set' : 'What happens next'}</strong><br />{verificationRequired ? 'The confirmation link expires in 24 hours. We’ll only send updates after you confirm.' : alreadyJoined ? 'There’s no need to submit this email again.' : 'We’ll email you when there’s a meaningful early-access update.'}</p></div>
        </div>
        {successEmail && !verificationRequired && (
          researchDismissed ? (
            <p className="research-dismissed-message" role="status">No problem — you’re all set.</p>
          ) : (
            <section className="research-invitation" aria-labelledby="research-invitation-title">
              <div className="research-invitation-heading">
                <span className="research-invitation-icon"><Icon name="spark" size={18} /></span>
                <div>
                  <span className="eyebrow">OPTIONAL · 3 MINUTES</span>
                  <h4 id="research-invitation-title">Help us build the right tool for your practice.</h4>
                </div>
              </div>
              <p>Share what matters in your day-to-day work and help shape what we build next.</p>
              <div className="research-countdown" role="timer" aria-label={`Opening the survey in ${researchCountdown ?? 8} seconds`}>
                <span className="research-countdown-dot" />
                Opening the survey in <strong key={researchCountdown ?? 8}>{researchCountdown ?? 8}</strong> seconds
              </div>
              <div className="research-invitation-actions">
                <a className="button button-dark research-invitation-continue" href={`/research?email=${encodeURIComponent(successEmail)}`}>
                  Continue to survey <Icon name="arrow" size={16} />
                </a>
                <button className="research-ignore-button" type="button" onClick={dismissResearchPrompt}>Ignore</button>
              </div>
            </section>
          )
        )}
        <a className="success-home-link" href="/">Back to Orvexa <Icon name="arrow" size={16} /></a>
      </div>
    );
  }

  return (
    <form className="waitlist-form" onSubmit={handleSubmit} aria-busy={state === 'submitting'} noValidate ref={formRef}>
      {validationAttempt > 0 && Object.values(fieldErrors).some(Boolean) && (
        <div className="form-message form-error form-error-summary" role="alert" tabIndex={-1} ref={errorSummaryRef}>
          <strong>Please complete the highlighted fields below.</strong>
        </div>
      )}
      <div className="form-fields">
        <div className={`form-field waitlist-form-field${fieldErrors.name ? ' is-invalid' : ''}`}>
          <label htmlFor="waitlist-name">Your name</label>
          <input
            autoComplete="name"
            id="waitlist-name"
            maxLength={120}
            name="name"
            placeholder="e.g. Ananya Mehta"
            required
            aria-invalid={Boolean(fieldErrors.name)}
            aria-describedby={fieldErrors.name ? 'waitlist-name-error' : undefined}
            onChange={(event) => {
              if (!validationAttempt) return;
              const value = event.currentTarget.value.trim();
              setFieldErrors((current) => ({ ...current, name: value ? undefined : 'Enter your name to continue.' }));
            }}
          />
          {fieldErrors.name && <span className="field-error" id="waitlist-name-error">{fieldErrors.name}</span>}
        </div>
        <div className={`form-field waitlist-form-field${fieldErrors.email ? ' is-invalid' : ''}`}>
          <label htmlFor="waitlist-email">Email address</label>
          <input
            autoComplete="email"
            defaultValue={initialEmail}
            id="waitlist-email"
            maxLength={254}
            name="email"
            type="email"
            placeholder="you@yourfirm.com"
            required
            aria-invalid={Boolean(fieldErrors.email)}
            aria-describedby={fieldErrors.email ? 'waitlist-email-error' : undefined}
            onChange={(event) => {
              if (!validationAttempt) return;
              const input = event.currentTarget;
              const value = input.value.trim();
              setFieldErrors((current) => ({
                ...current,
                email: !value ? 'Enter your email address.' : input.validity.valid ? undefined : 'Enter a valid email address.'
              }));
            }}
          />
          {fieldErrors.email && <span className="field-error" id="waitlist-email-error">{fieldErrors.email}</span>}
        </div>
      </div>
      <div className="form-fields">
        <label className="form-field">
          <span>Your role</span>
          <span className="locked-role-box"><Icon name="lock" size={14} /><strong>CA (Chartered Accountant)</strong><span>Locked</span></span>
        </label>
        <div className={`form-field waitlist-form-field${fieldErrors.country ? ' is-invalid' : ''}`}>
          <label htmlFor="waitlist-country">Country <span className="required-label">Required</span></label>
          <select
            id="waitlist-country"
            name="country"
            defaultValue=""
            required
            aria-invalid={Boolean(fieldErrors.country)}
            aria-describedby={fieldErrors.country ? 'waitlist-country-error' : undefined}
            onChange={(event) => {
              if (!validationAttempt) return;
              const value = event.currentTarget.value;
              setFieldErrors((current) => ({ ...current, country: value ? undefined : 'Select your country to continue.' }));
            }}
          >
            <option value="" disabled>Select a country</option>
            <option value="India">India</option>
            <option value="United States">United States</option>
            <option value="United Arab Emirates">United Arab Emirates</option>
            <option value="Singapore">Singapore</option>
            <option value="United Kingdom">United Kingdom</option>
          </select>
          {fieldErrors.country && <span className="field-error" id="waitlist-country-error">{fieldErrors.country}</span>}
        </div>
      </div>
      <div className={`consent-field${fieldErrors.consent ? ' is-invalid' : ''}`}>
        <label className="consent-check" htmlFor="waitlist-consent">
          <input
            id="waitlist-consent"
            type="checkbox"
            name="consent"
            value="true"
            checked={consentChecked}
            required
            aria-invalid={Boolean(fieldErrors.consent)}
            aria-describedby={fieldErrors.consent ? 'waitlist-consent-error' : undefined}
            onChange={(event) => {
              const checked = event.currentTarget.checked;
              setConsentChecked(checked);
              if (!validationAttempt) return;
              setFieldErrors((current) => ({ ...current, consent: checked ? undefined : 'Consent is required to join the waitlist.' }));
            }}
          />
      <span>I agree that Orvexa may email me about early access. See the <a href="/privacy">privacy notice</a>.</span>
        </label>
        {fieldErrors.consent && <span className="field-error" id="waitlist-consent-error">{fieldErrors.consent}</span>}
      </div>
      <label className="honeypot" aria-hidden="true">Leave this field empty<input autoComplete="off" name="website" tabIndex={-1} type="text" /></label>
      <button className="button button-dark form-submit" type="submit" disabled={state === 'submitting'} aria-busy={state === 'submitting'}>
        {state === 'submitting' && <span className="form-spinner" aria-hidden="true" />}
        {state === 'submitting' ? 'Checking and joining…' : 'Join the waitlist'}
        <span className="arrow" aria-hidden="true">→</span>
      </button>
      <p className="form-disclaimer">
        {isSupabaseConfigured
          ? 'Your details are stored securely for the waitlist updates you consented to.'
          : 'Preview mode: requests stay in this browser only and are not transmitted.'}
      </p>
      {message && state === 'error' && (
        <p className="form-message form-error" aria-live="polite" role="alert">
          {message}
        </p>
      )}
    </form>
  );
}

type ResearchAnswers = {
  email: string;
  researchConsent: boolean;
  firmSize: string;
  monthlyClients: string;
  monthlyPages: string;
  currentTools: string[];
  currentToolsOther: string;
  currentMonthlySpend: string;
  painPoints: Record<string, { severity: number; hours: string }>;
  decisionAuthority: string;
  pilotInterest: string;
  maxMonthlyBudget: string;
  peakMultiplier: string;
  documentMix: Record<string, string>;
  whatsappUsage: string;
  whatsappMessagesMonth: string;
  teamRoles: Record<string, string>;
  filingMethod: string;
  preferredBilling: string;
  persona: string;
  yearsInPractice: string;
  serviceMix: string[];
  currentPracticeTool: string;
  biggestTimeSink: string;
  numPartners: string;
  staffBreakdown: Record<string, string>;
  multiLocation: string;
  reviewProcess: string;
  onboardingFlow: string;
  userRole: string;
  dailyTasks: string[];
  hoursManualEntryWeek: string;
  dailyTools: string;
  recommendToPartner: string;
  moduleInterest: string[];
  dataResidency: string;
  migrationPain: string;
  referralSource: string;
  interviewEmail: string;
  npsScore: string;
};

const researchSteps = ['P0 · Practice snapshot', 'P1 · Workflow', 'Persona · Your role', 'P2 · Product fit'];
const researchTools = ['Excel / Google Sheets', 'Tally or accounting software', 'Email', 'WhatsApp', 'Government portals', 'Other'];
const researchServices = ['GST', 'Income tax', 'Accounting / bookkeeping', 'Audit', 'Payroll', 'Business advisory'];
const researchModules = ['Document collection', 'Invoice review', 'Client portal', 'Compliance tracking', 'Team review', 'Client reminders'];
const researchTasks = ['Document follow-up', 'Data entry', 'Checking totals', 'Preparing returns', 'Client communication', 'Reviewing team work'];
const researchPainPoints = [
  { id: 'document_chasing', label: 'Chasing clients for missing documents' },
  { id: 'manual_data_entry', label: 'Entering information from documents' },
  { id: 'review_errors', label: 'Finding errors across documents' },
  { id: 'filing_deadlines', label: 'Keeping work on track during filing season' }
];

function ResearchForm({ initialEmail = '' }: { initialEmail?: string }) {
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<ResearchAnswers>(() => ({
    email: initialEmail.trim().slice(0, 254),
    researchConsent: false,
    firmSize: '',
    monthlyClients: '',
    monthlyPages: '',
    currentTools: [],
    currentToolsOther: '',
    currentMonthlySpend: '',
    painPoints: Object.fromEntries(researchPainPoints.map(({ id }) => [id, { severity: 0, hours: '' }])),
    decisionAuthority: '',
    pilotInterest: '',
    maxMonthlyBudget: '',
    peakMultiplier: '',
    documentMix: {},
    whatsappUsage: '',
    whatsappMessagesMonth: '',
    teamRoles: {},
    filingMethod: '',
    preferredBilling: '',
    persona: '',
    yearsInPractice: '',
    serviceMix: [],
    currentPracticeTool: '',
    biggestTimeSink: '',
    numPartners: '',
    staffBreakdown: {},
    multiLocation: '',
    reviewProcess: '',
    onboardingFlow: '',
    userRole: '',
    dailyTasks: [],
    hoursManualEntryWeek: '',
    dailyTools: '',
    recommendToPartner: '',
    moduleInterest: [],
    dataResidency: '',
    migrationPain: '',
    referralSource: '',
    interviewEmail: '',
    npsScore: ''
  }));
  const [status, setStatus] = useState<'idle' | 'submitting' | 'success' | 'verify' | 'already' | 'error'>('idle');
  const [message, setMessage] = useState('');
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    setAnswers((current) => ({ ...current, email: initialEmail.trim().slice(0, 254) }));
  }, [initialEmail]);

  function update<K extends keyof ResearchAnswers>(key: K, value: ResearchAnswers[K]) {
    setAnswers((current) => ({ ...current, [key]: value }));
  }

  function toggleChoice(key: 'currentTools' | 'serviceMix' | 'dailyTasks' | 'moduleInterest', choice: string) {
    const selected = answers[key];
    update(key, selected.includes(choice) ? selected.filter((item) => item !== choice) : [...selected, choice]);
  }

  function advance() {
    if (!formRef.current?.reportValidity()) return;
    setStep((current) => Math.min(current + 1, researchSteps.length - 1));
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (step < researchSteps.length - 1) {
      advance();
      return;
    }
    if (!formRef.current?.reportValidity()) return;

    setStatus('submitting');
    setMessage('');
    const optionalNumber = (value: string) => value === '' ? null : Number(value);
    const numericRecord = (record: Record<string, string>) => Object.fromEntries(
      Object.entries(record).filter(([, value]) => value !== '').map(([key, value]) => [key, Number(value)])
    );
    const payload = {
      email: answers.email.trim().toLowerCase(),
      research_consent: answers.researchConsent,
      firm_size: answers.firmSize,
      monthly_clients: Number(answers.monthlyClients),
      monthly_pages: Number(answers.monthlyPages),
      current_tools: answers.currentTools,
      current_tools_other: answers.currentToolsOther.trim() || null,
      current_monthly_spend: Number(answers.currentMonthlySpend),
      pain_points: Object.entries(answers.painPoints)
        .filter(([, point]) => point.severity > 0)
        .map(([id, point]) => ({ id, severity: point.severity, hours: optionalNumber(point.hours) })),
      decision_authority: answers.decisionAuthority,
      pilot_interest: answers.pilotInterest,
      peak_multiplier: optionalNumber(answers.peakMultiplier),
      doc_type_mix: numericRecord(answers.documentMix),
      whatsapp_usage: answers.whatsappUsage === '' ? null : answers.whatsappUsage === 'yes',
      whatsapp_messages_month: optionalNumber(answers.whatsappMessagesMonth),
      team_roles: numericRecord(answers.teamRoles),
      filing_method: answers.filingMethod || null,
      max_monthly_budget: optionalNumber(answers.maxMonthlyBudget),
      preferred_billing: answers.preferredBilling || null,
      module_interest: answers.moduleInterest,
      data_residency: answers.dataResidency || null,
      migration_pain: optionalNumber(answers.migrationPain),
      referral_source: answers.referralSource.trim() || null,
      interview_email: answers.interviewEmail.trim().toLowerCase() || null,
      nps_score: optionalNumber(answers.npsScore),
      years_in_practice: answers.persona === 'owner_partner' ? optionalNumber(answers.yearsInPractice) : null,
      service_mix: answers.persona === 'owner_partner' ? answers.serviceMix : null,
      current_practice_tool: answers.persona === 'owner_partner' ? answers.currentPracticeTool.trim() || null : null,
      biggest_time_sink: answers.persona === 'owner_partner' ? answers.biggestTimeSink.trim() || null : null,
      num_partners: answers.persona === 'owner_partner' ? optionalNumber(answers.numPartners) : null,
      staff_breakdown: answers.persona === 'owner_partner' ? numericRecord(answers.staffBreakdown) : null,
      multi_location: answers.persona === 'owner_partner' ? answers.multiLocation === '' ? null : answers.multiLocation === 'yes' : null,
      review_process: answers.persona === 'owner_partner' ? answers.reviewProcess.trim() || null : null,
      onboarding_flow: answers.persona === 'owner_partner' ? answers.onboardingFlow.trim() || null : null,
      user_role: answers.persona === 'team_member' ? answers.userRole || null : null,
      daily_tasks: answers.persona === 'team_member' ? answers.dailyTasks : null,
      hours_manual_entry_week: answers.persona === 'team_member' ? optionalNumber(answers.hoursManualEntryWeek) : null,
      daily_tools: answers.persona === 'team_member' ? answers.dailyTools.trim() || null : null,
      recommend_to_partner: answers.persona === 'team_member' ? optionalNumber(answers.recommendToPartner) : null,
      source: 'website',
      completed_at: new Date().toISOString()
    };

    try {
      if (isSupabaseConfigured) {
        const response = await apiFetch('/api/v1/public/website/research', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        }, { allowReplay: true });
        const result = await response.json() as {
          code?: unknown;
          message?: unknown;
          verificationRequired?: unknown;
        };
        if (response.status === 409 || result.code === 'SURVEY_ALREADY_SUBMITTED') {
          setStatus('already');
          setMessage(typeof result.message === 'string' ? result.message : 'A response has already been saved for this email address. Contact us if you need to update it.');
          return;
        }
        if (result.verificationRequired === true) {
          setStatus('verify');
          setMessage(`We sent a one-time confirmation link to ${payload.email}. Your response will be saved after you confirm your email.`);
          return;
        }
        if (!response.ok) {
          throw new Error(typeof result.message === 'string' ? result.message : 'We couldn’t save your responses. Please try again in a moment.');
        }
        setStatus('success');
        setMessage('Thank you. Your answers will help shape what we build next.');
      } else {
        const key = 'taxflow_validation_survey_demo';
        const saved = JSON.parse(localStorage.getItem(key) || '[]') as Array<{ email?: string }>;
        if (saved.some((entry) => entry.email?.trim().toLowerCase() === payload.email)) {
          setStatus('already');
          setMessage('A response for this email is already saved in this browser preview.');
          return;
        }
        localStorage.setItem(key, JSON.stringify([...saved, payload]));
        setStatus('success');
        setMessage('Thank you. Your responses were saved in this browser preview only; they were not sent to Orvexa.');
      }
    } catch (error) {
      console.error('Research survey submission failed:', error);
      setStatus('error');
      setMessage(error instanceof Error ? error.message : 'Something went wrong. Please try again.');
    }
  }

  if (status === 'success' || status === 'verify' || status === 'already') {
    const succeeded = status === 'success';
    const verificationPending = status === 'verify';
    return (
      <div className={`research-survey-result${succeeded ? ' research-survey-result-success' : ''}`} role="status" aria-live="polite">
        {succeeded && <div className="celebration-confetti" aria-hidden="true">{Array.from({ length: 16 }, (_, index) => <i key={index} style={{ '--particle-index': index } as React.CSSProperties} />)}</div>}
        <span className="research-result-mark" aria-hidden="true"><Icon name={verificationPending ? 'mail' : 'check'} size={18} /></span>
        <div className="research-result-copy">
          <span className="eyebrow">{verificationPending ? 'CONFIRM YOUR EMAIL' : succeeded ? 'RESPONSE RECEIVED' : 'ALREADY SUBMITTED'}</span>
          <strong>{verificationPending ? 'Check your inbox to finish.' : succeeded ? 'Thank you for helping shape Orvexa.' : 'Response already recorded'}</strong>
          <p>{message}</p>
        </div>
      </div>
    );
  }

  return (
    <form
      className="research-survey"
      onSubmit={handleSubmit}
      aria-busy={status === 'submitting'}
      noValidate
      ref={formRef}
    >
      <div className="research-survey-progress" role="status" aria-live="polite" aria-label={`Step ${step + 1} of ${researchSteps.length}`}>
        <div className="research-progress-heading"><span>{researchSteps[step]}</span><span>{step + 1} / {researchSteps.length}</span></div>
        <div className="research-progress-track"><span style={{ width: `${((step + 1) / researchSteps.length) * 100}%` }} /></div>
      </div>

      {step === 0 && (
        <section className="research-survey-step" aria-labelledby="research-step-p0">
          <h3 id="research-step-p0">A little about your practice</h3>
          <label className="research-field">
            <span>Email address <b>Required</b></span>
            <input autoComplete="email" type="email" maxLength={254} required value={answers.email} onChange={(event) => update('email', event.currentTarget.value)} />
          </label>
          <div className="research-field-grid">
            <label className="research-field"><span>Practice size <b>Required</b></span>
              <select required value={answers.firmSize} onChange={(event) => update('firmSize', event.currentTarget.value)}>
                <option value="">Choose one</option><option value="solo">Solo</option><option value="2-5">2–5 people</option><option value="6-15">6–15 people</option><option value="15_plus">More than 15</option>
              </select>
            </label>
            <label className="research-field"><span>Clients handled monthly <b>Required</b></span><input type="number" min="0" max="100000" required value={answers.monthlyClients} onChange={(event) => update('monthlyClients', event.currentTarget.value)} /></label>
            <label className="research-field"><span>Documents/pages per month <b>Required</b></span><input type="number" min="0" max="10000000" required value={answers.monthlyPages} onChange={(event) => update('monthlyPages', event.currentTarget.value)} /></label>
            <label className="research-field"><span>Current monthly software spend (₹) <b>Required</b></span><input type="number" min="0" max="100000000" required value={answers.currentMonthlySpend} onChange={(event) => update('currentMonthlySpend', event.currentTarget.value)} /></label>
          </div>
          <fieldset className="research-fieldset">
            <legend>What tools do you use today?</legend>
            <div className="research-choice-grid">
              {researchTools.map((tool) => <label className="research-choice" key={tool}><input type="checkbox" checked={answers.currentTools.includes(tool)} onChange={() => toggleChoice('currentTools', tool)} /><span>{tool}</span></label>)}
            </div>
            {answers.currentTools.includes('Other') && <label className="research-field"><span>Other tools</span><input maxLength={160} value={answers.currentToolsOther} onChange={(event) => update('currentToolsOther', event.currentTarget.value)} /></label>}
          </fieldset>
          <fieldset className="research-fieldset">
            <legend>How much do these workflows slow you down?</legend>
            <p className="research-field-hint">Move each slider from 0 (not a pain) to 5 (a major pain). Hours are optional.</p>
            {researchPainPoints.map(({ id, label }) => {
              const point = answers.painPoints[id];
              return (
                <div className="research-pain-row" key={id}>
                  <label htmlFor={`pain-${id}`}>{label}</label>
                  <div className="research-pain-controls">
                    <input id={`pain-${id}`} className="research-range" type="range" min="0" max="5" step="1" value={point.severity} aria-valuetext={`${point.severity} of 5`} onChange={(event) => update('painPoints', { ...answers.painPoints, [id]: { ...point, severity: Number(event.currentTarget.value) } })} />
                    <output htmlFor={`pain-${id}`}>{point.severity} / 5</output>
                    <label className="research-hours"><span className="visually-hidden">Hours per week for {label}</span><input type="number" min="0" max="168" placeholder="hrs/wk" value={point.hours} onChange={(event) => update('painPoints', { ...answers.painPoints, [id]: { ...point, hours: event.currentTarget.value } })} /></label>
                  </div>
                </div>
              );
            })}
          </fieldset>
          <label className="research-field"><span>Who decides whether your practice adopts new software? <b>Required</b></span>
            <select required value={answers.decisionAuthority} onChange={(event) => update('decisionAuthority', event.currentTarget.value)}>
              <option value="">Choose one</option><option value="sole">I decide</option><option value="influence">I influence the decision</option><option value="none">Someone else decides</option>
            </select>
          </label>
          <fieldset className="research-fieldset">
            <legend>Would you consider joining an early pilot? <b>Required</b></legend>
            <div className="research-choice-grid">
              {[['yes_paid', 'Yes, paid'], ['yes_free', 'Yes, free'], ['maybe', 'Maybe'], ['no', 'Not right now']].map(([value, label]) => <label className="research-choice" key={value}><input type="radio" name="pilot-interest" required checked={answers.pilotInterest === value} onChange={() => update('pilotInterest', value)} /><span>{label}</span></label>)}
            </div>
          </fieldset>
          <label className="research-field"><span>What monthly price range could work? <small>Optional · INR</small></span>
            <select value={answers.maxMonthlyBudget} onChange={(event) => update('maxMonthlyBudget', event.currentTarget.value)}>
              <option value="">Not sure</option><option value="500">Up to ₹500</option><option value="1500">₹501–₹1,500</option><option value="3000">₹1,501–₹3,000</option><option value="10000">More than ₹3,000</option>
            </select>
          </label>
        </section>
      )}

      {step === 1 && (
        <section className="research-survey-step" aria-labelledby="research-step-p1">
          <h3 id="research-step-p1">How the work gets done</h3>
          <label className="research-field"><span>How much busier is filing season than a typical month? <small>Optional</small></span>
            <select value={answers.peakMultiplier} onChange={(event) => update('peakMultiplier', event.currentTarget.value)}>
              <option value="">Choose if you know</option><option value="1">About the same</option><option value="1.5">1.5×</option><option value="2">2×</option><option value="3">3×</option><option value="5">5× or more</option>
            </select>
          </label>
          <fieldset className="research-fieldset">
            <legend>Approximate share of your document mix <small>Optional · enter percentages</small></legend>
            <div className="research-field-grid">
              {[['gst_invoice', 'GST invoices'], ['bank_stmt', 'Bank statements'], ['form16', 'Form 16'], ['ais_26as', 'AIS / 26AS'], ['notices', 'Notices']].map(([key, label]) => <label className="research-field" key={key}><span>{label}</span><input type="number" min="0" max="100" placeholder="%" value={answers.documentMix[key] ?? ''} onChange={(event) => update('documentMix', { ...answers.documentMix, [key]: event.currentTarget.value })} /></label>)}
            </div>
          </fieldset>
          <fieldset className="research-fieldset">
            <legend>Do you use WhatsApp for client document follow-up? <small>Optional</small></legend>
            <div className="research-choice-grid">
              {[['yes', 'Yes'], ['no', 'No']].map(([value, label]) => <label className="research-choice" key={value}><input type="radio" name="whatsapp-use" checked={answers.whatsappUsage === value} onChange={() => update('whatsappUsage', value)} /><span>{label}</span></label>)}
            </div>
            {answers.whatsappUsage === 'yes' && <label className="research-field"><span>Approximate messages per month</span><input type="number" min="0" max="1000000" value={answers.whatsappMessagesMonth} onChange={(event) => update('whatsappMessagesMonth', event.currentTarget.value)} /></label>}
          </fieldset>
          <fieldset className="research-fieldset">
            <legend>Team size by role <small>Optional</small></legend>
            <div className="research-field-grid">
              {[['partner', 'Partners'], ['senior', 'Senior staff'], ['junior', 'Junior staff'], ['articles', 'Article clerks']].map(([key, label]) => <label className="research-field" key={key}><span>{label}</span><input type="number" min="0" max="10000" value={answers.teamRoles[key] ?? ''} onChange={(event) => update('teamRoles', { ...answers.teamRoles, [key]: event.currentTarget.value })} /></label>)}
            </div>
          </fieldset>
          <label className="research-field"><span>How do you usually file GST returns? <small>Optional</small></span>
            <select value={answers.filingMethod} onChange={(event) => update('filingMethod', event.currentTarget.value)}>
              <option value="">Choose if applicable</option><option value="manual_portal">GST portal directly</option><option value="eri">ERI</option><option value="gsp">GSP</option><option value="ca_assisted">Through an assisted service</option><option value="other">Other</option><option value="not_applicable">Not applicable</option>
            </select>
          </label>
          <label className="research-field"><span>Preferred billing frequency <small>Optional</small></span>
            <select value={answers.preferredBilling} onChange={(event) => update('preferredBilling', event.currentTarget.value)}>
              <option value="">No preference</option><option value="monthly">Monthly</option><option value="annual">Annual</option>
            </select>
          </label>
        </section>
      )}

      {step === 2 && (
        <section className="research-survey-step" aria-labelledby="research-step-persona">
          <h3 id="research-step-persona">A few questions about your role</h3>
          <label className="research-field"><span>Which best describes you? <small>Optional</small></span>
            <select value={answers.persona} onChange={(event) => update('persona', event.currentTarget.value)}>
              <option value="">Skip this section</option><option value="owner_partner">Solo CA / firm owner / partner</option><option value="team_member">Practice team member</option>
            </select>
          </label>
          {answers.persona === 'owner_partner' && <>
            <div className="research-field-grid">
              <label className="research-field"><span>Years in practice</span><input type="number" min="0" max="100" value={answers.yearsInPractice} onChange={(event) => update('yearsInPractice', event.currentTarget.value)} /></label>
              <label className="research-field"><span>Number of partners</span><input type="number" min="0" max="10000" value={answers.numPartners} onChange={(event) => update('numPartners', event.currentTarget.value)} /></label>
            </div>
            <fieldset className="research-fieldset"><legend>Services you provide</legend><div className="research-choice-grid">{researchServices.map((service) => <label className="research-choice" key={service}><input type="checkbox" checked={answers.serviceMix.includes(service)} onChange={() => toggleChoice('serviceMix', service)} /><span>{service}</span></label>)}</div></fieldset>
            <label className="research-field"><span>Main practice software</span><input maxLength={160} value={answers.currentPracticeTool} onChange={(event) => update('currentPracticeTool', event.currentTarget.value)} /></label>
            <label className="research-field"><span>Biggest weekly time sink</span><input maxLength={300} value={answers.biggestTimeSink} onChange={(event) => update('biggestTimeSink', event.currentTarget.value)} /></label>
            <fieldset className="research-fieldset"><legend>Staff by role <small>Optional</small></legend><div className="research-field-grid">{[['senior', 'Senior staff'], ['junior', 'Junior staff'], ['articles', 'Article clerks']].map(([key, label]) => <label className="research-field" key={key}><span>{label}</span><input type="number" min="0" max="10000" value={answers.staffBreakdown[key] ?? ''} onChange={(event) => update('staffBreakdown', { ...answers.staffBreakdown, [key]: event.currentTarget.value })} /></label>)}</div></fieldset>
            <fieldset className="research-fieldset"><legend>Do you have multiple office locations?</legend><div className="research-choice-grid">{[['yes', 'Yes'], ['no', 'No']].map(([value, label]) => <label className="research-choice" key={value}><input type="radio" name="multi-location" checked={answers.multiLocation === value} onChange={() => update('multiLocation', value)} /><span>{label}</span></label>)}</div></fieldset>
            <label className="research-field"><span>How does work get reviewed?</span><textarea rows={2} maxLength={500} value={answers.reviewProcess} onChange={(event) => update('reviewProcess', event.currentTarget.value)} /></label>
            <label className="research-field"><span>How do new clients get onboarded?</span><textarea rows={2} maxLength={500} value={answers.onboardingFlow} onChange={(event) => update('onboardingFlow', event.currentTarget.value)} /></label>
          </>}
          {answers.persona === 'team_member' && <>
            <label className="research-field"><span>Your role <small>Optional</small></span><select value={answers.userRole} onChange={(event) => update('userRole', event.currentTarget.value)}><option value="">Choose if you like</option><option value="senior_accountant">Senior accountant</option><option value="junior_accountant">Junior accountant</option><option value="article_clerk">Article clerk</option><option value="admin">Admin / operations</option></select></label>
            <fieldset className="research-fieldset"><legend>Tasks you handle most often</legend><div className="research-choice-grid">{researchTasks.map((task) => <label className="research-choice" key={task}><input type="checkbox" checked={answers.dailyTasks.includes(task)} onChange={() => toggleChoice('dailyTasks', task)} /><span>{task}</span></label>)}</div></fieldset>
            <div className="research-field-grid">
              <label className="research-field"><span>Hours spent on manual entry weekly</span><input type="number" min="0" max="168" value={answers.hoursManualEntryWeek} onChange={(event) => update('hoursManualEntryWeek', event.currentTarget.value)} /></label>
              <label className="research-field"><span>Tools you use each day</span><input maxLength={240} value={answers.dailyTools} onChange={(event) => update('dailyTools', event.currentTarget.value)} /></label>
            </div>
            <label className="research-field"><span>How likely are you to recommend a workflow tool to your partner? <small>1 = unlikely, 5 = very likely</small></span><select value={answers.recommendToPartner} onChange={(event) => update('recommendToPartner', event.currentTarget.value)}><option value="">Skip</option>{[1, 2, 3, 4, 5].map((score) => <option key={score} value={score}>{score}</option>)}</select></label>
          </>}
        </section>
      )}

      {step === 3 && (
        <section className="research-survey-step" aria-labelledby="research-step-p2">
          <h3 id="research-step-p2">What would make Orvexa useful?</h3>
          <fieldset className="research-fieldset"><legend>Which modules would you explore? <small>Optional</small></legend><div className="research-choice-grid">{researchModules.map((module) => <label className="research-choice" key={module}><input type="checkbox" checked={answers.moduleInterest.includes(module)} onChange={() => toggleChoice('moduleInterest', module)} /><span>{module}</span></label>)}</div></fieldset>
          <label className="research-field"><span>Where should your practice data be stored? <small>Optional</small></span><select value={answers.dataResidency} onChange={(event) => update('dataResidency', event.currentTarget.value)}><option value="">No preference</option><option value="local_vault">On my device / local vault</option><option value="cloud">Cloud</option><option value="hybrid">A mix of both</option><option value="no_preference">No preference</option></select></label>
          <label className="research-field"><span>How difficult would it be to move from your current tools? <small>1 = easy, 5 = very difficult</small></span><select value={answers.migrationPain} onChange={(event) => update('migrationPain', event.currentTarget.value)}><option value="">Skip</option>{[1, 2, 3, 4, 5].map((score) => <option key={score} value={score}>{score}</option>)}</select></label>
          <fieldset className="research-fieldset"><legend>How likely are you to recommend Orvexa to another CA? <small>0 = not at all, 10 = extremely</small></legend><div className="research-nps-options">{Array.from({ length: 11 }, (_, score) => <label key={score} className={answers.npsScore === String(score) ? 'is-selected' : ''}><input type="radio" name="research-nps" value={score} checked={answers.npsScore === String(score)} onChange={(event) => update('npsScore', event.currentTarget.value)} /><span>{score}</span></label>)}</div></fieldset>
          <label className="research-field"><span>How did you hear about us? <small>Optional</small></span><input maxLength={160} value={answers.referralSource} onChange={(event) => update('referralSource', event.currentTarget.value)} /></label>
          <label className="research-field"><span>Would you be open to a short follow-up conversation? <small>Optional · email</small></span><input type="email" maxLength={254} value={answers.interviewEmail} onChange={(event) => update('interviewEmail', event.currentTarget.value)} /></label>
          <label className="research-consent"><input type="checkbox" required checked={answers.researchConsent} onChange={(event) => update('researchConsent', event.currentTarget.checked)} /><span>I agree that Orvexa may use these answers for product research as described in the <a href="/privacy" target="_blank" rel="noreferrer">privacy notice</a> <b>Required</b>. Do not include client names, tax IDs, or documents.</span></label>
        </section>
      )}

      {status === 'error' && <p className="research-form-error" role="alert">{message}</p>}
      {status === 'submitting' && <p className="research-form-status" role="status">Saving your responses…</p>}
      <div className="research-step-actions">
        {step > 0 && <button className="research-back-button" type="button" onClick={() => setStep((current) => Math.max(current - 1, 0))}>Back</button>}
        {step < researchSteps.length - 1
          ? <button className="button button-dark" type="button" onClick={advance}>Continue <span aria-hidden="true">→</span></button>
          : <button className="button button-dark" type="submit" disabled={status === 'submitting'}>{status === 'submitting' ? 'Saving…' : 'Submit survey'} <span aria-hidden="true">→</span></button>}
      </div>
      <p className="research-save-note">{supabase ? 'Responses are submitted securely for product research.' : 'Preview mode: responses stay in this browser and are not sent.'}</p>
    </form>
  );
}

function Footer({ productPage = false }: { productPage?: boolean }) {
  const wordmarkRef = useRef<HTMLDivElement>(null);
  const wordmarkProgressRef = useRef<HTMLSpanElement>(null);
  const { enabled } = useMotionPreference();

  useEffect(() => {
    const section = wordmarkRef.current;
    if (!section) return;
    const letters = Array.from(section.querySelectorAll<HTMLElement>('.footer-wordmark-letter'));
    const brand = section.querySelector<HTMLElement>('.footer-wordmark-brand');
    const progressTrack = wordmarkProgressRef.current;
    const letterStep = 0.11;
    let frame = 0;

    const setLetterProgress = (element: HTMLElement, progress: number) => {
      element.style.setProperty('--wordmark-opacity', String(progress));
      element.style.setProperty('--wordmark-offset', `${(1 - progress) * 0.64}em`);
    };
    const updateProgress = () => {
      frame = 0;
      const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
      const startScroll = window.scrollY + section.getBoundingClientRect().top - window.innerHeight * 0.82;
      const scrollProgress = !enabled
        ? 1
        : maxScroll <= startScroll
          ? Number(window.scrollY >= maxScroll)
          : Math.max(0, Math.min(1, (window.scrollY - startScroll) / (maxScroll - startScroll)));
      const letterTravel = 1 - letterStep * (letters.length - 1);
      if (progressTrack) progressTrack.style.transform = `scaleX(${scrollProgress})`;

      if (brand) {
        const progress = Math.min(1, scrollProgress / letterTravel);
        setLetterProgress(brand, progress);
        brand.style.setProperty('--mark-progress', String(progress));
        const checkmark = brand.querySelector<SVGPathElement>('.brand-glyph-check');
        checkmark?.setAttribute('stroke-dashoffset', String(1 - progress));
      }
      letters.forEach((letter, index) => {
        const progress = (scrollProgress - letterStep * index) / letterTravel;
        setLetterProgress(letter, Math.max(0, Math.min(1, progress)));
      });
    };
    const scheduleUpdate = () => {
      if (!frame) frame = window.requestAnimationFrame(updateProgress);
    };
    const resizeObserver = new ResizeObserver(scheduleUpdate);

    resizeObserver.observe(document.body);
    window.addEventListener('scroll', scheduleUpdate, { passive: true });
    window.addEventListener('resize', scheduleUpdate);
    updateProgress();

    return () => {
      resizeObserver.disconnect();
      window.removeEventListener('scroll', scheduleUpdate);
      window.removeEventListener('resize', scheduleUpdate);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [enabled]);

  const wordmark = 'Orvexa';

  return (
    <footer className="site-footer">
      <div className="footer-intro" data-reveal>
        <span className="eyebrow footer-kicker">FOR ACCOUNTING PRACTICES</span>
        <h2>Make room for <em>what matters.</em></h2>
        <p>Orvexa is being designed to bring document collection, reading, and review into one calmer practice workflow.</p>
        <a className="footer-cta" href="/waitlist">Join the waitlist <Icon name="arrow" size={16} /></a>
      </div>
      <nav className="footer-directory" aria-label="Footer navigation">
        <div className="footer-group" data-reveal>
          <h3>Product</h3>
          <a href={productPage ? '/#how-it-works' : '#how-it-works'}>How it works</a>
          <a href={productPage ? '/#features' : '#features'}>Features</a>
          <a href="/workflow-comparison">Compare workflows</a>
          <a href="/product">Product details</a>
        </div>
        <div className="footer-group" data-reveal>
          <h3>Explore</h3>
          <a href="/get-app">Get the app</a>
          <a href="/waitlist">Join the waitlist</a>
          <a href={productPage ? '/#security' : '#security'}>Security</a>
          <a href={productPage ? '/#faq' : '#faq'}>FAQ</a>
          <a href={productPage ? '/#status' : '#status'}>Product status</a>
          <a href="/privacy">Privacy notice</a>
          <a href="/terms">Terms of use</a>
        </div>
      </nav>
      <div className="footer-wordmark-section" ref={wordmarkRef}>
        <div className="footer-wordmark" role="img" aria-label="Orvexa">
          <span className="footer-wordmark-brand" aria-hidden="true"><BrandGlyph size={80} /></span>
          <span className="footer-wordmark-name" aria-hidden="true">{[...wordmark].map((letter, index) => {
            return <span className="footer-wordmark-letter" key={`${letter}-${index}`}>{letter}</span>;
          })}</span>
        </div>
        {enabled && (
          <div className="footer-wordmark-scroll-guide">
            <span>Scroll to draw</span>
            <span className="footer-wordmark-scroll-track" aria-hidden="true"><span ref={wordmarkProgressRef} /></span>
            <span>Scroll up to rewind</span>
          </div>
        )}
      </div>
      <div className="footer-bottom">
        <a href="/privacy">Privacy</a><a href="/terms">Terms</a><a href="/sitemap">All pages</a>
        <span>© {new Date().getFullYear()} Orvexa</span><span>Names, files, and figures shown here are illustrative.</span>
      </div>
    </footer>
  );
}

function ResearchPage() {
  useReveal();
  const { enabled } = useMotionPreference();
  const email = new URLSearchParams(window.location.search).get('email')?.slice(0, 200) ?? '';
  const [surveyOpen, setSurveyOpen] = useState(false);
  const surveyCardRef = useRef<HTMLDivElement>(null);
  const startButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!surveyOpen) return;
    const card = surveyCardRef.current;
    if (!card) return;
    const reduceMotion = !enabled;
    card.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
    card.querySelector<HTMLElement>('#research-survey-title')?.focus({ preventScroll: true });
  }, [enabled, surveyOpen]);

  function closeSurvey() {
    setSurveyOpen(false);
    window.requestAnimationFrame(() => startButtonRef.current?.focus());
  }

  return (
    <>
      <Header productPage />
      <main className="research-page">
        <section className="research-standalone research-standalone-centered ledger-wrap">
          <div className="research-page-copy" data-reveal>
            <a href="/" className="research-back"><Icon name="arrow" size={15} /> Back to the website</a>
            <span className="eyebrow"><span className="status-dot-live" /> PRODUCT RESEARCH</span>
            <h1>Help us build<br /><span>the right tool for your practice.</span></h1>
            <p>We're designing Orvexa around real CA workflows. This 3-minute survey shapes our pricing, features, and roadmap. Your input directly influences what we build next.</p>
            <ul className="research-benefits">
              <li><span><Icon name="spark" size={16} /></span><span><strong>Shape the product</strong><small>Early feedback drives our feature priorities.</small></span></li>
              <li><span><Icon name="lock" size={16} /></span><span><strong>Influence pricing</strong><small>Help us design fair, sustainable tiers.</small></span></li>
              <li><span><Icon name="mail" size={16} /></span><span><strong>Early access priority</strong><small>Survey respondents get pilot invitation priority.</small></span></li>
            </ul>
            <button
              className="button button-dark research-start-button"
              type="button"
              ref={startButtonRef}
              aria-expanded={surveyOpen}
              aria-controls="research-survey-card"
              onClick={() => {
                if (surveyOpen) {
                  const reduceMotion = !enabled;
                  surveyCardRef.current?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
                } else {
                  setSurveyOpen(true);
                }
              }}
            >
              {surveyOpen ? 'Continue to survey' : 'Start the 3-minute survey'} <Icon name="arrow" size={17} />
            </button>
            <p className="research-duration"><Icon name="lock" size={13} /> Your answers are used only for product research.</p>
          </div>
          {surveyOpen && (
            <div className="research-card research-card-expanded" id="research-survey-card" ref={surveyCardRef} role="region" aria-labelledby="research-survey-title">
              <div className="research-form-heading">
                <span className="research-card-icon"><Icon name="spark" size={18} /></span>
                <div><span className="eyebrow">ORVEXA · RESEARCH SURVEY</span><h2 id="research-survey-title" tabIndex={-1}>Share your practice reality</h2></div>
                <button className="research-close-button" type="button" onClick={closeSurvey}>Close</button>
              </div>
              <p className="research-form-intro">All questions are optional except where marked. Your email links this to your waitlist entry.</p>
              <ResearchForm initialEmail={email} />
              <p className="research-privacy-note"><Icon name="shield" size={14} /> Your responses are used only for product research. <a href="/privacy">Read our privacy notice.</a></p>
            </div>
          )}
        </section>
      </main>
      <Footer productPage />
    </>
  );
}

function WaitlistPage() {
  useReveal();
  const email = new URLSearchParams(window.location.search).get('email')?.slice(0, 200) ?? '';

  return (
    <>
      <Header productPage />
      <main className="waitlist-page">
        <section className="waitlist-standalone ledger-wrap">
          <div className="waitlist-page-copy" data-reveal>
            <a href="/" className="waitlist-back"><Icon name="arrow" size={15} /> Back to the website</a>
            <span className="eyebrow"><span className="status-dot-live" /> PRIVATE BETA · EARLY ACCESS</span>
            <h1>Make room for<br /><span>the work that matters.</span></h1>
        <p>We’re building Orvexa for solo Chartered Accountants to collect documents, review tax work, and keep client workflows in one clear place. Join the waitlist to hear about early access.</p>
            <ul className="waitlist-benefits">
              <li><span><Icon name="mail" size={16} /></span><span><strong>A thoughtful update when it matters</strong><small>We’ll only write when there is real news to share.</small></span></li>
              <li><span><Icon name="eye" size={16} /></span><span><strong>A chance to shape the product</strong><small>Early feedback helps us build around real practice workflows.</small></span></li>
              <li><span><Icon name="lock" size={16} /></span><span><strong>Your choice, your inbox</strong><small>Joining is free. No payment details or client documents.</small></span></li>
            </ul>
          </div>
          <div className="waitlist-card waitlist-standalone-card" data-reveal>
        <div className="waitlist-form-heading"><span className="waitlist-card-icon"><Icon name="spark" size={18} /></span><div><span className="eyebrow">ORVEXA · EARLY ACCESS</span><h2>Join the waitlist</h2></div></div>
            <p className="waitlist-form-intro">Your name, email, and consent are all we need. Your CA role is already set.</p>
            <WaitlistForm initialEmail={email} />
            <p className="waitlist-privacy-note"><Icon name="shield" size={14} /> Your details are used only for early-access updates. <a href="/privacy">Read our privacy notice.</a></p>
          </div>
        </section>
      </main>
      <Footer productPage />
    </>
  );
}

function VerifyEmailPage() {
  useReveal();
  const [token] = useState(() => new URLSearchParams(window.location.hash.slice(1)).get('token') ?? '');
  const [status, setStatus] = useState<'ready' | 'confirming' | 'confirmed' | 'error'>(
    token ? 'ready' : 'error'
  );
  const [message, setMessage] = useState(
    token ? 'Confirm that you own this email address to finish your request.' : 'This verification link is incomplete or has expired.'
  );

  useEffect(() => {
    if (window.location.hash) {
      window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}`);
    }
  }, []);

  async function confirmEmail() {
    setStatus('confirming');
    setMessage('');
    try {
      const response = await apiFetch('/api/v1/public/website/verify-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token })
      });
      const result = await response.json() as { message?: unknown };
      if (!response.ok) {
        throw new Error(typeof result.message === 'string' ? result.message : 'This verification link is invalid or has expired.');
      }
      setStatus('confirmed');
      setMessage('Your address is confirmed. Your waitlist request or research response is now complete.');
    } catch (error) {
      setStatus('error');
      setMessage(error instanceof Error ? error.message : 'We could not confirm your email. Please try again.');
    }
  }

  const confirmed = status === 'confirmed';
  return (
    <>
      <Header productPage />
      <main className="not-found-page">
        <section className="not-found-card email-verification-card" data-reveal aria-live="polite">
          <span className="success-emblem" aria-hidden="true">
            <span className="success-emblem-ring" />
            <span className="success-emblem-core"><Icon name={confirmed ? 'check' : 'mail'} size={26} /></span>
          </span>
          <span className="eyebrow">{confirmed ? 'EMAIL CONFIRMED' : 'ONE-TIME CONFIRMATION'}</span>
          <h1>{confirmed ? 'You’re confirmed.' : 'Confirm your email.'}</h1>
          <p>{status === 'confirming' ? 'Confirming your address securely…' : message}</p>
          <div className="not-found-actions">
            {status === 'ready' && (
              <button className="button button-dark" type="button" onClick={confirmEmail}>
                Confirm email <Icon name="arrow" size={16} />
              </button>
            )}
            {status === 'error' && token
              ? <button className="button button-dark" type="button" onClick={confirmEmail}>Try confirmation again</button>
              : status === 'error' && <a className="button button-dark" href="/waitlist">Return to the waitlist</a>}
            {confirmed && <a className="button button-dark" href="/">Back to Orvexa <Icon name="arrow" size={16} /></a>}
          </div>
        </section>
      </main>
      <Footer productPage />
    </>
  );
}

function NotFoundPage() {
  useReveal();
  return (
    <>
      <Header />
      <main className="not-found-page">
        <section className="not-found-card" data-reveal>
          <span className="not-found-code">404 <i /></span>
          <span className="eyebrow">PAGE NOT FOUND</span>
          <h1>This page took<br /><em>a wrong turn.</em></h1>
          <p>The link may be outdated, or the page may have moved. Let’s get you back to something useful.</p>
          <div className="not-found-actions">
            <a className="button button-dark" href="/">Back to home <Icon name="arrow" size={16} /></a>
            <a className="btn btn-ghost" href="/waitlist">Join the waitlist <Icon name="arrow" size={16} /></a>
          </div>
        <div className="not-found-foot"><BrandGlyph size={23} /><span>Orvexa · Practice, with less busywork.</span></div>
        </section>
      </main>
      <Footer />
    </>
  );
}

function SiteMapPage() {
  useReveal();
  const pages = siteMetadata.pages.filter((page) => !['/sitemap', '/reset-password', '/verify-email'].includes(page.path));
  const sections = [...new Set(pages.map((page) => page.section))];

  return (
    <>
      <Header productPage />
      <main className="site-directory">
        <section className="site-directory-hero">
          <div className="ledger-wrap" data-reveal>
            <a href="/" className="back-link"><Icon name="arrow" size={15} /> Back to the website</a>
        <span className="eyebrow">ORVEXA · WEBSITE DIRECTORY</span>
            <h1>Find the right<br /><em>place to start.</em></h1>
        <p>Explore the product, its workflow, early access, and the information that helps you decide if Orvexa fits your practice.</p>
          </div>
        </section>
        <div className="ledger-wrap site-directory-body">
          {sections.map((section) => (
            <section className="site-directory-section" key={section} aria-labelledby={`directory-${section.replace(/\W+/g, '-').toLowerCase()}`}>
              <h2 id={`directory-${section.replace(/\W+/g, '-').toLowerCase()}`}>{section}</h2>
              <div className="site-directory-links">
                {pages.filter((page) => page.section === section).map((page) => (
                  <article className="site-directory-entry" key={page.path}>
                    <a href={page.path}>
                      <span>{page.title}</span>
                      {!page.indexable && <span className="site-directory-access">Invitation only</span>}
                    </a>
                    <p>{page.summary}</p>
                    <p className="site-directory-topics">Topics: {page.topics.join(' · ')}</p>
                  </article>
                ))}
              </div>
            </section>
          ))}
        </div>
      </main>
      <Footer productPage />
    </>
  );
}

const DEMO_URL = 'https://demo.getorvexa.in';

function DemoLaunchLink() {
  return (
    <a
      className="demo-launch-link"
      href={DEMO_URL}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Open the live Orvexa demo in a new tab. It uses fictional sample data and needs no account."
    >
      <span className="demo-launch-icon"><Icon name="spark" size={18} /></span>
      <span className="demo-launch-copy">
        <span className="demo-launch-status"><i aria-hidden="true" /> LIVE INTERACTIVE DEMO</span>
        <strong>Open the live Orvexa demo</strong>
        <small>35 fictional clients · no account required</small>
      </span>
      <Icon name="arrow" size={17} />
    </a>
  );
}

function GetAppPage() {
  const [showComingSoonMessage, setShowComingSoonMessage] = useState(false);
  useReveal();

  return (
    <>
      <Header productPage />
      <main className="get-app-page">
        <section className="get-app-hero ledger-wrap">
          <div className="get-app-copy" data-reveal>
            <a href="/" className="back-link"><Icon name="arrow" size={15} /> Back to overview</a>
            <span className="eyebrow"><span className="status-dot-live" /> BUILT FOR ACCOUNTING PRACTICES</span>
            <h1>One workspace for<br /><em>the work behind the numbers.</em></h1>
            <p>Orvexa is being designed to bring document collection, AI-assisted preparation and review into a connected practice workflow. While the installable app is in development, explore the interactive demo alongside this overview with fictional data.</p>
            <div className="get-app-action">
              <button className="get-app-button" type="button" onClick={() => setShowComingSoonMessage(true)}>
                <span className="get-app-button-icon"><Icon name="download" size={18} /></span>
                <span>Get the Orvexa app</span>
                <Icon name="arrow" size={17} />
              </button>
              <span className="coming-soon-badge"><i /> COMING SOON</span>
            </div>
            {showComingSoonMessage && (
              <div className="get-app-message" role="status" aria-live="polite">
                <span><Icon name="spark" size={17} /></span>
                <p><strong>The app isn’t ready to install yet.</strong><br />Join the waitlist and we’ll share an update when early access is available.</p>
                <a href="/waitlist">Join the waitlist <Icon name="arrow" size={14} /></a>
              </div>
            )}
            <p className="get-app-note"><Icon name="info" size={15} /> No download is available yet. We’ll announce availability when the app is ready.</p>
          </div>
          <section className="get-app-demo-section" aria-label="Interactive Orvexa demo">
            <div className="get-app-visual" data-reveal>
              <div className="get-app-window" title="Drag the bottom-right corner to resize; scroll inside the frame to explore">
                <div className="get-app-window-bar"><span><i /><i /><i /></span><strong>Orvexa · Interactive demo</strong><span className="concept-label">LIVE DEMO</span></div>
                <iframe
                  className="get-app-demo-frame"
                  src={DEMO_URL}
                  title="Orvexa interactive demo"
                  loading="lazy"
                  allow="clipboard-write"
                  referrerPolicy="strict-origin-when-cross-origin"
                />
              </div>
              <div className="get-app-visual-caption">
                <span><Icon name="shield" size={14} /> Fictional data · drag corner to resize · scroll inside</span>
                <DemoLaunchLink />
              </div>
            </div>
          </section>
        </section>
        <section className="get-app-next ledger-section ledger-section-tint">
          <div className="ledger-wrap get-app-next-inner">
            <div><span className="eyebrow">UNTIL THEN</span><h2>See how the workflow<br /><em>is designed to fit together.</em></h2><p>Explore the current process comparison, or follow the product as it develops.</p></div>
            <div className="get-app-next-actions">
              <a className="button button-dark" href="/workflow-comparison">Compare workflows <Icon name="arrow" size={16} /></a>
              <a className="btn btn-ghost" href="/waitlist">Join the waitlist <Icon name="arrow" size={16} /></a>
            </div>
          </div>
        </section>
      </main>
      <Footer productPage />
    </>
  );
}

const workflowComparisonRows = [
  {
    number: '01',
    title: 'Requesting and receiving documents',
    current: 'Requests may go out through separate messages, email threads or calls; incoming files can land in different places.',
    taxflow: 'The product is designed to bring configured requests and incoming client files into a connected client workflow.',
    status: 'WORKFLOW DIRECTION',
    icon: 'message' as const
  },
  {
    number: '02',
    title: 'Sorting and finding the source',
    current: 'A person may need to rename, move and match each file to the right client or period.',
    taxflow: 'Client and document organisation is part of the intended workspace, with the source document kept close to the review.',
    status: 'IN INTERNAL TESTING',
    icon: 'folder' as const
  },
  {
    number: '03',
    title: 'Capturing document details',
    current: 'Names, dates and amounts can require manual reading and re-entry from each supported document.',
    taxflow: 'AI-assisted extraction is intended to prepare supported document details for checking—not to make the accountant’s decision.',
    status: 'AI-ASSISTED · VERIFY',
    icon: 'spark' as const
  },
  {
    number: '04',
    title: 'Checking and correcting work',
    current: 'The original and re-keyed values may need to be compared by switching between a file and a separate working sheet.',
    taxflow: 'The review direction keeps extracted details with their original so a person can inspect, correct and approve the work.',
    status: 'HUMAN APPROVAL',
    icon: 'eye' as const
  },
  {
    number: '05',
    title: 'Preparing the next step',
    current: 'A professional gathers reviewed information and prepares the next work product using the practice’s existing process.',
    taxflow: 'The product roadmap aims to connect review-ready work to supported preparation steps; validated filing capabilities remain phased.',
    status: 'PHASED ROADMAP',
    icon: 'file' as const
  }
];

function WorkflowComparisonPage() {
  useReveal();

  return (
    <>
      <Header productPage />
      <main className="workflow-comparison-page">
        <section className="comparison-page-hero">
          <div className="ledger-wrap comparison-page-hero-inner" data-reveal>
            <a href="/" className="back-link"><Icon name="arrow" size={15} /> Back to overview</a>
            <span className="eyebrow">A PRACTICAL, STEP-BY-STEP COMPARISON</span>
            <h1>Same professional judgement.<br /><em>Less disconnected work.</em></h1>
        <p>See how a typical document-heavy practice workflow can differ from the connected process Orvexa is being designed to support.</p>
            <div className="comparison-page-legend">
              <span><i className="legend-dot manual" /> Common manual workflow</span>
        <span><i className="legend-dot assisted" /> Orvexa product direction</span>
            </div>
          </div>
        </section>
        <section className="comparison-journey ledger-wrap" aria-label="Workflow comparison">
          {workflowComparisonRows.map((row, index) => (
            <article className="comparison-journey-row" data-reveal key={row.number} style={{ '--delay': `${index * 75}ms` } as React.CSSProperties}>
              <div className="comparison-journey-index"><span>{row.number}</span>{index < workflowComparisonRows.length - 1 && <i />}</div>
              <div className="comparison-journey-content">
                <h2>{row.title}</h2>
                <div className="comparison-journey-columns">
                  <div className="comparison-journey-card manual">
                    <span className="comparison-card-label"><Icon name="clock" size={15} /> COMMON MANUAL PROCESS</span>
                    <p>{row.current}</p>
                  </div>
                  <div className="comparison-journey-arrow" aria-hidden="true"><Icon name="arrow" size={18} /></div>
                  <div className="comparison-journey-card assisted">
        <span className="comparison-card-label"><Icon name={row.icon} size={15} /> ORVEXA DIRECTION</span>
                    <p>{row.taxflow}</p>
                    <span className="comparison-row-status">{row.status}</span>
                  </div>
                </div>
              </div>
            </article>
          ))}
          <div className="comparison-page-note" data-reveal>
            <Icon name="info" size={17} />
        <p><strong>A fair comparison, not a performance claim.</strong><br />Practices work in different ways. This describes common manual steps and Orvexa’s product direction; it is not a measured time-saving study or a claim that every listed capability is available today.</p>
          </div>
        </section>
        <section className="comparison-human-section">
          <div className="ledger-wrap comparison-human-inner">
            <span className="eyebrow">WHAT DOES NOT CHANGE</span>
            <h2>Automation can prepare the work.<br /><em>The professional owns the decision.</em></h2>
            <div className="comparison-human-points">
              <div><Icon name="eye" size={19} /><strong>Review the source</strong><p>Original documents stay part of the review context.</p></div>
              <div><Icon name="check" size={19} /><strong>Correct the details</strong><p>Extracted information is something to inspect, not assume.</p></div>
        <div><Icon name="shield" size={19} /><strong>Approve consequential work</strong><p>Orvexa is not designed to file without explicit human approval.</p></div>
            </div>
            <div className="comparison-human-actions">
              <a className="button button-dark" href="/get-app">Get the app <Icon name="arrow" size={16} /></a>
              <a className="btn btn-ghost" href="/waitlist">Join the waitlist <Icon name="arrow" size={16} /></a>
            </div>
          </div>
        </section>
      </main>
      <Footer productPage />
    </>
  );
}

const featureCards = [
  { number: '01', icon: 'message' as const, title: 'Make document chasing lighter.', description: 'Keep client documents and requests moving through one clear workflow.', tag: 'CLIENT INTAKE' },
  { number: '02', icon: 'spark' as const, title: 'Turn paperwork into reviewable data.', description: 'AI-assisted reading can structure details for an accountant to inspect.', tag: 'AI + RULES' },
  { number: '03', icon: 'eye' as const, title: 'Keep a human in the loop.', description: 'See original documents alongside extracted values before approval.', tag: 'HUMAN APPROVAL' },
  { number: '04', icon: 'file' as const, title: 'Prepare work with its context intact.', description: 'Connect documents, clients, and review workflows.', tag: 'PRACTICE WORKSPACE' }
];

const workflow = [
  { step: '01', title: 'A request comes in', body: 'Start with a task, a document, or a deadline.' },
  { step: '02', title: 'A plan comes first', body: 'The intended steps and review points are visible.' },
  { step: '03', title: 'Work happens in view', body: 'Documents are read and checked against supported rules.' },
  { step: '04', title: 'You review and approve', body: 'A person checks important work before it becomes final.' },
  { step: '05', title: 'You choose what happens next', body: 'Use only supported and authorised filing pathways.' }
];

const scopeItems = [
  ['Client and document workspace', 'Clients, files, and practice-wide visibility'],
  ['AI-assisted extraction', 'Invoices, statements, tax forms, and notices'],
  ['Review and approvals', 'Source-linked checks, flags, and human sign-off'],
  ['Deadlines and communication', 'Compliance tracking and consent-aware reminders'],
  ['Filing file preparation', 'India-first formats, with phased country support'],
  ['Accounting and books', 'A longer-term roadmap—not a claim about today']
];

export function LandingPage() {
  useReveal();

  return (
    <>
      <Header />
      <main>
        <section className="hero section-wrap">
          <div className="hero-copy">
            <div className="availability"><span className="availability-pulse" /> A more thoughtful way to run tax work</div>
            <h1>Less time in the paperwork.<br /><em>More time for people.</em></h1>
        <p className="hero-description">Orvexa helps accounting practices collect documents, review AI-assisted work, and prepare filing outputs—while keeping a person in control at every important step.</p>
            <div className="hero-actions">
              <a className="button button-dark" href="/waitlist">Request early access <Icon name="arrow" size={17} /></a>
              <a className="text-link" href="/product">Explore the product <span><Icon name="arrow" size={16} /></span></a>
            </div>
            <div className="hero-proof">
              <span><Icon name="shield" size={16} /> People approve important work</span>
              <span><Icon name="eye" size={16} /> Sources stay in view</span>
            </div>
          </div>
          <div className="hero-visual" data-reveal>
            <div className="visual-orbit orbit-one" /><div className="visual-orbit orbit-two" />
            <DashboardPreview />
            <span className="visual-caption">A clearer view of the work in progress.</span>
          </div>
        </section>

        <section className="principles-strip" id="principles">
          <div className="section-wrap principles-inner">
            <span className="strip-label">BUILT AROUND A SIMPLE PRINCIPLE</span>
            <p>AI can prepare the work.<br /><strong>A person decides when it’s ready.</strong></p>
            <a href="/product#guardrails">See how approval works <Icon name="arrow" size={15} /></a>
          </div>
        </section>

        <section className="section section-wrap" id="features">
          <div className="section-heading" data-reveal>
            <span className="eyebrow">A PRACTICE, LESS FRAGMENTED</span>
            <h2>The busywork is connected.<br /><em>So is the work around it.</em></h2>
            <p>Bring the everyday steps of a tax practice into one considered flow—from the first client request to a reviewer-approved draft.</p>
          </div>
          <div className="feature-grid">
            {featureCards.map((feature, index) => (
              <article className="feature-card" data-reveal key={feature.number} style={{ '--delay': `${index * 90}ms` } as React.CSSProperties}>
                <div className="feature-card-top"><span className="feature-icon"><Icon name={feature.icon} size={21} /></span><span className="feature-number">{feature.number}</span></div>
                <h3>{feature.title}</h3>
                <p>{feature.description}</p>
                <span className="feature-tag">{feature.tag}</span>
              </article>
            ))}
          </div>
          <a className="inline-link" href="/product">Explore every product area <Icon name="arrow" size={16} /></a>
        </section>

        <section className="section workflow-section" id="workflow">
          <div className="section-wrap workflow-layout">
            <div className="workflow-intro" data-reveal>
              <span className="eyebrow">A VISIBLE, REVIEWABLE FLOW</span>
              <h2>From “please handle this”<br /><em>to ready for review.</em></h2>
        <p>No mystery hand-offs. Orvexa is designed to show the plan, make progress visible, and pause where your judgement matters.</p>
              <a className="inline-link" href="/product#agent-run">See the full workflow <Icon name="arrow" size={16} /></a>
            </div>
            <ol className="workflow-list">
              {workflow.map((item, index) => (
                <li className="workflow-step" data-reveal key={item.step} style={{ '--delay': `${index * 75}ms` } as React.CSSProperties}>
                  <span className="step-number">{item.step}</span>
                  <span className="step-connector" />
                  <div><h3>{item.title}</h3><p>{item.body}</p></div>
                  {index === 3 && <span className="human-gate"><Icon name="shield" size={13} /> HUMAN CHECKPOINT</span>}
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="section section-wrap comparison-section" data-reveal>
          <div className="comparison-head">
            <div><span className="eyebrow">A DIFFERENT SHAPE OF WORK</span><h2>Less re-keying.<br /><em>More considered review.</em></h2></div>
            <p>It’s not about replacing professional judgement. It’s about giving that judgement a better view of the work.</p>
          </div>
          <div className="comparison-board">
            <div className="comparison-column manual-column">
              <div className="comparison-title"><span className="comparison-icon"><Icon name="clock" size={18} /></span><div><span className="eyebrow">A MANUAL WORKFLOW</span><h3>Work scattered across steps</h3></div></div>
              <div className="comparison-flow">
                <span>Chase for documents</span><i /><span>Open files one by one</span><i /><span>Type details into sheets</span><i /><span>Recheck numbers</span><i /><span>Prepare a filing draft</span>
              </div>
              <div className="comparison-caption">Repeated context switching. Source and result can drift apart.</div>
            </div>
            <div className="comparison-divider"><span>OR</span></div>
            <div className="comparison-column taxflow-column">
            <div className="comparison-title"><span className="comparison-icon"><Icon name="spark" size={18} /></span><div><span className="eyebrow">AN ORVEXA-ASSISTED WORKFLOW</span><h3>Connected steps. Human sign-off.</h3></div></div>
              <div className="assisted-flow">
                <div className="assisted-node"><span className="node-icon"><Icon name="message" size={15} /></span><span>Collect and organise</span><Icon name="check" size={15} /></div>
                <div className="assisted-node"><span className="node-icon"><Icon name="spark" size={15} /></span><span>Read and validate</span><Icon name="check" size={15} /></div>
                <div className="assisted-node approval-node"><span className="node-icon"><Icon name="eye" size={15} /></span><span>Review side by side</span><span className="approval-pill">YOU APPROVE</span></div>
                <div className="assisted-node"><span className="node-icon"><Icon name="file" size={15} /></span><span>Prepare a draft</span><Icon name="arrow" size={15} /></div>
              </div>
              <div className="comparison-caption">A connected process, with the professional still in charge.</div>
            </div>
          </div>
          <p className="comparison-footnote"><Icon name="info" size={14} /> Workflow illustration, not a time-saving benchmark. We’ll measure time and accuracy with design partners before making performance claims.</p>
        </section>

        <section className="section section-wrap scope-section" data-reveal>
          <div className="scope-copy"><span className="eyebrow">DESIGNED TO GROW IN PHASES</span><h2>A useful first step.<br /><em>A clear direction.</em></h2><p>The product brief maps an India-first practice workflow, then expands in stages. Planned capabilities are labelled as plans—not presented as shipping features.</p><a className="inline-link" href="/product#roadmap">Explore the product roadmap <Icon name="arrow" size={16} /></a></div>
          <div className="scope-card">
            {scopeItems.map(([title, detail], index) => (
              <div className="scope-row" key={title}><span className={`scope-index${index === 5 ? ' scope-index-future' : ''}`}>{String(index + 1).padStart(2, '0')}</span><div><strong>{title}</strong><span>{detail}</span></div><span className={index === 5 ? 'scope-planned' : 'scope-in-design'}>{index === 5 ? 'PLANNED' : 'IN SCOPE'}</span></div>
            ))}
          </div>
        </section>

        <section className="trust-band" data-reveal>
          <div className="section-wrap trust-content">
            <span className="eyebrow">TRUST IS A PRODUCT DECISION</span>
            <h2>Useful automation.<br /><em>With its limits in view.</em></h2>
            <div className="trust-grid">
              <div><Icon name="shield" size={20} /><strong>No silent sign-off</strong><p>Important work pauses for a person to review and approve.</p></div>
              <div><Icon name="eye" size={20} /><strong>Originals beside results</strong><p>Review extracted values with their source document in view.</p></div>
              <div><Icon name="lock" size={20} /><strong>No password shortcuts</strong><p>Government portal credentials and one-time codes remain with you.</p></div>
            </div>
            <p className="trust-note">These are product principles from the brief. Independent security certifications and production-readiness are not being claimed.</p>
          </div>
        </section>

        <section className="section section-wrap waitlist-section" data-reveal>
          <div className="waitlist-copy">
            <span className="eyebrow">EARLY ACCESS</span>
            <h2>Let’s make tax work<br /><em>feel more human.</em></h2>
            <p>Join the waitlist to follow the product as it takes shape. We’ll share thoughtful updates—not a noisy inbox.</p>
            <a className="button button-dark" href="/waitlist">Join the waitlist <Icon name="arrow" size={16} /></a>
          </div>
        </section>

        <section className="closing-line"><span>MAKE ROOM FOR THE WORK THAT MATTERS.</span><span className="closing-mark">t.</span></section>
      </main>
      <Footer />
    </>
  );
}

const detailCards = [
  {
    id: 'intake',
    number: '01',
    title: 'Bring client documents into the work.',
    phase: 'CORE PRACTICE WORKFLOW',
    body: 'Collect the files that arrive by client message or upload, keep them tied to a client, and surface what is still missing. Communication is designed around approved templates, recorded consent, and opt-out handling.',
    bullets: ['WhatsApp document intake and reminders', 'Manual upload and client file organisation', 'Client-level work and document visibility'],
    icon: 'message' as const
  },
  {
    id: 'extraction',
    number: '02',
    title: 'Turn documents into a first draft—not a final answer.',
    phase: 'AI-ASSISTED READING',
    body: 'AI-assisted extraction structures information from supported invoices, statements, tax forms, and notices. Separate rule-based checks can flag suspicious totals, duplicates, tax-ID formats, or other issues for review.',
    bullets: ['Structured fields with confidence and source', 'Arithmetic, format, and duplicate checks', 'Clear failure states instead of fabricated fields'],
    icon: 'spark' as const
  },
  {
    id: 'agent-run',
    number: '03',
    title: 'Know what the agent plans to do.',
    phase: 'STEP-BY-STEP AGENT RUN',
    body: 'A run follows one visible lifecycle: request, plan, execution, review, approval, and output. The plan shows the intended steps and important review points before the work proceeds.',
    bullets: ['A step-by-step plan before execution', 'Live progress and a record of actions', 'Stop controls and review checkpoints'],
    icon: 'stack' as const
  },
  {
    id: 'review',
    number: '04',
    title: 'Keep original evidence close to every decision.',
    phase: 'HUMAN REVIEW',
    body: 'Review extracted information and generated drafts with the original document nearby. Inspect flagged items individually, correct values, and approve a specific version. The work is not complete until a person signs off.',
    bullets: ['Side-by-side original and extracted work', 'Flags with a reason and confidence context', 'Recorded edits, reviewer, and approval'],
    icon: 'eye' as const
  },
  {
    id: 'filings',
    number: '05',
    title: 'Prepare filing work—with clear boundaries.',
    phase: 'PHASED FILING SUPPORT',
    body: 'The launch direction is India-first and focused on filing-ready files. Filing formats, jurisdictions, and authorised submission channels vary; Orvexa should prepare or submit only where the relevant validation and official channel exist.',
    bullets: ['India filing preparation is the initial focus', 'Official-format validation is a release requirement', 'Portal submission is never autonomous'],
    icon: 'file' as const
  },
  {
    id: 'books',
    number: '06',
    title: 'More of the practice, over time.',
    phase: 'FUTURE ROADMAP',
    body: 'Accounting, inventory, banking, e-invoicing, payroll, roles, and reporting appear in the long-term PRD. They are planned capabilities and must not be confused with the present demo or an available release.',
    bullets: ['Books and accounting: Phase 6', 'Inventory and banking: Phase 7', 'E-invoicing, payroll, and platform: Phases 8–9'],
    icon: 'document' as const
  }
];

function ProductPage() {
  useReveal();
  return (
    <>
      <Header productPage />
      <main>
        <section className="product-hero">
          <div className="section-wrap product-hero-inner">
            <a href="/" className="back-link"><Icon name="arrow" size={15} /> Back to overview</a>
            <span className="eyebrow">THE PRODUCT, IN PLAIN LANGUAGE</span>
            <h1>Good automation makes<br /><em>good work easier to see.</em></h1>
        <p>Here’s what Orvexa is designed to do, how a run works, where the human stays in control, and what is planned for later.</p>
            <div className="product-status-note"><span className="status-dot" /><span><strong>Important context</strong> — The PRD describes a product vision. The current application is a working demo; not every feature on this page is available today.</span></div>
          </div>
        </section>

        <section className="detail-section section-wrap">
          <div className="detail-intro" data-reveal><span className="eyebrow">THE PRACTICE WORKFLOW, STEP BY STEP</span><h2>From incoming document<br /><em>to work you can stand behind.</em></h2></div>
          {detailCards.map((feature) => (
            <article className="detail-card" id={feature.id} data-reveal key={feature.id}>
              <div className="detail-card-aside"><span className="detail-number">{feature.number}</span><span className="detail-icon"><Icon name={feature.icon} size={22} /></span></div>
              <div className="detail-card-main">
                <span className="feature-tag">{feature.phase}</span>
                <h3>{feature.title}</h3>
                <p>{feature.body}</p>
                <ul>{feature.bullets.map((bullet) => <li key={bullet}><Icon name="check" size={15} />{bullet}</li>)}</ul>
              </div>
            </article>
          ))}
        </section>

        <section className="section guardrails-section" id="guardrails">
          <div className="section-wrap guardrails-inner">
            <div data-reveal><span className="eyebrow">BUILT FOR PROFESSIONAL OVERSIGHT</span><h2>Automation should make<br /><em>accountability clearer.</em></h2><p>The product principle is straightforward: the agent may prepare and explain work, but consequential steps remain reviewable and approval-gated.</p></div>
            <div className="guardrail-list">
              <div><span>01</span><div><strong>No autonomous filing</strong><p>Submission requires an explicit human approval and an authorised route, where one exists.</p></div></div>
              <div><span>02</span><div><strong>No credential workarounds</strong><p>Taxpayer and CA credentials and one-time passwords stay with the person who owns them.</p></div></div>
              <div><span>03</span><div><strong>No invented source data</strong><p>When a document cannot be read, the intended behaviour is to explain the failure—not guess.</p></div></div>
              <div><span>04</span><div><strong>No “complete” before approval</strong><p>A run remains open work until the responsible reviewer approves its final version.</p></div></div>
            </div>
          </div>
        </section>

        <section className="section section-wrap comparison-detail" data-reveal>
        <div className="comparison-head"><div><span className="eyebrow">WHERE THE TIME GOES</span><h2>Shift effort from entry<br /><em>toward informed review.</em></h2></div><p>Many practice workflows involve repeating the same hand-offs. Orvexa’s design aims to connect those steps—not to remove the professional from the decision.</p></div>
          <div className="effort-compare">
            <div><span className="effort-label">A DISCONNECTED PROCESS</span><div className="effort-stages"><span className="effort-long">Request</span><span className="effort-long">Find</span><span className="effort-long">Read</span><span className="effort-long">Re-key</span><span className="effort-long">Recheck</span><span className="effort-short">Review</span></div><p>Effort is spread across searching, transcribing, checking, and following up.</p></div>
            <div><span className="effort-label">A CONNECTED, REVIEWABLE FLOW</span><div className="effort-stages assisted-stages"><span>Collect</span><span>Structure</span><span>Validate</span><span className="effort-human">Human review</span></div><p>Automation can handle repetitive preparation; professional attention stays focused on flagged work and approval.</p></div>
          </div>
          <p className="comparison-footnote"><Icon name="info" size={14} />This is a qualitative workflow comparison, not a timed study. The PRD calls for measuring review time and error rates with design partners before publishing quantified benefits.</p>
        </section>

        <section className="section roadmap-section" id="roadmap">
          <div className="section-wrap">
            <div className="section-heading" data-reveal><span className="eyebrow">A PHASED PRODUCT PLAN</span><h2>Clear about what’s now.<br /><em>Honest about what’s next.</em></h2><p>These are phases from the product requirements document—not a promise that every phase has shipped.</p></div>
            <div className="roadmap-list">
              {[
                ['0', 'Production hardening', 'Reliability, security, and tests before a paid release.', 'FOUNDATION'],
                ['1', 'India practice workflow', 'Agent runs, review gates, filing files, and communication.', 'FIRST RELEASE GOAL'],
                ['2–3', 'Guided and authorised filing', 'Guided portal steps, then authorised channels where available.', 'PHASED'],
                ['4–5', 'Personal edition & second country', 'Simplified individual tax work and a professionally verified jurisdiction.', 'PLANNED'],
                ['6–9', 'Books, operations & platform', 'Accounting, inventory, banking, payroll, reporting, and integrations.', 'LONG-TERM']
              ].map(([number, title, body, badge]) => (
                <div className="roadmap-row" key={number}><span className="roadmap-number">{number}</span><div><h3>{title}</h3><p>{body}</p></div><span className="roadmap-badge">{badge}</span></div>
              ))}
            </div>
          </div>
        </section>

        <section className="product-cta section-wrap">
        <div><span className="eyebrow">FOLLOW THE PRODUCT</span><h2>Want to see where<br /><em>Orvexa goes next?</em></h2><p>Join the early-access list and follow the work as it moves from demo toward a product.</p></div>
          <a className="button button-dark" href="/waitlist">Join the waitlist <Icon name="arrow" size={16} /></a>
        </section>
      </main>
      <Footer productPage />
    </>
  );
}

function LegalPage({ kind }: { kind: 'privacy' | 'terms' }) {
  useReveal();
  const isPrivacy = kind === 'privacy';
  const sections: { title: string; paragraphs: string[]; bullets?: string[] }[] = isPrivacy
    ? [
      {
        title: 'Information you provide',
        paragraphs: ['The waitlist asks for your name, email address, country, and consent to receive early-access updates. The optional product research survey asks for your email, practice and workflow details, product preferences, and separate research consent; its response is linked to your waitlist entry by email. Email ownership must be confirmed before a waitlist request is finalized or survey answers are saved. Unconfirmed survey answers are held for up to 24 hours while the confirmation link is valid. Your role is recorded as CA (Chartered Accountant). Do not submit client names, tax IDs, records, or documents through the marketing pages or survey. Invited clients may submit supported documents only through the separate /portal workflow.']
      },
      {
        title: 'How we use it',
        paragraphs: ['We use confirmed waitlist details to administer early access and send the updates you agreed to receive. If you separately complete the optional survey and agree to its research notice, we use those confirmed answers to understand practice workflows and inform product and pricing decisions. For the client portal, the backend associates uploaded documents with the invited client and makes them available to that client’s authorized practice account and desktop sync. We do not sell waitlist, survey, or portal information or use it for advertising.']
      },
      {
        title: 'Where a submission goes',
        paragraphs: ['When configured, waitlist and survey submissions are sent to the backend and existing Orvexa Supabase project. Resend delivers a one-time email confirmation; waitlist updates and survey thank-you messages are sent only after you confirm ownership of the address. If the required service is not configured, each form clearly identifies preview mode and keeps its demo submission in this browser only. This site also stores your theme preference in your browser.']
      },
      {
        title: 'Service providers and storage',
        paragraphs: ['The website host and any configured waitlist provider process information needed to deliver the site and store submissions. Client-portal files are transmitted to the Orvexa backend and stored in a private Supabase Storage bucket; they are then available to the authorized practice and may be copied to its configured desktop vault. Hosting, API, authentication, and storage providers process information to operate these services under their own terms. The browser does not receive the backend service-role key or direct access to private file storage.']
      },
      {
        title: 'Orvexa workspace data',
        paragraphs: ['When you use the Orvexa desktop workspace, we process account details such as your name, email address, practice type, membership number when provided, authentication records, onboarding status, and security logs. If you use client management, we process the client details you enter, including names, contact details, tax identifiers, filing categories, and the relationship between your practice and its clients.']
      },
      {
        title: 'Documents and AI-assisted reading',
        paragraphs: ['Files uploaded through an authorized client portal or desktop workflow may include tax records, invoices, Form 16 documents, bank statements, notices, and other information chosen by the practice or client. The product stores the original file and version history in private storage, records file metadata and audit events, and may create structured extraction results. AI-assisted extraction is used to prepare information for professional review; it is not a tax decision-maker and should not be treated as verified until the responsible professional reviews it.']
      },
      {
        title: 'When information is shared',
        paragraphs: ['We do not sell personal information or client documents and do not share them for unrelated advertising. Information is shared only as needed to provide a requested workflow: with the authorized practice and its linked users, with infrastructure providers such as Supabase, Vercel, Resend, and configured AI or messaging providers, and where required by law or necessary to protect the service. Providers receive only the information needed for their configured function and operate under their own terms and privacy notices.']
      },
      {
        title: 'Security, retention, and deletion',
        paragraphs: ['Orvexa uses authenticated access, ownership checks, private storage, server-side secrets, rate limits, one-time email verification, audit records, and versioned document handling as product safeguards. Verification tokens and unconfirmed survey responses expire after 24 hours and are removed by the backend cleanup worker. No internet service can promise absolute security. Practices control their client records and should follow their professional retention duties. Account or client deletion requests trigger the configured cleanup workflow for linked metadata, portal access, files, and related records; backup or provider retention may take longer to expire. Contact the practice that controls a client matter, or reply to an Orvexa early-access email for a website waitlist request.']
      },
      {
        title: 'Analytics and site performance',
        paragraphs: ['When enabled for a Vercel deployment, this website uses Vercel Web Analytics for aggregated page-view reports and Speed Insights for performance measurements such as Web Vitals. Vercel may process page paths, referrers, browser and device details, network speed, approximate country, and event timestamps for these reports. Vercel’s Web Analytics is cookie-free and the measurements are not designed to identify individual visitors. This website does not set optional advertising or tracking cookies and does not require a cookie consent banner. Essential browser storage is limited to the theme preference and clearly labeled preview-form submissions when a production backend is unavailable. Email query parameters used to prefill the waitlist and research survey and the one-time token fragment on the email-verification page are removed from analytics event URLs. These tools are not loaded on the invitation-only /portal, and this website does not configure custom analytics events.']
      },
      {
        title: 'Your choices and deletion',
        paragraphs: ['You can choose not to join, and you can stop receiving updates by following the instructions in an email from Orvexa. To ask for a waitlist record to be removed, reply to an early-access email you received from us. For portal access or document-retention requests, contact the practice that invited you; revoking portal access prevents future portal requests but does not itself delete files already received or copies saved by the practice. A fixed deletion schedule has not yet been published.']
      },
      {
        title: 'Choices, changes, and questions',
        paragraphs: ['You may decline to provide optional information, request access or correction where applicable, and ask for deletion through the practice that controls the relevant workspace or client matter. We may update this notice as the website, waitlist, and product change. The date above identifies the latest revision. Use the portal only when invited by your practice and only for information you are authorized to provide. This plain-language notice is not legal advice; practices remain responsible for their notices, lawful basis, client instructions, and professional retention obligations.']
      }
    ]
    : [
      {
        title: 'About this website',
        paragraphs: ['These terms cover your use of the Orvexa marketing website, early-access waitlist, and client portal. Portal access is available only to clients invited by a practice. Orvexa is in development; website descriptions, previews, and product plans are informational and may change.']
      },
      {
        title: 'The waitlist is not product access',
        paragraphs: ['Joining the waitlist is free. It does not guarantee an invitation, create a purchase or service contract, or make the product available to you. We may change, pause, or close the waitlist and may decide whether and when to invite participants.']
      },
      {
        title: 'Use the site responsibly',
        paragraphs: ['Use the website lawfully and do not attempt to disrupt it, access systems without permission, submit malicious content, or use the waitlist to provide information you are not authorised to share. Portal users may upload only supported files they are authorized to provide to the inviting practice; portal access may be revoked by that practice.']
      },
      {
        title: 'Not professional advice',
        paragraphs: ['Website content and illustrative product examples are not tax, accounting, legal, or other professional advice. A qualified professional must independently review work before relying on it. Do not upload client tax records or credentials to marketing or waitlist forms; use the separate client portal only when invited by your practice.']
      },
      {
        title: 'Product descriptions and third-party services',
        paragraphs: ['Names, records, figures, and interface screens shown on the site may be illustrative. Current testing, planned features, integrations, security arrangements, and availability are described as accurately as possible but can change. The website may rely on third-party hosting and waitlist services, which are subject to their own terms.']
      },
      {
        title: 'Workspace responsibility and review',
        paragraphs: ['A practice is responsible for the accounts it creates, the clients it links, the documents it uploads or requests, its user permissions, its retention decisions, and the instructions it gives clients. AI-assisted extraction, normalization, reminders, generated drafts, and other automation are preparation aids. You must review source documents, correct errors, and approve work before relying on it or submitting anything to a government, banking, or other external system.']
      },
      {
        title: 'Acceptable use and access security',
        paragraphs: ['Do not share credentials, confirmation codes, private portal links, or client documents with unauthorized people. Do not upload information you are not authorized to provide, attempt to bypass ownership controls, probe private storage, interfere with messaging or email delivery, or use the service for unlawful, harmful, deceptive, or abusive activity. We may pause access to protect users, records, providers, or the service.']
      },
      {
        title: 'Availability, changes, and deletion',
        paragraphs: ['The service is provided as it is developed and may have maintenance, provider outages, rate limits, or feature changes. We do not promise that every planned feature, integration, extraction result, or filing format will be available or error-free. A practice may request deletion through the configured account or client-deletion workflow, subject to legal, audit, backup, and provider retention requirements.']
      },
      {
        title: 'Updates to these terms',
        paragraphs: ['We may revise these terms when the site or waitlist changes. Continued use after an update means you are viewing the current website terms. Nothing in this notice limits rights that cannot be excluded under applicable law. These plain-language terms should be reviewed by qualified counsel before production use.']
      }
    ];

  return (
    <>
      <Header productPage />
      <main className="legal-page">
        <section className="legal-hero">
          <div className="ledger-wrap">
            <a href="/" className="back-link"><Icon name="arrow" size={15} /> Back to the website</a>
            <span className="eyebrow">{isPrivacy ? 'YOUR INFORMATION, EXPLAINED' : 'THE RULES OF THE ROAD'}</span>
            <h1>{isPrivacy ? <>A clear note on<br /><em>your privacy.</em></> : <>Straightforward<br /><em>website terms.</em></>}</h1>
            <p>{isPrivacy
              ? 'Here is what the Orvexa website collects when you join the waitlist, how it is used, and the choices you have.'
              : 'A plain-language guide to using this website and joining the early-access list while Orvexa is in development.'}</p>
            <span className="legal-updated">LAST UPDATED · 21 NOVEMBER 2026</span>
          </div>
        </section>
        <section className="legal-sections ledger-wrap" aria-label={isPrivacy ? 'Privacy notice details' : 'Terms of use details'}>
          {sections.map((section, index) => (
            <article className="legal-section" data-reveal key={section.title}>
              <span className="legal-section-number">{String(index + 1).padStart(2, '0')}</span>
              <div>
                <h2>{section.title}</h2>
                {section.paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
                {section.bullets && <ul>{section.bullets.map((bullet) => <li key={bullet}>{bullet}</li>)}</ul>}
              </div>
            </article>
          ))}
          <p className="legal-disclaimer"><Icon name="info" size={15} /> Client portal files are sent to the Orvexa backend and stored in private Supabase Storage for access by the authorized practice. Hosting, API, and storage providers process information to operate the service. This summary is not a substitute for the applicable product terms or legal advice.</p>
        </section>
      </main>
      <Footer productPage />
    </>
  );
}

function getPasswordStrength(password: string): { score: number; label: string; color: string; hint: string } {
  const criteria = [password.length >= 8, password.length >= 12, /[A-Z]/.test(password) && /[a-z]/.test(password), /\d/.test(password) && /[^A-Za-z0-9]/.test(password)];
  const score = criteria.filter(Boolean).length;
  if (score <= 1) return { score, label: 'Weak', color: 'var(--form-error)', hint: 'Add more characters, numbers, and symbols.' };
  if (score === 2) return { score, label: 'Fair', color: 'var(--warning)', hint: 'Add another word or a symbol to make it stronger.' };
  if (score === 3) return { score, label: 'Strong', color: 'var(--accent)', hint: 'Good choice. A longer passphrase is even better.' };
  return { score, label: 'Very strong', color: 'var(--success)', hint: 'This password meets the recommended strength.' };
}

function ResetPasswordPage() {
  const [status, setStatus] = useState<'checking' | 'ready' | 'saving' | 'success' | 'error'>('checking');
  const [message, setMessage] = useState('Verifying your secure recovery link…');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [desktopHandoff, setDesktopHandoff] = useState<'idle' | 'opening' | 'unavailable'>('idle');
  const passwordStrength = getPasswordStrength(password);

  useEffect(() => {
    let active = true;
    let unsubscribe = () => {};

    const prepareRecovery = async () => {
      if (!supabase) {
        if (active) {
          setStatus('error');
          setMessage('Password recovery is temporarily unavailable. Please try again later.');
        }
        return;
      }

      const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
        if (!active) return;
        if ((event === 'PASSWORD_RECOVERY' || event === 'SIGNED_IN') && session) {
          setStatus('ready');
        setMessage('Choose a new password for your Orvexa account.');
        }
      });
      unsubscribe = () => listener.subscription.unsubscribe();

      const code = new URLSearchParams(window.location.search).get('code');
      if (code) {
        const { error } = await supabase.auth.exchangeCodeForSession(code);
        if (error) {
          if (active) {
            setStatus('error');
            setMessage('This recovery link is invalid or has expired. Request a new one from the sign-in screen.');
          }
          return;
        }
      }

      const { data, error } = await supabase.auth.getSession();
      if (!active) return;
      if (error || !data.session) {
        setStatus('error');
        setMessage('This recovery link is invalid or has expired. Request a new one from the sign-in screen.');
        return;
      }

      window.history.replaceState({}, document.title, '/reset-password');
      setStatus('ready');
      setMessage('Choose a new password for your Orvexa account.');
    };

    void prepareRecovery();
    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!supabase || status !== 'ready') return;
    if (password.length < 8) {
      setMessage('Use at least 8 characters for your new password.');
      return;
    }
    if (password !== confirmPassword) {
      setMessage('The passwords do not match. Check both fields and try again.');
      return;
    }

    setStatus('saving');
    setMessage('Updating your password securely…');
    const { error } = await supabase.auth.updateUser({ password });
    if (error) {
      setStatus('ready');
      setMessage(error.message || 'We could not update your password. Please request a new link and try again.');
      return;
    }

    await supabase.auth.signOut();
    setPassword('');
    setConfirmPassword('');
    setStatus('success');
      setMessage('Your password has been updated. You can now return to Orvexa and sign in.');
  };

  const isBusy = status === 'checking' || status === 'saving';

  const continueToDesktopApp = () => {
    setDesktopHandoff('opening');
    try {
      window.location.href = 'orvexa://auth/password-reset-success';
      window.setTimeout(() => {
        if (document.visibilityState === 'visible') setDesktopHandoff('unavailable');
      }, 1800);
    } catch {
      setDesktopHandoff('unavailable');
    }
  };

  return (
    <main className="reset-page">
      <div className="reset-orbit reset-orbit-one" aria-hidden="true" />
      <div className="reset-orbit reset-orbit-two" aria-hidden="true" />
      <header className="reset-header">
        <a href="/" className="wordmark" aria-label="Orvexa home">
          <BrandGlyph />
          <span>Orvexa</span>
        </a>
        <a className="reset-back-link" href="/">Back to website</a>
      </header>

      <section className="reset-layout" aria-labelledby="reset-title">
        <div className="reset-intro">
          <span className="reset-kicker"><Icon name="shield" size={15} /> Secure account recovery</span>
          <h1 id="reset-title">A fresh key for your practice workspace.</h1>
          <p>Set a new password and get back to the focused, private workspace built for your tax practice.</p>
          <div className="reset-trust-list" aria-label="Security details">
            <span><Icon name="lock" size={15} /> Encrypted recovery session</span>
            <span><Icon name="check" size={15} /> Link works only once</span>
          </div>
        </div>

        <div className="reset-card">
          <div className={`reset-status-icon reset-status-${status}`} aria-hidden="true">
            <Icon name={status === 'success' ? 'check' : status === 'error' ? 'x' : 'lock'} size={21} />
          </div>
          <div className="reset-card-heading">
                <span className="eyebrow">Orvexa account</span>
            <h2>{status === 'success' ? 'Password updated' : status === 'error' ? 'Recovery link unavailable' : 'Set your new password'}</h2>
            <p>{message}</p>
          </div>

          {status === 'ready' || status === 'saving' ? (
            <form className="reset-form" onSubmit={handleSubmit} noValidate>
              <label htmlFor="new-password">New password</label>
              <div className="reset-input-wrap">
                <input
                  id="new-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  autoComplete="new-password"
                  minLength={8}
                  required
                  disabled={isBusy}
                />
                <button type="button" className="reset-visibility" onClick={() => setShowPassword((visible) => !visible)} aria-label={showPassword ? 'Hide new password' : 'Show new password'}>
                  <Icon name="eye" size={17} />
                </button>
              </div>
              <span className="reset-help">Use at least 8 characters. A longer phrase is stronger.</span>
              {password && (
                <div className="reset-password-strength" aria-live="polite">
                  <div className="reset-strength-header"><span>Password strength</span><strong style={{ color: passwordStrength.color }}>{passwordStrength.label}</strong></div>
                  <div className="reset-strength-bars" aria-hidden="true">{[1, 2, 3, 4].map((level) => <span key={level} style={{ background: passwordStrength.score >= level ? passwordStrength.color : undefined }} />)}</div>
                  <span className="reset-strength-hint">{passwordStrength.hint}</span>
                </div>
              )}
              {password && (
                <div className="reset-password-strength" aria-live="polite">
                  <div className="reset-strength-header">
                    <span>Password strength</span>
                    <strong style={{ color: passwordStrength.color }}>{passwordStrength.label}</strong>
                  </div>
                  <div className="reset-strength-bars" aria-hidden="true">
                    {[1, 2, 3, 4].map((level) => <span key={level} style={{ background: passwordStrength.score >= level ? passwordStrength.color : undefined }} />)}
                  </div>
                  <span className="reset-strength-hint">{passwordStrength.hint}</span>
                </div>
              )}

              <label htmlFor="confirm-password">Confirm password</label>
              <div className="reset-input-wrap">
                <input
                  id="confirm-password"
                  type={showConfirmPassword ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  autoComplete="new-password"
                  minLength={8}
                  required
                  disabled={isBusy}
                />
                <button type="button" className="reset-visibility" onClick={() => setShowConfirmPassword((visible) => !visible)} aria-label={showConfirmPassword ? 'Hide password confirmation' : 'Show password confirmation'}>
                  <Icon name="eye" size={17} />
                </button>
              </div>

              <button className="button button-dark reset-submit" type="submit" disabled={isBusy}>
                {status === 'saving' ? 'Updating password…' : 'Update password'}
                {status !== 'saving' && <Icon name="arrow" size={17} />}
              </button>
            </form>
          ) : null}

          {status === 'success' && (
            <div className="reset-success-actions">
              <button className="button button-dark reset-submit reset-success-link" type="button" onClick={continueToDesktopApp} disabled={desktopHandoff === 'opening'}>
                {desktopHandoff === 'opening' ? 'Opening Orvexa…' : 'Continue to Orvexa'} <Icon name="arrow" size={17} />
              </button>
              {desktopHandoff === 'unavailable' && <p className="reset-handoff-error" role="alert">Orvexa could not be opened on this computer. Open the installed app manually, then sign in with your new password.</p>}
            </div>
          )}
          {status === 'error' && <a className="reset-retry-link" href="/">Return to Orvexa</a>}
          <p className="reset-security-note"><Icon name="shield" size={14} /> Orvexa will never ask you to share your password by email.</p>
        </div>
      </section>
    </main>
  );
}

function App() {
  useEffect(() => {
    const path = window.location.pathname.replace(/\/+$/, '') || '/';
    const page = siteMetadata.pages.find((entry) => entry.path === path);
    document.title = page ? `${page.title} | Orvexa` : 'Page not found | Orvexa';
    const description = document.querySelector<HTMLMetaElement>('meta[name="description"]');
    if (page && description) description.content = page.description;
    let robots = document.querySelector<HTMLMetaElement>('meta[name="robots"]');
    if (!page || !page.indexable) {
      if (!robots) {
        robots = document.createElement('meta');
        robots.name = 'robots';
        document.head.append(robots);
      }
      robots.content = 'noindex, nofollow';
    } else {
      if (robots) robots.content = 'index, follow, max-image-preview:large';
    }
  }, []);

  const path = window.location.pathname.replace(/\/+$/, '') || '/';
  if (path === '/portal') return (
    <Suspense fallback={<main className="client-portal-loading" aria-live="polite"><span>Loading secure portal…</span></main>}>
      <ClientPortalPage />
    </Suspense>
  );
  if (path === '/reset-password') return <ResetPasswordPage />;
  if (path === '/sitemap') return <SiteMapPage />;
  if (path === '/waitlist') return <WaitlistPage />;
  if (path === '/verify-email') return <VerifyEmailPage />;
  if (path === '/research') return <ResearchPage />;
  if (path === '/get-app') return <GetAppPage />;
  if (path === '/workflow-comparison') return <WorkflowComparisonPage />;
  if (path === '/privacy') return <LegalPage kind="privacy" />;
  if (path === '/terms') return <LegalPage kind="terms" />;
  if (path === '/product') return <ProductPage />;
  if (path === '/') return <Home />;
  return <NotFoundPage />;
}

function redactEmailPrefill<T extends { url: string }>(event: T): T {
  const url = new URL(event.url, window.location.origin);
  if (url.pathname === '/verify-email' && url.hash.startsWith('#token=')) {
    url.hash = '';
    return { ...event, url: event.url.startsWith('/') ? `${url.pathname}${url.search}` : url.toString() };
  }
  if (!['/waitlist', '/research'].includes(url.pathname.replace(/\/+$/, '')) || !url.searchParams.has('email')) return event;
  url.searchParams.delete('email');
  return { ...event, url: event.url.startsWith('/') ? `${url.pathname}${url.search}` : url.toString() };
}

function DeferredVercelMonitoring() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;
    let idleId = 0;
    let timeoutId = 0;

    const schedule = () => {
      if (active) setReady(true);
    };

    if (typeof window.requestIdleCallback === 'function') {
      idleId = window.requestIdleCallback(schedule, { timeout: 2500 });
    } else {
      timeoutId = window.setTimeout(schedule, 1800);
    }

    return () => {
      active = false;
      if (typeof window.cancelIdleCallback === 'function') window.cancelIdleCallback(idleId);
      if (timeoutId) window.clearTimeout(timeoutId);
    };
  }, []);

  if (!ready) return null;

  return (
    <Suspense fallback={null}>
      <Analytics beforeSend={redactEmailPrefill} />
      <SpeedInsights beforeSend={redactEmailPrefill} />
    </Suspense>
  );
}

const isPortalPage = window.location.pathname.replace(/\/+$/, '') === '/portal';

const root = createRoot(document.getElementById('root')!);
root.render(
  <React.StrictMode>
    <MotionProvider>
      <>
        <App />
        {!isPortalPage && <DeferredVercelMonitoring />}
      </>
    </MotionProvider>
  </React.StrictMode>
);

if (import.meta.hot) import.meta.hot.dispose(() => root.unmount());
