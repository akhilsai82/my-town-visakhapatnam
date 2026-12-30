import { useMemo, type PointerEvent as ReactPointerEvent, type WheelEvent as ReactWheelEvent } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { LANDMARKS, landmarkNo, type LabelSide, type Landmark } from '../data/landmarks';
import { FEATURES, PLACES } from '../data/places';
import { GROUP_OF } from '../data/stories';
import { TOUR, useTown } from '../store';
import { EDGES, heightAt, walk } from '../world/geo';
import { farness, view } from '../world/view';

/**
 * Everything in the overlay that is stuck to a place on the map. Ordinary DOM, so it stays
 * crisp and keyboard-reachable. <PinProjector> moves it every frame, and a few times a second
 * decides which labels fit: landmarks first, then neighbourhoods, never on top of each other.
 */
const SHIELDS = (() => {
  const out: { x: number; z: number }[] = [];
  for (const e of EDGES) if (e.name.startsWith('NH 16')) for (const p of walk(e.line, 9)) if (out.every((q) => Math.hypot(q.x - p.x, q.z - p.z) > 62)) out.push(p);
  return out;
})();
interface Mark { beside?: Landmark; x: number; y: number; z: number; kind: 'pin' | 'place' | 'shield' | 'feature'; rank: number; side: LabelSide; el?: HTMLElement; name?: HTMLElement; w: number; h: number; shown: boolean; sx: number; sy: number; at: LabelSide }
const mark = (m: Pick<Mark, 'x' | 'y' | 'z' | 'kind' | 'rank'> & { side?: LabelSide; beside?: Landmark }): Mark => ({ side: 'right', w: 0, h: 0, shown: false, sx: 0, sy: 0, at: m.side ?? 'right', ...m });
const marks = new Map<string, Mark>([
  ...LANDMARKS.map((l) => [l.id, mark({ x: l.anchor[0], y: l.anchor[1], z: l.anchor[2], kind: 'pin', rank: l.minor ? 1 : 0, side: l.side, beside: l })] as const),
  ...PLACES.map((p) => [`place-${p.name}`, mark({ x: p.x, y: heightAt(p.x, p.z), z: p.z, kind: 'place', rank: 1 + p.rank })] as const),
  ...FEATURES.map((f) => [`feature-${f.name}`, mark({ x: f.x, y: heightAt(f.x, f.z), z: f.z, kind: 'feature', rank: 1.5 })] as const),
  ...SHIELDS.map((s, i) => [`nh-${i}`, mark({ x: s.x, y: heightAt(s.x, s.z), z: s.z, kind: 'shield', rank: 4 })] as const),
]);
const ordered = [...marks].sort((a, b) => a[1].rank - b[1].rank);
const compass: { el: HTMLElement | null } = { el: null };
export const trackCompass = (el: HTMLElement | null) => void (compass.el = el);

// Stable ref callbacks: a new function each render would make React detach and re-attach every node
const refs = new Map<string, (el: HTMLElement | null) => void>();
const track = (id: string) => {
  let f = refs.get(id);
  if (!f) refs.set(id, (f = (el) => { const m = marks.get(id)!; m.el = el ?? undefined; m.name = el?.querySelector<HTMLElement>('.pin-name') ?? undefined; m.w = 0; }));
  return f;
};

