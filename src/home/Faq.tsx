import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Heading, useSeen } from './text';

type FaqItem = {
  question: string;
  category: string;
  answer: React.ReactNode;
  /** Plain-text version of the answer, used only for search matching. */
  searchText: string;
};

/* Copy is kept word-for-word from the previous section. The honest
   "not yet" answers are the point of this section — only the
   presentation changes. */
const FAQS: FaqItem[] = [
  {
    question: 'Is Orvexa available now?',
    category: 'Availability',
    answer: 'Not for public use yet. The desktop product is a working demo in internal testing. Security and quality work comes before any wider beta.',
    searchText: 'Not for public use yet. The desktop product is a working demo in internal testing. Security and quality work comes before any wider beta.'
  },
  {
    question: 'Does it file returns with a government portal?',
    category: 'Filing',
    answer: 'No. Government filing is not live. It is a future plan that depends on authorised channels and your explicit approval.',
    searchText: 'No. Government filing is not live. It is a future plan that depends on authorised channels and your explicit approval.'
  },
  {
    question: 'Does AI make tax decisions or calculate the return?',
    category: 'AI and control',
    answer: 'No. AI-assisted document reading is kept separate from tax calculation, which needs validated rules and review.',
    searchText: 'No. AI-assisted document reading is kept separate from tax calculation, which needs validated rules and review.'
  },
  {
    question: 'Can I turn AI document reading off?',
    category: 'AI and control',
    answer: <>Yes — AI reading is optional and off unless you switch it on for a document. Read the <a href="/privacy">privacy notice</a> before using real client documents; never upload client documents to this website or the waitlist.</>,
    searchText: 'Yes — AI reading is optional and off unless you switch it on for a document. Read the privacy notice before using real client documents; never upload client documents to this website or the waitlist.'
  },
  {
    question: 'How do clients send documents?',
    category: 'Documents',
    answer: 'Through your invite-only client portal — a link you share, no app install for the client. Ordinary chat runs on Telegram in internal testing; WhatsApp is planned, not available yet.',
    searchText: 'Through your invite-only client portal — a link you share, no app install for the client. Ordinary chat runs on Telegram in internal testing; WhatsApp is planned, not available yet.'
  },
  {
    question: 'Which countries are supported?',
    category: 'Availability',
    answer: 'India comes first. Other countries are on the roadmap and have no filing coverage today.',
    searchText: 'India comes first. Other countries are on the roadmap and have no filing coverage today.'
  },
  {
    question: 'What will it cost?',
    category: 'Pricing and access',
    answer: 'Pricing is not set yet and joining the waitlist is free — no card, ever, to join. Pilot pricing will be shared with waitlist firms before the private beta opens, so there are no surprises.',
    searchText: 'Pricing is not set yet and joining the waitlist is free — no card, ever, to join. Pilot pricing will be shared with waitlist firms before the private beta opens, so there are no surprises.'
  },
  {
    question: 'Can I get my data out in Excel or Tally?',
    category: 'Your data',
    answer: 'Not yet in the demo — reviewed output stays linked to its source document for checking. Validated exports are on the roadmap; tell us on the waitlist form if Excel or Tally export is a must-have for you.',
    searchText: 'Not yet in the demo — reviewed output stays linked to its source document for checking. Validated exports are on the roadmap; tell us on the waitlist form if Excel or Tally export is a must-have for you.'
  },
  {
    question: 'Which platforms and operating systems does Orvexa support?',
    category: 'Pricing and access',
    answer: 'The desktop app is built for Windows today; Mac support is not announced. Internal testing is supported over email in Indian Standard Time — there is no phone support yet.',
    searchText: 'The desktop app is built for Windows today; Mac support is not announced. Internal testing is supported over email in Indian Standard Time — there is no phone support yet.'
  },
  {
    question: 'Who owns my clients’ documents? Can I leave?',
    category: 'Your data',
    answer: 'Your clients’ documents remain yours. The design keeps originals linked to reviewed results inside your firm’s workspace, and deletion/export on exit is a beta requirement being built toward — it is not available in the demo yet.',
    searchText: 'Your clients’ documents remain yours. The design keeps originals linked to reviewed results inside your firm’s workspace, and deletion/export on exit is a beta requirement being built toward — it is not available in the demo yet.'
  },
  {
    question: 'What does joining the waitlist do?',
    category: 'Pricing and access',
    answer: 'We record the details you give and your consent so we can invite a small first cohort of firms to the private beta. Joining is free and does not guarantee a beta place.',
    searchText: 'We record the details you give and your consent so we can invite a small first cohort of firms to the private beta. Joining is free and does not guarantee a beta place.'
  },
  {
    question: 'Is Orvexa independently security certified?',
    category: 'Security',
    answer: 'No certification is claimed, and production security hardening is still to come. Until then, use only the fictional demo data — never real client documents on this website.',
    searchText: 'No certification is claimed, and production security hardening is still to come. Until then, use only the fictional demo data — never real client documents on this website.'
  }
];

