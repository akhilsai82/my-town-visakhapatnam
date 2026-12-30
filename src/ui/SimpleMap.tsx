import { useMemo, useRef, useState, type PointerEvent } from 'react';
import { LANDMARKS, landmarkNo } from '../data/landmarks';
import { GROUP_OF, GROUPS } from '../data/stories';
import { useTown } from '../store';
import { COAST, EDGES, RAIL_MAIN, RIVERS, type P2 } from '../world/geo';
import { WORLD } from '../world/projection';
import { LandmarkPanel } from './LandmarkPanel';

/**
 * The same city as a flat drawing: plain SVG, no WebGL. Shown when 3D graphics are missing,
 * break, or take too long. Draws whatever map data arrived; the landmarks need none of it.
 */
const path = (l: readonly P2[]) => l.map(([x, z], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${z.toFixed(1)}`).join('');
const { x0, x1, z0, z1 } = WORLD, HOME = { x: -30, z: 5, w: 300 };

const home = () => ({ ...HOME, w: Math.max(HOME.w * Math.min(1, innerWidth / 900), (218 * innerWidth) / innerHeight) });

export function SimpleMap({ why }: { why?: string }) {
  const { landmark, selectLandmark, goHome } = useTown();
  const [v, setV] = useState(home), [size, setSize] = useState({ w: innerWidth, h: innerHeight });
  const drag = useRef<{ x: number; y: number; v: typeof HOME } | null>(null);
  const art = useMemo(() => {
    const first = COAST[0], last = COAST.at(-1), m = 60;
    return {
      land: first && last ? `${path(COAST)}L${last[0]} ${z0 - m}L${x0 - m} ${z0 - m}L${x0 - m} ${z1 + m}L${first[0]} ${z1 + m}Z` : '',
      main: EDGES.filter((e) => e.cls <= 1).map((e) => path(e.line)).join(''), minor: EDGES.filter((e) => e.cls > 1).map((e) => path(e.line)).join(''), rail: RAIL_MAIN.map(path).join(''), river: RIVERS.map(path).join(''),
    };
  }, []);
  const h = (v.w * size.h) / size.w, u = v.w / size.w;
  const zoom = (f: number) => setV((q) => ({ ...q, w: Math.min(560, Math.max(30, q.w * f)) }));
  const move = (e: PointerEvent) => { const d = drag.current; if (d) setV({ ...d.v, x: Math.min(x1, Math.max(x0, d.v.x - (e.clientX - d.x) * u)), z: Math.min(z1, Math.max(z0, d.v.z - (e.clientY - d.y) * u)) }); };
  const threeD = new URL(location.href); threeD.searchParams.delete('map');
  return (
    <div className="absolute inset-0 bg-[#69b5c2]" ref={(el) => { if (!el) return; const r = new ResizeObserver(() => setSize({ w: el.clientWidth || 1, h: el.clientHeight || 1 })); r.observe(el); return () => r.disconnect(); }}>
      <svg className="absolute inset-0 size-full cursor-grab touch-none active:cursor-grabbing" viewBox={`${v.x - v.w / 2} ${v.z - h / 2} ${v.w} ${h}`} role="img" aria-label="Map of Visakhapatnam"
        onWheel={(e) => zoom(e.deltaY > 0 ? 1.15 : 1 / 1.15)} onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); drag.current = { x: e.clientX, y: e.clientY, v }; }} onPointerMove={move} onPointerUp={() => (drag.current = null)} onPointerCancel={() => (drag.current = null)}>
        <path d={art.land} fill="#ebe5cd" stroke="#55584b" strokeWidth={1.6 * u} />
        <g fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path d={art.river} stroke="#69b5c2" strokeWidth={2 * u} /><path d={art.minor} stroke="#cdbf9f" strokeWidth={1.1 * u} />
          <path d={art.main} stroke="#8d7f63" strokeWidth={4 * u} /><path d={art.main} stroke="#fff8e6" strokeWidth={2.6 * u} /><path d={art.rail} stroke="#4a4540" strokeWidth={1.6 * u} strokeDasharray={`${5 * u} ${3 * u}`} />
        </g>
      </svg>
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {LANDMARKS.map((l) => (
          <button key={l.id} type="button" aria-label={`Open ${l.name}`} onClick={() => selectLandmark(l.id)} className="group pointer-events-auto absolute top-0 left-0 grid size-7 place-items-center rounded-full border-2 border-[#fffdf6] text-xs font-bold text-white shadow-md hover:z-10"
            style={{ background: GROUPS[GROUP_OF[l.id]].color, outline: landmark === l.id ? '3px solid #252821' : undefined, transform: `translate(${(l.anchor[0] - v.x) / u + size.w / 2 - 14}px, ${(l.anchor[2] - v.z) / u + size.h / 2 - 14}px)` }}>
            {landmarkNo(l.id)}
            <span className="pointer-events-none absolute top-full mt-1 hidden rounded-md bg-[#fbf8ee] px-2 py-0.5 text-xs font-semibold whitespace-nowrap text-[#252821] group-hover:block group-focus-visible:block">{l.name}</span>
          </button>
        ))}
      </div>
      <div className="pointer-events-none absolute inset-x-0 top-0 flex flex-wrap items-start gap-3 p-3 sm:p-6">
        <h1 className="sheet pill m-0 text-[17px]"><span className="font-normal">MY Town /</span> <span className="font-bold uppercase">Visakhapatnam</span></h1>
        <p role="status" className="sheet pointer-events-auto m-0 max-w-md rounded-2xl px-4 py-2.5 text-sm">{why ?? 'This is the simple map.'} <a className="font-semibold text-inherit underline" href={threeD.toString()}>Try the 3D map</a></p>
      </div>
      <div className={`sheet absolute right-3 bottom-8 flex flex-col overflow-hidden rounded-2xl ${landmark ? 'hidden' : ''}`}>
        <button type="button" className="knob text-xl" aria-label="Zoom in" onClick={() => zoom(1 / 1.5)}>+</button><button type="button" className="knob border-t border-line text-xl" aria-label="Zoom out" onClick={() => zoom(1.5)}>−</button><button type="button" className="knob border-t border-line text-[11px] font-bold" aria-label="Whole city" onClick={() => { setV(home()); goHome(); }}>All</button>
      </div>
      <LandmarkPanel map={false} />
      <p className="credit">© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap contributors</a></p>
    </div>
  );
}
