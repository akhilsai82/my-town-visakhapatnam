import * as THREE from 'three';
import { seeded } from '../ink/InkBuilder';
import { EDGES, NODE_COUNT, TRAINS, heightAt, seaAt, type P2, type RoadClass } from './geo';
import { project } from './projection';
import { roadScale, view } from './view';

/**
 * Traffic model. Vehicles drive the real road graph: at each junction they pick a
 * connecting road, keep left, and hold a gap to whoever is ahead. Plain objects mutated
 * once per frame by scene/Vehicles.tsx; the UI samples them a few times a second.
 * It is a simulation, not live traffic.
 */
export type VehicleKind = 'auto' | 'bus' | 'car' | 'bike' | 'train' | 'ship';
export interface Vehicle {
  id: string; kind: VehicleKind; label: string; route: string; color: string;
  /** Current and cruising speed in units per second, and what one unit reads as in the pill. */
  v: number; cruise: number; readout: number; unit: 'km/h' | 'knots';
  length: number; pos: THREE.Vector3; heading: number; pitch: number;
  /** Kilometres covered on the map since the page opened. */
  trip: number;
}
interface Path { x: Float32Array; z: Float32Array; s: Float32Array; total: number }
interface Lane extends Path { from: number; to: number; cls: RoadClass; name: string; offset: number; twin: Lane | null; queue: Driver[]; weight: number }
export interface Driver extends Vehicle { lane: Lane; next: Lane; s: number }
export interface Convoy extends Vehicle { path: Path; s: number; dir: 1 | -1; cars: number; gap: number; cargo: boolean }
export interface Ship extends Vehicle { path: Path; s: number }

const toPath = (l: readonly P2[]): Path => {
  const x = Float32Array.from(l, (p) => p[0]), z = Float32Array.from(l, (p) => p[1]), s = new Float32Array(l.length);
  for (let i = 1; i < l.length; i++) s[i] = s[i - 1] + Math.hypot(x[i] - x[i - 1], z[i] - z[i - 1]);
  return { x, z, s, total: s[l.length - 1] };
};
const hit = { x: 0, z: 0, dx: 1, dz: 0 };
/** Position and direction at distance s, by binary search. */
export function along(p: Path, s: number) {
  let a = 0, b = p.s.length - 1;
  while (b - a > 1) { const m = (a + b) >> 1; if (p.s[m] <= s) a = m; else b = m; }
  const d = p.s[b] - p.s[a] || 1e-6, t = Math.min(1, Math.max(0, (s - p.s[a]) / d));
  hit.dx = (p.x[b] - p.x[a]) / d; hit.dz = (p.z[b] - p.z[a]) / d;
  hit.x = p.x[a] + (p.x[b] - p.x[a]) * t; hit.z = p.z[a] + (p.z[b] - p.z[a]) * t;
  return hit;
}

// ---------------------------------------------------------------- the road network
const [CX, CZ] = project(17.725, 83.3);
const lanes: Lane[] = [], leaving: Lane[][] = Array.from({ length: NODE_COUNT }, () => []);
/** Lane centres, as a share of the road's half-width. One-way carriageways hug their outer edge, clear of the opposite one. */
const HALF = [0.36, 0.3, 0.25, 0.18];
for (const e of EDGES) {
  if (!e.open) continue;
  const mid = e.line[e.line.length >> 1], far = Math.hypot(mid[0] - CX, mid[1] - CZ);
  const make = (line: readonly P2[], from: number, to: number): Lane => {
    const p = toPath(line);
    return { ...p, from, to, cls: e.cls, name: e.name, offset: HALF[e.cls] * (e.oneway ? 0.42 : 0.5), twin: null, queue: [], weight: p.total * [2.6, 2.2, 1.3, 0.55][e.cls] * (0.12 + Math.exp(-((far / 85) ** 2))) };
  };
  const a = make(e.line, e.a, e.b);
  lanes.push(a); leaving[e.a].push(a);
  if (!e.oneway) { const b = make([...e.line].reverse(), e.b, e.a); a.twin = b; b.twin = a; lanes.push(b); leaving[e.b].push(b); }
}

