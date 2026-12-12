import { useEffect, useRef } from 'react';
import { useMotionPreference } from '../motion';

/** Whole-page backdrop: thin wind lines everywhere, soft clouds by day, small stars by night. */
export function SkyBackdrop() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { enabled } = useMotionPreference();

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d');
    if (!canvas || !context) return;

    // A fixed pseudo-random sequence keeps the sky identical between visits and resizes.
    const noise = (n: number) => { const v = Math.sin(n * 127.1) * 43758.5453; return v - Math.floor(v); };
    const stars = Array.from({ length: 90 }, (_, i) => ({ x: noise(i + 1), y: noise(i + 101), r: 0.4 + noise(i + 201) * 1.1 }));
    const clouds = Array.from({ length: 5 }, (_, i) => ({ x: noise(i + 7), y: 0.08 + noise(i + 17) * 0.75, s: 0.7 + noise(i + 27) * 0.8 }));
    const puffs = [[-120, 12, 70], [-50, -16, 92], [40, -4, 104], [125, 14, 74]];

    let width = 0;
    let height = 0;
    let frame = 0;
    let last = 0;

    const draw = (time: number) => {
      const dark = document.documentElement.dataset.theme === 'dark';
      const scroll = window.scrollY;
      context.clearRect(0, 0, width, height);

      if (dark) {
        context.fillStyle = '#bfe0ff';
        stars.forEach((star, i) => {
          context.globalAlpha = 0.28 + 0.3 * Math.sin(time / 1300 + i);
          context.beginPath();
          context.arc(star.x * width, (((star.y * height - scroll * 0.05) % height) + height) % height, star.r, 0, Math.PI * 2);
          context.fill();
        });
      } else {
        context.globalAlpha = 0.85;
        clouds.forEach((cloud) => {
          const span = width + 600;
          const x = ((cloud.x * span + time * 0.006 * cloud.s) % span) - 300;
          const y = (((cloud.y * height - scroll * 0.08 * cloud.s) % (height + 300)) + height + 300) % (height + 300) - 150;
          puffs.forEach(([dx, dy, r]) => {
            const px = x + dx * cloud.s;
            const py = y + dy * cloud.s;
            const glow = context.createRadialGradient(px, py, 0, px, py, r * cloud.s);
            glow.addColorStop(0, 'rgba(255,255,255,.8)');
            glow.addColorStop(1, 'rgba(255,255,255,0)');
            context.fillStyle = glow;
            context.fillRect(px - r * cloud.s, py - r * cloud.s, r * cloud.s * 2, r * cloud.s * 2);
          });
        });
      }

      context.globalAlpha = 1;
      context.lineWidth = 1;
      for (let line = 0; line < 9; line++) {
        const base = ((line + 0.5) / 9) * height;
        context.strokeStyle = dark ? 'rgba(143,203,255,.13)' : 'rgba(10,99,201,.13)';
        context.beginPath();
        for (let x = -20; x <= width + 20; x += 16) {
          const y = base
            + Math.sin(x * 0.0042 + time * 0.00022 + line * 0.9 + scroll * 0.0016) * 34
            + Math.sin(x * 0.0017 - time * 0.00013 + line * 2.3) * 46;
          context[x < 0 ? 'moveTo' : 'lineTo'](x, y);
        }
        context.stroke();
      }
    };

    const loop = (time: number) => {
      frame = requestAnimationFrame(loop);
      // 30fps is plenty for slow drift and halves the work.
      if (time - last < 32 || document.hidden) return;
      last = time;
      draw(time);
    };
    const redraw = () => { if (!enabled) draw(0); };
    const resize = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      draw(last);
    };
    const themeObserver = new MutationObserver(redraw);

    resize();
    window.addEventListener('resize', resize);
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    if (enabled) frame = requestAnimationFrame(loop);
    return () => {
      window.removeEventListener('resize', resize);
      themeObserver.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [enabled]);

  return <canvas ref={canvasRef} className="ox-sky" aria-hidden="true" />;
}
