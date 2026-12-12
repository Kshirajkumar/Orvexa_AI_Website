import React, { createContext, useContext, useEffect, useState } from 'react';

const MotionContext = createContext<{ enabled: boolean; toggleEnabled: () => void } | null>(null);

export function MotionProvider({ children }: { children: React.ReactNode }) {
  const [systemReduced, setSystemReduced] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [override, setOverride] = useState<boolean | null>(() => {
    try {
      const saved = localStorage.getItem('taxflow_website_motion');
      if (saved === 'on') return true;
      if (saved === 'off') return false;
    } catch {
      // Fall back to the system preference when browser storage is unavailable.
    }
    return null;
  });
  const enabled = override ?? !systemReduced;

  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (event: MediaQueryListEvent) => setSystemReduced(event.matches);
    preference.addEventListener('change', onChange);
    return () => preference.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    document.documentElement.dataset.motion = enabled ? 'enabled' : 'disabled';
  }, [enabled]);

  const toggleEnabled = () => {
    setOverride((current) => {
      const next = !(current ?? enabled);
      try {
        localStorage.setItem('taxflow_website_motion', next ? 'on' : 'off');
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
