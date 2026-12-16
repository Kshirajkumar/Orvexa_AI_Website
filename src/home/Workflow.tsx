import React, { useEffect, useRef, useState } from 'react';
import { Icon, type IconName } from '../ui';
import { useMotionPreference } from '../motion';
import { Heading, Typed, useSeen } from './text';

/**
 * "From a client's upload to a file you've approved" — one fictional
 * invoice (INV-0417) travelling through four steps.
 *
 * Exactly one step is open at a time: a tablist journey track picks the
 * step, one stage scene shows the document at that moment, and the copy
 * panel explains it. Opening a step closes the others — there is never a
 * second scene competing with the open one. ArrowLeft/Right, Home and End
 * move between steps with automatic activation (APG tabs pattern), focus
 * follows selection, and roving tabindex keeps one Tab stop on the track.
 *
 * Copy keeps the honest limits word-for-word in meaning: extraction is
 * optional, GSTIN/tax-split fields are not extracted yet, tax treatment is
 * not decided, and nothing is filed with any government portal.
 */

type Step = {
  id: string;
  short: string;
  tabNote: string;
  icon: IconName;
  title: string;
  text: string;
  note: string;
};

const steps: Step[] = [
  {
    id: 'sends',
    short: 'Sends',
    tabNote: 'Invite-only portal',
    icon: 'users',
    title: 'Your client sends it',
    text: 'A scheduled reminder asks for this month’s bills. Clients upload files through your invite-only portal — no chat app needed. (Ordinary client chat runs on Telegram in internal testing.)',
    note: 'In internal testing'
  },
  {
    id: 'reads',
    short: 'Reads',
    tabNote: 'Optional AI reading',
    icon: 'spark',
    title: 'The invoice gets read',
    text: 'With extraction switched on, AI pulls supplier, invoice number, date and total from supported invoices. GSTIN and tax-split fields are not extracted yet, and it does not decide tax treatment.',
    note: 'Optional, in internal testing'
  },
  {
    id: 'approves',
    short: 'Approves',
    tabNote: 'Always a person',
    icon: 'eye',
    title: 'You check and approve',
    text: 'The original and the extracted values sit side by side. Correct anything that is off, then approve it yourself.',
    note: 'Always a person — you'
  },
  {
    id: 'saves',
    short: 'Saved',
    tabNote: 'Client · year · month',
    icon: 'folder',
    title: 'Saved under client, year and month',
    text: 'The original and the reviewed result stay together under the client, year and month. Nothing is filed with any government portal.',
    note: 'In internal testing'
  }
];

const fields: [string, string][] = [
  ['Supplier', 'Sample Supplies Pvt Ltd'],
  ['Invoice no.', 'INV-0417'],
  ['Date', '14 Oct 2026'],
  ['Total', '₹49,560']
];

function UploadScene() {
  return (
    <div className="ox-wf-chat">
      <p className="ox-wf-bubble ox-wf-rise" style={{ '--d': '0ms' } as React.CSSProperties}>
        <Typed start speed={16} text="Hi! Please share this month’s purchase invoices when you’re ready. A photo is fine." />
      </p>
      <p className="ox-wf-bubble ox-wf-reply ox-wf-rise" style={{ '--d': '650ms' } as React.CSSProperties}>
        <span className="ox-wf-thumb" aria-hidden="true"><i /><i /><i /></span>
        <span className="ox-wf-reply-meta"><strong>INV-0417.jpg</strong><small>Photo · 2.4 MB</small></span>
      </p>
      <div className="ox-wf-upload ox-wf-rise" style={{ '--d': '800ms' } as React.CSSProperties} aria-hidden="true">
        <span className="ox-wf-upload-track"><span className="ox-wf-upload-fill" /></span>
        <span>Received in your invite-only portal</span>
      </div>
      <p className="ox-wf-linked ox-wf-rise" style={{ '--d': '1100ms' } as React.CSSProperties}>
        <Icon name="check" size={15} /> Linked to Sample Traders
      </p>
    </div>
  );
}

