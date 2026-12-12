import { useEffect, useRef, useState } from 'react';
import { Icon } from '../ui';
import { Heading, Typed, useSeen } from './text';

const steps = [
  { title: 'Your client sends it', text: 'A scheduled reminder asks for this month’s bills. Clients chat on Telegram and upload files through your invite-only portal.', note: 'In internal testing' },
  { title: 'The invoice gets read', text: 'With extraction switched on, AI pulls names, dates and amounts from supported invoices. It does not decide tax treatment.', note: 'Optional, in internal testing' },
  { title: 'You check and approve', text: 'The original and the extracted values sit side by side. Correct anything that is off, then approve it yourself.', note: 'Always a person' },
  { title: 'It is filed where it belongs', text: 'The original and the reviewed result stay together under the client, year and month.', note: 'In internal testing' }
];

const fields = [['Supplier', 'Sample Supplies Pvt Ltd'], ['Invoice no.', 'INV-0417'], ['Date', '14 Oct 2026'], ['Total', '₹49,560.00']];

function StepVisual({ step }: { step: number }) {
  const [ref, seen] = useSeen<HTMLDivElement>(0.4);
  const [approved, setApproved] = useState(false);

  return (
    <div className="ox-visual" ref={ref}>
      {step === 0 && (
        <div className="ox-chat">
          <p><Typed start={seen} speed={22} text="Hi! Please share this month’s purchase invoices when you’re ready. A photo is fine." /></p>
          <p className="ox-reply"><Icon name="file" size={18} /> INV-0417.jpg</p>
          <small><Icon name="folder" size={14} /> Linked to Sample Traders</small>
        </div>
      )}
      {step === 1 && (
        <dl className="ox-fields ox-scan">
          {fields.map(([label, value], i) => (
            <div key={label}><dt>{label}</dt><dd><Typed start={seen} delay={200 + i * 520} text={value} /></dd></div>
          ))}
        </dl>
      )}
      {step === 2 && (
        <div className="ox-review">
          <div><h4>Original</h4><p>Sample Supplies</p><p>14 Oct 2026</p><p>₹49,560.00</p></div>
          <div><h4>Extracted</h4><p>Sample Supplies</p><p>14 Oct 2026</p><p>₹49,560.00</p></div>
          <button type="button" className={approved ? 'is-done' : ''} onClick={() => setApproved((value) => !value)}>
            <Icon name={approved ? 'check' : 'eye'} size={17} /> {approved ? 'Approved by you' : 'Approve sample'}
          </button>
        </div>
      )}
      {step === 3 && (
        <ul className={`ox-tree${seen ? ' is-in' : ''}`}>
          {[['users', 'Sample Traders'], ['calendar', '2026'], ['calendar', 'October'], ['folder', 'Raw: INV-0417.jpg'], ['folder', 'Reviewed: checked details']].map(([icon, label], i) => (
            <li key={label} style={{ marginLeft: `${Math.min(i, 3) * 22}px`, transitionDelay: `${i * 160}ms` }}>
              <Icon name={icon as 'users' | 'calendar' | 'folder'} size={17} /> {label}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function Workflow() {
  const [active, setActive] = useState(0);
  const listRef = useRef<HTMLOListElement>(null);

  useEffect(() => {
    const items = [...(listRef.current?.children ?? [])];
    const observer = new IntersectionObserver(
      (entries) => entries.forEach((entry) => { if (entry.isIntersecting) setActive(items.indexOf(entry.target)); }),
      { rootMargin: '-45% 0px -45% 0px' }
    );
    items.forEach((item) => observer.observe(item));
    return () => observer.disconnect();
  }, []);

  return (
    <section className="ox-section" id="how-it-works">
      <div className="ox-wrap">
        <header className="ox-intro">
          <Heading>From a client’s message to a file you’ve approved.</Heading>
          <p>Four steps you can see. Scroll through one invoice.</p>
        </header>
        <div className="ox-flow">
          <ol ref={listRef}>
            {steps.map((step, i) => (
              <li key={step.title} className={active === i ? 'is-active' : ''}>
                <span className="ox-num">{i + 1}</span>
                <h3>{step.title}</h3>
                <p>{step.text}</p>
                <span className="ox-tag">{step.note}</span>
                <div className="ox-inline-visual"><StepVisual step={i} /></div>
              </li>
            ))}
          </ol>
          <div className="ox-sticky">
            <div className="ox-turn" key={active}><StepVisual step={active} /></div>
            <p className="ox-sample">Sample client and figures. Fictional.</p>
          </div>
        </div>
      </div>
    </section>
  );
}
