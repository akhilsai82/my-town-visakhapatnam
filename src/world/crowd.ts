import { seeded } from '../ink/InkBuilder';
import { COAST, heightAt, seaAt, walk, type P2 } from './geo';
import { project } from './projection';

/** Pedestrians: each one strolls back and forth along a short polyline. */
export interface Walker { path: P2[]; y: number[]; phase: number; pace: number; side: number; color: string; skin: string; scale: number }

const CLOTHES = ['#d96f52', '#e3b34c', '#5f9ea0', '#c56b8b', '#6c7fb5', '#f4eee0', '#7da06c', '#b4553f'];
const SKIN = ['#8d5a3b', '#a56b46', '#74472f', '#bb825a'];

/** A stretch of real shoreline near a place, moved a little inland. */
function shore(lat: number, lon: number, reach: number, inland: number): P2[] {
  const [cx, cz] = project(lat, lon);
  return walk(COAST, 0.5).map((p) => [p.x + p.dz * inland, p.z - p.dx * inland] as const).filter(([x, z]) => Math.hypot(x - cx, z - cz) < reach && seaAt(x, z) > 0.1 && heightAt(x, z) < 0.7);
}
const strolls = (line: P2[], n: number) => {
  const size = Math.max(2, Math.floor(line.length / n));
  return Array.from({ length: n }, (_, i) => line.slice(i * size, (i + 1) * size + 1)).filter((l) => l.length > 2);
};
function ring(lat: number, lon: number, r: number): P2[] {
  const [x, z] = project(lat, lon);
  return Array.from({ length: 13 }, (_, i) => [x + Math.cos((i / 12) * Math.PI * 2) * r, z + Math.sin((i / 12) * Math.PI * 2) * r * 0.8] as const);
}
const ZONES: { count: number; spread: number; paths: P2[][] }[] = [
  { count: 150, spread: 0.22, paths: strolls(shore(17.7145, 83.322, 16, 0.45), 9) }, // RK Beach
  { count: 70, spread: 0.2, paths: strolls(shore(17.782, 83.386, 8, 0.45), 4) }, // Rushikonda
  { count: 30, spread: 0.2, paths: strolls(shore(17.7655, 83.362, 6, 0.45), 2) }, // Sagar Nagar
  { count: 25, spread: 0.2, paths: strolls(shore(17.6545, 83.266, 6, 0.45), 2) }, // Yarada
  { count: 25, spread: 0.2, paths: strolls(shore(17.889, 83.455, 6, 0.45), 2) }, // Bheemili
  { count: 30, spread: 0.15, paths: [ring(17.7239, 83.3406, 1.3), ring(17.7239, 83.3406, 0.8)] }, // VMRDA Park
  { count: 45, spread: 0.12, paths: [ring(17.7123, 83.302, 1.35), ring(17.7123, 83.302, 1.6)] }, // Jagadamba
  { count: 30, spread: 0.2, paths: [ring(17.7661, 83.3496, 3), ring(17.7661, 83.3496, 1.8)] }, // the zoo
  { count: 20, spread: 0.1, paths: [ring(17.7493, 83.3418, 1.1)] }, // Kailasagiri
];

const rnd = seeded(77);
const pick = <T,>(a: readonly T[]) => a[Math.floor(rnd() * a.length)];
export const walkers: Walker[] = ZONES.filter((z) => z.paths.length).flatMap((z) =>
  Array.from({ length: z.count }, () => {
    const path = pick(z.paths);
    return { path, y: path.map(([a, b]) => heightAt(a, b)), phase: rnd() * 1000, pace: 0.05 + rnd() * 0.06, side: (rnd() - 0.5) * 2 * z.spread, color: pick(CLOTHES), skin: pick(SKIN), scale: 0.3 + rnd() * 0.07 };
  }),
);
