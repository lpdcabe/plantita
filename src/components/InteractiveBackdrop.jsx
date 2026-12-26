import { useEffect, useRef, useState } from 'react';
import Meadow from './Meadow.jsx';
import './garden-play.css';

export default function InteractiveBackdrop({ theme, rows }) {
  const ref = useRef(null);
  const [bursts, setBursts] = useState([]);

  useEffect(() => {
    const svg = ref.current;
    const scene = svg.parentElement;
    const clouds = svg.querySelector('.scenery-clouds');
    const fireflies = svg.querySelector('.scenery-fireflies');
    const trees = svg.querySelectorAll('.scenery-tree');
    const light = svg.querySelector('.scenery-light');
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    let frame;
    const timers = new Set();

    function reset() {
      cancelAnimationFrame(frame);
      clouds.style.translate = '';
      if (fireflies) fireflies.style.translate = '';
      light.style.scale = '';
      trees.forEach(tree => { tree.style.rotate = ''; });
    }

    function follow(event) {
      if (reduced.matches || event.target.closest('.snow-bank, .snow-toggle')) return;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const rect = scene.getBoundingClientRect();
        const dx = (event.clientX - rect.left) / rect.width - .5;
        const dy = (event.clientY - rect.top) / rect.height - .5;
        clouds.style.translate = (-dx * 48) + 'px ' + (-dy * 10) + 'px';
        if (fireflies) fireflies.style.translate = (dx * 115) + 'px ' + (dy * 62) + 'px';
        trees.forEach(tree => { tree.style.rotate = (dx * 6) + 'deg'; });
        light.style.scale = String(1 + Math.max(0, .2 - Math.hypot(dx - .36, dy + .32)));
      });
    }

    function play(event) {
      if (event.target.closest('button, a, input, [role="button"]')) return;
      const matrix = svg.getScreenCTM();
      if (!matrix) return;
      const { x, y } = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
      const item = { x, y, id: performance.now(), flower: y > 284 && theme !== 'moonlight' };
      setBursts(list => [...list.slice(-11), item]);
      const timer = setTimeout(() => {
        timers.delete(timer);
        setBursts(list => list.filter(entry => entry !== item));
      }, item.flower ? 4000 : 1350);
      timers.add(timer);
    }

    scene.addEventListener('pointermove', follow);
    scene.addEventListener('pointerdown', follow);
    scene.addEventListener('pointerleave', reset);
    scene.addEventListener('click', play);
    reduced.addEventListener('change', reset);
    return () => {
      reset();
      timers.forEach(clearTimeout);
      scene.removeEventListener('pointermove', follow);
      scene.removeEventListener('pointerdown', follow);
      scene.removeEventListener('pointerleave', reset);
      scene.removeEventListener('click', play);
      reduced.removeEventListener('change', reset);
    };
  }, [theme]);

  return <Meadow rows={rows} ref={ref} theme={theme} className="garden-backdrop">
    {bursts.map(({ x, y, id, flower }) => <g key={id} transform={'translate(' + x + ' ' + y + ')'}>
      {flower ? <g className="wildflower">
        <path d="M0 0 Q4 -10 0 -22" stroke="#60905a" strokeWidth="2.4" fill="none"/>
        <path d="M1 -5Q-10 -4 -11 -14Q0 -14 1 -5M2 -9Q3 -19 14 -18Q12 -9 2 -9" fill="#79aa69"/>
        <g transform="translate(0 -24)">
          {[0,72,144,216,288].map(a => <ellipse key={a} transform={'rotate('+a+')'} cy="-6" rx="4.5" ry="6" fill={Math.floor(x)%2 ? '#fffaf0' : '#ef9eae'}/>)}
          <circle r="4.5" fill="#e8ad42"/>
        </g>
      </g> : <g className="sky-sparks">
        {[0,60,120,180,240,300].map(a => <g key={a} transform={'rotate('+a+')'}>
          <path d="M0 -7 Q1 -1 5 0 Q1 1 0 7 Q-1 1 -5 0 Q-1 -1 0 -7" fill={a%120 ? '#fff' : '#f2bc50'}/>
        </g>)}
      </g>}
    </g>)}
  </Meadow>;
}
