import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ArrowRight, Check, ChevronLeft, ChevronRight, Heart, RotateCcw, Sparkles, Sprout, Sun } from 'lucide-react';
import Dialog from './Dialog.jsx';
import Plant from './Plant.jsx';
import { WateringCan } from './GardenScenery.jsx';
import { plantName, stageFor } from '../lib/garden.js';
import './plant-upgrade.css';

function UpgradeMoment({ entry, origin, onReplay, onClose }) {
  const { student, previousPoints, stage, rewards } = entry;
  const plantRef = useRef(null);
  const [complete, setComplete] = useState(false);
  const [greeting, setGreeting] = useState(0);
  const finish = useCallback(() => setComplete(true), []);
  const achievement = stage?.name || rewards.at(-1)?.name;

  useLayoutEffect(() => {
    const plant = plantRef.current;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (motion.matches || !plant?.animate) return;
    const target = plant.getBoundingClientRect();
    const sourceVisible = origin?.width > 0 && origin?.height > 0 && origin.left < innerWidth && origin.left + origin.width > 0 && origin.top < innerHeight && origin.top + origin.height > 0;
    const from = sourceVisible
      ? `translate(${origin.left + origin.width / 2 - target.left - target.width / 2}px, ${origin.top + origin.height / 2 - target.top - target.height / 2}px) scale(${Math.min(origin.width / target.width, origin.height / target.height)})`
      : 'translateY(18px) scale(.72)';
    // Fixed positioning lets the plant travel above the scrollable card's
    // edges. Restore its responsive position once it arrives, without
    // remounting the SVG or restarting the ongoing growth.
    const flightStyles = ['position', 'left', 'top', 'width', 'height', 'margin', 'z-index'];
    if (sourceVisible) Object.assign(plant.style, { position: 'fixed', left: `${target.left}px`, top: `${target.top}px`, width: `${target.width}px`, height: `${target.height}px`, margin: '0', zIndex: '10' });
    const animation = plant.animate([
      { transform: from, opacity: .4 },
      { transform: 'translate(0, 0) scale(1)', opacity: 1 },
    ], { duration: 720, easing: 'cubic-bezier(.2,.75,.25,1)', fill: 'backwards' });
    // A rotation or a preference change should immediately use the new layout.
    const settle = () => { animation.cancel(); if (sourceVisible) flightStyles.forEach(property => plant.style.removeProperty(property)); };
    animation.onfinish = settle;
    window.addEventListener('resize', settle);
    motion.addEventListener('change', settle);
    return () => { settle(); window.removeEventListener('resize', settle); motion.removeEventListener('change', settle); };
  }, [origin]);

  useEffect(() => {
    if (!greeting) return;
    const timeout = setTimeout(() => setGreeting(0), 1600);
    return () => clearTimeout(timeout);
  }, [greeting]);

  return <div className="plant-upgrade" data-state={complete ? 'complete' : 'growing'}>
    <div className="upgrade-scene">
      <div className="upgrade-orbit" aria-hidden="true" />
      <span className="upgrade-species"><Sprout size={13} />{plantName(student.plant)}</span>
      <span className="upgrade-award"><Sun size={13} />+{student.points - previousPoints}</span>
      <div className="upgrade-sparkles" aria-hidden="true">{Array.from({ length: 8 }, (_, index) => <Sparkles key={index} size={index % 2 ? 13 : 19} style={{ '--spark': index, left: `${[14, 80, 24, 72, 9, 88, 36, 62][index]}%`, top: `${[27, 31, 65, 72, 52, 56, 17, 22][index]}%` }} />)}</div>
      <button ref={plantRef} type="button" className={`upgrade-plant${greeting ? ' is-greeting' : ''}`} aria-label={`Say hello to ${student.name}'s plant`} onClick={() => setGreeting(value => value + 1)}>
        <Plant type={student.plant} seed={student.id} points={student.points} initialPoints={previousPoints} onGrowthComplete={finish} happy />
        {greeting > 0 && <span className="upgrade-heart" key={greeting} aria-hidden="true"><Heart size={23} fill="currentColor" /></span>}
      </button>
      {!complete && <WateringCan className="upgrade-can" />}
      {!complete && <span className="upgrade-drops" aria-hidden="true">{[0, 1, 2, 3].map(index => <i key={index} style={{ '--drop': index }} />)}</span>}
      <span className="upgrade-ground" aria-hidden="true" />
      <span className="upgrade-play-hint"><Heart size={11} />Tap your plant to say hello</span>
    </div>

    <div className="upgrade-milestone" aria-live="polite" aria-atomic="true">
      <span className="upgrade-eyebrow">{complete ? 'LOOK HOW FAR YOU’VE GROWN' : 'A LITTLE CARE. A BIG MOMENT.'}</span>
      <h3>{complete ? <><Check size={22} />{achievement}</> : <><Sprout size={22} />Growing into something wonderful…</>}</h3>
      <p>{complete ? 'Well done! Every little effort helped you get here.' : 'Watch your plant stretch, unfurl, and shine.'}</p>
    </div>
    <div className="upgrade-progress" aria-hidden="true"><span /></div>
    <div className="upgrade-points"><span>{previousPoints.toLocaleString()} <ArrowRight size={13} /> <strong>{student.points.toLocaleString()} growth points</strong></span><span>{complete ? stageFor(student.points).name : 'Growing…'}</span></div>
    {rewards.length > 0 && <div className={`upgrade-rewards${complete ? ' is-earned' : ''}`} aria-label={complete ? 'New plant rewards' : undefined} aria-hidden={!complete}>
      {rewards.map(reward => <span key={reward.at}><Sparkles size={12} />{reward.name}</span>)}
    </div>}
    <div className="upgrade-actions">
      <button type="button" className="button button-secondary" onClick={onReplay} disabled={!complete}><RotateCcw size={15} />Replay growth</button>
      <button type="button" className="button button-primary" onClick={onClose}>Back to garden<ArrowRight size={16} /></button>
    </div>
  </div>;
}

export default function PlantUpgradeDialog({ upgrades, origins = {}, onClose, onBackToGarden, returnFocus }) {
  const [index, setIndex] = useState(0);
  const [replay, setReplay] = useState(0);
  const entry = upgrades[index];
  return <Dialog className="plant-upgrade-dialog" backdropClassName="plant-upgrade-backdrop" title={`${entry.student.name} is growing!`} subtitle="A little moment to celebrate a new milestone." onClose={onClose} returnFocus={returnFocus}>
    <UpgradeMoment key={`${index}:${replay}`} entry={entry} origin={replay === 0 ? origins[entry.student.id] : undefined} onReplay={() => setReplay(value => value + 1)} onClose={onBackToGarden} />
    {upgrades.length > 1 && <nav className="upgrade-pagination" aria-label="Upgraded plants">
      <button type="button" aria-label="Previous plant" disabled={index === 0} onClick={() => { setIndex(value => value - 1); setReplay(0); }}><ChevronLeft size={18} /></button>
      <span aria-live="polite" aria-atomic="true">{index + 1} of {upgrades.length} plants<span>Growing together</span></span>
      <button type="button" aria-label="Next plant" disabled={index === upgrades.length - 1} onClick={() => { setIndex(value => value + 1); setReplay(0); }}><ChevronRight size={18} /></button>
    </nav>}
  </Dialog>;
}
