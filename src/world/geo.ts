import { SITES } from '../data/sites';
import { project } from './projection';

/**
 * The real-world map, loaded once by main.tsx before the app starts. Built from
 * OpenStreetMap and elevation tiles by scripts/build-geo.mjs.
 * World: 1 unit = 100 m, x = east, y = up, z = south.
 */
export type P2 = readonly [number, number];
export type RoadClass = 0 | 1 | 2 | 3; // highway, primary, secondary, tertiary
export interface RoadEdge { a: number; b: number; oneway: boolean; cls: RoadClass; name: string; open: boolean; line: P2[] }
export interface TrainRoute { name: string; route: string; kind: 'passenger' | 'cargo'; line: P2[] }
interface Bounds { x0: number; x1: number; z0: number; z1: number; w: number; h: number; hw: number; hh: number; cell: number }

export const COVER = { open: 0, urban: 1, commercial: 2, industrial: 3, forest: 4, scrub: 5, park: 6, farm: 7, sand: 8, military: 9, wetland: 10, quarry: 11 } as const;

export interface Town { n: number; x: Float32Array; z: Float32Array; turn: Float32Array; kind: Uint8Array; infill: Uint8Array; size: Float32Array; tall: Float32Array; tone: Uint8Array }

export let BOUNDS: Bounds;
export let heights: Float32Array;
export let sea: Float32Array;
export let lake: Float32Array;
export let cover: Uint8Array;
export let EDGES: RoadEdge[] = [];
export let NODE_COUNT = 0;
export let STREETS: P2[][] = [];
export let RAIL_MAIN: P2[][] = [];
export let RAIL_SIDE: P2[][] = [];
export let RIVERS: P2[][] = [];
export let RUNWAYS: P2[][] = [];
export let TAXIWAYS: P2[][] = [];
/** The open-sea shore, south-west to north-east; the sea is on the right of travel. */
export let COAST: P2[] = [];
export let TRAINS: TrainRoute[] = [];
export let TOWN: Town;

