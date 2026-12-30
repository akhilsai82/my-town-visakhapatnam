import { useEffect, useRef } from 'react';
import { useTown } from '../store';

const KEYS: [string, string][] = [['Drag, WASD or arrows', 'Move'], ['Scroll, pinch, + and −', 'Zoom'], ['Right-drag, or Q and E', 'Turn'], ['F', 'Follow a vehicle, or let it go'], ['N', 'Next vehicle of that kind'], ['Esc', 'Step back']];

export function About() {
  const open = useTown((s) => s.about), setAbout = useTown((s) => s.setAbout), box = useRef<HTMLDialogElement>(null);
  useEffect(() => { const d = box.current; if (!d) return; if (open && !d.open) d.showModal(); else if (!open && d.open) d.close(); }, [open]);
  return (
    <dialog ref={box} onClose={() => { if (useTown.getState().about) setAbout(false); }} onClick={(e) => { if (e.target === e.currentTarget) setAbout(false); }} aria-labelledby="about-title" className="sheet m-auto max-h-[86dvh] w-[min(620px,calc(100%-24px))] overflow-y-auto rounded-3xl p-0 backdrop:bg-black/35">
      <div className="p-7 text-[15px] leading-relaxed sm:p-9">
        <div className="flex items-start justify-between gap-4"><h2 id="about-title" className="m-0 text-2xl leading-tight font-bold tracking-tight">About this map</h2><button type="button" onClick={() => setAbout(false)} aria-label="Close" className="knob -mt-1 -mr-2 rounded-full">✕</button></div>
        <p className="mt-3 mb-0">An illustrated map of Visakhapatnam, from Bheemili in the north to the steel plant in the south. The coast, hills, roads, railways and landmark positions come from real map data. North is up when the map opens.</p>
        <h3 className="mt-6 mb-2 text-base font-bold">Getting around</h3>
        <dl className="m-0 grid grid-cols-[auto_1fr] gap-x-6 gap-y-1.5">{KEYS.map(([k, v]) => <div key={k} className="contents"><dt className="font-semibold">{k}</dt><dd className="m-0 text-soft">{v}</dd></div>)}</dl>
        <h3 className="mt-6 mb-2 text-base font-bold">What is drawn, not measured</h3>
        <p className="m-0">Hills are 2.2 times taller than in life. Landmarks, roads and vehicles are enlarged so you can see them. The models are drawings, and most ordinary buildings are invented to fit real streets. Traffic, trains, ships and people are simulated.</p>
        <h3 className="mt-6 mb-2 text-base font-bold">Sun and weather</h3>
        <p className="m-0">The sun’s position is worked out for Visakhapatnam at the time shown, and the map opens at the real time there. The sun is kept from sinking too low so shadows stay readable. Clouds, rain and mist follow the live weather, but where each cloud floats is drawn, not measured.</p>
        <h3 className="mt-6 mb-2 text-base font-bold">Data</h3>
        <p className="m-0">Map data © <a className="text-inherit underline" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap contributors</a>, under the Open Database License. Elevation from <a className="text-inherit underline" href="https://registry.opendata.aws/terrain-tiles/" target="_blank" rel="noreferrer">Terrain Tiles</a> on AWS Open Data. Live weather by <a className="text-inherit underline" href="https://open-meteo.com/" target="_blank" rel="noreferrer">Open-Meteo.com</a>, under CC BY 4.0; your browser asks for it directly, giving only the city’s coordinates.</p>
        <p className="mt-6 mb-0"><a className="text-inherit underline" href="?map=simple">Open the simple map</a>, which works without 3D graphics.</p>
      </div>
    </dialog>
  );
}