const rnd = seeded(2027);
function choose(l: Lane): Lane {
  const all = leaving[l.to], options = all.length > 1 ? all.filter((o) => o !== l.twin) : all;
  if (!options.length) return l.twin ?? all[0] ?? l;
  const n = l.x.length, hx = l.x[n - 1] - l.x[n - 2], hz = l.z[n - 1] - l.z[n - 2], hl = Math.hypot(hx, hz) || 1;
  let sum = 0;
  const w = options.map((o) => {
    const dx = o.x[1] - o.x[0], dz = o.z[1] - o.z[0], cos = (hx * dx + hz * dz) / (hl * (Math.hypot(dx, dz) || 1));
    const k = Math.max(0.03, 0.25 + cos) * (o.cls <= l.cls ? 1.6 : 0.55) * (0.15 + Math.min(1, o.weight / o.total)); // mostly straight on, towards town
    sum += k;
    return k;
  });
  let r = rnd() * sum;
  for (let i = 0; i < options.length; i++) if ((r -= w[i]) <= 0) return options[i];
  return options[0];
}

const KIND = {
  auto: { label: 'Auto-rickshaw', cruise: 0.62, length: 0.42 }, car: { label: 'Car', cruise: 0.85, length: 0.5 },
  bus: { label: 'APSRTC bus', cruise: 0.6, length: 0.9 }, bike: { label: 'Motorcycle', cruise: 0.8, length: 0.3 },
};
export const CAR_COLORS = ['#f6f1e6', '#c8434a', '#4f93bf', '#f0b22e', '#d9dcda', '#3f6fa3', '#d9703a'];
const ROAD_VEHICLES = 460;
const MIX: (keyof typeof KIND)[] = ['car', 'auto', 'car', 'bike', 'bus', 'car', 'auto', 'bike', 'car', 'auto'];
export const BUS_COUNT = Math.round((ROAD_VEHICLES * MIX.filter((k) => k === 'bus').length) / MIX.length);

export const drivers: Driver[] = [];
{
  const total = lanes.reduce((s, l) => s + l.weight, 0);
  let seen = 0, n = 0;
  for (const l of lanes) {
    seen += l.weight;
    const upTo = Math.round((seen / total) * ROAD_VEHICLES), count = upTo - n;
    for (let i = count - 1; i >= 0; i--, n++) {
      const kind = MIX[(n * 7 + 3) % MIX.length], k = KIND[kind], cruise = k.cruise * (0.88 + rnd() * 0.24);
      const d: Driver = { id: `road-${n}`, kind, label: k.label, route: l.name, color: kind === 'car' || kind === 'bike' ? CAR_COLORS[Math.floor(rnd() * CAR_COLORS.length)] : '#ffffff', v: cruise, cruise, readout: 52, unit: 'km/h', length: k.length, pos: new THREE.Vector3(), heading: 0, pitch: 0, trip: 0, lane: l, next: l, s: (l.total * (i + 0.5)) / count };
      d.next = choose(l);
      l.queue.push(d); // front of the queue is furthest along
      drivers.push(d);
    }
  }
}