function slugFor(question: string) {
  return question
    .toLowerCase()
    .replace(/[’‘]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

function FaqRow({
  item,
  index,
  open,
  buttonRef,
  onToggle,
  onKeyDown
}: {
  item: FaqItem;
  index: number;
  open: boolean;
  buttonRef: (node: HTMLButtonElement | null) => void;
  onToggle: () => void;
  onKeyDown: (event: React.KeyboardEvent) => void;
}) {
  const slug = slugFor(item.question);
  const buttonId = `faq-button-${slug}`;
  const panelId = `faq-panel-${slug}`;
  return (
    <div
      id={slug}
      className={open ? 'ox-faq-item is-open' : 'ox-faq-item'}
      style={{ '--i': Math.min(index, 8) } as React.CSSProperties}
    >
      <h3 className="ox-faq-heading">
        <button
          ref={buttonRef}
          type="button"
          id={buttonId}
          className="ox-faq-trigger"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={onToggle}
          onKeyDown={onKeyDown}
        >
          <span className="ox-faq-trigger-text">
            <span className="ox-faq-question">{item.question}</span>
            <span className="ox-faq-category">{item.category}</span>
          </span>
          <span className="ox-faq-icon" aria-hidden="true">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="m6 9 6 6 6-6" />
            </svg>
          </span>
        </button>
      </h3>
      <div className="ox-faq-panel-wrap">
        <div
          id={panelId}
          role="region"
          aria-labelledby={buttonId}
          className="ox-faq-panel"
        >
          <div className="ox-faq-answer">
            <p>{item.answer}</p>
          </div>
        </div>
      </div>
    </div>
  );
}

export function Faq() {
  const [sectionRef, seen] = useSeen<HTMLDivElement>(0.12);
  const [openSlug, setOpenSlug] = useState<string | null>(() => slugFor(FAQS[0].question));
  const [query, setQuery] = useState('');
  const buttonRefs = useRef(new Map<string, HTMLButtonElement>());

  const trimmed = query.trim().toLocaleLowerCase('en-IN');
  const visible = useMemo(() => {
    if (!trimmed) return FAQS;
    return FAQS.filter((item) =>
      `${item.question} ${item.category} ${item.searchText}`.toLocaleLowerCase('en-IN').includes(trimmed)
    );
  }, [trimmed]);

  // While searching, keep exactly one matching answer open (the first
  // match) so results are readable without extra clicks.
  useEffect(() => {
    if (!trimmed) return;
    const first = visible[0] ? slugFor(visible[0].question) : null;
    setOpenSlug((current) => {
      if (current && visible.some((item) => slugFor(item.question) === current)) return current;
      return first;
    });
  }, [trimmed, visible]);

  // Deep links: /#faq opens the first answer; /#<question-slug> handled
  // by the item ids below via hashchange (e.g. /#is-orvexa-available-now).
  useEffect(() => {
    const applyHash = () => {
      const hash = window.location.hash.slice(1);
      if (!hash) return;
      const match = FAQS.find((item) => slugFor(item.question) === hash);
      if (match) setOpenSlug(slugFor(match.question));
    };
    applyHash();
    window.addEventListener('hashchange', applyHash);
    return () => window.removeEventListener('hashchange', applyHash);
  }, []);

  const toggle = (slug: string) => {
    setOpenSlug((current) => (current === slug ? null : slug));
  };

  // APG accordion keyboard pattern: Up/Down move between headers,
  // Home/End jump to first/last. Enter/Space activate via the button.
  const onKeyDown = (event: React.KeyboardEvent, slug: string) => {
    const slugs = visible.map((item) => slugFor(item.question));
    const index = slugs.indexOf(slug);
    if (index < 0) return;
    let target: number | null = null;
    if (event.key === 'ArrowDown') target = (index + 1) % slugs.length;
    else if (event.key === 'ArrowUp') target = (index - 1 + slugs.length) % slugs.length;
    else if (event.key === 'Home') target = 0;
    else if (event.key === 'End') target = slugs.length - 1;
    if (target === null) return;
    event.preventDefault();
    buttonRefs.current.get(slugs[target])?.focus();
  };

  const searching = trimmed.length > 0;
  const openIndex = visible.findIndex((item) => slugFor(item.question) === openSlug);

  return (
    <section className="ox-section ox-faq-section" id="faq" aria-labelledby="faq-title">
      <div className="ox-wrap ox-faq-layout">
        <div className="ox-faq-rail">
          <header className="ox-intro ox-faq-intro">
            <Heading id="faq-title">Straight answers</Heading>
            <p>
              Twelve questions firms ask before trusting new software with client work.
              Where the answer is “not yet”, it says so plainly — no roadmap dressed up as a feature.
            </p>
          </header>

          <div className="ox-faq-search">
            <label htmlFor="faq-search">Search answers</label>
            <div className="ox-faq-search-field">
              <svg className="ox-faq-search-icon" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
                <circle cx="11" cy="11" r="7" />
                <path d="m20 20-3.5-3.5" />
              </svg>
              <input
                id="faq-search"
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Try “pricing”, “Excel”, “Windows”…"
                autoComplete="off"
                aria-describedby="faq-status"
              />
              {searching && (
                <button
                  type="button"
                  className="ox-faq-clear"
                  onClick={() => setQuery('')}
                  aria-label="Clear search"
                >
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
                    <path d="M18 6 6 18M6 6l12 12" />
                  </svg>
                </button>
              )}
            </div>
            <p id="faq-status" className="ox-faq-status" role="status" aria-live="polite">
              {searching
                ? visible.length === 0
                  ? 'No answers match your search.'
                  : `${visible.length} of ${FAQS.length} answers match`
                : `${FAQS.length} answers · one open at a time`}
            </p>
          </div>

          <div className="ox-faq-help">
            <h3>Still deciding?</h3>
            <p>
              Read the <a href="/privacy">privacy notice</a> before uploading real client documents,
              or <a href="/waitlist">join the waitlist</a>: it is free, requires no card, and spots are offered in small batches.
            </p>
          </div>
        </div>

        <div ref={sectionRef} className={seen ? 'ox-faq-list is-in' : 'ox-faq-list'}>
          {visible.length === 0 ? (
            <div className="ox-faq-empty">
              <h3>Nothing matches “{query.trim()}”</h3>
              <p>Try a shorter word — “cost”, “AI” or “data” — or clear the search to see all twelve answers.</p>
              <button type="button" className="ox-button ox-quiet ox-small" onClick={() => setQuery('')}>
                Show all answers
              </button>
            </div>
          ) : (
            <>
              <p className="ox-faq-progress" aria-hidden="true">
                {searching && openIndex >= 0
                  ? `Answer ${openIndex + 1} of ${visible.length} shown`
                  : searching
                    ? `${visible.length} matching answers`
                    : 'Select a question to read its answer'}
              </p>
              {visible.map((item, index) => {
                const slug = slugFor(item.question);
                return (
                  <FaqRow
                    key={slug}
                    item={item}
                    index={index}
                    open={openSlug === slug}
                    buttonRef={(node) => {
                      if (node) buttonRefs.current.set(slug, node);
                      else buttonRefs.current.delete(slug);
                    }}
                    onToggle={() => toggle(slug)}
                    onKeyDown={(event) => onKeyDown(event, slug)}
                  />
                );
              })}
            </>
          )}
        </div>
      </div>
    </section>
  );
}
