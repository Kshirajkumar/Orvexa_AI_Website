import React, { useRef, useState } from 'react';
import { Icon, type IconName } from '../ui';
import { Heading, useSeen } from './text';

/**
 * "AI reads. Rules calculate. You approve." — one responsibility chain,
 * shown as a single-open accordion. Exactly one panel is open at a time:
 * the open step is the only rich moment on the row, the other two stay
 * quiet so the page never has three competing focal points.
 *
 * Copy is kept word-for-word from the previous three-line section. The
 * small scenes inside each panel reuse the same fictional invoice the
 * Workflow section follows (Sample Supplies, INV-0417, ₹49,560), so the
 * document visibly travels reads -> rules -> approve.
 */

type Principle = {
  id: string;
  num: string;
  icon: IconName;
  line: string;
  tag: string;
  text: string;
  guardrail: string;
};

const principles: Principle[] = [
  {
    id: 'reads',
    num: '01',
    icon: 'spark',
    line: 'AI reads.',
    tag: 'Optional — you switch it on',
    text: 'It can help pull details off a document when you switch it on. Reading is not the same as applying a tax rule.',
    guardrail: 'The original document stays visible, so every value can be checked against it.'
  },
  {
    id: 'rules',
    num: '02',
    icon: 'calculator',
    line: 'Rules calculate.',
    tag: 'Fixed rules — never an AI guess',
    text: 'For future filing work, figures come from fixed rules you can review, never from an AI guess.',
    guardrail: 'A figure is arithmetic you can trace back to a rule — not a plausible-sounding estimate.'
  },
  {
    id: 'approve',
    num: '03',
    icon: 'shield',
    line: 'You approve.',
    tag: 'Signing CA or partner — always',
    text: 'The signing CA or partner in your firm checks the original against the result. Consequential actions — approving a value, exporting, sharing — never happen without that approval.',
    guardrail: 'No value is approved, exported or shared until your firm says so.'
  }
];

/* The one fictional invoice followed through all three steps. */
const invoiceFields: [string, string][] = [
  ['Supplier', 'Sample Supplies Pvt Ltd'],
  ['Invoice no.', 'INV-0417'],
  ['Date', '14 Oct 2026'],
  ['Total', '₹49,560']
];

const ruleRows: [string, string][] = [
  ['Taxable value', '₹42,000'],
  ['Tax, at the fixed rule’s rate', '₹7,560'],
  ['Total', '₹49,560']
];

const approvalRows: { icon: IconName; label: string; state: string; held: boolean }[] = [
  { icon: 'eye', label: 'Signing CA checks the original', state: 'Against the result', held: false },
  { icon: 'lock', label: 'Approve a value', state: 'Waits for you', held: true },
  { icon: 'download', label: 'Export', state: 'Waits for your approval', held: true },
  { icon: 'lock', label: 'Share', state: 'Waits for your approval', held: true }
];

