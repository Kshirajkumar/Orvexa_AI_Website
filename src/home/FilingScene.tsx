import React, { useEffect, useRef, useState } from 'react';
import { Icon } from '../ui';
import { useMotionPreference } from '../motion';

// loose: [x, y, z, rotateX, rotateY, rotateZ] in em / degrees
const papers = [
  { title: 'Bank statement', from: 'October 2026', amount: '₹3,18,240', loose: [-17, -10, -3, 18, 28, -16] },
  { title: 'Purchase bill', from: 'Sample Paper Co', amount: '₹12,980', loose: [15, -13, -8, -14, -30, 14] },
  { title: 'Receipt', from: 'Sample Couriers', amount: '₹1,416', loose: [-14, 11, 4, -20, 22, 12] },
  { title: 'Notice', from: 'For review', amount: 'Ref. 0192', loose: [16, 10, -2, 16, -24, -12] },
  { title: 'Sales invoice', from: 'Sample Traders', amount: '₹86,140', loose: [1, -3, -14, 8, 34, 8] },
  { title: 'Tax invoice', from: 'Sample Supplies', amount: '₹49,560', loose: [-1, 1, 8, -8, -18, -6] }
];

/** Loose client paperwork in mid-air that files itself into one reviewed stack. */
export function FilingScene() {
  const { enabled } = useMotionPreference();
  const [filed, setFiled] = useState(!enabled);
  const [held, setHeld] = useState(false);
  const stageRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!enabled || held) return;
    const timer = window.setTimeout(() => {
      if (!document.hidden) setFiled((value) => !value);
    }, filed ? 4600 : 2800);
    return () => window.clearTimeout(timer);
  }, [enabled, held, filed]);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage || !enabled || !window.matchMedia('(pointer: fine)').matches) return;
    const onMove = (event: PointerEvent) => {
      stage.style.setProperty('--tilt-y', `${(event.clientX / window.innerWidth - 0.5) * 16}deg`);
      stage.style.setProperty('--tilt-x', `${(0.5 - event.clientY / window.innerHeight) * 10}deg`);
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, [enabled]);

  const choose = (value: boolean) => { setHeld(true); setFiled(value); };

  return (
    <figure className={`ox-scene${filed ? ' is-filed' : ''}`}>
      <div className="ox-viewport" role="img" aria-label="Illustration: six sample documents file themselves into one client folder and are marked reviewed.">
        <div className="ox-stage" ref={stageRef} aria-hidden="true">
          <div className="ox-pile">
            <div className="ox-folder"><span>Sample Traders / 2026 / October</span></div>
            {papers.map((paper, i) => {
              const [x, y, z, rx, ry, rz] = paper.loose;
              return (
                <div
                  className="ox-paper"
                  key={paper.title}
                  style={{
                    '--i': i,
                    '--loose': `translate3d(${x}em, ${y}em, ${z}em) rotateX(${rx}deg) rotateY(${ry}deg) rotateZ(${rz}deg)`
                  } as React.CSSProperties}
                >
                  <div className="ox-sheet">
                    <strong>{paper.title}</strong>
                    <span>{paper.from}</span>
                    <i /><i /><i />
                    <b>{paper.amount}</b>
                    {i === papers.length - 1 && <em className="ox-stamp"><Icon name="check" size={14} /> Reviewed</em>}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
      <figcaption>
        <div className="ox-switch" role="group" aria-label="Show the documents">
          <button type="button" aria-pressed={!filed} onClick={() => choose(false)}>As they arrive</button>
          <button type="button" aria-pressed={filed} onClick={() => choose(true)}>Filed and reviewed</button>
        </div>
        <span>Illustration with fictional sample data</span>
      </figcaption>
    </figure>
  );
}
