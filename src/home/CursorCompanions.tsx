import { useEffect, useRef } from 'react';
import { useMotionPreference } from '../motion';

type Kind = 'page' | 'tick' | 'rupee' | 'plane' | 'hex';

/** Each shape keeps its own place around the pointer and its own spring, so they never move as one block. */
const companions: { kind: Kind; angle: number; radius: number; size: number; stiffness: number }[] = [
  { kind: 'page', angle: -2.5, radius: 66, size: 34, stiffness: 0.11 },
  { kind: 'tick', angle: -0.7, radius: 58, size: 30, stiffness: 0.15 },
  { kind: 'rupee', angle: 0.75, radius: 74, size: 32, stiffness: 0.085 },
  { kind: 'plane', angle: 2.15, radius: 62, size: 31, stiffness: 0.13 },
  { kind: 'hex', angle: 3.55, radius: 88, size: 20, stiffness: 0.065 }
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

    const bodies = companions.map((item) => ({ ...item, x: 0, y: 0, vx: 0, vy: 0 }));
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

      bodies.forEach((body, index) => {
        const angle = body.angle + Math.sin(time / 1400 + index * 1.9) * 0.28;
        const radius = body.radius + Math.sin(time / 900 + index * 2.4) * 7;
        const tx = pointerX + Math.cos(angle) * radius;
        const ty = pointerY + Math.sin(angle) * radius;
        body.vx = (body.vx + (tx - body.x) * body.stiffness * 0.2) * 0.8;
        body.vy = (body.vy + (ty - body.y) * body.stiffness * 0.2) * 0.8;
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

    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return;
      // Stay out of the way while someone is typing in a field.
      const overField = event.target instanceof Element && event.target.closest('input, select, textarea');
      if (!present && opacity < 0.05) bodies.forEach((body) => { body.x = event.clientX; body.y = event.clientY; });
      present = !overField;
      pointerX = event.clientX;
      pointerY = event.clientY;
      if (!frame) frame = requestAnimationFrame(draw);
    };
    const onLeave = () => { present = false; };

    resize();
    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', onMove, { passive: true });
    document.documentElement.addEventListener('pointerleave', onLeave);
    return () => {
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onMove);
      document.documentElement.removeEventListener('pointerleave', onLeave);
      cancelAnimationFrame(frame);
      context.clearRect(0, 0, width, height);
    };
  }, [enabled]);

  return <canvas ref={canvasRef} className="cursor-dot-field" aria-hidden="true" />;
}