function ReadsVisual() {
  return (
    <div className="ox-principle-visual ox-principle-reads" aria-hidden="true">
      <p className="ox-principle-visual-title">Purchase bill <span>Fictional sample</span></p>
      <dl className="ox-principle-fields">
        {invoiceFields.map(([label, value], i) => (
          <div key={label} style={{ '--i': i } as React.CSSProperties}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <span className="ox-principle-scan" />
      <p className="ox-principle-visual-note"><Icon name="spark" size={15} /> Reading is optional — you switch it on</p>
    </div>
  );
}

function RulesVisual() {
  return (
    <div className="ox-principle-visual ox-principle-rules" aria-hidden="true">
      <p className="ox-principle-visual-title">Fixed-rule check <span>Fictional figures</span></p>
      <dl className="ox-principle-rule-rows">
        {ruleRows.map(([label, value], i) => (
          <div key={label} style={{ '--i': i } as React.CSSProperties}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <p className="ox-principle-rule-match"><Icon name="check" size={16} /> Matches the bill total</p>
      <p className="ox-principle-visual-note">Illustrative arithmetic only — a fixed rule, applied in the open</p>
    </div>
  );
}

function ApproveVisual() {
  return (
    <div className="ox-principle-visual ox-principle-approve" aria-hidden="true">
      <p className="ox-principle-visual-title">Before anything consequential <span>Fictional sample</span></p>
      <ul className="ox-principle-approval-rows">
        {approvalRows.map((row, i) => (
          <li key={row.label} className={row.held ? 'is-held' : 'is-checked'} style={{ '--i': i } as React.CSSProperties}>
            <span className="ox-principle-approval-icon"><Icon name={row.icon} size={17} /></span>
            <span className="ox-principle-approval-label">{row.label}</span>
            <span className="ox-principle-approval-state">{row.state}</span>
          </li>
        ))}
      </ul>
      <span className="ox-principle-stamp"><Icon name="check" size={14} /> Reviewed</span>
    </div>
  );
}

const visuals: Record<string, () => React.ReactNode> = {
  reads: ReadsVisual,
  rules: RulesVisual,
  approve: ApproveVisual
};

function PrinciplePanel({
  item,
  index,
  open,
  buttonRef,
  onOpen,
  onKeyDown
}: {
  item: Principle;
  index: number;
  open: boolean;
  buttonRef: (node: HTMLButtonElement | null) => void;
  onOpen: () => void;
  onKeyDown: (event: React.KeyboardEvent) => void;
}) {
  const buttonId = `principle-button-${item.id}`;
  const panelId = `principle-panel-${item.id}`;
  const Visual = visuals[item.id];

  return (
    <li
      className={open ? 'ox-principle is-open' : 'ox-principle'}
      style={{ '--i': index } as React.CSSProperties}
    >
      <span className="ox-principle-ghost" aria-hidden="true">{item.num}</span>
      <h3 className="ox-principle-heading">
        <button
          ref={buttonRef}
          type="button"
          id={buttonId}
          className="ox-principle-trigger"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={onOpen}
          onKeyDown={onKeyDown}
        >
          <span className="ox-principle-num" aria-hidden="true">{item.num}</span>
          <span className="ox-principle-icon" aria-hidden="true"><Icon name={item.icon} size={20} /></span>
          <span className="ox-principle-trigger-text">
            <span className="ox-principle-line">{item.line}</span>
            <span className="ox-principle-tag">{item.tag}</span>
          </span>
          <span className="ox-principle-chevron" aria-hidden="true">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="m6 9 6 6 6-6" />
            </svg>
          </span>
        </button>
      </h3>
      <div className="ox-principle-panel-wrap">
        <div id={panelId} role="region" aria-labelledby={buttonId} className="ox-principle-panel">
          <div className="ox-principle-body">
            <div className="ox-principle-copy">
              <p>{item.text}</p>
              <p className="ox-principle-guardrail"><Icon name="check" size={17} /> {item.guardrail}</p>
            </div>
            <Visual />
          </div>
        </div>
      </div>
    </li>
  );
}

export function Principles() {
  const [listRef, seen] = useSeen<HTMLUListElement>(0.12);
  /* Exactly one step open at a time — opening one closes the others, and
     the open step cannot be collapsed away, so the chain always shows
     where authority sits. */
  const [openId, setOpenId] = useState(principles[0].id);
  const buttonRefs = useRef(new Map<string, HTMLButtonElement>());

  const openIndex = principles.findIndex((item) => item.id === openId);

  /* APG accordion keys, with automatic activation: arrows move focus and
     open the step they land on, so focus, the visual panel and the
     progress segments never disagree. */
  const onKeyDown = (event: React.KeyboardEvent, id: string) => {
    const ids = principles.map((item) => item.id);
    const index = ids.indexOf(id);
    if (index < 0) return;
    let target: number | null = null;
    if (event.key === 'ArrowDown') target = (index + 1) % ids.length;
    else if (event.key === 'ArrowUp') target = (index - 1 + ids.length) % ids.length;
    else if (event.key === 'Home') target = 0;
    else if (event.key === 'End') target = ids.length - 1;
    if (target === null) return;
    event.preventDefault();
    setOpenId(ids[target]);
    buttonRefs.current.get(ids[target])?.focus();
  };

  return (
    <section className="ox-section ox-principles" aria-labelledby="principles-title">
      <div className="ox-wrap">
        <header className="ox-intro ox-principles-intro">
          <Heading id="principles-title">AI can prepare the work. A person decides when it is ready.</Heading>
          <p>Three jobs, kept separate on purpose. Open any step to see exactly where its authority stops.</p>
        </header>

        <div className="ox-principle-progress" aria-hidden="true">
          {principles.map((item, i) => (
            <span key={item.id} className={i <= openIndex ? 'ox-principle-segment is-filled' : 'ox-principle-segment'}>
              <span className="ox-principle-segment-fill" style={{ transitionDelay: `${i * 60}ms` }} />
            </span>
          ))}
          <span className="ox-principle-progress-label">Step {openIndex + 1} of 3 — {principles[openIndex].line.replace('.', '')}</span>
        </div>

        <ul ref={listRef} className={seen ? 'ox-principle-list is-in' : 'ox-principle-list'}>
          {principles.map((item, i) => (
            <PrinciplePanel
              key={item.id}
              item={item}
              index={i}
              open={openId === item.id}
              buttonRef={(node) => {
                if (node) buttonRefs.current.set(item.id, node);
                else buttonRefs.current.delete(item.id);
              }}
              onOpen={() => setOpenId(item.id)}
              onKeyDown={(event) => onKeyDown(event, item.id)}
            />
          ))}
        </ul>
      </div>
    </section>
  );
}
