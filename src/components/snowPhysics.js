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
      pile.balls.push(Math.min(b.r, pile.balls[0]*.8));
      pile.formed = performance.now();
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

  const scene = button.parentElement;
  let pointer;
  function look(event) {
    if (motion.matches) return;
    const rect = scene.getBoundingClientRect();
    pointer = { x: event.clientX - rect.left, y: rect.bottom - event.clientY };
  }
  scene.addEventListener('pointermove', look);

  function drawPile(p) {
    const head = p.balls.length - 1;
    const age = motion.matches ? 1000 : performance.now() - p.formed;
    const reveal = clamp((age - 75) / 180, 0, 1);
    let base = 3;
    p.balls.forEach((r,i) => {
      const y = base+r;
      ball(p.x,y,r);
      ink.save();
      ink.translate(p.x,h-y);
      ink.scale(r/20,r/20);
      ink.lineCap='round';
      if (head > 0 && i === head - 1) {
        ink.globalAlpha *= reveal;
        ink.strokeStyle='#67493b';
        ink.lineWidth=1.7;
        for (const side of [-1,1]) {
          ink.beginPath();
          ink.moveTo(side*17,2);
          ink.lineTo(side*29,-9);
          ink.moveTo(side*24,-5);
          ink.lineTo(side*24,-12);
          ink.stroke();
        }
      }
      if (head > 0 && i === head) {
        const dx = pointer && !motion.matches ? pointer.x - p.x : -80;
        const dy = pointer && !motion.matches ? y - pointer.y : 0;
        const distance = Math.hypot(dx,dy,36);
        const ease = motion.matches ? 1 : .16;
        p.lookX = (p.lookX ?? 0) * (1-ease) + dx/distance * ease;
        p.lookY = (p.lookY ?? 0) * (1-ease) + dy/distance * ease;
        ink.globalAlpha *= reveal;
        ink.translate(p.lookX*5, p.lookY*4);
        ink.scale(reveal,reveal);
        ink.fillStyle='#363636';
        for (const x of [-5,5]) {
          ink.beginPath();
          ink.arc(x,-4,2,0,Math.PI*2);
          ink.fill();
        }
        ink.strokeStyle='#eb7935';
        ink.lineWidth=4;
        ink.beginPath();
        ink.moveTo(0,2);
        ink.lineTo(9*p.lookX,4+6*p.lookY);
        ink.stroke();
      }
      ink.restore();
      base += 1.78*r;
    });
    if (head === 2) {
      ink.save();
      const neck = base - 1.78*p.balls[2];
      ink.translate(p.x, h - neck);
      const scale = p.balls[1]/20;
      ink.scale(scale,scale);
      ink.globalAlpha *= clamp((age-200)/240,0,1);
      ink.lineCap='round';
      ink.strokeStyle='#c85d36';
      ink.lineWidth=10;
      ink.beginPath();
      ink.moveTo(10,0);
      ink.lineTo(14,19);
      ink.stroke();
      ink.strokeStyle='#dd7042';
      ink.beginPath();
      ink.moveTo(-15,-1);
      ink.quadraticCurveTo(0,4,15,-1);
      ink.stroke();
      ink.restore();
    }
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
    scene.removeEventListener('pointermove', look);
    cancelAnimationFrame(frame);
    for (const [name,fn] of Object.entries(events)) button.removeEventListener(name,fn);
  }};
}