export function Pins() {
  const hovered = useTown((s) => s.hovered), landmark = useTown((s) => s.landmark), tour = useTown((s) => s.tour), group = useTown((s) => s.group), { selectLandmark, setHovered } = useTown.getState();
  const current = landmark ?? (tour ? TOUR[tour.stop] : null);
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" {...passOn}>
      {FEATURES.map((f) => <div key={f.name} ref={track(`feature-${f.name}`)} aria-hidden className={`feature feature-${f.kind}`}>{f.name}</div>)}
      {PLACES.map((p) => <div key={p.name} ref={track(`place-${p.name}`)} aria-hidden className={`place place-${p.rank}`}>{p.name}</div>)}
      {SHIELDS.map((_, i) => (
        <div key={i} ref={track(`nh-${i}`)} aria-hidden className="shield">
          <svg viewBox="0 0 36 34"><path d="M5 2c4 2 8 2 13 0 5 2 9 2 13 0l3 5c-3 6 0 9 0 13 0 7-9 9-16 13C11 29 2 27 2 20c0-4 3-7 0-13z" /></svg>
          <span>16</span>
        </div>
      ))}
      {LANDMARKS.map((l) => (
        <button
          key={l.id}
          ref={track(l.id)}
          type="button"
          className={`pin ${l.minor ? 'pin-minor' : ''} ${hovered === l.id ? 'pin-open' : ''} ${current === l.id ? 'pin-selected' : ''} ${landmark === l.id ? 'pin-away' : ''} ${group && GROUP_OF[l.id] !== group ? 'pin-dim' : ''}`}
          aria-label={`Open ${l.name}`}
          onClick={() => selectLandmark(l.id)}
          onPointerEnter={() => setHovered(l.id)}
          onPointerLeave={() => setHovered(null)}
          onFocus={() => setHovered(l.id)}
          onBlur={() => setHovered(null)}
        >
          <span className="pin-body">
            <svg aria-hidden viewBox="0 0 46 60"><path d="M23 59 11.500 42A22 22 0 1 1 34.500 42z" /></svg>
            <span className="pin-no">{landmarkNo(l.id)}</span>
          </span>
          <span className="pin-name">{l.label}</span>
        </button>
      ))}
    </div>
  );
}

/**
 * Pins sit above the canvas, so a drag, pinch or scroll that happens to begin on one would
 * otherwise do nothing. Hand those gestures to the map; a plain click still opens the pin.
 */
const canvasOf = (el: HTMLElement) => el.closest('.app')?.querySelector('canvas');
const passOn = {
  onPointerDown(e: ReactPointerEvent<HTMLElement>) {
    const { pointerId, pointerType, isPrimary, button, buttons, ctrlKey, shiftKey, metaKey, clientX, clientY } = e.nativeEvent;
    const canvas = canvasOf(e.currentTarget);
    // Listen on the window: a quick drag leaves the pin before it sees a single move
    const stop = () => { for (const t of ['pointerup', 'pointercancel']) window.removeEventListener(t, end, true); window.removeEventListener('pointermove', move, true); };
    const end = (q: Event) => { if ((q as PointerEvent).pointerId === pointerId) stop(); };
    const move = (q: PointerEvent) => {
      if (q.pointerId !== pointerId || Math.hypot(q.clientX - clientX, q.clientY - clientY) < 5) return;
      stop();
      canvas?.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, pointerId, pointerType, isPrimary, button, buttons, ctrlKey, shiftKey, metaKey, clientX, clientY }));
    };
    window.addEventListener('pointermove', move, true);
    for (const t of ['pointerup', 'pointercancel']) window.addEventListener(t, end, true);
  },
  onWheel(e: ReactWheelEvent<HTMLElement>) { canvasOf(e.currentTarget)?.dispatchEvent(new WheelEvent('wheel', e.nativeEvent)); },
  onContextMenu(e: { preventDefault(): void }) { e.preventDefault(); },
};

type Box = [number, number, number, number];
const clash = (a: Box, b: Box) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];
const SIDES: LabelSide[] = ['right', 'left', 'below', 'above'];

