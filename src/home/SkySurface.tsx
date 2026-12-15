import React from 'react';
import { SkyBackdrop } from './SkyBackdrop';
import './home.css';

/**
 * The site-wide sky: the same drifting clouds (day), stars (night), wind lines
 * and light-blue gradient that the landing page uses, applied to every public
 * page through one component. The landing keeps its own instance inside
 * `.ox-home`, so its rendering is unchanged.
 *
 * The signed-in client portal deliberately keeps its own opaque app shell.
 */
export function SkySurface({ children }: { children: React.ReactNode }) {
  return (
    <div className="ox-sky-surface">
      <SkyBackdrop />
      {children}
    </div>
  );
}
