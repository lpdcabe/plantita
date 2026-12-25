import { useEffect, useRef, useState } from 'react';
import { Snowflake } from 'lucide-react';

import { snowPhysics } from './snowPhysics.js';

export default function GardenSnow() {
  const bankButton = useRef(null);
  const canvas = useRef(null);
  const [enabled, setEnabled] = useState(() => localStorage.getItem('sprout-snow') !== 'off');

  useEffect(() => {
    if (!enabled) return;
    const surface = canvas.current;
    const snow = snowPhysics(bankButton.current, bankButton.current.firstElementChild);
    const scene = surface.parentElement;
    const ctx = surface.getContext('2d');
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    let width, height, flakes, bank, frame, previous;

    function sweep(event) {
      if (motion.matches) return;
      const rect = surface.getBoundingClientRect();
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;
      for (const f of flakes) {
        const dx = f.x - x;
        const distance = Math.hypot(dx, f.y - y);
        if (distance >= 100) continue;
        const push = 1 - distance / 100;
        f.vx = Math.sign(dx) * 165 * push;
        f.vy = -135 * push;
      }
    }

    function draw(time) {
      const dt = Math.min(.05, (time - previous) / 1000);
      previous = time;
      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = 'white';
      for (const f of flakes) {
        f.x += dt * (f.vx + 14 * Math.sin(time / 1200 + f.phase) + 6);
        f.y += dt * (f.vy + 12 + f.r * 11);
        f.vx *= Math.exp(-3 * dt);
        f.vy *= Math.exp(-3 * dt);
        if (f.x < -4) f.x = width + 4;
        if (f.x > width + 4) f.x = -4;
        const column = Math.round(f.x / 8);
        if (f.y >= height - bank[column]) {
          for (let i = column - 2; i <= column + 2; i++) {
            if (i >= 0 && i < bank.length && bank[i] < 10) bank[i] += (3 - Math.abs(i - column)) * .11;
          }
          f.y = -5;
          f.x = Math.random() * width;
        }
        ctx.globalAlpha = .35 + f.r * .18;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fill();
      }
      if (!motion.matches) frame = requestAnimationFrame(draw);
    }

    function reset() {
      cancelAnimationFrame(frame);
      width = surface.clientWidth;
      height = surface.clientHeight;
      if (!width || !height) return;
      const scale = Math.min(devicePixelRatio, 2);
      surface.width = width * scale;
      surface.height = height * scale;
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      bank = Array.from({ length: Math.ceil(width / 8) + 2 }, (_, i) => 5 + Math.sin(i / 6) + .6 * Math.cos(i / 3));
      snow.resize(width, height, bank, scale);
      flakes = Array.from({ length: Math.min(320, width * height / 4500) }, () => ({
        x: Math.random() * width, y: Math.random() * height, vx: 0, vy: 0,
        r: .5 + Math.random() ** 2 * 1.1, phase: Math.random() * 6.28,
      }));
      previous = performance.now();
      draw(previous);
    }

    const resize = new ResizeObserver(reset);
    resize.observe(surface);
    motion.addEventListener('change', reset);
    scene.addEventListener('pointermove', sweep);
    scene.addEventListener('pointerdown', sweep);
    return () => {
      cancelAnimationFrame(frame);
      snow.dispose();
      resize.disconnect();
      motion.removeEventListener('change', reset);
      scene.removeEventListener('pointermove', sweep);
      scene.removeEventListener('pointerdown', sweep);
    };
  }, [enabled]);

  return <>
    {enabled && <canvas ref={canvas} className="garden-snow" aria-hidden="true" />}
    {enabled && <button ref={bankButton} type="button" className="snow-bank" aria-label="Roll a snowball" title="Drag along the snow, lift and drop to stack. A fourth ball breaks the snowman."><canvas aria-hidden="true" /></button>}
    <button className="snow-toggle" type="button" aria-label="Snowfall" aria-pressed={enabled}
      title={enabled ? 'Turn off snow' : 'Turn on snow'}
      onClick={() => {
        setEnabled(!enabled);
        localStorage.setItem('sprout-snow', enabled ? 'off' : 'on');
      }}><Snowflake size={18} /></button>
  </>;
}
