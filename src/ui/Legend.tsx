import { LANDMARKS } from '../data/landmarks';
import { GROUP_OF, GROUPS, type Group } from '../data/stories';
import { useTown } from '../store';
import { walkers } from '../world/crowd';
import { BUS_COUNT, countMoving } from '../world/simulation';
import { useSample } from './useSample';

const clock = new Intl.DateTimeFormat('en-IN', { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata' });
const KINDS = (Object.keys(GROUPS) as Group[]).map((g) => ({ g, ...GROUPS[g], n: LANDMARKS.filter((l) => GROUP_OF[l.id] === g).length }));

/** What is moving on the map, and the kinds of landmark. Choosing a kind picks its pins out. */
export function Legend() {
  const moving = useSample(countMoving, 500), time = useSample(() => clock.format(new Date()), 5000);
  const group = useTown((s) => s.group), setGroup = useTown((s) => s.setGroup), busy = useTown((s) => s.landmark !== null || s.tour !== null || s.vehicle !== null);
  const rows: [string, number | string][] = [['Vehicles moving', moving], ['Buses', BUS_COUNT], ['People', walkers.length], ['Time in Vizag', time]];
  return (
    <section data-hud aria-label="Legend" className={`sheet absolute bottom-8 left-3 z-10 w-[clamp(190px,14.5vw,320px)] rounded-[clamp(12px,1vw,24px)] px-[clamp(14px,1.1vw,29px)] py-[clamp(8px,0.6vw,14px)] text-[clamp(12.5px,0.88vw,20px)] sm:bottom-[3.700vh] sm:left-[2.05vw] ${busy ? 'max-md:hidden' : ''}`}>
      <div className={`legend-kinds border-b border-line pb-1.5 ${busy ? 'hidden' : ''}`}>
        {KINDS.map((k) => (
          <button key={k.g} type="button" aria-pressed={group === k.g} onClick={() => setGroup(group === k.g ? null : k.g)} className={`-mx-2 flex w-[calc(100%+16px)] items-center gap-2.5 rounded-lg px-2 py-[0.28em] text-left hover:bg-ink/10 aria-pressed:bg-ink/10 aria-pressed:font-semibold ${group && group !== k.g ? 'opacity-55' : ''}`}>
            <span aria-hidden className="size-[0.72em] rounded-full" style={{ background: k.color }} /><span className="flex-1">{k.name}</span><span className="tabular-nums text-soft">{k.n}</span>
          </button>
        ))}
      </div>
      <dl title="Counts from this map's own simulation, not live traffic" className="m-0 pt-1">
        {rows.map(([name, n]) => <div key={name} className="flex items-baseline py-[0.2em]"><dt className="flex-1">{name}</dt><dd className="m-0 font-bold tabular-nums">{n}</dd></div>)}
      </dl>
      <p className="m-0 pt-[0.2em] text-[0.86em] text-soft">Simulated, not live</p>
    </section>
  );
}
