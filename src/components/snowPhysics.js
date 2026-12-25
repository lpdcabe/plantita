const clamp = (x, min, max) => Math.max(min, Math.min(max, x));

export function snowPhysics(button, surface) {
  const ink = surface.getContext('2d');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let w, h, bank, held, frame, last = 0;
  let piles = [], falling = [], dust = [], collapsing = [];
  const floor = x => bank[clamp(Math.round(x / 8), 0, bank.length - 1)];
  const top = pile => pile.balls.reduce((y, r) => y + r * 1.78, 3);
  const near = x => piles.find(p => Math.abs(p.x - x) < p.balls[0] + 14);

  function burst(x, y, n) {
    if (motion.matches) return;
    for (let i = 0; i < n; i++) {
      dust.push({ x, y, vx: Math.random()*340-170, vy: Math.random()*200, r: Math.random()*2+.7 });
    }
  }

  function land(b) {
    const pile = near(b.x);
    if (b.r < 9) {
      bank[Math.round(b.x/8)] += 2;
      return;
    }
    if (pile?.balls.length === 3 || b.r > 34) {
      const x = pile?.x ?? b.x;
      const size = pile ? 52 : b.r;
      piles = piles.filter(p => p !== pile);
      if (pile && !motion.matches) collapsing.push({ ...pile, age: 0 });
      bank.forEach((d, i) => {
        const t = (i*8-x)/(size*1.65);
        if (Math.abs(t)<1) bank[i] += size * Math.cos(t*Math.PI/2)**2;
      });
      burst(x, size/2, 35);
    } else if (pile) {
      pile.balls.push(Math.min(b.r, pile.balls.at(-1)*.88));
    } else {
      piles.push({ x: b.x, balls: [b.r] });
    }
  }

  function move(e) {
    if (!held || held.id !== e.pointerId) return;
    const rect = button.getBoundingClientRect();
    const x = clamp(e.clientX-rect.left, 0, w);
    const y = rect.bottom-e.clientY;
    const dx = x-held.x;
    if (y < held.r + 19) {
      const steps = Math.ceil(Math.abs(dx)/4);
      for (let j=1; j<=steps; j++) {
        const pos = held.x + dx*j/steps;
        const i = Math.round(pos/8);
        const amount = Math.max(0, bank[i]-1.5);
        bank[i] -= amount;
        if (amount > 10) held.collectedMound = true;
        const gain = amount > 10 ? 2.25 : held.r < 24 ? 6 : 1.1;
        held.r = Math.min(held.collectedMound ? 39 : 30, Math.sqrt(held.r**2 + amount*gain));
      }
      held.angle += dx/held.r;
    }
    held.x = x;
    held.y = clamp(y, held.r+1, h-held.r);
    render();
  }

  function grab(e) {
    if (held || e.button !== 0) return;
    const x = e.clientX-button.getBoundingClientRect().left;
    button.setPointerCapture(e.pointerId);
    held = { id:e.pointerId, x, r:5, angle:0, vy:0 };
    move(e);
  }

  function drop(e) {
    if (held?.id !== e.pointerId) return;
    move(e);
    if (motion.matches) land(held);
    else falling.push(held);
    held = null;
    render();
  }

  function key(e) {
    if (e.detail !== 0) return;
    land({ x:w*.8, r:26 });
    render();
  }

  function ball(x, y, r, angle=0) {
    ink.save();
    ink.translate(x, h-y);
    ink.rotate(angle);
    const shade = ink.createLinearGradient(-r,-r,r,r);
    shade.addColorStop(0,'#fff');
    shade.addColorStop(1,'#e6e7eb');
    ink.fillStyle = shade;
    ink.beginPath();
    for (let i=0;i<64;i++) {
      const t = i*Math.PI/32;
      const radius = r*(1+.026*Math.sin(3*t)+.018*Math.cos(5*t));
      ink.lineTo(radius*Math.cos(t),radius*Math.sin(t));
    }
    ink.fill();
    ink.restore();
  }

  function drawPile(p) {
    let base = 3;
    p.balls.forEach((r,i) => {
      const y = base+r;
      ball(p.x,y,r);
      ink.save();
      ink.translate(p.x,h-y);
      ink.scale(r/20,r/20);
      ink.lineCap='round';
      if (i===1) {
        ink.strokeStyle='#805645';
        ink.lineWidth=1.7;
        if (p.balls.length===3) for (const side of [-1,1]) {
          ink.beginPath();
          ink.moveTo(side*17,2);
          ink.lineTo(side*29,-9);
          ink.moveTo(side*24,-5);
          ink.lineTo(side*24,-12);
          ink.stroke();
        }
        if (p.balls.length===3) {
          ink.strokeStyle='#c85d36';
          ink.lineWidth=8;
          ink.beginPath();
          ink.moveTo(-15,-14);
          ink.quadraticCurveTo(0,-9,15,-14);
          ink.moveTo(9,-12);
          ink.lineTo(13,6);
          ink.stroke();
        }
      }
      if (i===2) {
        ink.fillStyle='#363636';
        for (const x of [-8,3]) {
          ink.beginPath();
          ink.arc(x,-4,2.5,0,Math.PI*2);
          ink.fill();
        }
        ink.fillStyle='#eb7935';
        ink.beginPath();
        ink.moveTo(-3,0);
        ink.lineTo(-16,4);
        ink.lineTo(-3,5);
        ink.fill();
      }
      ink.restore();
      base += 1.78*r;
    });
  }

  function render() {
    ink.clearRect(0,0,w,h);
    ink.fillStyle='#fafafa';
    ink.beginPath();
    ink.moveTo(0,h);
    bank.forEach((depth,i) => ink.quadraticCurveTo(i*8,h-depth,i*8+4,h-(depth+(bank[i+1]??depth))/2));
    ink.lineTo(w,h);
    ink.fill();
    piles.forEach(drawPile);
    for (const p of collapsing) {
      ink.save();
      ink.translate(p.x,h);
      ink.scale(1+p.age*.55,1-p.age*.94);
      ink.translate(-p.x,-h);
      ink.globalAlpha=1-p.age**3;
      drawPile(p);
      ink.restore();
    }
    for (const b of falling) ball(b.x,b.y,b.r,b.angle);
    if (held) ball(held.x,held.y,held.r,held.angle);
    for (const b of dust) ink.fillRect(b.x,h-b.y,b.r,b.r);
    surface.dataset.stack = Math.max(0,...piles.map(p=>p.balls.length));
  }

  function tick(now) {
    const dt = Math.min(.05,(now-last)/1000);
    last = now;
    collapsing = collapsing.filter(p => (p.age += dt/.35) < 1);
    falling = falling.filter(b => {
      b.vy -= 1400*dt;
      b.y += b.vy*dt;
      const p = near(b.x);
      if (b.y-b.r > (p ? top(p) : floor(b.x))) return true;
      land(b);
      return false;
    });
    dust = dust.filter(b => {
      b.x += b.vx*dt;
      b.vy -= 680*dt;
      b.y += b.vy*dt;
      return b.y>0;
    });
    render();
    frame = requestAnimationFrame(tick);
  }

  function resize(width,height,depths,scale) {
    cancelAnimationFrame(frame);
    if (w) piles.forEach(p=>{ p.x *= width/w; });
    w=width;
    h=height;
    bank=depths;
    surface.width=w*scale;
    surface.height=h*scale;
    surface.style.height=h+'px';
    ink.setTransform(scale,0,0,scale,0,0);
    if (motion.matches) {
      falling.forEach(land);
      falling=[];
      dust=[];
      collapsing=[];
      render();
    } else tick(performance.now());
  }

  const events = { pointerdown:grab, pointermove:move, pointerup:drop, lostpointercapture:()=>{ held=null; render(); }, click:key };
  for (const [name,fn] of Object.entries(events)) button.addEventListener(name,fn);
  return { resize, dispose() {
    cancelAnimationFrame(frame);
    for (const [name,fn] of Object.entries(events)) button.removeEventListener(name,fn);
  }};
}
