import { Component, useEffect, useState, type ReactNode } from 'react';
import { boot } from './boot';
import { startRouter } from './router';
import { typing } from './scene/CameraRig';
import { CityScene } from './scene/CityScene';
import { useTown } from './store';
import { About } from './ui/About';
import { LandmarkPanel } from './ui/LandmarkPanel';
import { Legend } from './ui/Legend';
import { MapControls } from './ui/MapControls';
import { PartMarks } from './ui/PartMarks';
import { Pins } from './ui/Pins';
import { SimpleMap } from './ui/SimpleMap';
import { TopBar } from './ui/TopBar';
import { TourCard } from './ui/TourCard';
import { VehiclePill } from './ui/VehiclePill';
import { startSky } from './world/weather';
import { nearestVehicle, nextVehicle } from './world/simulation';
import { view } from './world/view';

/** If the 3D scene throws, show the simple map in its place instead of a blank page. */
class Safe extends Component<{ children: ReactNode }, { broken: boolean }> {
  state = { broken: false };
  static getDerivedStateFromError() { return { broken: true }; }
  componentDidCatch(e: unknown) { console.error(e); boot.ready(); }
  render() { return this.state.broken ? <SimpleMap why="The 3D map ran into a problem, so this is the simple map." /> : this.props.children; }
}

function City() {
  const night = useTown((s) => s.night), graphics = useTown((s) => s.graphics);
  const [gaveUp, setGaveUp] = useState(false);

  useEffect(startRouter, []);
  useEffect(startSky, []);
  // The browser can take the graphics context away. It usually comes back; if not, fall back.
  useEffect(() => {
    if (graphics === 'ok') return;
    const id = setTimeout(() => setGaveUp(true), 6000);
    return () => clearTimeout(id);
  }, [graphics]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const s = useTown.getState(), k = e.key.toLowerCase();
      // Escape backs out one step: menu first, then the current selection.
      if (e.key === 'Escape') {
        if (s.about) return; // the dialog closes itself
        if (s.menuOpen || s.skyOpen) s.setMenu(false);
        else if (s.part !== null) s.setPart(null);
        else if (s.landmark || s.vehicle || s.tour || s.place) s.goHome();
        else if (s.group) s.setGroup(null);
      } else if (typing(e) || e.ctrlKey || e.metaKey || e.altKey || e.repeat || s.about) return;
      else if (k === 'f') { if (s.vehicle) s.setFollowing(!s.following); else s.followVehicle(nearestVehicle(view.cx, view.cz)); }
      else if (k === 'n' && s.vehicle) s.followVehicle(nextVehicle(s.vehicle));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  if (gaveUp) return <SimpleMap why="The graphics driver stopped responding, so this is the simple map." />;
  return (
    <div className={`app relative h-dvh w-full overflow-hidden ${night ? 'night' : ''}`}>
      <div className="absolute inset-0"><CityScene /></div>
      <div aria-hidden className="nightfall" />
      <Pins />
      <PartMarks />
      <TopBar />
      <Legend />
      <MapControls />
      <VehiclePill />
      <TourCard />
      <LandmarkPanel />
      <About />
      {graphics === 'lost' && <p role="status" className="sheet absolute top-1/2 left-1/2 z-40 m-0 -translate-1/2 rounded-2xl px-5 py-3">Restoring the graphics…</p>}
      <p data-hud className="credit">© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap contributors</a><button type="button" className="ml-2 underline sm:hidden" onClick={() => useTown.getState().setAbout(true)}>About</button></p>
    </div>
  );
}
export const App = () => <Safe><City /></Safe>;