// ---------------------------------------------------------------- railways and shipping
export const CAR_GAP = 0.98;
export const convoys: Convoy[] = TRAINS.map((t, i) => {
  const path = toPath(t.line), cars = t.kind === 'cargo' ? 14 : i ? 7 : 10;
  return { id: `train-${i}`, kind: 'train', label: t.name, route: t.route, color: '#ffffff', v: 0.6, cruise: t.kind === 'cargo' ? 0.75 : 1.15, readout: 62, unit: 'km/h', length: cars * CAR_GAP, pos: new THREE.Vector3(), heading: 0, pitch: 0, trip: 0, path, s: path.total * [0.8, 0.25, 0.55][i % 3], dir: i % 2 ? 1 : -1, cars, gap: CAR_GAP, cargo: t.kind === 'cargo' };
});
const seaLane = (pts: [number, number][]) => {
  const c = new THREE.CatmullRomCurve3(pts.map(([a, b]) => { const [x, z] = project(a, b); return new THREE.Vector3(x, 0, z); }), true, 'centripetal');
  const l = c.getSpacedPoints(160).map((p) => [p.x, p.z] as const);
  if (import.meta.env.DEV) { const dry = l.filter(([x, z]) => seaAt(x, z) > -0.7); if (dry.length) console.warn(`Shipping lane from ${pts[0]} touches land at ${dry.length} points`); }
  return toPath(l);
};
export const ships: Ship[] = ([
  ['Cargo ship', 'Outer harbour – Bay of Bengal', 0.34, [[17.686, 83.315], [17.678, 83.335], [17.69, 83.37], [17.715, 83.40], [17.735, 83.43], [17.72, 83.45], [17.69, 83.42], [17.672, 83.375], [17.668, 83.335], [17.677, 83.315]]],
  ['Bulk carrier', 'Gangavaram Port approach', 0.28, [[17.622, 83.262], [17.61, 83.29], [17.62, 83.33], [17.64, 83.36], [17.625, 83.37], [17.595, 83.33], [17.59, 83.29], [17.605, 83.262]]],
  ['Container ship', 'Coastal route – northbound', 0.4, [[17.66, 83.42], [17.72, 83.47], [17.78, 83.50], [17.83, 83.53], [17.82, 83.55], [17.76, 83.53], [17.69, 83.49], [17.64, 83.44]]],
  ['Fishing trawler', 'Visakhapatnam Fishing Harbour', 0.3, [[17.70, 83.325], [17.709, 83.345], [17.728, 83.362], [17.738, 83.38], [17.722, 83.378], [17.70, 83.355], [17.69, 83.33]]],
  ['Fishing trawler', 'Bheemili coast', 0.3, [[17.876, 83.468], [17.86, 83.45], [17.835, 83.432], [17.825, 83.445], [17.845, 83.47], [17.872, 83.49]]],
] as [string, string, number, [number, number][]][]).map(([label, route, cruise, pts], i) => {
  const path = seaLane(pts);
  return { id: `ship-${i}`, kind: 'ship', label, route, color: '#ffffff', v: cruise, cruise, readout: 32, unit: 'knots', length: 3, pos: new THREE.Vector3(), heading: 0, pitch: 0, trip: 0, path, s: path.total * ((i * 0.27) % 1) };
});

export const vehicles: Vehicle[] = [...drivers, ...convoys, ...ships];
const byId = new Map(vehicles.map((v) => [v.id, v]));
export const vehicleById = (id: string | null) => (id ? byId.get(id) : undefined);

const angle = (a: number, b: number, k: number) => { let d = b - a; d -= Math.round(d / (Math.PI * 2)) * Math.PI * 2; return a + d * k; };

function place(d: Driver, dt: number, wide: number) {
  const h = along(d.lane, d.s), o = d.lane.offset * wide; // keep left
  const x = h.x + h.dz * o, z = h.z - h.dx * o;
  if (!dt) { d.pos.set(x, heightAt(x, z), z); d.heading = Math.atan2(-h.dz, h.dx); return; }
  // Ease towards the lane, which rounds off corners as vehicles turn
  const k = 1 - Math.exp(-dt * 5);
  d.pos.x += (x - d.pos.x) * k; d.pos.z += (z - d.pos.z) * k;
  d.heading = angle(d.heading, Math.atan2(-h.dz, h.dx), k);
  const y = heightAt(d.pos.x, d.pos.z), ahead = heightAt(d.pos.x + Math.cos(d.heading) * 0.5, d.pos.z - Math.sin(d.heading) * 0.5);
  d.pos.y = y; d.pitch = Math.atan((ahead - y) / 0.5) * 0.8;
}
drivers.forEach((d) => place(d, 0, 1));