function ReadScene() {
  return (
    <div className="ox-wf-read">
      <div className="ox-wf-paper" aria-hidden="true">
        <p className="ox-wf-paper-name">Sample Supplies Pvt Ltd</p>
        <p className="ox-wf-paper-sub">Tax invoice · INV-0417 · 14 Oct 2026</p>
        <span className="ox-wf-paper-lines"><i /><i /><i /><i /></span>
        <p className="ox-wf-paper-total">₹49,560</p>
        <span className="ox-wf-scan" />
      </div>
      <div className="ox-wf-extracted">
        <h4><Icon name="spark" size={15} /> Extracted values</h4>
        <dl className="ox-wf-fields">
          {fields.map(([label, value], i) => (
            <div key={label} className="ox-wf-rise" style={{ '--d': `${250 + i * 380}ms` } as React.CSSProperties}>
              <dt>{label}</dt>
              <dd><Typed start delay={250 + i * 380} speed={20} text={value} /></dd>
              <span className="ox-wf-field-check" aria-hidden="true"><Icon name="check" size={14} /></span>
            </div>
          ))}
        </dl>
      </div>
      <div className="ox-wf-limits">
        <span className="ox-wf-limit ox-wf-rise" style={{ '--d': '1900ms' } as React.CSSProperties}>
          <Icon name="info" size={15} /> GSTIN and tax-split fields not extracted yet
        </span>
        <span className="ox-wf-limit ox-wf-rise" style={{ '--d': '2100ms' } as React.CSSProperties}>
          <Icon name="info" size={15} /> Tax treatment is not decided here
        </span>
      </div>
    </div>
  );
}

function ApproveScene() {
  const [approved, setApproved] = useState(false);
  const rows: [string, string][] = [
    ['Supplier', 'Sample Supplies'],
    ['Date', '14 Oct 2026'],
    ['Total', '₹49,560']
  ];
  return (
    <div className="ox-wf-review">
      {(['Original', 'Extracted'] as const).map((heading, side) => (
        <div key={heading} className={`ox-wf-review-card${side === 1 ? ' is-extracted' : ''} ox-wf-rise`} style={{ '--d': `${side * 160}ms` } as React.CSSProperties}>
          <h4>{heading}{side === 1 && <Icon name="spark" size={15} />}</h4>
          {rows.map(([label, value]) => (
            <p key={label}><span>{label}</span><strong>{value}</strong></p>
          ))}
        </div>
      ))}
      <button
        type="button"
        className={approved ? 'is-done' : ''}
        aria-pressed={approved}
        onClick={() => setApproved((value) => !value)}
      >
        <Icon name={approved ? 'check' : 'eye'} size={17} /> {approved ? 'Approved by you' : 'Approve sample'}
      </button>
      {approved && (
        <span className="ox-wf-stamp" aria-hidden="true"><Icon name="check" size={14} /> Reviewed</span>
      )}
      <p className="ox-wf-review-note">
        {approved ? 'On the sample, that approval is yours to give — nothing moves until you do.' : 'Check both sides, fix anything that is off, then approve. Try it on the sample.'}
      </p>
    </div>
  );
}