function layout(width: number, height: number) {
  const { hovered, landmark, tour } = useTown.getState(), current = landmark ?? (tour ? TOUR[tour.stop] : null);
  const taken: Box[] = [];
  for (const q of document.querySelectorAll('[data-hud]')) { const r = q.getBoundingClientRect(); taken.push([r.left - 6, r.top - 6, r.right + 6, r.bottom + 6]); }
  const huds = taken.length;
  const u = marks.get(LANDMARKS[0].id)!.el?.offsetWidth ?? 30;
  // Every pin is always shown, so reserve their spots before placing any names
  for (const [, m] of ordered) if (m.kind === 'pin' && m.el) { const k = m.rank ? 0.8 : 1; taken.push([m.sx - (u * k) / 2, m.sy - u * 1.3 * k, m.sx + (u * k) / 2, m.sy]); }
  for (const pass of [0, 1])
    for (const [id, m] of ordered) {
      if (!m.el) continue;
      const first = id === hovered || id === current;
      if (first === (pass === 1)) continue;
      const on = m.sx > 0 && m.sx < width && m.sy > -10 && m.sy < height + 60;
      const node = m.kind === 'pin' ? m.name! : m.el;
      if (on && !m.w) { m.w = node.offsetWidth; m.h = node.offsetHeight; }
      let show = false;
      if (on && m.kind === 'pin') {
        const k = m.rank ? 0.8 : 1, cy = m.sy - u * 0.82 * k, tries = [m.at, m.side, ...SIDES];
        for (const s of tries) {
          const b: Box = s === 'right' ? [m.sx + u * 0.62 * k, cy - m.h / 2, m.sx + u * 0.62 * k + m.w, cy + m.h / 2] : s === 'left' || s === 'below-left' ? [m.sx - u * 0.62 * k - m.w, cy - m.h / 2, m.sx - u * 0.62 * k, cy + m.h / 2]
            : s === 'below' ? [m.sx - m.w / 2, m.sy + 4, m.sx + m.w / 2, m.sy + 4 + m.h] : [m.sx - m.w / 2, m.sy - u * 1.36 * k - m.h, m.sx + m.w / 2, m.sy - u * 1.36 * k];
          if (!first && (b[0] < 4 || b[2] > width - 4 || b[1] < 4 || b[3] > height - 4 || taken.some((t) => clash(b, t)))) continue;
          if (first && s !== tries[tries.length - 1] && (b[0] < 4 || b[2] > width - 4 || taken.slice(0, huds).some((t) => clash(b, t)))) continue;
          taken.push(b); show = true;
          if (m.at !== s || !node.dataset.side) { m.at = s; node.dataset.side = s === 'below-left' ? 'left' : s; }
          break;
        }
      } else if (on) {
        const fits = m.kind === 'place' ? view.zoom > [0, 0, 0, 9, 17][m.rank] : m.kind === 'feature' ? view.zoom < 26 : view.zoom < 40;
        const b: Box = [m.sx - m.w / 2 - 3, m.sy - m.h / 2 - 1, m.sx + m.w / 2 + 3, m.sy + m.h / 2 + 1];
        show = fits && b[0] > 2 && b[2] < width - 2 && !taken.some((t) => clash(b, t));
        if (show) taken.push(b);
      }
      if (m.shown !== show || node.dataset.on === undefined) { m.shown = show; node.dataset.on = show ? '1' : '0'; }
    }
}

/** Lives inside the Canvas: projects each anchor to screen pixels. */
export function PinProjector() {
  const v = useMemo(() => new THREE.Vector3(), []);
  const wait = useMemo(() => ({ t: 0 }), []);
  useFrame(({ camera, size }, dt) => {
    camera.updateMatrixWorld();
    const far = farness(view.zoom);
    for (const [, m] of marks) {
      if (!m.el) continue;
      v.set(m.x, m.y, m.z);
      if (m.beside) { // pins stand next to the model, which changes size with the zoom
        const { size: q, pin } = m.beside, k = q[0] + (q[1] - q[0]) * far;
        v.x += pin[0] * k; v.z += pin[1] * k;
        v.y = heightAt(v.x, v.z);
      }
      v.project(camera);
      m.sx = ((v.x + 1) / 2) * size.width; m.sy = ((1 - v.y) / 2) * size.height;
      m.el.style.transform = `translate(-50%, ${m.kind === 'pin' ? '-100%' : '-50%'}) translate(${m.sx.toFixed(1)}px, ${m.sy.toFixed(1)}px)`;
    }
    if ((wait.t -= dt) <= 0) { wait.t = 0.14; layout(size.width, size.height); }
    if (compass.el) {
      camera.getWorldDirection(v);
      compass.el.style.transform = `rotate(${Math.atan2(v.x, -v.z).toFixed(3)}rad)`;
    }
  }, 0);
  return null;
}
