/** `npm run geo:check`: proves the built map is consistent. Exits non-zero on a failure. */
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { SITES } from '../src/data/sites.ts';
import { project } from '../src/world/projection.ts';

const map = JSON.parse(readFileSync('public/geo/map.json', 'utf8')), { x0, z0, w, h, hw, hh } = map.world;
const g = gunzipSync(readFileSync('public/geo/grid.dat')), at = hw * hh * 2, n = w * h;
const sea = new Int16Array(new Uint8Array(g.subarray(at, at + n * 2)).buffer);
for (let k = 1; k < n; k++) if (k % w) sea[k] += sea[k - 1];
const shore = (x: number, z: number) => sea[Math.min(h - 1, Math.max(0, Math.floor((z - z0) * 2))) * w + Math.min(w - 1, Math.max(0, Math.floor((x - x0) * 2)))] / 100;
const walk = (f: number[], see: (x: number, z: number) => void) => { let x = 0, z = 0; for (let i = 0; i < f.length; i += 2) { const px = x, pz = z; x += f[i] / 100; z += f[i + 1] / 100; if (!i) { see(x, z); continue; } const m = Math.ceil(Math.hypot(x - px, z - pz) * 2); for (let k = 1; k <= m; k++) see(px + ((x - px) * k) / m, pz + ((z - pz) * k) / m); } };
let bad = 0;
const check = (name: string, ok: boolean, note: string) => { console.log(ok ? 'ok  ' : 'FAIL', name, '–', note); if (!ok) bad++; };

let pts = 0, wet = 0, dead = 0;
const out = new Set<number>(), open = map.graph.filter((e: number[]) => e[5]);
for (const [a, b, one, , , , f] of open) { out.add(a); if (!one) out.add(b); walk(f, (x, z) => { pts++; if (shore(x, z) < -0.5) wet++; }); }
for (const e of open) if (!out.has(e[1])) dead++;
check('roads on land', wet / pts < 0.003, `${wet} of ${pts} samples more than 50 m out to sea (bridges and piers allowed)`);
check('no dead ends for traffic', dead === 0, `${open.length} road pieces, ${dead} with no way on`);
let rail = 0, railWet = 0;
for (const t of map.trains) walk(t.p, (x, z) => { rail++; if (shore(x, z) < -0.3) railWet++; });
check('trains on land', railWet === 0, `${rail} samples on ${map.trains.length} routes`);
const town = gunzipSync(readFileSync('public/geo/town.dat'));
let sunk = 0;
for (let i = 0; i < town.length; i += 10) if (shore(town.readInt16LE(i) / 100, town.readInt16LE(i + 2) / 100) < 0.5) sunk++;
check('buildings on land', sunk === 0, `${town.length / 10} buildings`);
for (const s of SITES) { const d = shore(...project(s.lat, s.lon)); if (d < 0.25) check(s.id, false, `is ${-d} units out to sea`); }
check('landmarks on land', true, `${SITES.length} sites checked`);
process.exit(bad ? 1 : 0);
