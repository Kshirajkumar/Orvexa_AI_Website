import React, { useEffect, useRef, useState } from 'react';
import { useMotionPreference } from '../motion';

/** True once the element has scrolled into view. */
export function useSeen<T extends Element>(threshold = 0.25) {
  const ref = useRef<T>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const node = ref.current;
    if (!node || seen) return;
    if (!('IntersectionObserver' in window)) { setSeen(true); return; }
    const observer = new IntersectionObserver(([entry]) => { if (entry.isIntersecting) setSeen(true); }, { threshold });
    observer.observe(node);
    return () => observer.disconnect();
  }, [seen, threshold]);
  return [ref, seen] as const;
}

/** Counts up to the length of the text. The full text is always laid out, so nothing shifts while typing. */
function useTypedCount(length: number, start: boolean, delay: number, speed: number) {
  const { enabled } = useMotionPreference();
  const [count, setCount] = useState(0);
  useEffect(() => {
    if (!enabled) { setCount(length); return; }
    if (!start) return;
    let frame = 0;
    let begin = 0;
    const tick = (time: number) => {
      if (!begin) begin = time;
      const next = Math.max(0, Math.min(length, Math.floor((time - begin - delay) / speed)));
      setCount(next);
      if (next < length) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [enabled, start, length, delay, speed]);
  return count;
}

export function Typed({ text, start = true, delay = 0, speed = 34, keepCaret = false }: {
  text: string; start?: boolean; delay?: number; speed?: number; keepCaret?: boolean;
}) {
  const count = useTypedCount(text.length, start, delay, speed);
  const caret = count > 0 && (count < text.length || keepCaret);
  return (
    <>
      <span aria-hidden="true">
        {text.slice(0, count)}
        {caret && <i className="ox-caret" />}
        <span className="ox-ghost">{text.slice(count)}</span>
      </span>
      <span className="sr-only">{text}</span>
    </>
  );
}

/**
 * Hero word rotator: types a word letter by letter, holds it, backspaces it,
 * then types the next one. The FIRST word in `words` always shows first
 * (GST); every following pass plays the rest in a fresh shuffled order so
 * the sequence never feels mechanical. Width is reserved for the longest
 * word (`.ox-rotate-sizer`) so the headline never reflows while typing.
 */
function shuffled<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function Rotator({ phrases }: { phrases: string[] }) {
  const { enabled } = useMotionPreference();
  // Queue of upcoming words. Starts [first, ...rest] so GST leads; when the
  // queue empties it refills shuffled, guaranteeing the first word leads only
  // the very first pass and the order varies after that.
  const [queue, setQueue] = useState<string[]>(() => phrases);
  const [length, setLength] = useState(0);
  const [deleting, setDeleting] = useState(false);
  const phrase = queue[0] ?? phrases[0];
  const longest = phrases.reduce((a, b) => (b.length > a.length ? b : a), phrases[0]);

  useEffect(() => {
    if (!enabled) return;
    const done = !deleting && length === phrase.length;
    const empty = deleting && length === 0;
    const timer = window.setTimeout(() => {
      if (document.hidden) return; // timers resume naturally on return
      if (done) setDeleting(true);
      else if (empty) {
        setDeleting(false);
        setQueue((current) => {
          const rest = current.slice(1);
          if (rest.length > 0) return rest;
          // New pass: shuffle everything, but never repeat the word that
          // just finished back-to-back at the seam.
          const next = shuffled(phrases);
          if (next.length > 1 && next[0] === current[0]) [next[0], next[1]] = [next[1], next[0]];
          return next;
        });
      } else setLength((value) => value + (deleting ? -1 : 1));
    }, done ? 1500 : empty ? 220 : deleting ? 36 : 78);
    return () => window.clearTimeout(timer);
  }, [enabled, deleting, length, phrase, phrases]);

  if (!enabled) return <span className="ox-rotator">{phrases[0]}</span>;
  return (
    <>
      <span className="ox-rotator" aria-hidden="true">
        <span className="ox-rotate-sizer">{longest}</span>
        <span className="ox-rotate-word">{phrase.slice(0, length)}<i className="ox-caret" /></span>
      </span>
      <span className="sr-only">{phrases.join(', ')}</span>
    </>
  );
}

/** Section heading whose words rise out of a mask when it scrolls into view. */
export function Heading({ children, id }: { children: string; id?: string }) {
  const [ref, seen] = useSeen<HTMLHeadingElement>(0.4);
  return (
    <h2 ref={ref} id={id} className={seen ? 'ox-rise is-in' : 'ox-rise'} aria-label={children}>
      {children.split(' ').map((word, i) => (
        <React.Fragment key={`${word}-${i}`}>
          <span className="ox-word" aria-hidden="true"><span style={{ transitionDelay: `${i * 55}ms` }}>{word}</span></span>{' '}
        </React.Fragment>
      ))}
    </h2>
  );
}
