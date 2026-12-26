import { useId, useLayoutEffect, useRef, useState } from 'react';

function Orchard({ x, scale, night, peach }) {
  return <g transform={'translate('+x+' 289) scale('+scale+' '+Math.abs(scale)+')'}>
    <ellipse rx="101" ry="12" fill="#356648" opacity=".13"/>
    <g className="scenery-tree">
      <path d="M-14 0 Q-4 -47 -10 -115 L2 -123 Q5 -94 10 -84 L45 -121 Q39 -95 10 -69 Q4 -34 13 0Z" fill={night?'#314a49':'#977651'}/>
      <path d="M-2 -77 Q-45 -105 -45 -127" fill="none" stroke={night?'#314a49':'#977651'} strokeWidth="8"/>
      {[[0,-145,81],[51,-122,48],[-45,-112,53],[9,-169,60],[52,-149,37]].map(([cx,cy,r],i)=>
        <g key={i} transform={'translate('+cx+' '+cy+')'}>
          <circle r={r} fill={night?'#345e59':peach?'#cf8981':'#659c73'}/>
          <circle cy={-r*.16} r={r*.95} fill={night?'#427869':peach?'#f3aea0':'#92bd77'}/>
          <ellipse cx={r*.16} cy={-r*.44} rx={r*.73} ry={r*.55} fill={night?'#528575':peach?'#ffd1ad':'#b7d987'}/>
          {[[-.36,-.48],[.24,.16],[.51,-.33],[-.22,.32]].map(([a,b],j)=><g key={j} transform={'translate('+a*r+' '+b*r+')'}>
            <path d="M-2 1Q-13 -3 -12 4Q-5 8 -2 1" fill="#47785a" opacity=".6"/>
            <circle r="4" fill={night?'#f2de91':peach?'#fff2cb':'#fff6da'}/><circle r="1.6" fill="#e79c4e"/>
          </g>)}
        </g>)}
    </g>
  </g>;
}

