import { useEffect, useMemo, useState } from 'react';
import { LANDMARKS, landmarkNo } from '../data/landmarks';
import { PLACES } from '../data/places';
import { useTown } from '../store';
import { SkyPanel } from './SkyPanel';
import { CompassIcon, MoonIcon, PinIcon, SunIcon } from './icons';

export function TopBar() {
  const { setAbout, night, menuOpen, landmark, tour, toggleNight, setMenu, selectLandmark, goToPlace, goHome, startTour } = useTown();
  const [query, setQuery] = useState('');
  useEffect(() => { if (!menuOpen) setQuery(''); }, [menuOpen]);
  const { landmarks, places } = useMemo(() => {
    const q = query.trim().toLowerCase();
    return {
      landmarks: LANDMARKS.filter((l) => `${l.name} ${l.category} ${l.telugu}`.toLowerCase().includes(q)),
      places: q ? PLACES.filter((p) => p.name.toLowerCase().includes(q)).slice(0, 8) : [],
    };
  }, [query]);
  const openFirst = () => { if (landmarks[0]) selectLandmark(landmarks[0].id); else if (places[0]) goToPlace(places[0]); };

  return (
    <nav className="pointer-events-none absolute inset-x-0 top-0 z-30 flex flex-wrap items-start justify-between gap-2 p-3 sm:px-[2.05vw] sm:py-[3.8vh]">
      <h1 data-hud className="sheet pill m-0 text-[clamp(15px,1.2vw,31px)]">
        <span className="brand font-normal">MY Town</span>
        <span aria-hidden className="-mx-0.5 font-normal">/</span>
        <span className="font-bold uppercase">Visakhapatnam</span>
      </h1>

      <div data-hud className="pointer-events-auto flex flex-wrap gap-3 max-sm:gap-2">
        <button type="button" className="sheet pill label" onClick={tour ? goHome : startTour} aria-pressed={!!tour}>
          <span className="icon max-sm:hidden"><CompassIcon /></span><span>{tour ? 'End tour' : <>Explore<span className="hidden sm:inline"> City</span></>}</span>
        </button>

        <div className="relative">
          <button type="button" className="sheet pill label" aria-expanded={menuOpen} onClick={() => setMenu(!menuOpen)}>
            <span className="icon max-sm:hidden"><PinIcon /></span>Landmarks <svg aria-hidden viewBox="0 0 10 7" className={`w-2.5 fill-current transition-transform ${menuOpen ? 'rotate-180' : ''}`}><path d="M0 0h10L5 7z" /></svg>
          </button>
          {menuOpen && (
            <div className="sheet absolute right-0 mt-2 w-80 max-w-[calc(100vw-24px)] overflow-hidden rounded-2xl max-sm:right-auto max-sm:-left-24">
              <div className="border-b border-line p-2">
                <input
                  type="search" autoFocus value={query} placeholder="Search landmarks and areas" aria-label="Search landmarks and areas"
                  className="w-full rounded-xl bg-[var(--well)] px-3 py-2 text-[15px] text-ink outline-none placeholder:text-soft"
                  onChange={(e) => setQuery(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') openFirst(); }}
                />
              </div>
              <ul className="m-0 max-h-[min(62dvh,560px)] list-none overflow-y-auto p-1.5">
                {landmarks.map((l) => (
                  <li key={l.id}>
                    <button type="button" aria-current={landmark === l.id || undefined} className="flex w-full items-baseline gap-3 rounded-xl px-3 py-2 text-left hover:bg-ink/10 aria-[current]:bg-ink/10" onClick={() => selectLandmark(l.id)}>
                      <span className="text-xs font-semibold tabular-nums text-accent">{landmarkNo(l.id)}</span>
                      <span>
                        <span className="block text-[15px] leading-snug">{l.name}</span>
                        <span className="block text-xs text-soft">{l.category}</span>
                      </span>
                    </button>
                  </li>
                ))}
                {places.map((p) => (
                  <li key={p.name}>
                    <button type="button" className="flex w-full items-baseline gap-3 rounded-xl px-3 py-2 text-left text-[15px] hover:bg-ink/10" onClick={() => goToPlace(p)}>
                      <span aria-hidden className="w-4 text-center text-accent">•</span><span className="flex-1">{p.name}</span><span className="text-xs text-soft">Area</span>
                    </button>
                  </li>
                ))}
                {!landmarks.length && !places.length && <li className="px-3 py-4 text-sm text-soft">Nothing on this map matches “{query}”.</li>}
              </ul>
            </div>
          )}
        </div>

        <SkyPanel />

        <button type="button" className="sheet pill label max-sm:hidden" onClick={() => setAbout(true)}>About</button>

        <button
          type="button"
          className="sheet pill label day-night"
          onClick={toggleNight}
          aria-label={night ? 'Switch to day' : 'Switch to night'}
        >
          <span className="inline-flex items-center gap-0.5">
            {/* Phones only have room for the active mode */}
            <span className={`inline-flex items-center gap-1.5 ${night ? 'mode max-sm:hidden' : 'mode mode-on'}`}><span className="sun"><SunIcon /></span> Day</span>
            <span aria-hidden className="font-normal opacity-60 max-sm:hidden">/</span>
            <span className={`inline-flex items-center gap-1.5 ${night ? 'mode mode-on' : 'mode max-sm:hidden'}`}><MoonIcon /> Night</span>
          </span>
        </button>
      </div>
    </nav>
  );
}
