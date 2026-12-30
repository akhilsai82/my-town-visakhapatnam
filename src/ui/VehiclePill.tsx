import { useTown } from '../store';
import { describe, nextVehicle, vehicleById } from '../world/simulation';
import { useSample } from './useSample';

/** Card for the selected vehicle. Readings come from the simulation, never from live traffic. */
export function VehiclePill() {
  const id = useTown((s) => s.vehicle), following = useTown((s) => s.following), { goHome, followVehicle, setFollowing } = useTown.getState();
  const json = useSample(() => JSON.stringify(describe(useTown.getState().vehicle)), 250);
  const v = vehicleById(id), d = JSON.parse(json) as ReturnType<typeof describe>;
  if (!v || !d) return null;
  const rows: [string, string][] = [[v.kind === 'train' || v.kind === 'ship' ? 'Route' : 'On', d.on], ...(d.next && d.next !== d.on ? [['Turning into', d.next] as [string, string]] : []), ['Heading', d.heading], ['Usual speed', `${d.top} ${d.unit}`], ['Covered so far', `${d.trip.toFixed(1)} km`]];
  return (
    <section data-hud key={id} aria-label={`${v.label}, selected vehicle`} className="sheet slide-in absolute z-20 rounded-3xl p-5 [--from-y:30px] max-sm:inset-x-3 max-sm:bottom-9 sm:bottom-[3.7vh] sm:left-1/2 sm:w-[380px] sm:-translate-x-1/2">
      <div className="flex items-start gap-3">
        <span aria-hidden className="mt-1.5 size-3 shrink-0 rounded-full border border-ink/40" style={{ background: v.kind === 'auto' ? '#f0b22e' : v.kind === 'bus' ? '#c8434a' : v.kind === 'train' ? '#3f6fa3' : v.color }} />
        <div className="min-w-0 flex-1">
          <h2 className="m-0 text-lg leading-tight font-bold">{v.label}</h2>
          <p className="m-0 text-[13px] text-soft">{d.state}. Simulated, not live.</p>
        </div>
        <p className="m-0 leading-none whitespace-nowrap"><span className="text-3xl font-semibold tabular-nums">{d.speed}</span> <span className="text-xs text-soft">{d.unit}</span></p>
        <button type="button" onClick={goHome} aria-label="Close vehicle card" className="knob -mt-2 -mr-2 rounded-full">✕</button>
      </div>
      <dl className="mt-3 mb-0 grid grid-cols-[auto_1fr] gap-x-5 gap-y-1 border-t border-line pt-3 text-sm max-sm:hidden">
        {rows.map(([k, t]) => <div key={k} className="contents"><dt className="text-soft">{k}</dt><dd className="m-0 truncate text-right font-medium tabular-nums">{t}</dd></div>)}
      </dl>
      <p className="mt-2 mb-0 truncate text-sm sm:hidden">{d.on}, heading {d.heading}</p>
      <div className="mt-4 flex gap-2 max-sm:mt-3">
        <button type="button" aria-pressed={following} onClick={() => setFollowing(!following)} className="flex-1 rounded-full bg-ink px-4 py-2.5 text-sm font-semibold text-paper hover:opacity-85">{following ? 'Stop following' : 'Follow'}</button>
        <button type="button" onClick={() => followVehicle(nextVehicle(id!))} className="flex-1 rounded-full border border-line px-4 py-2.5 text-sm font-semibold hover:bg-ink/10">Next {v.kind === 'bike' ? 'motorcycle' : v.kind === 'auto' ? 'auto' : v.kind}</button>
      </div>
    </section>
  );
}
