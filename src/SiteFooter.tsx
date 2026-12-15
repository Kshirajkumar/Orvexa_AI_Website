import { useEffect, useRef } from 'react';
import { BrandGlyph } from './ui';
import { useMotionPreference } from './motion';

/**
 * The one bottom CTA/footer used at the foot of every page — marketing
 * pages and the landing page alike. The giant wordmark draws itself in
 * as the visitor scrolls to the bottom (and rewinds on the way up);
 * with animations off it simply renders complete.
 */
export function SiteFooter({ productPage = false }: { productPage?: boolean }) {
  const footerRef = useRef<HTMLElement>(null);
  const wordmarkRef = useRef<HTMLDivElement>(null);
  const wordmarkProgressRef = useRef<HTMLSpanElement>(null);
  const { enabled } = useMotionPreference();

  // Reveal the footer's own [data-reveal] blocks as they enter view. Scoped
  // to this footer so it works on pages that don't run the page-level
  // reveal observer (the landing page) as well as those that do.
  useEffect(() => {
    const root = footerRef.current;
    if (!root) return;
    const elements = root.querySelectorAll<HTMLElement>('[data-reveal]');
    if (!enabled || !('IntersectionObserver' in window)) {
      elements.forEach((element) => element.classList.add('is-visible'));
      return;
    }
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
    <footer className="site-footer" ref={footerRef}>
      <div className="footer-intro" data-reveal>
        <span className="eyebrow footer-kicker">FOR ACCOUNTING PRACTICES</span>
        <h2>Make room for <em>what matters.</em></h2>
        <p>Orvexa is being designed to bring document collection, reading, and review into one calmer practice workflow.</p>
        <a className="footer-cta" href="/waitlist">Join the waitlist</a>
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
