import { useEffect, useRef } from 'react';
import { useMotionPreference } from '../motion';

type Kind = 'page' | 'tick' | 'rupee' | 'plane' | 'hex';

/** Each shape keeps its own place around the pointer and its own spring, so they never move as one block.
 *  Initial angles are evenly spaced (72° apart) so the group starts as a ring, not a cluster on one side. */
const companions: { kind: Kind; angle: number; radius: number; size: number; stiffness: number }[] = [
  { kind: 'page', angle: -1.35, radius: 46, size: 34, stiffness: 0.11 },
  { kind: 'tick', angle: -0.09, radius: 38, size: 30, stiffness: 0.15 },
  { kind: 'rupee', angle: 1.17, radius: 54, size: 32, stiffness: 0.085 },
  { kind: 'plane', angle: 2.43, radius: 30, size: 31, stiffness: 0.13 },
  { kind: 'hex', angle: 3.69, radius: 62, size: 20, stiffness: 0.065 }
];

function drawShape(c: CanvasRenderingContext2D, kind: Kind, s: number, fill: string, stroke: string) {
  const h = s / 2;
  c.fillStyle = fill;
  c.strokeStyle = stroke;
  c.lineWidth = 1.8;
  c.lineJoin = 'round';
  c.lineCap = 'round';
  c.beginPath();

  if (kind === 'page') {
    c.moveTo(-h * 0.75, -h); c.lineTo(h * 0.25, -h); c.lineTo(h * 0.75, -h * 0.5);
    c.lineTo(h * 0.75, h); c.lineTo(-h * 0.75, h); c.closePath();
    c.fill(); c.stroke();
    c.beginPath();
    c.moveTo(h * 0.25, -h); c.lineTo(h * 0.25, -h * 0.5); c.lineTo(h * 0.75, -h * 0.5);
    for (const y of [-0.05, 0.3, 0.65]) { c.moveTo(-h * 0.4, h * y); c.lineTo(h * (y > 0.5 ? 0.1 : 0.4), h * y); }
    c.stroke();
  } else if (kind === 'tick') {
    c.roundRect(-h, -h, s, s, s * 0.34);
    c.fill(); c.stroke();
    c.beginPath();
    c.lineWidth = 2.6;
    c.moveTo(-h * 0.45, 0); c.lineTo(-h * 0.1, h * 0.35); c.lineTo(h * 0.5, -h * 0.35);
    c.stroke();
  } else if (kind === 'rupee') {
    c.arc(0, 0, h, 0, Math.PI * 2);
    c.fill(); c.stroke();
    c.fillStyle = stroke;
    c.font = `600 ${s * 0.6}px 'Public Sans', sans-serif`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('₹', 0, s * 0.04);
  } else if (kind === 'plane') {
    c.moveTo(h, -h); c.lineTo(-h, -h * 0.15); c.lineTo(-h * 0.1, h * 0.1); c.lineTo(h * 0.15, h); c.closePath();
    c.fill(); c.stroke();
    c.beginPath(); c.moveTo(h, -h); c.lineTo(-h * 0.1, h * 0.1); c.stroke();
  } else {
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI / 3) * i;
      c[i ? 'lineTo' : 'moveTo'](Math.cos(a) * h, Math.sin(a) * h);
    }
    c.closePath();
    c.fill(); c.stroke();
  }
}

