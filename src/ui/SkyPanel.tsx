import { useMemo } from 'react';
import { useTown, type WeatherChoice } from '../store';
import { clockText, sunTimes, type Weather } from '../world/sky';
import { MoonIcon, SunIcon } from './icons';

const KINDS: [WeatherChoice, string][] = [['live', 'Live'], ['clear', 'Clear'], ['cloudy', 'Cloudy'], ['mist', 'Mist'], ['rain', 'Rain'], ['storm', 'Storm']];
const CLOUD = 'M5.500 12.500a3.300 3.300 0 0 1-.3-6.600 4.600 4.600 0 0 1 8.900-.5 3.600 3.600 0 0 1 .4 7.100z';
function WeatherIcon({ kind, night }: { kind: Weather; night: boolean }) {
  if (kind === 'clear') return night ? <MoonIcon /> : <SunIcon />;
  return (
    <svg aria-hidden viewBox="0 0 20 20" className="size-[1.25em] shrink-0 fill-current">
      <path d={CLOUD} />
      {kind === 'rain' && <path d="M6 14.500 5 18M10 14.500 9 18M14 14.500 13 18" className="stroke-current" strokeWidth="1.500" strokeLinecap="round" />}
      {kind === 'storm' && <path d="M10.500 13.500 7.500 17h2.300L9 20l3.600-4.200h-2.300z" />}
      {kind === 'mist' && <path d="M4 15h12M6 18h8" className="stroke-current" strokeWidth="1.500" strokeLinecap="round" />}
    </svg>
  );
}

/** The time of day and the weather over the map: really Vizag's, until you choose otherwise. */
export function SkyPanel() {
  const { hour, live, weather, reading, weatherDown, skyOpen, night, setSky, setHour, setLive, setWeather } = useTown();
  const { rise, set } = useMemo(sunTimes, []);
  const kind = weather === 'live' ? (reading?.kind ?? 'clear') : weather, ours = live && weather === 'live';
  return (
    <div className="relative max-sm:static">
      <button type="button" className="sheet pill label" aria-expanded={skyOpen} aria-label="Time and weather" onClick={() => setSky(!skyOpen)}>
        <WeatherIcon kind={kind} night={night} />
        <span className="max-sm:hidden">{weather === 'live' && reading ? `${reading.temp}°C` : 'Sky'}</span>
      </button>
      {skyOpen && (
        <section aria-label="Time and weather" className="sheet absolute right-0 z-10 mt-2 w-[340px] max-w-[calc(100vw-24px)] rounded-2xl p-5 max-sm:right-3 max-sm:left-3 max-sm:w-auto">
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="m-0 text-2xl leading-none font-semibold tabular-nums">{clockText(hour)}</h2>
            <span className="text-[13px] text-soft">{live ? 'Now in Vizag' : 'Your chosen time'}</span>
          </div>
          <input
            type="range" min={0} max={23.75} step={0.25} value={Math.min(23.75, hour)} aria-label="Time of day" aria-valuetext={clockText(hour)} className="sky-range mt-4 w-full"
            style={{ '--rise': `${(rise / 23.75) * 100}%`, '--set': `${(set / 23.75) * 100}%` } as React.CSSProperties}
            onChange={(e) => setHour(+e.target.value)} onKeyDown={(e) => { if (e.key !== 'Escape') e.stopPropagation(); }}
          />
          <p className="m-0 mt-1 flex justify-between text-[13px] text-soft"><span>Sunrise {clockText(rise)}</span><span>Sunset {clockText(set)}</span></p>
          <div role="group" aria-label="Weather" className="mt-4 grid grid-cols-3 gap-1.5">
            {KINDS.map(([k, name]) => <button key={k} type="button" aria-pressed={weather === k} onClick={() => setWeather(k)} className="rounded-xl bg-[var(--well)] px-2 py-2 text-sm font-medium aria-pressed:bg-ink aria-pressed:text-paper">{name}</button>)}
          </div>
          <p className="m-0 mt-4 text-sm">{reading ? <>In Vizag at {reading.at}: <b className="font-semibold">{reading.temp}°C, {reading.name.toLowerCase()}</b>, wind {reading.wind} km/h, humidity {reading.humidity}%.</> : weatherDown ? 'Live weather can’t be reached, so the sky is shown clear.' : 'Checking the weather…'}{reading && weatherDown && ' This is the last reading; the weather service can’t be reached now.'}</p>
          <p className="m-0 mt-1 text-[13px] text-soft">Weather data by <a className="text-inherit underline" href="https://open-meteo.com/" target="_blank" rel="noreferrer">Open-Meteo.com</a></p>
          {!ours && <button type="button" className="mt-4 w-full rounded-xl border border-line px-3 py-2 text-sm font-semibold hover:bg-[var(--well)]" onClick={setLive}>Back to live time and weather</button>}
        </section>
      )}
    </div>
  );
}