export function stepSimulation(dt: number) {
  const wide = roadScale(view.zoom), space = 0.7 + wide * 0.3; // symbols are bigger from afar, so queue further apart
  for (const lane of lanes) {
    const q = lane.queue;
    for (let i = 0; i < q.length; i++) {
      const me = q[i];
      let gap: number;
      if (i) gap = q[i - 1].s - me.s - (q[i - 1].length + me.length) * 0.5 * space;
      else { const t = me.next.queue.at(-1); gap = t && t !== me ? lane.total - me.s + t.s - (t.length + me.length) * 0.5 * space : Infinity; }
      const room = THREE.MathUtils.clamp((gap - 0.08) / 0.7, 0, 1), left = lane.total - me.s;
      const corner = left < 0.6 && me.next.cls > 1 ? 0.6 : 1; // ease off for junctions
      me.v += (me.cruise * [1.25, 1, 0.9, 0.75][lane.cls] * room * corner - me.v) * Math.min(1, dt * 3);
      me.s += me.v * dt; me.trip += (me.v * dt) / 10;
    }
    while (q.length && q[0].s >= lane.total) {
      const me = q.shift()!;
      me.s = Math.min(me.s - lane.total, me.next.total * 0.5);
      me.lane = me.next;
      me.next = choose(me.lane);
      if (me.lane.name) me.route = me.lane.name;
      me.lane.queue.push(me);
    }
  }
  for (const d of drivers) place(d, dt, wide);
  for (const t of convoys) {
    // Push-pull: ease to a halt at each end of the line, then head back
    const span = t.cars * t.gap * trainScale(), lo = span + 0.5, hi = t.path.total - 0.5, end = t.dir > 0 ? hi - t.s : t.s - lo;
    t.v += (t.cruise * THREE.MathUtils.clamp(end / 8, 0.08, 1) - t.v) * Math.min(1, dt * 1.5);
    t.s = THREE.MathUtils.clamp(t.s + t.v * dt * t.dir, lo, hi);
    t.trip += (t.v * dt) / 10;
    if (end < 0.05) t.dir = t.dir > 0 ? -1 : 1;
    const h = along(t.path, t.s - span / 2);
    t.pos.set(h.x, heightAt(h.x, h.z), h.z); t.heading = Math.atan2(-h.dz, h.dx);
  }
  for (const s of ships) {
    s.s = (s.s + s.v * dt) % s.path.total; s.trip += (s.v * dt) / 10;
    const h = along(s.path, s.s);
    s.pos.set(h.x, 0, h.z); s.heading = angle(s.heading, Math.atan2(-h.dz, h.dx), Math.min(1, dt * 2));
  }
}
export const trainScale = () => 1 + (roadScale(view.zoom) - 1) * 0.62;
stepSimulation(0.001);

/** Live numbers for the activity panel. */
export const countMoving = () => { let n = 0; for (const v of vehicles) if (v.v > 0.05) n++; return n; };

const POINTS = ['east', 'north-east', 'north', 'north-west', 'west', 'south-west', 'south', 'south-east'];
/** What the vehicle card shows. Every value comes from the simulation. */
export function describe(id: string | null) {
  const v = vehicleById(id);
  if (!v) return null;
  const d = 'lane' in v ? (v as Driver) : null, going = 'dir' in v && (v as Convoy).dir < 0 ? v.heading + Math.PI : v.heading;
  const share = v.v / v.cruise;
  return {
    speed: Math.round(v.v * v.readout), top: Math.round(v.cruise * v.readout), unit: v.unit, trip: v.trip,
    state: share < 0.08 ? 'Waiting' : share < 0.55 ? 'Slowing down' : 'Moving',
    heading: POINTS[((Math.round((going / Math.PI) * 4) % 8) + 8) % 8],
    on: d ? d.lane.name || 'An unnamed street' : v.route, next: d ? d.next.name || 'An unnamed street' : '',
  };
}
/** The vehicle closest to a point on the map. */
export function nearestVehicle(x: number, z: number) {
  let best = Infinity, id = vehicles[0].id;
  for (const v of vehicles) { const d = Math.hypot(v.pos.x - x, v.pos.z - z); if (d < best) { best = d; id = v.id; } }
  return id;
}
/** The next one of the same kind, going round. */
export function nextVehicle(id: string) {
  const v = vehicleById(id);
  if (!v) return id;
  const same = vehicles.filter((q) => q.kind === v.kind);
  return same[(same.indexOf(v) + 1) % same.length].id;
}
