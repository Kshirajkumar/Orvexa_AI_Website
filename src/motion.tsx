import React, { createContext, useContext, useEffect, useState } from 'react';

const MotionContext = createContext<{ enabled: boolean; toggleEnabled: () => void } | null>(null);

export function MotionProvider({ children }: { children: React.ReactNode }) {
  const [override, setOverride] = useState<boolean | null>(() => {
    try {
      const saved = localStorage.getItem('orvexa_website_motion') ?? localStorage.getItem('taxflow_website_motion');
      if (saved === 'on') return true;
      if (saved === 'off') return false;
    } catch {
      // Animations simply stay on for this page view.
    }
    return null;
  });
  // Default ON for every visitor: first visit, refresh, any page. Animations
  // are off only when this person explicitly switched them off with the
  // header Motion toggle (that choice is saved above and remembered).
  const enabled = override ?? true;

  useEffect(() => {
    document.documentElement.dataset.motion = enabled ? 'enabled' : 'disabled';
  }, [enabled]);

  const toggleEnabled = () => {
    setOverride((current) => {
      const next = !(current ?? enabled);
      try {
        localStorage.setItem('orvexa_website_motion', next ? 'on' : 'off');
      } catch {
        // The current preference still applies for this page view.
      }
      return next;
    });
  };

  return <MotionContext.Provider value={{ enabled, toggleEnabled }}>{children}</MotionContext.Provider>;
}

export function useMotionPreference() {
  const motion = useContext(MotionContext);
  if (motion === null) throw new Error('MotionProvider is required.');
  return motion;
}

/**
 * The mini motion switch rendered in the header of every page.
 * ON  -> every animation on the site runs, cursor companions included.
 * OFF -> html[data-motion="disabled"] freezes animation/transitions site-wide
 *        and every canvas/scene renders its final, complete state.
 * Animations are ON by default for every new visitor. The choice persists
 * in localStorage only after the visitor flips this switch themselves.
 */
export function MotionToggle({ className = '' }: { className?: string }) {
  const { enabled, toggleEnabled } = useMotionPreference();
  return (
    <button
      type="button"
      role="switch"
      aria-checked={enabled}
      aria-label={enabled ? 'Animations on. Turn animations off' : 'Animations off. Turn animations on'}
      title={enabled ? 'Animations on — click to turn off' : 'Animations off — click to turn on'}
      className={`motion-switch ${className}`.trim()}
      onClick={toggleEnabled}
    >
      <span className="motion-switch-label" aria-hidden="true">Motion</span>
      <span className="motion-switch-track" aria-hidden="true">
        <span className="motion-switch-thumb">
          <span className="motion-switch-orbit" />
        </span>
      </span>
    </button>
  );
}
