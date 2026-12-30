import { useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { STORIES } from '../data/stories';
import { useTown } from '../store';
import { partPoint } from '../world/spots';

const nodes: (HTMLElement | null)[] = [];

/** Numbered spots on the model of whichever landmark is open. */
export function PartMarks() {
  const id = useTown((s) => s.landmark), part = useTown((s) => s.part), show = useTown((s) => s.chapter === 'look' || s.chapter === 'intro'), { setPart, setChapter } = useTown.getState();
  if (!id) return null;
  return (
    <div className={`pointer-events-none absolute inset-0 overflow-hidden transition-opacity duration-300 ${show ? '' : 'invisible opacity-0'}`}>
      {STORIES[id].parts.map((p, i) => (
        <button key={id + p.name} ref={(el) => void (nodes[i] = el)} type="button" aria-label={`Look at: ${p.name}`} aria-pressed={part === i} className="part" onClick={() => { setChapter('look'); setPart(part === i ? null : i); }}>
          <span className="part-dot">{i + 1}</span><span className="part-name">{p.name}</span>
        </button>
      ))}
    </div>
  );
}
export function PartProjector() {
  const v = useMemo(() => new THREE.Vector3(), []);
  useFrame(({ camera, size }) => {
    const { landmark } = useTown.getState();
    if (!landmark) return;
    STORIES[landmark].parts.forEach((p, i) => {
      const el = nodes[i];
      if (!el || !partPoint(landmark, p, v)) return;
      v.project(camera);
      el.style.transform = `translate(${(((v.x + 1) / 2) * size.width).toFixed(1)}px, ${(((1 - v.y) / 2) * size.height).toFixed(1)}px) translate(-50%, -50%)`;
    });
  }, 0);
  return null;
}