export default function Meadow({ theme, ref, rows, children }) {
  const id = useId().replace(/[^a-z0-9]/gi,'');
  const [width,setWidth] = useState(1100);
  const height = rows > 1 ? 520 * rows : 560;
  useLayoutEffect(() => {
    const observer = new ResizeObserver(([{contentRect:r}]) => {
      if (r.height) setWidth(Math.round(height*r.width/r.height));
    });
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [ref, height]);
  const night = theme === 'moonlight';
  const sunset = theme === 'sunset' || theme === 'evening';
  const palette = night
    ? ['#213857','#849aa8','#627f8c','#496d76','#405f60','#496e58','#3d5948']
    : sunset ? ['#f1b5a0','#fff2c5','#ddb0a2','#c0ac8d','#a3ad78','#d9dc9d','#f1e5bd']
    : ['#a7deed','#fff9dc','#acd3cc','#85bba6','#96c47f','#badc8f','#e2edc5'];
  const small = width < 640;
  const size = Math.min(1,width/760);
  const sunX = width*.81;
  const sunY = sunset ? 149 : rows > 1 ? 128 : 95;
  const previous = useRef({ theme, night, sunY });
  useLayoutEffect(() => {
    const from = previous.current;
    previous.current = { theme, night, sunY };
    if (from.theme === theme || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const lights = ref.current.querySelectorAll('.sky-orbit');
    const entering = lights[Number(night)];
    const leaving = lights[Number(from.night)];
    const position = (x, y) => x * width + 'px ' + y + 'px';
    const timing = { duration: 2100, easing: 'cubic-bezier(.35,0,.25,1)' };
    const animations = [];
    if (night !== from.night) {
      animations.push(leaving.animate([
        { translate: position(.81, from.sunY), opacity: 1 },
        { translate: position(1.03, 255), opacity: 0 },
      ], { duration: 1050, easing: 'ease-in' }));
      // Sample a parabolic arc from the eastern horizon to the resting position.
      const arc = Array.from({ length: 41 }, (_, i) => {
        const t = i / 40;
        const y = 233 + (sunY - 233) * t - 310 * t * (1 - t);
        return { translate: position(.015 + .795 * t, y), opacity: Math.min(1, t * 6) };
      });
      animations.push(entering.animate(arc, timing));
    } else {
      animations.push(entering.animate([
        { translate: position(.81, from.sunY) },
        { translate: position(.81, sunY) },
      ], { ...timing, duration: 1600 }));
    }
    return () => animations.forEach(animation => animation.cancel());
  }, [theme, night, sunY, width, ref]);
  const paint = name => 'url(#'+id+name+')';
  return <svg ref={ref} className="garden-backdrop" viewBox={'0 0 '+width+' '+height} preserveAspectRatio="none" aria-hidden="true">
    <defs>
      <linearGradient id={id+'sky'} x2="0" y2="1"><stop stopColor={palette[0]}/><stop offset="1" stopColor={palette[1]}/></linearGradient>
      <linearGradient id={id+'grass'} x2="0" y2="1"><stop stopColor={palette[5]}/><stop offset=".65" stopColor={palette[6]}/></linearGradient>
      <radialGradient id={id+'halo'}><stop stopColor="#fffacf" stopOpacity=".92"/><stop offset="1" stopColor="#fff7ca" stopOpacity="0"/></radialGradient>
      <path id={id+'cloud'} d="M0 0 C-17 0 -15 -22 3 -23 C6 -52 46 -53 55 -31 C73 -43 96 -31 96 -15 C121 -14 119 0 103 0Z"/>
    </defs>
    <rect width={width} height="300" fill={paint('sky')}/>
    <g className="sky-stars" fill="#fffbd7" opacity={night ? .95 : 0}>
      {Array.from({length: 36}, (_, i) => <circle key={i} cx={width*((i*37)%101)/101} cy={16+(i*47)%136} r={i%5 ? 1 : 2}/>)}
    </g>
    <g className="scenery-light" style={{transformOrigin: sunX+'px '+sunY+'px'}}>
      <g className="sky-orbit" style={{translate: sunX+'px '+sunY+'px'}} opacity={night ? 0 : 1}>
        <g transform={small ? 'scale(.72)' : undefined}>
          <circle r="144" fill={paint('halo')}/>
          <circle r="36" fill={sunset ? '#ffae5d' : '#ffdb78'} stroke="#fff9da" strokeWidth="3"/>
          <g stroke="#fff7cc" strokeWidth="4" strokeLinecap="round">
            {Array.from({length:12},(_,i)=><path key={i} transform={'rotate('+i*30+')'} d="M0 -46v-8"/>)}
          </g>
        </g>
      </g>
      <g className="sky-orbit" style={{translate: sunX+'px '+sunY+'px'}} opacity={night ? 1 : 0}>
        <g transform={small ? 'scale(.72)' : undefined}>
          <circle r="124" fill={paint('halo')} opacity=".38"/>
          <path d="M14 -34 A37 37 0 1 0 36 9 A31 31 0 0 1 14 -34" fill="#fffad8"/>
        </g>
      </g>
    </g>
    <g className="scenery-clouds" fill="#fffef4" opacity={night ? .15:.76}>
      {[[.1,114,.94],[.45,80,.58],[.67,146,.72],[.91,154,.48]].map(([x,y,s],i)=><use key={i} href={'#'+id+'cloud'} transform={'translate('+width*x+' '+y+') scale('+s*(small ? .57:1)+')'}/>)}
    </g>
    <g className="sky-birds" stroke="#507c79" strokeWidth="2" strokeLinecap="round" fill="none" opacity={night ? 0 : .74} transform={'translate('+width*.35+' 119)'}>
      <path d="M-10 0Q-4 -2 0 4Q4 -2 10 0M13 -13q5 -1 8 4q2 -5 7 -5M-26 12q4 -1 6 3q3 -4 7 -3"/>
    </g>
    <g transform={'scale('+width/1100+' 1)'}>
      <path fill={palette[2]} d="M0 199Q112 115 236 182T470 184Q561 105 688 180T946 164Q1002 133 1100 164V300H0Z"/>
      <path fill={palette[3]} d="M0 181Q145 228 308 183T606 211Q757 234 894 185T1100 200V310H0Z"/>
      <path fill={palette[4]} d="M0 230Q133 173 361 227T724 221T1100 230V310H0Z"/>
    </g>
    <g transform={'translate('+width*(rows > 1 ? .5 : .62)+' 217) scale('+(small ? .65:.88)+')'}>
      <path fill={night?'#95a698':'#fff3d4'} d="M-16 -49H16L24 1H-24Z"/>
      <path fill="#b96246" d="M-23 -47L0 -71L23 -47Z"/>
      <path fill={night?'#ffe194':'#87624c'} d="M-5 0V-12A5 5 0 0 1 5 -12V0"/>
      <g transform="translate(0 -47)">
        <g className="meadow-sails">
          {[0,90,180,270].map(a=><path key={a} transform={'rotate('+a+')'} fill="#fff9da" stroke="#ab865f" strokeWidth="1.5" d="M0 0V-43H10L5 -12H0Z"/>)}
        </g>
        <circle r="4.5" fill="#9b5e40"/>
      </g>
    </g>
    <g fill={night?'#98a995':'#fff7dc'} opacity=".8">
      <rect width={width} y="247" height="5"/><rect width={width} y="267" height="5"/>
      {Array.from({length:Math.ceil(width/27)},(_,i)=><path key={i} transform={'translate('+i*27+' 0)'} d="M0 287V236L6 230L12 236V287Z"/>)}
    </g>
    <path transform={'scale('+width/1100+' 1)'} fill={paint('grass')} d={'M0 275Q209 262 491 280T1100 272V'+height+'H0Z'}/>
    <Orchard x={width*.022} scale={Math.max(.55,size)} night={night} peach/>
    <Orchard x={width*.98} scale={-Math.max(.51,size*.87)} night={night}/>
    {Array.from({length:Math.ceil(width/32)},(_,i)=><g key={i} transform={'translate('+(i*67%width)+' '+(i%3===0?300+i*17%(height-320):278+i*23%32)+')'} opacity=".72">
      <path d="M0 0q-2 -8 -7 -8M1 0q1 -9 6 -11" stroke={night?'#9fb58e':'#7ca660'} strokeWidth="2" fill="none"/>
      {i%3!==0 && <circle cy="-9" r="3.4" fill={i%2?'#fffbed':'#f7b06e'}/>}
    </g>)}
    {[false,true].map(afterDark => <g key={String(afterDark)} opacity={night === afterDark ? 1 : 0} className={afterDark?'scenery-fireflies':'scenery-butterflies'}>
      {[[.23,185],[.73,244],[.49,298]].map(([x,y],i)=><g key={i} transform={'translate('+width*x+' '+y+') rotate('+(i%2?22:-23)+')'}>
        {afterDark ? <><circle r="13" fill={paint('halo')}/><circle r="3" fill="#fffdaa"/></> : <g className="meadow-wings" style={{animationDelay:-i*.37+'s'}}>
          <path d="M0 0C-16 -24 -24 -2 -8 4C-16 15 -2 15 0 5C4 16 17 11 8 4C26 -6 12 -21 0 0" fill={['#eb9756','#b28dc8','#efa3a3'][i]}/>
          <path d="M0 -3V7" stroke="#805f46" strokeWidth="2" strokeLinecap="round"/>
        </g>}
      </g>)}
    </g>)}
    {children}
  </svg>;
}