function SavedScene() {
  const crumbs = ['Sample Traders', '2026', 'October'];
  const files: { label: string; meta: string; done?: boolean }[] = [
    { label: 'Raw: INV-0417.jpg', meta: 'Original' },
    { label: 'Reviewed: checked details', meta: 'Checked', done: true }
  ];
  return (
    <div className="ox-wf-saved">
      <nav className="ox-wf-crumbs ox-wf-rise" style={{ '--d': '0ms' } as React.CSSProperties} aria-label="Saved under Sample Traders, 2026, October">
        {crumbs.map((crumb, i) => (
          <React.Fragment key={crumb}>
            {i > 0 && <span className="ox-wf-crumb-sep" aria-hidden="true">/</span>}
            <span className={i === 0 ? 'is-root' : ''}><Icon name={i === 0 ? 'users' : 'folder'} size={15} /> {crumb}</span>
          </React.Fragment>
        ))}
      </nav>
      <ul className="ox-wf-tree">
        {files.map((file, i) => (
          <li
            key={file.label}
            className={`ox-wf-rise${file.done ? ' is-reviewed' : ''}`}
            style={{ '--d': `${250 + i * 350}ms` } as React.CSSProperties}
          >
            <span className="ox-wf-file-icon"><Icon name={file.done ? 'check' : 'file'} size={16} /></span>
            <span className="ox-wf-file-label">{file.label}</span>
            <span className="ox-wf-file-meta">{file.meta}</span>
          </li>
        ))}
      </ul>
      <span className="ox-wf-stamp is-saved" aria-hidden="true"><Icon name="check" size={14} /> Reviewed</span>
      <p className="ox-wf-saved-note ox-wf-rise" style={{ '--d': '950ms' } as React.CSSProperties}>
        Original and reviewed result, together. Saved here — not filed with any government portal.
      </p>
    </div>
  );
}

const scenes: Record<string, () => React.ReactNode> = {
  sends: UploadScene,
  reads: ReadScene,
  approves: ApproveScene,
  saves: SavedScene
};