const unpack = (f: number[]): P2[] => {
  const out: P2[] = [];
  let x = 0, z = 0;
  for (let i = 0; i < f.length; i += 2) out.push([(x += f[i]) / 100, (z += f[i + 1]) / 100]);
  return out;
};
/** Fetch with a time limit and one retry, so a stalled connection becomes an error instead of an endless wait. */
async function get<T>(url: string, read: (r: Response) => Promise<T>): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    const stop = new AbortController(), timer = setTimeout(() => stop.abort(new Error(`${url} took too long`)), 20000);
    try {
      const r = await fetch(url, { signal: stop.signal });
      if (!r.ok || !r.body) throw new Error(`Could not load ${url} (${r.status})`);
      return await read(r);
    } catch (e) { if (attempt) throw e; } finally { clearTimeout(timer); }
  }
}
const inflate = (url: string) => get(url, (r) => new Response(r.body!.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
const undelta = (buf: ArrayBuffer, at: number, n: number, width: number, scale: number) => {
  const src = new Int16Array(buf, at, n), out = new Float32Array(n);
  let v = 0;
  for (let k = 0; k < n; k++) { v = k % width ? v + src[k] : src[k]; out[k] = v / scale; }
  return out;
};

export async function loadGeo(onStep: (done: number) => void = () => {}) {
  const base = `${import.meta.env.BASE_URL}geo/`;
  let done = 0;
  const step = <T,>(p: Promise<T>) => p.then((v) => { onStep(++done / 3); return v; });
  const mapP = step(get(`${base}map.json`, (r) => r.json())), gridP = step(inflate(`${base}grid.dat`)), townP = step(inflate(`${base}town.dat`));
  gridP.catch(() => {}); townP.catch(() => {});
  // Lines first: they are all the simple map needs, even if the terrain never arrives
  const map = await mapP;
  BOUNDS = map.world;
  EDGES = map.graph.map(([a, b, one, cls, name, open, f]: [number, number, number, RoadClass, number, number, number[]]) => ({ a, b, oneway: !!one, cls, name: map.names[name], open: !!open, line: unpack(f) }));
  NODE_COUNT = map.nodes;
  const lines = (l: number[][]) => l.map(unpack);
  STREETS = lines(map.streets); RAIL_MAIN = lines(map.railMain); RAIL_SIDE = lines(map.railSide); RIVERS = lines(map.rivers);
  RUNWAYS = lines(map.runways); TAXIWAYS = lines(map.taxiways);
  COAST = unpack(map.coast);
  TRAINS = map.trains.map((t: { name: string; route: string; kind: 'passenger' | 'cargo'; p: number[] }) => ({ name: t.name, route: t.route, kind: t.kind, line: unpack(t.p) }));

  const [grid, town] = await Promise.all([gridP, townP]);
  const { w, h, hw, hh } = BOUNDS, n = w * h, hn = hw * hh;
  const v = new DataView(town), count = town.byteLength / 10;
  TOWN = { n: count, x: new Float32Array(count), z: new Float32Array(count), turn: new Float32Array(count), kind: new Uint8Array(count), infill: new Uint8Array(count), size: new Float32Array(count), tall: new Float32Array(count), tone: new Uint8Array(count) };
  for (let i = 0; i < count; i++) {
    const o = i * 10, k = v.getUint8(o + 5);
    TOWN.x[i] = v.getInt16(o, true) / 100; TOWN.z[i] = v.getInt16(o + 2, true) / 100;
    TOWN.turn[i] = v.getUint8(o + 4) / 40; TOWN.kind[i] = k & 127; TOWN.infill[i] = k >> 7;
    TOWN.size[i] = v.getUint8(o + 6) / 100; TOWN.tall[i] = v.getUint8(o + 7) / 100; TOWN.tone[i] = v.getUint8(o + 8);
  }
  heights = undelta(grid, 0, hn, hw, 400);
  sea = undelta(grid, hn * 2, n, w, 100);
  lake = Float32Array.from(new Int8Array(grid, hn * 2 + n * 2, n), (v) => v / 31);
  cover = new Uint8Array(grid, hn * 2 + n * 3, n);
  levelSites();
}

/** Flatten a small pad under each landmark so models don't float or sink. */
function levelSites() {
  const { x0, z0, hw, hh } = BOUNDS;
  for (const s of SITES) {
    if (!s.pad) continue;
    const [x, z] = project(s.lat, s.lon), y = Math.max(heightAt(x, z), s.raise ?? 0), r = s.pad, R = r * 1.9 + 0.8;
    for (let j = Math.max(0, Math.floor(z - z0 - R)); j <= Math.min(hh - 1, Math.ceil(z - z0 + R)); j++)
      for (let i = Math.max(0, Math.floor(x - x0 - R)); i <= Math.min(hw - 1, Math.ceil(x - x0 + R)); i++) {
        const px = x0 + i + 0.5, pz = z0 + j + 0.5, d = Math.hypot(px - x, pz - z);
        if (d > R || seaAt(px, pz) < 0.15) continue;
        const t = Math.min(1, Math.max(0, (d - r) / (R - r))), k = j * hw + i;
        heights[k] = y + (heights[k] - y) * t * t * (3 - 2 * t);
      }
  }
}

/** Bilinear sample of a raster whose samples sit at cell centres. */
function sample(g: Float32Array, w: number, h: number, cell: number, x: number, z: number) {
  const fx = Math.min(w - 1.001, Math.max(0, (x - BOUNDS.x0) / cell - 0.5)), fz = Math.min(h - 1.001, Math.max(0, (z - BOUNDS.z0) / cell - 0.5));
  const i = fx | 0, j = fz | 0, u = fx - i, v = fz - j, k = j * w + i;
  return (g[k] * (1 - u) + g[k + 1] * u) * (1 - v) + (g[k + w] * (1 - u) + g[k + w + 1] * u) * v;
}
/** Zero if the terrain never loaded: the simple map still needs landmark positions. */
export const heightAt = (x: number, z: number) => !heights ? 0 : sample(heights, BOUNDS.hw, BOUNDS.hh, 1, x, z);
/** Distance to the shore: positive on land, negative at sea. */
export const seaAt = (x: number, z: number) => sample(sea, BOUNDS.w, BOUNDS.h, BOUNDS.cell, x, z);
/** Distance to inland water: negative inside a lake or dock. */
export const lakeAt = (x: number, z: number) => sample(lake, BOUNDS.w, BOUNDS.h, BOUNDS.cell, x, z);
/** Land-cover class; bit 7 is set where a road, railway or runway runs. */
export function coverAt(x: number, z: number) {
  const i = Math.floor((x - BOUNDS.x0) / BOUNDS.cell), j = Math.floor((z - BOUNDS.z0) / BOUNDS.cell);
  return i < 0 || j < 0 || i >= BOUNDS.w || j >= BOUNDS.h ? 0 : cover[j * BOUNDS.w + i];
}

export const lengthOf = (l: readonly P2[]) => { let s = 0; for (let i = 1; i < l.length; i++) s += Math.hypot(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1]); return s; };
/** Evenly spaced points along a line, each with its unit direction. */
export function walk(line: readonly P2[], step: number) {
  const out: { x: number; z: number; dx: number; dz: number }[] = [];
  let carry = 0;
  for (let i = 1; i < line.length; i++) {
    const [ax, az] = line[i - 1], [bx, bz] = line[i], d = Math.hypot(bx - ax, bz - az);
    if (d < 1e-6) continue;
    const dx = (bx - ax) / d, dz = (bz - az) / d;
    for (; carry < d; carry += step) out.push({ x: ax + dx * carry, z: az + dz * carry, dx, dz });
    carry -= d;
  }
  return out;
}
