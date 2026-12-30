import * as THREE from 'three';

/** Where the sun really is over Visakhapatnam, and the weather values every shader shares. */
const LAT = (17.71 * Math.PI) / 180, LON = 83.31, IST = 5.5;
export const hourNow = () => (Date.now() / 36e5 + IST) % 24;
/** The sun's declination today, and how many hours the sundial differs from the wall clock. */
function season() {
  const now = new Date(Date.now() + IST * 36e5), day = (Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()) - Date.UTC(now.getUTCFullYear(), 0, 0)) / 864e5;
  const b = (2 * Math.PI * (day - 81)) / 364, drift = 9.87 * Math.sin(2 * b) - 7.53 * Math.cos(b) - 1.5 * Math.sin(b); // minutes
  return { dec: -0.4091 * Math.cos((2 * Math.PI * (day + 10)) / 365), shift: LON / 15 - IST + drift / 60 };
}
/** Direction to the sun (x east, y up, z south) and its height in degrees, at an hour of today's clock. */
export function sunAt(hour: number, out = new THREE.Vector3()) {
  const { dec, shift } = season(), h = ((hour + shift - 12) * Math.PI) / 12;
  const up = Math.sin(LAT) * Math.sin(dec) + Math.cos(LAT) * Math.cos(dec) * Math.cos(h);
  out.set(-Math.cos(dec) * Math.sin(h), up, Math.sin(LAT) * Math.cos(dec) * Math.cos(h) - Math.cos(LAT) * Math.sin(dec));
  return { dir: out, height: (Math.asin(THREE.MathUtils.clamp(up, -1, 1)) * 180) / Math.PI };
}
export const isNight = (hour: number) => sunAt(hour).height < -2.5;
/** Sunrise and sunset today, as clock hours. The sun's edge shows when its centre is 0.83° below the horizon. */
export function sunTimes() {
  const { dec, shift } = season(), cos = (Math.sin(-0.0145) - Math.sin(LAT) * Math.sin(dec)) / (Math.cos(LAT) * Math.cos(dec)), half = (Math.acos(cos) * 12) / Math.PI;
  return { rise: 12 - shift - half, set: 12 - shift + half };
}
export const clockText = (hour: number) => {
  const m = Math.round((((hour % 24) + 24) % 24) * 60) % 1440, h = Math.floor(m / 60);
  return `${h % 12 || 12}:${String(m % 60).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`;
};

export type Weather = 'clear' | 'cloudy' | 'mist' | 'rain' | 'storm';
interface Air { cloud: number; rain: number; mist: number }
export const AIR: Record<Weather, Air> = {
  clear: { cloud: 0.12, rain: 0, mist: 0 }, cloudy: { cloud: 0.8, rain: 0, mist: 0.06 }, mist: { cloud: 0.35, rain: 0, mist: 0.7 }, rain: { cloud: 0.9, rain: 0.6, mist: 0.2 }, storm: { cloud: 1, rain: 1, mist: 0.28 },
};
/** Eased towards the chosen weather by scene/Atmosphere.tsx. */
export const sky = {
  uCloud: { value: 0.12 }, uRain: { value: 0 }, uMist: { value: 0 }, uFlash: { value: 0 },
  /** Roads stay wet for a while after the rain stops. */
  uWet: { value: 0 },
  uSun: { value: new THREE.Vector3(-0.5, 0.78, 0.36).normalize() },
  /** Colour and strength of whatever is glittering on the water: sun by day, moon by night. */
  uGlow: { value: new THREE.Color(1, 1, 1) },
  uSky: { value: new THREE.Color('#cfe6ea') },
  uTime: { value: 0 },
};
