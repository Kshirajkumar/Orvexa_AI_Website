import React, { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { Icon, type IconName } from '../ui';
import { MotionToggle, useMotionPreference } from '../motion';
import './home.css';

type MegaKey = 'product' | 'practice' | 'resources';

export function useTheme() {
  const [theme, setTheme] = useState<'light' | 'dark'>(() => (document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light'));
  const { enabled } = useMotionPreference();

  const toggle = (event: React.MouseEvent) => {
    const next = theme === 'light' ? 'dark' : 'light';
    const apply = () => {
      document.documentElement.dataset.theme = next;
      try { localStorage.setItem('orvexa_website_theme', next); } catch { /* still applies for this view */ }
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



type MegaLink = { title: string; description: string; href: string; icon: IconName };
type MegaMenu = {
  label: string;
  title: string;
  description: string;
  cta: string;
  ctaHref: string;
  icon: IconName;
  links: MegaLink[];
};

/**
 * The single navbar used by every page of the site.
 * On `/` its anchors are in-page (`#features`); elsewhere they point back
 * (`/#features`) so the same component is safe on every route.
 */
export function OxHeader({ prefix }: { prefix?: string }) {
  const [open, setOpen] = useState(false);
  const [activeMenu, setActiveMenu] = useState<MegaKey | null>(null);
  const { theme, toggle } = useTheme();
  const barRef = useRef<HTMLSpanElement>(null);
  const menuRef = useRef<HTMLButtonElement>(null);

  const isHome = (window.location.pathname.replace(/\/+$/, '') || '/') === '/';
  const linkPrefix = prefix ?? (isHome ? '#' : '/#');

  const megaMenus: Record<MegaKey, MegaMenu> = {
    product: {
      label: 'THE ORVEXA WORKSPACE',
      title: 'Less admin. More room for the work.',
      description: 'One view of client documents, invoice details and the review that approves them.',
      cta: 'Explore the product',
      ctaHref: '/product',
      icon: 'stack',
      links: [
        { title: 'How it works', description: 'Follow one invoice from upload to approval.', href: `${linkPrefix}how-it-works`, icon: 'stack' },
        { title: 'Product features', description: 'What works today, and what does not yet.', href: '/product', icon: 'spark' },
        { title: 'Get the app', description: 'Try the interactive demo with sample data.', href: '/get-app', icon: 'download' }
      ]
    },
    practice: {
      label: 'MADE FOR PRACTICE',
      title: 'Built around the work you already do.',
      description: 'Document chasing, folders and approvals in one calmer process.',
      cta: 'Compare workflows',
      ctaHref: '/workflow-comparison',
      icon: 'users',
      links: [
        { title: 'Client documents', description: 'Collected by client, year and month.', href: `${linkPrefix}how-it-works`, icon: 'folder' },
        { title: 'Review and approvals', description: 'The original stays beside every check.', href: '/product', icon: 'eye' },
        { title: 'Workflow comparison', description: 'Manual process beside the Orvexa direction.', href: '/workflow-comparison', icon: 'document' }
      ]
    },
    resources: {
      label: 'HELP & UPDATES',
      title: 'A little more about Orvexa.',
      description: 'Limits, answers, and ways to follow the product as it develops.',
      cta: 'Join the waitlist',
      ctaHref: '/waitlist',
      icon: 'info',
      links: [
        { title: 'Security', description: 'How privacy and review control are handled.', href: `${linkPrefix}security`, icon: 'shield' },
        { title: 'FAQs', description: 'Straight answers, including what is not live.', href: `${linkPrefix}faq`, icon: 'info' },
        { title: 'Research & updates', description: 'Tell us how your practice works today.', href: '/research', icon: 'message' }
      ]
    }
  };

  const closeMenu = () => {
    setOpen(false);
    setActiveMenu(null);
  };

  // Close behaviour shared with the rest of the site: scroll, Escape, blur-out.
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

  useEffect(() => {
    let ticking = false;
    const update = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        ticking = false;
        const max = document.documentElement.scrollHeight - window.innerHeight;
        if (barRef.current) barRef.current.style.setProperty('--scroll-progress', String(max > 0 ? Math.max(0, Math.min(1, window.scrollY / max)) : 0));
      });
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && open) { setOpen(false); menuRef.current?.focus(); }
    };
    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('keydown', onKey);
    return () => { window.removeEventListener('scroll', update); window.removeEventListener('keydown', onKey); };
  }, [open]);

  const renderMenuButton = (menu: MegaKey, label: string) => (
    <button
      className={`ox-nav-trigger${activeMenu === menu ? ' is-active' : ''}`}
      type="button"
      aria-expanded={activeMenu === menu}
      aria-controls="ox-nav-mega-panel"
      onPointerEnter={(event) => {
        if (event.pointerType === 'mouse') setActiveMenu(menu);
      }}
      onClick={(event) => setActiveMenu((current) => current === menu && event.detail === 0 ? null : menu)}
    >
      {label}<span className="nav-chevron" aria-hidden="true" />
    </button>
  );

  return (
    <header
      className="ox-header"
      onBlurCapture={(event) => {
        const nextTarget = event.relatedTarget;
        if (!(nextTarget instanceof Node) || !event.currentTarget.contains(nextTarget)) setActiveMenu(null);
      }}
    >
      <div className="ox-bar">
        <a className="ox-logo" href="/" aria-label="Orvexa home"><img className="ox-logo-img" src={theme === 'dark' ? '/orvexa-logo-dark.svg' : '/orvexa-logo.svg'} alt="" width={174} height={42} /></a>
        <nav id="ox-nav" className={open ? 'is-open' : ''} aria-label="Main">
          <a href={`${linkPrefix}how-it-works`} onClick={() => setOpen(false)}>How it works</a>
          {renderMenuButton('product', 'Product')}
          {renderMenuButton('practice', 'For practices')}
          {renderMenuButton('resources', 'Resources')}
        </nav>
        <div className="ox-controls">
          <MotionToggle className="ox-motion-toggle" />
          <button type="button" className="ox-icon-button ox-theme-button" onClick={toggle} aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`} title={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}>
            <Icon name={theme === 'light' ? 'moon' : 'sun'} size={18} />
          </button>
          <a className="ox-button ox-small ox-nav-cta" href="/waitlist">Join the waitlist</a>
          <button ref={menuRef} type="button" className="ox-icon-button ox-menu" onClick={() => setOpen((value) => !value)} aria-expanded={open} aria-controls="ox-nav" aria-label="Menu">
            <Icon name={open ? 'x' : 'menu'} size={20} />
          </button>
        </div>
        <span className="ox-progress" ref={barRef} aria-hidden="true">
          <span className="ox-progress-fill" />
          <span className="ox-progress-head" />
        </span>
      </div>
      <div
        className="nav-mega-panel ox-mega-panel"
        id="ox-nav-mega-panel"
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
          <div className="nav-mega-inner ox-mega-inner">
            <section className="nav-mega-intro ox-mega-intro">
              <span className="ox-mega-badge"><Icon name={megaMenus[activeMenu].icon} size={15} />{megaMenus[activeMenu].label}</span>
              <h2>{megaMenus[activeMenu].title}</h2>
              <p>{megaMenus[activeMenu].description}</p>
              <a className="nav-mega-cta ox-mega-cta" href={megaMenus[activeMenu].ctaHref} onClick={closeMenu}>
                {megaMenus[activeMenu].cta}{megaMenus[activeMenu].cta !== 'Join the waitlist' && <Icon name="arrow" size={16} />}
              </a>
            </section>
            <nav className="nav-mega-links ox-mega-links" aria-label={`${megaMenus[activeMenu].label} links`}>
              {megaMenus[activeMenu].links.map((link) => (
                <a href={link.href} onClick={closeMenu} key={link.title}>
                  <span className="ox-mega-icon"><Icon name={link.icon} size={18} /></span>
                  <span className="ox-mega-copy"><strong>{link.title}</strong><small>{link.description}</small></span>
                  <span className="ox-mega-arrow"><Icon name="arrow" size={15} /></span>
                </a>
              ))}
            </nav>
            <button className="nav-mega-close ox-mega-close" type="button" onClick={() => setActiveMenu(null)} aria-label="Close menu">
              <Icon name="x" size={16} />
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
