import { useTown } from '../store';
import { hourNow, type Weather } from './sky';

/** Current weather for the city from Open-Meteo: free, no key, CC BY 4.0. Only the city's own coordinates are sent. */
const URL = 'https://api.open-meteo.com/v1/forecast?latitude=17.71&longitude=83.31&current=temperature_2m,weather_code,cloud_cover,wind_speed_10m,relative_humidity_2m&timezone=Asia%2FKolkata';
export interface Reading { temp: number; wind: number; humidity: number; name: string; kind: Weather; at: string }

/** WMO weather codes, in words and as one of the map's own kinds of weather. */
function decode(code: number, cloud: number): [string, Weather] {
  if (code >= 95) return ['Thunderstorm', 'storm'];
  if (code >= 80) return ['Showers', 'rain'];
  if (code >= 61) return [code === 61 ? 'Light rain' : 'Rain', 'rain'];
  if (code >= 51) return ['Drizzle', 'rain'];
  if (code === 45 || code === 48) return ['Fog', 'mist'];
  if (code === 3 || cloud > 80) return ['Overcast', 'cloudy'];
  if (code === 2) return ['Partly cloudy', cloud > 55 ? 'cloudy' : 'clear'];
  return [code === 1 ? 'Mostly clear' : 'Clear', 'clear'];
}
async function read() {
  try {
    const r = await fetch(URL, { signal: AbortSignal.timeout(8000), referrerPolicy: 'no-referrer' });
    if (!r.ok) throw new Error(String(r.status));
    const c = (await r.json()).current, n = [c.temperature_2m, c.weather_code, c.cloud_cover, c.wind_speed_10m, c.relative_humidity_2m];
    if (!n.every(Number.isFinite)) throw new Error('unexpected answer');
    const [name, kind] = decode(n[1], n[2]);
    useTown.setState({ reading: { temp: Math.round(n[0]), wind: Math.round(n[3]), humidity: Math.round(n[4]), name, kind, at: String(c.time).slice(11, 16) }, weatherDown: false });
  } catch {
    useTown.setState({ weatherDown: true }); // an earlier reading, if any, stays on show with its time
  }
}

/** Keeps the clock and the weather up to date while the page is open. */
export function startSky() {
  const tick = () => { const s = useTown.getState(); if (s.live) s.setHour(hourNow(), true); };
  const weather = () => { if (document.visibilityState === 'visible') void read(); };
  tick(); weather();
  const a = setInterval(tick, 20_000), b = setInterval(weather, 15 * 60_000);
  return () => { clearInterval(a); clearInterval(b); };
}
