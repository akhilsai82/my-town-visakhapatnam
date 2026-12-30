import { create } from 'zustand';
import type { LandmarkId } from './data/landmarks';
import type { Group } from './data/stories';
import { hourNow, isNight, type Weather } from './world/sky';
import type { Reading } from './world/weather';

/**
 * UI state only. Anything that changes every frame (vehicle positions, the
 * day→night blend) lives in plain mutable modules so React never re-renders
 * at 60 fps. See world/simulation.ts and ink/materials.ts.
 */
export type Quality = 'high' | 'low';
export interface Place { name: string; x: number; z: number }
export type Chapter = 'intro' | 'years' | 'look' | 'place';
export type WeatherChoice = Weather | 'live';
interface TownState {
  /** Follows from the hour: true once the sun is properly down. */
  night: boolean;
  /** Time of day shown on the map, 0–24 in India, and whether it is simply the real time. */
  hour: number;
  live: boolean;
  /** Set when the Day/Night switch was used, so the sun sweeps across instead of jumping. */
  sweep: boolean;
  weather: WeatherChoice;
  reading: Reading | null;
  weatherDown: boolean;
  skyOpen: boolean;
  landmark: LandmarkId | null;
  /** Which section of the landmark's page is being read, and which part of the model is picked out. */
  chapter: Chapter;
  part: number | null;
  about: boolean;
  /** Only this kind of landmark is highlighted. */
  group: Group | null;
  vehicle: string | null;
  /** Whether the camera is travelling with the selected vehicle. */
  following: boolean;
  /** A neighbourhood picked in search. */
  place: Place | null;
  menuOpen: boolean;
  hovered: LandmarkId | null;
  /** Bumped to send the camera home even if nothing is selected. */
  homeTick: number;
  /** The guided tour: which stop we are at, and whether it is paused. */
  tour: { stop: number; paused: boolean } | null;
  quality: Quality;
  /** 'lost' while the browser has taken the WebGL context away. */
  graphics: 'ok' | 'lost';
  /** False once the visitor has chosen a quality themselves. */
  autoQuality: boolean;

  toggleNight: () => void;
  setHour: (hour: number, live?: boolean) => void;
  setWeather: (w: WeatherChoice) => void;
  setLive: () => void;
  setSky: (open: boolean) => void;
  selectLandmark: (id: LandmarkId | null) => void;
  followVehicle: (id: string | null) => void;
  setFollowing: (on: boolean) => void;
  setChapter: (c: Chapter) => void;
  setPart: (i: number | null) => void;
  setAbout: (open: boolean) => void;
  setGroup: (g: Group | null) => void;
  goToPlace: (p: Place) => void;
  setMenu: (open: boolean) => void;
  setHovered: (id: LandmarkId | null) => void;
  goHome: () => void;
  startTour: () => void;
  stepTour: (by: number) => void;
  pauseTour: (paused: boolean) => void;
  setQuality: (q: Quality, auto?: boolean) => void;
}

/** North along the coast, then back through the city to the port and the steel plant. */
export const TOUR: readonly LandmarkId[] = ['dolphins-nose', 'ross-hill', 'port', 'rk-beach', 'jagadamba', 'vmrda-park', 'kailasagiri', 'zoo', 'rushikonda', 'stadium', 'simhachalam', 'station', 'steel-plant'];
const clear = { landmark: null, vehicle: null, place: null, menuOpen: false, skyOpen: false, tour: null, chapter: 'intro', part: null, about: false, following: false } as const;

export const useTown = create<TownState>((set) => ({
  ...clear, hour: hourNow(), live: true, sweep: false, night: isNight(hourNow()), weather: 'live', reading: null, weatherDown: false, group: null, hovered: null, homeTick: 0, quality: 'high', graphics: 'ok', autoQuality: true,

  toggleNight: () => set((s) => ({ night: !s.night, hour: s.night ? 10.5 : 20.5, live: false, sweep: true })),
  setHour: (hour, live = false) => set({ hour, live, sweep: false, night: isNight(hour) }),
  setWeather: (weather) => set({ weather }),
  setLive: () => set({ weather: 'live', live: true, sweep: true, hour: hourNow(), night: isNight(hourNow()) }),
  setSky: (skyOpen) => set({ skyOpen, menuOpen: false }),
  selectLandmark: (landmark) => set({ ...clear, landmark }),
  followVehicle: (vehicle) => set({ ...clear, vehicle, following: !!vehicle }),
  setFollowing: (following) => set({ following }),
  setChapter: (chapter) => set((s) => (s.chapter === chapter ? {} : { chapter, part: null })),
  setPart: (part) => set({ part }),
  setAbout: (about) => set({ about, menuOpen: false, skyOpen: false }),
  setGroup: (group) => set({ group }),
  goToPlace: (place) => set({ ...clear, place }),
  setMenu: (menuOpen) => set({ menuOpen, skyOpen: false }),
  setHovered: (hovered) => set({ hovered }),
  goHome: () => set((s) => ({ ...clear, homeTick: s.homeTick + 1 })),
  startTour: () => set({ ...clear, tour: { stop: 0, paused: false } }),
  stepTour: (by) => set((s) => {
    if (!s.tour) return {};
    const stop = s.tour.stop + by;
    return stop >= TOUR.length ? { ...clear, homeTick: s.homeTick + 1 } : { tour: { ...s.tour, stop: Math.max(0, stop) } };
  }),
  pauseTour: (paused) => set((s) => (s.tour ? { tour: { ...s.tour, paused } } : {})),
  setQuality: (quality, auto = false) => set({ quality, autoQuality: auto }),
}));