export function Workflow() {
  const [active, setActive] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [sectionRef, seen] = useSeen<HTMLElement>(0.35);
  const { enabled } = useMotionPreference();
  const tabRefs = useRef(new Map<number, HTMLButtonElement>());
  const step = steps[active];
  const Scene = scenes[step.id];
  const autoRunning = playing && enabled && seen && !hovered && !focused;

  /* Gentle auto-tour: advances while the section is on screen, pauses on
     hover/focus and stops for good once the visitor takes over. Off when
     motion is disabled. */
  useEffect(() => {
    if (!autoRunning) return;
    const timer = window.setInterval(() => {
      if (!document.hidden) setActive((value) => (value + 1) % steps.length);
    }, 5500);
    return () => window.clearInterval(timer);
  }, [autoRunning, active]);

  const choose = (index: number) => {
    setPlaying(false);
    setActive(index);
  };

  /* APG tabs keys with automatic activation: arrows move focus and open
     the step they land on, so focus, selection and the scene agree. */
  const onKeyDown = (event: React.KeyboardEvent, index: number) => {
    let target: number | null = null;
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') target = (index + 1) % steps.length;
    else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') target = (index - 1 + steps.length) % steps.length;
    else if (event.key === 'Home') target = 0;
    else if (event.key === 'End') target = steps.length - 1;
    if (target === null) return;
    event.preventDefault();
    choose(target);
    tabRefs.current.get(target)?.focus();
  };

  return (
    <section ref={sectionRef} className="ox-section ox-wf-section" id="how-it-works" aria-labelledby="workflow-title">
      <div className="ox-wrap">
        <header className="ox-intro ox-wf-intro">
          <Heading id="workflow-title">From a client’s upload to a file you’ve approved</Heading>
          <p>Four steps you can see. Follow one fictional invoice — INV-0417 — and open each step to watch it move.</p>
        </header>

        <div
          className="ox-wf"
          onMouseEnter={() => setHovered(true)}
          onMouseLeave={() => setHovered(false)}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
        >
          <div className="ox-wf-track">
           <div className="ox-wf-track-inner" role="tablist" aria-label="Invoice journey, four steps">
            <span className="ox-wf-track-line" role="presentation" aria-hidden="true">
              <span
                className="ox-wf-track-fill"
                style={{ transform: `scaleX(${active / (steps.length - 1)})` }}
              />
            </span>
            {steps.map((item, i) => {
              const state = i < active ? ' is-done' : i === active ? ' is-active' : '';
              return (
                <button
                  key={item.id}
                  ref={(node) => {
                    if (node) tabRefs.current.set(i, node);
                    else tabRefs.current.delete(i);
                  }}
                  type="button"
                  role="tab"
                  id={`workflow-tab-${item.id}`}
                  aria-selected={i === active}
                  aria-controls="workflow-panel"
                  aria-label={`Step ${i + 1} of ${steps.length}: ${item.title}`}
                  tabIndex={i === active ? 0 : -1}
                  className={`ox-wf-tab${state}`}
                  onClick={() => choose(i)}
                  onKeyDown={(event) => onKeyDown(event, i)}
                >
                  <span className="ox-wf-node" aria-hidden="true">
                    {i < active ? <Icon name="check" size={18} /> : i + 1}
                  </span>
                  <span className="ox-wf-tab-text">
                    <span className="ox-wf-tab-label">{item.short}</span>
                    <span className="ox-wf-tab-note">{item.tabNote}</span>
                  </span>
                </button>
              );
            })}
           </div>
           <div className="ox-wf-track-foot">
             <span className="ox-wf-segments" aria-hidden="true">
               {steps.map((item, i) => (
                 <span key={item.id} className={`ox-wf-segment${i < active ? ' is-filled' : i === active ? ' is-current' : ''}`}>
                   {i === active && (
                     <span
                       key={`seg-${active}-${playing ? 'run' : 'hold'}`}
                       className={autoRunning ? 'ox-wf-segment-fill is-running' : 'ox-wf-segment-fill'}
                     />
                   )}
                 </span>
               ))}
             </span>
             <span className="ox-wf-tour">
               <span className="ox-wf-kbd-hint" aria-hidden="true">← → keys step through</span>
               {enabled && (
                 <button
                   type="button"
                   className="ox-wf-playtoggle"
                   aria-pressed={playing}
                   onClick={() => setPlaying((value) => !value)}
                 >
                   {playing ? 'Pause tour' : 'Play tour'}
                 </button>
               )}
             </span>
           </div>
          </div>

          <div
            role="tabpanel"
            id="workflow-panel"
            aria-labelledby={`workflow-tab-${step.id}`}
            className="ox-wf-panel"
          >
            <div className="ox-wf-stage">
              <div className="ox-wf-stage-head">
                <span className="ox-wf-stage-file"><Icon name="file" size={16} /> INV-0417.jpg</span>
                <span className="ox-wf-stage-sample">Sample data — fictional client and figures</span>
              </div>
              <div className="ox-wf-scene" key={active}>
                <Scene />
              </div>
            </div>

            <div className="ox-wf-copy" key={`copy-${active}`}>
              <span className="ox-wf-ghost" aria-hidden="true">{String(active + 1).padStart(2, '0')}</span>
              <p className="ox-wf-step-count" aria-hidden="true">Step {active + 1} of {steps.length}</p>
              <h3>{step.title}</h3>
              <p className="ox-wf-copy-text">{step.text}</p>
              <p className="ox-wf-tag"><Icon name={step.icon} size={15} /> {step.note}</p>
              <div className="ox-wf-nav">
                <button
                  type="button"
                  className="ox-button ox-quiet ox-small"
                  disabled={active === 0}
                  onClick={() => choose(Math.max(0, active - 1))}
                >
                  <span className="ox-wf-prev-arrow" aria-hidden="true"><Icon name="arrow" size={16} /></span> Previous
                </button>
                {active < steps.length - 1 ? (
                  <button
                    type="button"
                    className="ox-button ox-small"
                    onClick={() => choose(Math.min(steps.length - 1, active + 1))}
                  >
                    Next step <Icon name="arrow" size={16} />
                  </button>
                ) : (
                  <a className="ox-button ox-small" href="#features">See what’s in testing <Icon name="arrow" size={16} /></a>
                )}
              </div>
            </div>
          </div>
          <span className="sr-only" role="status">Step {active + 1} of {steps.length}: {step.title}</span>
        </div>
      </div>
    </section>
  );
}