export function CursorCompanions() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { enabled } = useMotionPreference();

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d');
    if (!canvas || !context || !enabled || !window.matchMedia('(pointer: fine)').matches) return;

    // Each companion orbits the pointer on a circle. Every few seconds the
    // slots reshuffle: angles are dealt around the full 360° in random order
    // (with jitter) and radii come from a shuffled pool, so every shape is
    // always at a different distance. Angle/radius ease toward their targets
    // below, so reshuffles glide instead of jumping.
    const RADIUS_POOL = [30, 38, 46, 54, 62];
    const bodies = companions.map((item) => ({
      ...item, x: 0, y: 0, vx: 0, vy: 0,
      angle: item.angle, radius: item.radius,
      targetAngle: item.angle, targetRadius: item.radius
    }));
    let nextShuffleAt = 2400 + Math.random() * 1600;
    const reshuffle = (time: number) => {
      const order = bodies.map((_, i) => i);
      for (let i = order.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [order[i], order[j]] = [order[j], order[i]];
      }
      const radii = [...RADIUS_POOL];
      for (let i = radii.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [radii[i], radii[j]] = [radii[j], radii[i]];
      }
      const slotOffset = Math.random() * Math.PI * 2;
      const step = (Math.PI * 2) / bodies.length;
      bodies.forEach((body, i) => {
        body.targetAngle = slotOffset + order[i] * step + (Math.random() - 0.5) * 0.7;
        body.targetRadius = radii[i % radii.length];
      });
      nextShuffleAt = time + 1800 + Math.random() * 1200;
    };
    let width = 0;
    let height = 0;
    let frame = 0;
    let pointerX = 0;
    let pointerY = 0;
    let present = false;
    let opacity = 0;

    const resize = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
    };

    const draw = (time: number) => {
      const dark = document.documentElement.dataset.theme === 'dark';
      const stroke = dark ? '#8fcbff' : '#0a63c9';
      const fill = dark ? 'rgba(10, 34, 58, .82)' : 'rgba(255, 255, 255, .9)';
      opacity += ((present ? 1 : 0) - opacity) * 0.08;
      context.clearRect(0, 0, width, height);

      if (time >= nextShuffleAt) reshuffle(time);
      bodies.forEach((body, index) => {
        // Ease toward the shuffled slot (shortest way around the circle).
        const delta = body.targetAngle - body.angle;
        body.angle += Math.atan2(Math.sin(delta), Math.cos(delta)) * 0.05;
        body.radius += (body.targetRadius - body.radius) * 0.05;
        const angle = body.angle + Math.sin(time / 1400 + index * 1.9) * 0.05;
        const radius = body.radius + Math.sin(time / 900 + index * 2.4) * 2;
        const tx = pointerX + Math.cos(angle) * radius;
        const ty = pointerY + Math.sin(angle) * radius;
        // Snappy follow so the ring hugs the pointer instead of trailing. At a
        // walking-pace mouse speed these correct within a frame or two, which
        // keeps the shapes distributed evenly around the cursor.
        body.vx = (body.vx + (tx - body.x) * body.stiffness * 0.55) * 0.72;
        body.vy = (body.vy + (ty - body.y) * body.stiffness * 0.55) * 0.72;
        body.x += body.vx;
        body.y += body.vy;

        context.save();
        context.globalAlpha = opacity * (body.kind === 'hex' ? 0.6 : 0.85);
        context.translate(body.x, body.y);
        context.rotate(Math.max(-0.6, Math.min(0.6, body.vx * 0.045)) + Math.sin(time / 1100 + index) * 0.16);
        drawShape(context, body.kind, body.size, fill, stroke);
        context.restore();
      });

      if (present || opacity > 0.01) frame = requestAnimationFrame(draw);
      else { context.clearRect(0, 0, width, height); frame = 0; }
    };

    // Set when the native context menu (right-click) takes over: while that
    // menu is open the browser stops delivering pointermove events, so the
    // shapes would otherwise stay frozen at the right-click spot while the
    // real cursor travels elsewhere — appearing stuck/stray next to it.
    let hiddenByContextMenu = false;

    const syncPointer = (clientX: number, clientY: number, target: EventTarget | null) => {
      // Stay out of the way while someone is typing in a field.
      // Also stay out of the invoice journey panel: orbiting shapes would
      // cover its tabs and buttons while the visitor is stepping through.
      const overField = target instanceof Element && target.closest('input, select, textarea, .ox-wf');
      // On first appearance (and when returning from the context menu), place
      // every shape at its own slot on the ring around the real cursor so the
      // group reads as a circle there immediately instead of flying across
      // the screen from wherever it was left behind.
      if (hiddenByContextMenu || (!present && opacity < 0.05)) {
        bodies.forEach((body) => {
          body.x = clientX + Math.cos(body.angle) * body.radius;
          body.y = clientY + Math.sin(body.angle) * body.radius;
          body.vx = 0;
          body.vy = 0;
        });
      }
      hiddenByContextMenu = false;
      present = !overField;
      pointerX = clientX;
      pointerY = clientY;
      if (!frame) frame = requestAnimationFrame(draw);
    };

    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return;
      syncPointer(event.clientX, event.clientY, event.target);
    };

    // A click carries the cursor's exact position even when no pointermove
    // fired for the travel — notably the click anywhere that dismisses the
    // right-click menu. Syncing here re-anchors the shapes to the real
    // cursor instead of the stale pre-menu spot.
    const onDown = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return;
      syncPointer(event.clientX, event.clientY, event.target);
    };

    const onContextMenu = () => {
      hiddenByContextMenu = true;
      present = false;
    };
    const onLeave = () => { present = false; };

    resize();
    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerdown', onDown, { passive: true });
    window.addEventListener('contextmenu', onContextMenu);
    window.addEventListener('blur', onLeave);
    document.documentElement.addEventListener('pointerleave', onLeave);
    return () => {
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('contextmenu', onContextMenu);
      window.removeEventListener('blur', onLeave);
      document.documentElement.removeEventListener('pointerleave', onLeave);
      cancelAnimationFrame(frame);
      context.clearRect(0, 0, width, height);
    };
  }, [enabled]);

  return <canvas ref={canvasRef} className="cursor-dot-field" aria-hidden="true" />;
}
